import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bird, Gamepad2, Grid3x3, Play, Puzzle, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import PageShell from '../components/PageShell';
import flappyCabinet from '../Assets/flappy_bird_cabinet.png';
import puzzleCabinet from '../Assets/puzzleCabinet.png';
import cabinet2048 from '../Assets/2048cabinet.png';
import snakeCabinet from '../Assets/snake cabinet.png';
import { audioUrl } from '../lib/audio';

const arcadeMusic = audioUrl('gamesaudio');

const GAMES = [
  { id: 'flappy-bird', name: 'Paper Flight', icon: Bird, cabinet: flappyCabinet, route: '/games/flappy-bird', tags: ['Quick rounds', 'Reflex'], description: 'Tap to flutter a paper bird between the pillars. Simple, silly and oddly calming.', bestKey: 'flappyBest' },
  { id: 'puzzle', name: 'Jigsaw', icon: Puzzle, cabinet: puzzleCabinet, route: '/games/puzzle', tags: ['No timer', 'Relaxing'], description: 'Piece a picture together at your own pace. No rush at all.' },
  { id: '2048', name: '2048', icon: Grid3x3, cabinet: cabinet2048, route: '/games/2048', tags: ['Focus', 'Any length'], description: 'Slide and merge tiles to reach 2048. Good for a busy mind.', bestKey: 'bestScore' },
  { id: 'snake-game', name: 'Snake', icon: Zap, cabinet: snakeCabinet, route: '/games/snake-game', tags: ['Classic', 'Short'], description: "Guide the snake, grow longer, and don't bump into yourself.", bestKey: 'snakeBest' }
];

const readBest = (key) => {
  if (!key) return null;
  try {
    const value = Number(localStorage.getItem(key));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
};

export default function GamesPage() {
  const navigate = useNavigate();
  const audioRef = useRef(null);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.35;
    if (soundOn) audio.play().catch(() => setSoundOn(false));
    else audio.pause();
  }, [soundOn]);

  return (
    <PageShell
      accent="games"
      title="Arcade"
      icon={Gamepad2}
      subtitle="Tiny games for when you need something to do with your hands."
      width="max-w-5xl"
      actions={(
        <button type="button" onClick={() => setSoundOn((on) => !on)} aria-pressed={soundOn} className="chip">
          {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          <span className="hidden sm:inline">{soundOn ? 'Music on' : 'Music off'}</span>
        </button>
      )}
    >
      <audio ref={audioRef} src={arcadeMusic} loop preload="none" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {GAMES.map((game, index) => (
          <GameCard key={game.id} game={game} index={index} onPlay={() => navigate(game.route)} />
        ))}
      </div>
    </PageShell>
  );
}

function GameCard({ game, index, onPlay }) {
  const Icon = game.icon;
  const best = readBest(game.bestKey);

  return (
    <motion.button
      type="button"
      onClick={onPlay}
      aria-label={`Play ${game.name}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, type: 'spring', stiffness: 220, damping: 24 }}
      whileHover="hover"
      whileTap={{ scale: 0.98 }}
      className="group paper-card relative flex items-center gap-5 overflow-hidden p-5 text-left transition-shadow hover:shadow-xl sm:p-6"
    >
      <motion.div
        className="relative flex h-32 w-28 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)]"
        variants={{ hover: { rotate: -3 } }}
      >
        <span className="absolute inset-3 rounded-full bg-[var(--accent)] opacity-30 blur-xl transition-opacity duration-300 group-hover:opacity-60" />
        <motion.img
          src={game.cabinet}
          alt=""
          draggable="false"
          className="relative h-28 w-auto object-contain [image-rendering:pixelated]"
          variants={{ hover: { y: -6, transition: { repeat: Infinity, repeatType: 'reverse', duration: 0.6, ease: 'easeInOut' } } }}
        />
      </motion.div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Icon size={18} className="text-[var(--accent-ink)]" aria-hidden="true" />
          <h2 className="font-darumadrop text-3xl text-ink">{game.name}</h2>
        </div>
        <p className="mt-1 text-sm text-ink-soft">{game.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {game.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-extrabold text-[var(--accent-ink)]">{tag}</span>
          ))}
          {best && (
            <span className="flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold text-ink-soft">
              <Trophy size={12} /> Best {best}
            </span>
          )}
        </div>
      </div>

      <span className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-ink)] text-paper-card opacity-0 shadow-md transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:translate-x-2 sm:group-hover:translate-x-0">
        <Play size={18} className="ml-0.5" />
      </span>
    </motion.button>
  );
}
