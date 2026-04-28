import { AnimatePresence, motion } from 'framer-motion';
import PageShell from '../components/PageShell';

const EASE_OUT = [0.23, 1, 0.32, 1];

// Every game sits in the same Arcade frame: paper page, back to the arcade, score pills on top.
export function GameShell({ title, icon, subtitle, stats, actions, children }) {
  return (
    <PageShell accent="games" title={title} icon={icon} subtitle={subtitle} back={{ to: '/games', label: 'Arcade' }} width="max-w-xl" actions={actions}>
      {stats && <div className="mb-5 flex flex-wrap items-center justify-center gap-2">{stats}</div>}
      {children}
    </PageShell>
  );
}

export function Stat({ label, value }) {
  return (
    <div className="flex min-w-[5.5rem] flex-col items-center rounded-2xl border border-paper-line bg-paper-card px-4 py-1.5 shadow-sm">
      <span className="text-[0.65rem] font-extrabold uppercase tracking-[0.16em] text-ink-faint">{label}</span>
      <motion.span
        key={value}
        initial={{ y: -4, opacity: 0.4 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        className="font-mono text-xl font-bold tabular-nums text-ink"
      >
        {value}
      </motion.span>
    </div>
  );
}

// Start / pause / game-over card laid over the board.
export function Overlay({ show, title, children }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="absolute inset-0 z-20 flex items-center justify-center bg-[#3A220E]/25 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ scale: 0.95, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.97 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className="paper-card w-full max-w-[17rem] px-6 py-5 text-center"
          >
            <p className="font-darumadrop text-3xl text-ink">{title}</p>
            <div className="mt-2 text-ink-soft">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Hint({ children }) {
  return <p className="mt-4 text-center text-sm text-ink-faint">{children}</p>;
}
