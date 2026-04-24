import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import { Bookmark, BookmarkCheck, Copy, Heart, Layers, MessageCircleHeart, RotateCcw, Shuffle, Sparkles, Sun, Trash2, X } from 'lucide-react';
import PageShell from '../components/PageShell';
import Segmented from '../components/Segmented';

const PROMPTS = {
  light: [
    ["What's a small thing that instantly makes your day better?", 'When did that last happen?'],
    ["What's your go-to comfort food?", 'Is there a story behind it?'],
    ['Which show could you rewatch forever?', 'Which episode would you show a friend first?'],
    ['Morning person, night owl, or neither?', 'What does your perfect lazy day look like?'],
    ["What's the last song you had on repeat?", 'Where were you when you first heard it?'],
    ['If you could have any animal as a pet, no rules, what would it be?', 'What would you name it?'],
    ["What's something you're weirdly good at?", 'How did you discover it?'],
    ['Tea, coffee, or something else entirely?', "What's your exact order?"],
    ["What's the best thing you ate this week?", 'Could you make it yourself?'],
    ['Beach, mountains, or city for a weekend away?', "What's the first thing you'd do when you arrive?"],
    ["What's a hobby you've always wanted to try?", "What's stopping you?"],
    ['What app do you open the most?', 'Do you love it or wish you used it less?']
  ],
  curious: [
    ["If you didn't need to sleep, what would you do with the extra hours?", 'Alone or with people?'],
    ["What's the most interesting place you've been?", 'What surprised you there?'],
    ['If you could become an expert in one thing overnight, what would it be?', "What's the first thing you'd do with it?"],
    ["What's a book, game or film that changed how you think?", 'What did it change?'],
    ['What did you believe as a kid that makes you laugh now?', 'When did you find out the truth?'],
    ["What would your ideal job be if money didn't matter?", 'Which part of it could you start now?'],
    ["What's a skill you learned from someone in your family?", 'Do you still use it?'],
    ['What tiny luxury is worth every penny to you?', 'How did you find it?'],
    ['If you could live in any fictional world, which one?', 'What would your role be there?'],
    ["What's the best advice you've ever been given?", 'Did you take it right away?'],
    ["What's a trend you just don't get?", 'Is there one you secretly love?'],
    ['What would you do with a free Saturday and zero plans?', 'When did you last have one?']
  ],
  deep: [
    ["What's something you're proud of that most people don't know about?", 'What made it hard?'],
    ['When do you feel most like yourself?', 'How often do you get that?'],
    ["What's a fear you've grown out of?", 'What helped you through it?'],
    ["Who's had the biggest influence on who you are?", 'Have you ever told them?'],
    ['What does a good friend mean to you?', 'Who first showed you that?'],
    ["What's something you changed your mind about recently?", 'What changed it?'],
    ["What's a moment you wish you could relive?", 'What would you notice this time?'],
    ['What do you need more of in your life right now?', "What's one small step toward it?"],
    ["What's a compliment you still remember?", 'Why do you think it stuck?'],
    ['What helps you recharge after a lot of people time?', 'How do you protect that time?'],
    ["What's something you're looking forward to?", 'What makes it exciting?'],
    ['If your younger self met you today, what would surprise them most?', 'Would they be happy about it?']
  ]
};

const LEVELS = [
  { value: 'all', label: 'Mix', icon: Layers },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'curious', label: 'Curious', icon: Sparkles },
  { value: 'deep', label: 'Deep', icon: Heart }
];

const LEVEL_NAMES = { light: 'Light', curious: 'Curious', deep: 'Deep' };
const SAVED_KEY = 'socialish_saved_icebreakers';
const SWIPE_DISTANCE = 110;

const shuffle = (items) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const buildDeck = (level) =>
  shuffle(
    Object.entries(PROMPTS)
      .filter(([key]) => level === 'all' || key === level)
      .flatMap(([key, items]) => items.map(([question, followUp]) => ({ question, followUp, level: key })))
  );

const readSaved = () => {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY)) || [];
  } catch {
    return [];
  }
};

export default function IcebreakerPage() {
  const [level, setLevel] = useState('all');
  const [deck, setDeck] = useState(() => buildDeck('all'));
  const [flipped, setFlipped] = useState(false);
  const [exitDir, setExitDir] = useState(1);
  const [saved, setSaved] = useState(readSaved);
  const [showSaved, setShowSaved] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    } catch {
      // storage unavailable: saved prompts only last this visit
    }
  }, [saved]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 1800);
    return () => clearTimeout(id);
  }, [toast]);

  const top = deck[0];
  const isSaved = (prompt) => saved.some((item) => item.question === prompt?.question);

  const changeLevel = (value) => {
    setLevel(value);
    setDeck(buildDeck(value));
    setFlipped(false);
  };

  const advance = (direction) => {
    if (!top) return;
    if (direction > 0 && !isSaved(top)) {
      setSaved((items) => [top, ...items]);
      setToast('Saved for later');
    }
    setExitDir(direction);
    setFlipped(false);
    setDeck((items) => items.slice(1));
  };

  useEffect(() => {
    const onKey = (e) => {
      if (showSaved || e.target.closest?.('input, textarea')) return;
      if (e.key === 'ArrowRight') advance(1);
      if (e.key === 'ArrowLeft') advance(-1);
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast('Copied');
    } catch {
      setToast('Could not copy');
    }
  };

  const total = useMemo(() => buildDeck(level).length, [level]);

  return (
    <PageShell
      accent="icebreakers"
      title="Icebreakers"
      icon={MessageCircleHeart}
      subtitle="Not sure what to say? Draw a card. Swipe right to save it, left to skip, tap to see a follow-up."
      width="max-w-3xl"
      actions={(
        <button type="button" onClick={() => setShowSaved(true)} className="btn-soft !min-h-[40px] !px-4 !py-2">
          <BookmarkCheck size={18} /> Saved {saved.length > 0 && `(${saved.length})`}
        </button>
      )}
    >
      <Segmented id="levels" label="Question depth" options={LEVELS} value={level} onChange={changeLevel} />

      <div className="relative mx-auto mt-10 h-[380px] w-full max-w-md sm:h-[400px]">
        <AnimatePresence custom={exitDir}>
          {deck.slice(0, 3).map((prompt, index) => (
            <PromptCard
              key={prompt.question}
              prompt={prompt}
              index={index}
              flipped={index === 0 && flipped}
              onFlip={() => setFlipped((f) => !f)}
              onSwipe={advance}
            />
          )).reverse()}
        </AnimatePresence>

        {!top && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="paper-card absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
          >
            <Sparkles className="text-[var(--accent-ink)]" size={40} />
            <h2 className="mt-4 font-darumadrop text-4xl text-ink">That's the whole deck</h2>
            <p className="mt-2 text-ink-soft">You saved {saved.length} {saved.length === 1 ? 'card' : 'cards'}. Shuffle for another round?</p>
            <button type="button" onClick={() => changeLevel(level)} className="btn-primary mt-6">
              <Shuffle size={18} /> Shuffle again
            </button>
          </motion.div>
        )}
      </div>

      {top && (
        <div className="mt-8 flex flex-col items-center gap-4">
          <div className="flex items-center gap-4">
            <RoundButton label="Skip" onClick={() => advance(-1)}><X size={24} /></RoundButton>
            <RoundButton label="Show follow-up" onClick={() => setFlipped((f) => !f)} small><RotateCcw size={20} /></RoundButton>
            <RoundButton label="Save for later" onClick={() => advance(1)} primary>
              {isSaved(top) ? <BookmarkCheck size={24} /> : <Bookmark size={24} />}
            </RoundButton>
          </div>
          <p className="text-sm text-ink-faint">{deck.length} of {total} left · ← skip · → save · space to flip</p>
        </div>
      )}

      <SavedSheet
        open={showSaved}
        saved={saved}
        onClose={() => setShowSaved(false)}
        onCopy={copy}
        onRemove={(question) => setSaved((items) => items.filter((item) => item.question !== question))}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 font-bold text-paper-card shadow-xl"
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </PageShell>
  );
}

const cardVariants = {
  exit: (direction) => ({
    x: direction * 520,
    rotate: direction * 18,
    opacity: 0,
    transition: { duration: 0.38, ease: [0.4, 0, 0.2, 1] }
  })
};

function PromptCard({ prompt, index, flipped, onFlip, onSwipe }) {
  const isTop = index === 0;
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const saveHint = useTransform(x, [30, SWIPE_DISTANCE], [0, 1]);
  const skipHint = useTransform(x, [-SWIPE_DISTANCE, -30], [1, 0]);
  const dragged = useRef(false); // releasing a drag must not also count as a tap-to-flip

  return (
    <motion.div
      className={`absolute inset-0 ${isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
      style={{ x, rotate, zIndex: 10 - index }}
      variants={cardVariants}
      initial={{ scale: 0.9, y: 40, opacity: 0 }}
      animate={{ scale: 1 - index * 0.05, y: index * 16, opacity: 1 - index * 0.15 }}
      exit="exit"
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragStart={() => { dragged.current = true; }}
      onDragEnd={(_, info) => {
        if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > 700) onSwipe(1);
        else if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -700) onSwipe(-1);
      }}
      onTap={isTop ? () => { if (!dragged.current) onFlip(); dragged.current = false; } : undefined}
    >
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
      >
        <CardFace level={prompt.level}>
          <p className="font-darumadrop text-3xl leading-snug text-ink sm:text-4xl">{prompt.question}</p>
          {isTop && <p className="absolute bottom-5 left-0 w-full text-center text-sm text-ink-faint">Tap for a follow-up</p>}
        </CardFace>
        <CardFace level={prompt.level} back>
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[var(--accent-ink)]">If they answer, try</p>
          <p className="mt-4 font-darumadrop text-3xl leading-snug text-ink sm:text-4xl">{prompt.followUp}</p>
        </CardFace>
      </motion.div>

      {isTop && (
        <>
          <motion.span style={{ opacity: saveHint }} className="absolute left-5 top-5 rotate-[-10deg] rounded-xl border-2 border-[var(--accent-ink)] px-3 py-1 font-extrabold text-[var(--accent-ink)]">SAVE</motion.span>
          <motion.span style={{ opacity: skipHint }} className="absolute right-5 top-5 rotate-[10deg] rounded-xl border-2 border-ink-faint px-3 py-1 font-extrabold text-ink-faint">SKIP</motion.span>
        </>
      )}
    </motion.div>
  );
}

function CardFace({ level, back = false, children }) {
  return (
    <div
      className={`paper-card absolute inset-0 flex flex-col items-center justify-center overflow-hidden p-8 text-center [backface-visibility:hidden] ${back ? '[transform:rotateY(180deg)] bg-[var(--accent-soft)]' : ''}`}
    >
      <span className="absolute left-1/2 top-5 -translate-x-1/2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--accent-ink)]">
        {LEVEL_NAMES[level]}
      </span>
      <span aria-hidden="true" className="absolute -left-3 -top-6 font-darumadrop text-[120px] leading-none text-[var(--accent)] opacity-20">“</span>
      {children}
    </div>
  );
}

function RoundButton({ label, onClick, children, primary = false, small = false }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.92 }}
      className={`flex items-center justify-center rounded-full shadow-md transition-colors ${small ? 'h-12 w-12' : 'h-16 w-16'} ${primary ? 'bg-[var(--accent-ink)] text-paper-card' : 'border border-paper-line bg-paper-card text-ink-soft hover:text-ink'}`}
    >
      {children}
    </motion.button>
  );
}

function SavedSheet({ open, saved, onClose, onCopy, onRemove }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-ink/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-label="Saved icebreakers"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 34 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-paper p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-darumadrop text-3xl text-ink">Saved for later</h2>
              <button type="button" onClick={onClose} aria-label="Close" className="btn-ghost !px-3"><X size={22} /></button>
            </div>
            <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
              {saved.length === 0 && (
                <p className="mt-10 text-center text-ink-soft">Swipe a card right and it lands here, ready for your next conversation.</p>
              )}
              {saved.map((item) => (
                <div key={item.question} className="paper-card p-4">
                  <p className="font-bold text-ink">{item.question}</p>
                  <p className="mt-1 text-sm text-ink-soft">Then: {item.followUp}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => onCopy(item.question)} className="btn-soft !min-h-[36px] !px-3 !py-1.5 text-sm"><Copy size={15} /> Copy</button>
                    <button type="button" onClick={() => onRemove(item.question)} className="btn-ghost !min-h-[36px] !px-3 !py-1.5 text-sm"><Trash2 size={15} /> Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
