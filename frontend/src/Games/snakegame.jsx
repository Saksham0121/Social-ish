import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { GameShell, Hint, Overlay, Stat } from './GameUI';
import { fitCanvas, useBest } from './gameUtils';

const GRID = 18;
const START_STEP_MS = 150;
const MIN_STEP_MS = 75;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };

const startSnake = () => [{ x: 6, y: 9 }, { x: 5, y: 9 }, { x: 4, y: 9 }];

const freshGame = () => {
  const snake = startSnake();
  return { snake, prev: snake, dir: 'right', queue: [], food: placeFood(snake), step: START_STEP_MS, acc: 0, score: 0, dead: false };
};

function placeFood(snake) {
  const free = [];
  for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++) {
    if (!snake.some((s) => s.x === x && s.y === y)) free.push({ x, y });
  }
  return free[Math.floor(Math.random() * free.length)];
}

export default function SnakeGame() {
  const canvasRef = useRef(null);
  const game = useRef(null);
  if (!game.current) game.current = freshGame();
  const [phase, setPhase] = useState('ready'); // ready | playing | paused | over
  const [score, setScore] = useState(0);
  const [best, submitBest] = useBest('snakeBest');
  const [newBest, setNewBest] = useState(false);

  const reset = () => {
    game.current = freshGame();
    setScore(0);
    setNewBest(false);
  };

  const start = () => {
    if (phase === 'over') reset();
    setPhase('playing');
  };

  const turn = useCallback((dir) => {
    const g = game.current;
    const last = g.queue[g.queue.length - 1] || g.dir;
    const [dx, dy] = DIRS[dir];
    const [lx, ly] = DIRS[last];
    if (dx === -lx && dy === -ly) return; // no reversing into yourself
    if (dir !== last && g.queue.length < 2) g.queue.push(dir); // two queued turns lets quick U-turns work
  }, []);

  // Game step: one cell per tick. Drawing happens every frame and glides between ticks.
  const tick = useCallback(() => {
    const g = game.current;
    if (g.dead) return;
    if (g.queue.length) g.dir = g.queue.shift();
    const [dx, dy] = DIRS[g.dir];
    const head = { x: g.snake[0].x + dx, y: g.snake[0].y + dy };
    const eating = head.x === g.food.x && head.y === g.food.y;
    const body = eating ? g.snake : g.snake.slice(0, -1);
    const hit = head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID || body.some((s) => s.x === head.x && s.y === head.y);
    if (hit) {
      g.dead = true;
      setPhase('over');
      setNewBest(submitBest(g.score));
      return;
    }
    g.prev = g.snake;
    g.snake = [head, ...body];
    if (eating) {
      g.score += 10;
      g.step = Math.max(MIN_STEP_MS, g.step - 4);
      g.food = placeFood(g.snake);
      setScore(g.score);
    }
  }, [submitBest]);

  useEffect(() => {
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const g = game.current;
      const dt = Math.min(now - last, 100);
      last = now;
      if (phase === 'playing') {
        g.acc += dt;
        while (g.acc >= g.step && !g.dead) {
          g.acc -= g.step;
          tick();
        }
      }
      draw(canvasRef.current, g, Math.min(g.acc / g.step, 1), now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, tick]);

  useEffect(() => {
    const onKey = (e) => {
      const dir = KEYS[e.key];
      if (dir) {
        e.preventDefault();
        if (phase === 'ready' || phase === 'over') start();
        turn(dir);
      } else if (e.key === ' ') {
        e.preventDefault();
        if (phase === 'playing') setPhase('paused');
        else start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Swipe anywhere on the board.
  const swipe = useRef(null);
  const onPointerDown = (e) => { swipe.current = { x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e) => {
    if (!swipe.current) return;
    const dx = e.clientX - swipe.current.x;
    const dy = e.clientY - swipe.current.y;
    swipe.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (phase !== 'playing') start();
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  };

  const press = (dir) => {
    if (phase !== 'playing') start();
    turn(dir);
  };

  return (
    <GameShell
      title="Snake"
      icon={Zap}
      subtitle="Eat, grow, and don't bump into yourself."
      stats={<><Stat label="Score" value={score} /><Stat label="Best" value={best} /></>}
      actions={phase === 'playing' || phase === 'paused' ? (
        <button type="button" className="chip" onClick={() => setPhase(phase === 'playing' ? 'paused' : 'playing')}>
          {phase === 'playing' ? <Pause size={18} /> : <Play size={18} />}
          <span className="hidden sm:inline">{phase === 'playing' ? 'Pause' : 'Resume'}</span>
        </button>
      ) : null}
    >
      <div className="paper-card relative mx-auto aspect-square w-full max-w-[26rem] overflow-hidden p-2">
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none rounded-2xl"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          aria-label="Snake board"
        />
        <Overlay show={phase === 'ready'} title="Ready?">
          <p>Arrow keys or swipe to steer.</p>
          <button type="button" className="btn-primary mt-4 w-full" onClick={start}><Play size={18} /> Start</button>
        </Overlay>
        <Overlay show={phase === 'paused'} title="Paused">
          <button type="button" className="btn-primary mt-3 w-full" onClick={start}><Play size={18} /> Resume</button>
        </Overlay>
        <Overlay show={phase === 'over'} title={newBest ? 'New best!' : 'Oops!'}>
          <p>You scored <b className="text-ink">{score}</b>.</p>
          <button type="button" className="btn-primary mt-4 w-full" onClick={start}><RotateCcw size={18} /> Play again</button>
        </Overlay>
      </div>

      <div className="mx-auto mt-5 grid w-44 grid-cols-3 gap-2 lg:hidden" aria-label="Direction buttons">
        <span />
        <PadButton label="Up" onPress={() => press('up')}><ArrowUp /></PadButton>
        <span />
        <PadButton label="Left" onPress={() => press('left')}><ArrowLeft /></PadButton>
        <PadButton label="Down" onPress={() => press('down')}><ArrowDown /></PadButton>
        <PadButton label="Right" onPress={() => press('right')}><ArrowRight /></PadButton>
      </div>
      <Hint>Arrow keys or WASD to move · Space to pause</Hint>
    </GameShell>
  );
}

function PadButton({ label, onPress, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => { e.preventDefault(); onPress(); }}
      className="flex aspect-square items-center justify-center rounded-2xl border border-paper-line bg-paper-card text-[var(--accent-ink)] shadow-sm transition-transform duration-100 active:scale-95"
    >
      {children}
    </button>
  );
}

const lerp = (a, b, t) => a + (b - a) * t;

function draw(canvas, g, t, now) {
  if (!canvas) return;
  const { ctx, width, dpr } = fitCanvas(canvas);
  const cell = width / GRID;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Soft checkered paper.
  ctx.fillStyle = '#F8EFDD';
  ctx.fillRect(0, 0, width, width);
  ctx.fillStyle = '#F2E5CC';
  for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++) {
    if ((x + y) % 2) ctx.fillRect(x * cell, y * cell, cell, cell);
  }

  // Food: a berry that gently breathes.
  const pulse = 1 + Math.sin(now / 260) * 0.08;
  const fx = (g.food.x + 0.5) * cell;
  const fy = (g.food.y + 0.5) * cell;
  ctx.fillStyle = 'rgba(207,127,91,0.25)';
  ctx.beginPath();
  ctx.arc(fx, fy, cell * 0.48 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#CF6B4B';
  ctx.beginPath();
  ctx.arc(fx, fy, cell * 0.32 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6E8B3D';
  ctx.beginPath();
  ctx.ellipse(fx + cell * 0.12, fy - cell * 0.32, cell * 0.12, cell * 0.06, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // Snake: one thick rounded line through every segment, each sliding from where it was.
  const points = g.snake.map((seg, i) => {
    const from = g.prev[i] || g.prev[g.prev.length - 1];
    return { x: (lerp(from.x, seg.x, t) + 0.5) * cell, y: (lerp(from.y, seg.y, t) + 0.5) * cell };
  });
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#4F6E3F';
  ctx.lineWidth = cell * 0.78;
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (points.length === 1) ctx.lineTo(points[0].x + 0.01, points[0].y);
  ctx.stroke();
  ctx.strokeStyle = '#7FA36B';
  ctx.lineWidth = cell * 0.56;
  ctx.stroke();

  // Eyes look where the snake is heading.
  const [dx, dy] = DIRS[g.dir];
  const head = points[0];
  for (const side of [-1, 1]) {
    const ex = head.x + dx * cell * 0.12 + -dy * side * cell * 0.17;
    const ey = head.y + dy * cell * 0.12 + dx * side * cell * 0.17;
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.arc(ex, ey, cell * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3A220E';
    ctx.beginPath();
    ctx.arc(ex + dx * cell * 0.04, ey + dy * cell * 0.04, cell * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}
