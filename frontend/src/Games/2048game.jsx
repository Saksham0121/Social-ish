import { useEffect, useRef, useState } from 'react';
import { Grid3x3, RotateCcw } from 'lucide-react';
import { GameShell, Hint, Overlay, Stat } from './GameUI';
import { useBest } from './gameUtils';
import { SIZE, addTile, canMove, newBoard, slide } from './logic2048';

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };

// Warm paper → amber → terracotta as numbers grow.
const TILE_COLORS = {
  2: ['#FFFDF8', '#5B4330'], 4: ['#F7E7C4', '#5B4330'], 8: ['#E9C07D', '#4A3017'], 16: ['#E3A55D', '#FFFDF8'],
  32: ['#DA8B52', '#FFFDF8'], 64: ['#CF6B4B', '#FFFDF8'], 128: ['#D8A93B', '#FFFDF8'], 256: ['#C9962A', '#FFFDF8'],
  512: ['#B8841F', '#FFFDF8'], 1024: ['#8FAE8B', '#FFFDF8'], 2048: ['#5B7F55', '#FFFDF8']
};

export default function Game2048() {
  const [tiles, setTiles] = useState(newBoard);
  const [score, setScore] = useState(0);
  const [best, submitBest] = useBest('bestScore'); // key shared with the home page and arcade cards
  const [won, setWon] = useState(false);
  const [keepGoing, setKeepGoing] = useState(false);
  const over = !canMove(tiles);

  const move = (dir) => {
    if (over || (won && !keepGoing)) return;
    const result = slide(tiles, dir);
    if (!result.moved) return;
    const next = addTile(result.tiles);
    const total = score + result.gained;
    setTiles(next);
    setScore(total);
    submitBest(total);
    if (!won && next.some((t) => t.value >= 2048)) setWon(true);
  };

  const moveRef = useRef(move);
  moveRef.current = move;

  useEffect(() => {
    const onKey = (e) => {
      const dir = KEYS[e.key];
      if (!dir) return;
      e.preventDefault();
      moveRef.current(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const swipe = useRef(null);
  const onPointerDown = (e) => { swipe.current = { x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e) => {
    if (!swipe.current) return;
    const dx = e.clientX - swipe.current.x;
    const dy = e.clientY - swipe.current.y;
    swipe.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  };

  const restart = () => {
    setTiles(newBoard());
    setScore(0);
    setWon(false);
    setKeepGoing(false);
  };

  return (
    <GameShell
      title="2048"
      icon={Grid3x3}
      subtitle="Slide, merge, breathe. Reach 2048 if you feel like it."
      stats={<><Stat label="Score" value={score} /><Stat label="Best" value={best} /></>}
      actions={<button type="button" className="chip" onClick={restart}><RotateCcw size={18} /><span className="hidden sm:inline">New game</span></button>}
    >
      <div
        className="relative mx-auto aspect-square w-full max-w-[26rem] touch-none select-none rounded-[1.75rem] bg-[#E2D3B8] p-[var(--gap)] shadow-inner [--gap:0.6rem] sm:[--gap:0.75rem]"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        role="application"
        aria-label={`2048 board, score ${score}`}
      >
        <div className="grid h-full w-full grid-cols-4 grid-rows-4 gap-[var(--gap)]">
          {Array.from({ length: SIZE * SIZE }, (_, i) => <div key={i} className="rounded-xl bg-[#EDE1CB]" />)}
        </div>
        <div className="absolute inset-[var(--gap)]">
          {tiles.map((tile) => <Tile key={tile.id} tile={tile} />)}
        </div>

        <Overlay show={won && !keepGoing} title="You made 2048!">
          <p>That's the whole thing. Nicely done.</p>
          <button type="button" className="btn-primary mt-4 w-full" onClick={() => setKeepGoing(true)}>Keep going</button>
          <button type="button" className="btn-ghost mt-2 w-full" onClick={restart}>New game</button>
        </Overlay>
        <Overlay show={over} title="No moves left">
          <p>Final score <b className="text-ink">{score}</b>.</p>
          <button type="button" className="btn-primary mt-4 w-full" onClick={restart}><RotateCcw size={18} /> Try again</button>
        </Overlay>
      </div>
      <Hint>Swipe, or use arrow keys / WASD</Hint>
    </GameShell>
  );
}

function Tile({ tile }) {
  const [bg, fg] = TILE_COLORS[tile.value] || ['#3A220E', '#FFFDF8'];
  const digits = String(tile.value).length;
  return (
    <div
      className="tile-slot absolute left-0 top-0"
      style={{ '--r': tile.r, '--c': tile.c, zIndex: tile.gone ? 1 : 2 }}
    >
      <div
        key={tile.value}
        className={`flex h-full w-full items-center justify-center rounded-xl font-mono font-bold shadow-sm ${tile.isNew ? 'tile-in' : tile.merged ? 'tile-pop' : ''}`}
        style={{ background: bg, color: fg, fontSize: digits < 3 ? 'clamp(1.5rem, 7vw, 2.5rem)' : digits < 4 ? 'clamp(1.25rem, 6vw, 2rem)' : 'clamp(1rem, 4.5vw, 1.6rem)' }}
      >
        {tile.value}
      </div>
    </div>
  );
}
