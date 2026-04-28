import { useEffect, useRef, useState } from 'react';
import { Bird, Play, RotateCcw } from 'lucide-react';
import { GameShell, Hint, Overlay, Stat } from './GameUI';
import { fitCanvas, useBest } from './gameUtils';

// Logical playfield; the canvas scales it to whatever width it gets.
const W = 320;
const H = 480;
const GROUND = 56;
const BIRD_X = 92;
const BIRD_R = 13;
const GRAVITY = 1400; // px/s²
const FLAP = -400; // px/s
const MAX_FALL = 620;
const PILLAR_W = 56;
const GAP = 142;
const SPACING = 190;
const START_SPEED = 120; // px/s

const freshWorld = () => ({ y: H / 2 - 30, vy: 0, pillars: [], speed: START_SPEED, scroll: 0, score: 0, flapAt: 0, dead: false });

export default function PaperFlight() {
  const canvasRef = useRef(null);
  const world = useRef(freshWorld());
  const [phase, setPhase] = useState('ready'); // ready | playing | over
  const [showOver, setShowOver] = useState(false);
  const [score, setScore] = useState(0);
  const [best, submitBest] = useBest('flappyBest');
  const [newBest, setNewBest] = useState(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const flap = () => {
    const w = world.current;
    if (phaseRef.current === 'over') return;
    if (phaseRef.current === 'ready') setPhase('playing');
    w.vy = FLAP;
    w.flapAt = performance.now();
  };

  const restart = () => {
    world.current = freshWorld();
    setScore(0);
    setNewBest(false);
    setShowOver(false);
    setPhase('ready');
  };

  useEffect(() => {
    let raf;
    let last = performance.now();
    let overTimer;
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const w = world.current;
      const playing = phaseRef.current === 'playing';

      if (playing || (phaseRef.current === 'over' && w.y < H - GROUND - BIRD_R)) {
        w.vy = Math.min(w.vy + GRAVITY * dt, MAX_FALL);
        w.y = Math.min(w.y + w.vy * dt, H - GROUND - BIRD_R);
        if (w.y < BIRD_R) { // the sky is a soft ceiling, not a game over
          w.y = BIRD_R;
          w.vy = Math.max(w.vy, 0);
        }
      }
      if (phaseRef.current !== 'over') w.scroll += (playing ? w.speed : 40) * dt;

      if (playing) {
        for (const p of w.pillars) p.x -= w.speed * dt;
        w.pillars = w.pillars.filter((p) => p.x > -PILLAR_W);
        const lastPillar = w.pillars[w.pillars.length - 1];
        if (!lastPillar || lastPillar.x < W - SPACING) {
          w.pillars.push({ x: W + 20, gapY: 90 + Math.random() * (H - GROUND - GAP - 150), passed: false });
        }
        for (const p of w.pillars) {
          if (!p.passed && p.x + PILLAR_W < BIRD_X - BIRD_R) {
            p.passed = true;
            w.score += 1;
            w.speed = Math.min(START_SPEED + w.score * 2.5, 190);
            setScore(w.score);
          }
        }
        if (hits(w)) {
          w.dead = true;
          w.vy = Math.max(w.vy, 0);
          setPhase('over');
          setNewBest(submitBest(w.score));
          overTimer = setTimeout(() => setShowOver(true), 550); // let the fall land before the card appears
        }
      }

      draw(canvasRef.current, w, now, phaseRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(overTimer);
    };
  }, [submitBest]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== ' ' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      if (phaseRef.current === 'over') {
        if (showOver) restart();
      } else flap();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <GameShell
      title="Paper Flight"
      icon={Bird}
      subtitle="Tap to flutter between the pillars. No pressure."
      stats={<><Stat label="Score" value={score} /><Stat label="Best" value={best} /></>}
    >
      <div className="paper-card relative mx-auto w-full max-w-[22rem] overflow-hidden p-2">
        <canvas
          ref={canvasRef}
          className="block aspect-[2/3] w-full touch-none select-none rounded-2xl"
          onPointerDown={(e) => { e.preventDefault(); flap(); }}
          aria-label="Paper Flight playfield. Tap or press space to flap."
        />
        <Overlay show={phase === 'ready'} title="Paper Flight">
          <p>Tap, click or press space to flap.</p>
          <button type="button" className="btn-primary mt-4 w-full" onClick={flap}><Play size={18} /> Fly</button>
        </Overlay>
        <Overlay show={showOver} title={newBest ? 'New best!' : 'Bonk!'}>
          <p>You passed <b className="text-ink">{score}</b> {score === 1 ? 'pillar' : 'pillars'}.</p>
          <button type="button" className="btn-primary mt-4 w-full" onClick={restart}><RotateCcw size={18} /> Fly again</button>
        </Overlay>
      </div>
      <Hint>Space or ↑ works too</Hint>
    </GameShell>
  );
}

function hits(w) {
  if (w.y + BIRD_R >= H - GROUND) return true;
  return w.pillars.some((p) => {
    const nearestX = Math.max(p.x, Math.min(BIRD_X, p.x + PILLAR_W));
    if (Math.abs(nearestX - BIRD_X) > BIRD_R) return false;
    const inGap = w.y - BIRD_R * 0.8 > p.gapY && w.y + BIRD_R * 0.8 < p.gapY + GAP; // a little forgiveness
    return !inGap;
  });
}

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

function draw(canvas, w, now, phase) {
  if (!canvas) return;
  const { ctx, width, dpr } = fitCanvas(canvas);
  const s = (width / W) * dpr;
  ctx.setTransform(s, 0, 0, s, 0, 0);

  // Sky wash.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#F9EFD9');
  sky.addColorStop(1, '#F3DFC0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sun and slow clouds.
  ctx.fillStyle = 'rgba(233,185,73,0.35)';
  ctx.beginPath();
  ctx.arc(250, 80, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,253,248,0.85)';
  for (const [i, y, size] of [[0, 70, 1], [1, 150, 0.7], [2, 40, 0.55]]) {
    const x = W + 60 - ((w.scroll * 0.15 + i * 140) % (W + 120));
    for (const [ox, oy, r] of [[0, 0, 16], [18, -8, 20], [38, 0, 15]]) {
      ctx.beginPath();
      ctx.arc(x + ox * size, y + oy * size, r * size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far hills drift slower than the pillars, which reads as depth.
  ctx.fillStyle = '#E9D6B4';
  ctx.beginPath();
  ctx.moveTo(0, H - GROUND);
  for (let x = 0; x <= W; x += 8) ctx.lineTo(x, H - GROUND - 40 - Math.sin((x + w.scroll * 0.3) / 45) * 14);
  ctx.lineTo(W, H - GROUND);
  ctx.fill();

  // Pillars.
  for (const p of w.pillars) {
    for (const [y, h] of [[-10, p.gapY + 10], [p.gapY + GAP, H - GROUND - p.gapY - GAP + 10]]) {
      ctx.fillStyle = '#8FAE8B';
      roundRect(ctx, p.x, y, PILLAR_W, h, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,253,248,0.25)';
      ctx.fillRect(p.x + 8, y + 10, 6, h - 20);
      ctx.strokeStyle = '#44603F';
      ctx.lineWidth = 2;
      roundRect(ctx, p.x, y, PILLAR_W, h, 12);
      ctx.stroke();
    }
    // Caps.
    for (const y of [p.gapY - 14, p.gapY + GAP]) {
      ctx.fillStyle = '#7A9C76';
      roundRect(ctx, p.x - 4, y, PILLAR_W + 8, 14, 7);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Ground with scrolling stripes.
  ctx.fillStyle = '#E2C99A';
  ctx.fillRect(0, H - GROUND, W, GROUND);
  ctx.fillStyle = '#D6B985';
  for (let x = -(w.scroll % 24); x < W; x += 24) ctx.fillRect(x, H - GROUND + 10, 12, 6);
  ctx.fillStyle = '#C9A86F';
  ctx.fillRect(0, H - GROUND, W, 3);

  // Bird: tilts with its speed, wing beats after each flap.
  const bob = phase === 'ready' ? Math.sin(now / 300) * 6 : 0;
  const tilt = phase === 'ready' ? 0 : Math.max(-0.5, Math.min(w.vy / 600, 1.2));
  const wing = Math.sin((now - w.flapAt) / 45) * (now - w.flapAt < 300 || phase === 'ready' ? 1 : 0.3);
  ctx.save();
  ctx.translate(BIRD_X, w.y + bob);
  ctx.rotate(tilt);
  ctx.fillStyle = 'rgba(58,34,14,0.12)';
  ctx.beginPath();
  ctx.ellipse(2, 4, BIRD_R, BIRD_R * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F2C35B';
  ctx.strokeStyle = '#3A220E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, BIRD_R + 2, BIRD_R, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.ellipse(-4, 2 + wing * 3, 8, 5, -0.3 + wing * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E9895B';
  ctx.beginPath();
  ctx.moveTo(BIRD_R, -2);
  ctx.lineTo(BIRD_R + 9, 2);
  ctx.lineTo(BIRD_R, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3A220E';
  ctx.beginPath();
  ctx.arc(6, -4, w.dead ? 1.2 : 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Big soft score while flying.
  if (phase === 'playing') {
    ctx.font = 'bold 44px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(58,34,14,0.18)';
    ctx.fillText(String(w.score), W / 2, 72);
  }
}
