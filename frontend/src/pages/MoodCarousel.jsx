import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ExternalLink, Heart, ListMusic, Pause, Play, Share2, X } from 'lucide-react';
import PageShell from '../components/PageShell';
import calmCozy from '../Assets/calmCozy.jpeg';
import softGentle from '../Assets/softGentle.jpeg';
import sweetNostalgic from '../Assets/sweetNostalgic.jpeg';
import upbeatFun from '../Assets/upbat_and_fun.jpeg';
import dreamyCalm from '../Assets/dreamy_and_calm.jpeg';
import relaxedFocus from '../Assets/relaxedFocus.jpeg';
import ambientChill from '../Assets/ambient_and_chill.jpeg';

const MOODS = [
  { id: 'cozy', title: 'Calm & Cozy', vibe: 'Blanket, warm drink, rain on the window.', image: calmCozy, tint: '#F3E1C6', url: 'https://www.youtube.com/watch?v=jO2viLEW-1A&list=RDQM6kxYRcZhHgs' },
  { id: 'gentle', title: 'Soft & Gentle', vibe: 'Quiet songs for a slow, kind day.', image: softGentle, tint: '#F6DDE6', url: 'https://youtube.com/playlist?list=PLn7MDcB_f91fNExr4gSl4SiRmE90dy5QF' },
  { id: 'nostalgic', title: 'Sweet & Nostalgic', vibe: 'Old favourites and golden memories.', image: sweetNostalgic, tint: '#E7DDF4', url: 'https://youtu.be/LqgxOmbkvAA' },
  { id: 'upbeat', title: 'Upbeat & Fun', vibe: 'A little lift before you walk into the room.', image: upbeatFun, tint: '#F7ECC2', url: 'https://youtube.com/playlist?list=PLgzTt0k8mXzF2fleyxQ17JxeccHFC8Gxp' },
  { id: 'dreamy', title: 'Dreamy & Calm', vibe: 'Floaty sounds for drifting thoughts.', image: dreamyCalm, tint: '#DCEBF5', url: 'https://youtube.com/playlist?list=PLHixPvcKjkxBmPF7Ty6vk0qJdKaY2Z7XH' },
  { id: 'focus', title: 'Relaxed & Focused', vibe: 'Steady background for getting things done.', image: relaxedFocus, tint: '#DDEFDF', url: 'https://youtu.be/xgc1SlB9gk4' },
  { id: 'ambient', title: 'Ambient & Chill', vibe: 'Barely-there textures to quiet the noise.', image: ambientChill, tint: '#E2E6EC', url: 'https://youtu.be/FPEJZ2NN8wE' }
];

const FAVORITES_KEY = 'socialish_favorite_moods';

// Turns any of the playlist/video link shapes above into a privacy-friendly embed URL.
const toEmbedUrl = (link) => {
  const url = new URL(link);
  const rawList = url.searchParams.get('list');
  const list = rawList?.startsWith('RD') ? null : rawList; // YouTube auto-mixes (RD…) can't be embedded
  const videoId = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v');
  const base = 'https://www.youtube-nocookie.com/embed/';
  if (videoId) return `${base}${videoId}?autoplay=1${list ? `&list=${list}` : ''}`;
  return `${base}videoseries?list=${list}&autoplay=1`;
};

const readFavorites = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY)) || []);
  } catch {
    return new Set();
  }
};

export default function MoodCarousel() {
  const [active, setActive] = useState(0);
  const [playingId, setPlayingId] = useState(null);
  const [favorites, setFavorites] = useState(readFavorites);
  const [toast, setToast] = useState('');
  const mood = MOODS[active];
  const playingMood = MOODS.find((m) => m.id === playingId);
  const isPlaying = playingId === mood.id;

  const go = (step) => setActive((i) => (i + step + MOODS.length) % MOODS.length);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
    } catch {
      // storage unavailable: favourites only last this visit
    }
  }, [favorites]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 1800);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleFavorite = () => {
    setFavorites((current) => {
      const next = new Set(current);
      if (next.has(mood.id)) next.delete(mood.id);
      else next.add(mood.id);
      setToast(next.has(mood.id) ? 'Added to favourites' : 'Removed from favourites');
      return next;
    });
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${mood.title} on Social-ish: ${mood.url}`);
      setToast('Link copied');
    } catch {
      setToast('Could not copy the link');
    }
  };

  return (
    <PageShell
      accent="music"
      tint={mood.tint}
      title="Music Moods"
      icon={ListMusic}
      subtitle="Pick a mood that matches your mind. It plays right here."
      width="max-w-5xl"
    >
      <motion.div
        className="relative mx-auto h-[300px] w-full touch-pan-y select-none sm:h-[360px]"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        onDragEnd={(_, info) => {
          if (info.offset.x < -60) go(1);
          else if (info.offset.x > 60) go(-1);
        }}
      >
        {MOODS.map((item, index) => {
          let distance = index - active;
          if (distance > MOODS.length / 2) distance -= MOODS.length;
          if (distance < -MOODS.length / 2) distance += MOODS.length;
          if (Math.abs(distance) > 2) return null;
          const center = distance === 0;
          return (
            <motion.button
              key={item.id}
              type="button"
              aria-label={center ? `${item.title}, selected` : `Show ${item.title}`}
              onClick={() => (center ? setPlayingId(isPlaying ? null : item.id) : setActive(index))}
              className="absolute left-1/2 top-2 -ml-[6.5rem] w-52 sm:-ml-32 sm:w-64"
              style={{ zIndex: 10 - Math.abs(distance) }}
              initial={false}
              animate={{
                x: `${distance * 72}%`,
                scale: center ? 1 : 0.8,
                rotate: distance * 5,
                opacity: Math.abs(distance) === 2 ? 0.45 : 1
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            >
              <div className={`relative ${center ? '' : 'pointer-events-none'}`}>
                <AnimatePresence>
                  {center && playingId === item.id && (
                    <motion.div
                      className="absolute left-[4%] top-[4%] -z-10 aspect-square w-[92%] rounded-full bg-[#1d1714] shadow-xl"
                      initial={{ x: '0%', opacity: 0 }}
                      animate={{ x: '42%', opacity: 1, rotate: 360 }}
                      exit={{ x: '0%', opacity: 0 }}
                      transition={{ x: { type: 'spring', stiffness: 120, damping: 18 }, rotate: { repeat: Infinity, duration: 5, ease: 'linear' } }}
                    >
                      <span className="absolute inset-[12%] rounded-full border border-white/10" />
                      <span className="absolute inset-[24%] rounded-full border border-white/10" />
                      <span className="absolute inset-[38%] rounded-full" style={{ backgroundColor: item.tint }} />
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className={`overflow-hidden rounded-[1.25rem] border-4 bg-paper-card shadow-xl transition-colors ${center ? 'border-paper-card' : 'border-transparent'}`}>
                  <img src={item.image} alt="" draggable="false" className="aspect-square w-full object-cover" />
                  {center && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-paper-card/85 text-[var(--accent-ink)] shadow-lg backdrop-blur-sm transition-transform hover:scale-105">
                        {playingId === item.id ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </motion.button>
          );
        })}
      </motion.div>

      <div className="mt-6 text-center" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div key={mood.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <h2 className="font-darumadrop text-4xl text-ink sm:text-5xl">{mood.title}</h2>
            <p className="mt-2 text-ink-soft">{mood.vibe}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button type="button" onClick={() => go(-1)} aria-label="Previous mood" className="flex h-12 w-12 items-center justify-center rounded-full border border-paper-line bg-paper-card text-ink-soft shadow-sm transition hover:-translate-y-0.5 hover:text-ink">
          <ChevronLeft size={22} />
        </button>
        <button type="button" onClick={toggleFavorite} aria-pressed={favorites.has(mood.id)} aria-label="Favourite" className="flex h-12 w-12 items-center justify-center rounded-full border border-paper-line bg-paper-card text-[var(--accent-ink)] shadow-sm transition hover:-translate-y-0.5">
          <motion.span key={favorites.has(mood.id) ? 'on' : 'off'} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
            <Heart size={22} className={favorites.has(mood.id) ? 'fill-current' : ''} />
          </motion.span>
        </button>
        <button type="button" onClick={() => setPlayingId(isPlaying ? null : mood.id)} className="btn-primary !min-h-[56px] px-8 text-lg">
          {isPlaying ? <Pause size={20} /> : <Play size={20} />} {isPlaying ? 'Stop' : 'Play'}
        </button>
        <button type="button" onClick={share} aria-label="Copy link" className="flex h-12 w-12 items-center justify-center rounded-full border border-paper-line bg-paper-card text-ink-soft shadow-sm transition hover:-translate-y-0.5 hover:text-ink">
          <Share2 size={20} />
        </button>
        <button type="button" onClick={() => go(1)} aria-label="Next mood" className="flex h-12 w-12 items-center justify-center rounded-full border border-paper-line bg-paper-card text-ink-soft shadow-sm transition hover:-translate-y-0.5 hover:text-ink">
          <ChevronRight size={22} />
        </button>
      </div>

      <div className="mt-6 flex justify-center gap-2" role="tablist" aria-label="Moods">
        {MOODS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-label={item.title}
            onClick={() => setActive(index)}
            className={`h-2.5 rounded-full transition-all duration-300 ${index === active ? 'w-8 bg-[var(--accent-ink)]' : 'w-2.5 bg-paper-line hover:bg-[var(--accent)]'}`}
          />
        ))}
      </div>

      <AnimatePresence>
        {playingMood && (
          <motion.section
            key="player"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
            className="paper-card mx-auto mt-10 max-w-2xl overflow-hidden"
            aria-label="Now playing"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="eq-bars"><span /><span /><span /></span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink-faint">Now playing</p>
                  <p className="truncate font-extrabold text-ink">{playingMood.title}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <a href={playingMood.url} target="_blank" rel="noreferrer" className="btn-ghost !min-h-[40px] !px-3 text-sm">
                  <ExternalLink size={16} /> YouTube
                </a>
                <button type="button" onClick={() => setPlayingId(null)} aria-label="Close player" className="btn-ghost !min-h-[40px] !px-3"><X size={18} /></button>
              </div>
            </div>
            <div className="aspect-video w-full bg-ink/5">
              <iframe
                key={playingMood.id}
                src={toEmbedUrl(playingMood.url)}
                title={`${playingMood.title} playlist`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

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
