import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Puzzle, Shuffle } from 'lucide-react';
import Segmented from '../components/Segmented';
import { GameShell, Hint, Stat } from './GameUI';
import { useBest } from './gameUtils';
import toriiGate from '../Assets/Torii_Gate.jpeg';
import calmCozy from '../Assets/calmCozy.jpeg';
import sweetNostalgic from '../Assets/sweetNostalgic.jpeg';
import relaxedFocus from '../Assets/relaxedFocus.jpeg';

const PICTURES = [
  { id: 'torii', label: 'Torii gate', src: toriiGate, ratio: 735 / 412 },
  { id: 'cozy', label: 'Cozy room', src: calmCozy, ratio: 1 },
  { id: 'nostalgic', label: 'Nostalgic', src: sweetNostalgic, ratio: 1 },
  { id: 'focus', label: 'Focus', src: relaxedFocus, ratio: 1 }
];

const LEVELS = [
  { value: 3, label: 'Easy' },
  { value: 4, label: 'Medium' },
  { value: 5, label: 'Hard' }
];

const EASE_OUT = [0.23, 1, 0.32, 1];

// order[slot] = piece id. Shuffle until nothing is already home, so every piece needs a move.
const shuffled = (count) => {
  const order = Array.from({ length: count }, (_, i) => i);
  do {
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  } while (order.some((piece, slot) => piece === slot));
  return order;
};

const formatTime = (ms) => {
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export default function JigsawPuzzle() {
  const [size, setSize] = useState(3);
  const [picture, setPicture] = useState(PICTURES[0]);
  const [order, setOrder] = useState(() => shuffled(9));
  const [selected, setSelected] = useState(null);
  const [moves, setMoves] = useState(0);
  const [startedAt, setStartedAt] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [peek, setPeek] = useState(false);
  const [best, submitBest] = useBest(`jigsawBest_${size}`, { lowerIsBetter: true });
  const [newBest, setNewBest] = useState(false);
  const boardRef = useRef(null);
  const solved = order.every((piece, slot) => piece === slot);
  const elapsed = startedAt ? now - startedAt : 0;

  useEffect(() => {
    if (!startedAt || solved) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt, solved]);

  const restart = (nextSize = size) => {
    setOrder(shuffled(nextSize * nextSize));
    setSelected(null);
    setMoves(0);
    setStartedAt(null);
    setNewBest(false);
  };

  const swap = (a, b) => {
    if (a === b || solved) return;
    const next = [...order];
    [next[a], next[b]] = [next[b], next[a]];
    setOrder(next);
    setMoves((m) => m + 1);
    setSelected(null);
    const startTime = startedAt ?? Date.now();
    if (!startedAt) setStartedAt(startTime);
    if (next.every((piece, slot) => piece === slot)) {
      const finished = Date.now();
      setNow(finished);
      setNewBest(submitBest(Math.max(1, Math.floor((finished - startTime) / 1000))));
    }
  };

  const tap = (slot) => {
    if (selected === null) setSelected(slot);
    else swap(selected, slot);
  };

  // Drag a piece onto another to swap. Work out the drop slot from the board grid, not the element under the finger.
  const dropAt = (from, point) => {
    const box = boardRef.current.getBoundingClientRect();
    const col = Math.floor(((point.x - window.scrollX) - box.left) / (box.width / size));
    const row = Math.floor(((point.y - window.scrollY) - box.top) / (box.height / size));
    if (col < 0 || row < 0 || col >= size || row >= size) return;
    swap(from, row * size + col);
  };

  return (
    <GameShell
      title="Jigsaw"
      icon={Puzzle}
      subtitle="Swap pieces until the picture comes back. Take all the time you like."
      stats={<><Stat label="Moves" value={moves} /><Stat label="Time" value={formatTime(elapsed)} /><Stat label="Best" value={best ? formatTime(best * 1000) : '—'} /></>}
      actions={<button type="button" className="chip" onClick={() => restart()}><Shuffle size={18} /><span className="hidden sm:inline">Shuffle</span></button>}
    >
      <div className="mb-4 flex flex-col items-center gap-3">
        <div className="w-full max-w-xs">
          <Segmented
            id="jigsaw-level"
            options={LEVELS}
            value={size}
            onChange={(value) => { setSize(value); restart(value); }}
            label="Difficulty"
          />
        </div>
        <div className="flex gap-2" role="group" aria-label="Picture">
          {PICTURES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-label={p.label}
              aria-pressed={picture.id === p.id}
              onClick={() => { setPicture(p); restart(); }}
              className={`h-12 w-12 overflow-hidden rounded-xl border-2 transition-[transform,border-color] duration-150 ${picture.id === p.id ? 'scale-105 border-[var(--accent-ink)]' : 'border-paper-line opacity-75 hover:opacity-100'}`}
            >
              <img src={p.src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className="paper-card relative mx-auto w-full max-w-[28rem] p-2">
        <motion.div
          ref={boardRef}
          className="relative grid touch-none select-none overflow-hidden rounded-2xl"
          animate={{ gap: solved ? 0 : 4 }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
          style={{ gridTemplateColumns: `repeat(${size}, 1fr)`, aspectRatio: picture.ratio }}
        >
          {order.map((piece, slot) => {
            const home = piece === slot;
            return (
              <motion.button
                key={`${size}-${piece}`}
                type="button"
                layout
                transition={{ layout: { duration: 0.25, ease: EASE_OUT } }}
                drag={!solved}
                dragSnapToOrigin
                dragElastic={0.2}
                whileDrag={{ scale: 1.06, zIndex: 10, boxShadow: '0 12px 24px rgba(58,34,14,0.25)' }}
                onDragEnd={(e, info) => dropAt(slot, info.point)}
                onTap={() => !solved && tap(slot)}
                aria-label={`Piece ${piece + 1}${home ? ', in place' : ''}${selected === slot ? ', selected' : ''}`}
                className={`relative rounded-[6px] outline-none focus-visible:ring-4 focus-visible:ring-[var(--accent)] ${selected === slot ? 'z-10 ring-4 ring-[var(--accent-ink)]' : ''} ${solved ? 'rounded-none' : ''}`}
                style={{
                  backgroundImage: `url(${picture.src})`,
                  backgroundSize: `${size * 100}% ${size * 100}%`,
                  backgroundPosition: `${((piece % size) / (size - 1)) * 100}% ${(Math.floor(piece / size) / (size - 1)) * 100}%`
                }}
              >
                {home && !solved && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#8FAE8B] ring-2 ring-paper-card" aria-hidden="true" />}
              </motion.button>
            );
          })}
          <motion.img
            src={picture.src}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            initial={false}
            animate={{ opacity: peek ? 1 : 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          />
        </motion.div>
      </div>

      {/* Finish card sits below the board so the completed picture stays in view. */}
      <AnimatePresence>
        {solved && moves > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.35, duration: 0.25, ease: EASE_OUT } }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="paper-card mx-auto mt-4 flex max-w-[28rem] items-center justify-between gap-3 px-5 py-4"
          >
            <div>
              <p className="font-darumadrop text-2xl text-ink">{newBest ? 'New best!' : 'All done'}</p>
              <p className="text-sm text-ink-soft">{moves} moves in {formatTime(elapsed)}</p>
            </div>
            <button type="button" className="btn-primary shrink-0" onClick={() => restart()}><Shuffle size={18} /> Again</button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`mt-4 flex justify-center ${solved && moves > 0 ? 'hidden' : ''}`}>
        <button
          type="button"
          className="btn-soft"
          onPointerDown={() => setPeek(true)}
          onPointerUp={() => setPeek(false)}
          onPointerLeave={() => setPeek(false)}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setPeek(true)}
          onKeyUp={() => setPeek(false)}
        >
          <Eye size={18} /> Hold to peek
        </button>
      </div>
      <Hint>Drag a piece onto another, or tap two pieces to swap them. A green dot means it's home.</Hint>
    </GameShell>
  );
}
