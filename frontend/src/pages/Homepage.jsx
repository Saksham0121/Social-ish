import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BatteryFull, BatteryLow, BatteryMedium, MessageCircleQuestion, Users } from 'lucide-react';
import Navbar from '../components/Navbar';
import FeaturesGrid from '../components/FeatureCard';
import Chatbot from '../components/Chatbot';
import { useAuth } from '../contexts/authContext';
import { apiRequest } from '../lib/api';
import { PROMPTS } from '../data/icebreakers';
import cloudIcon from '../Assets/cloudicon.png';

const BATTERY = {
  low: {
    label: 'Low',
    icon: BatteryLow,
    line: "Low battery is okay. Here's somewhere quiet to recharge.",
    glow: ['/calmzone', '/mood'],
    wash: '#E4ECDD'
  },
  okay: {
    label: 'Okay',
    icon: BatteryMedium,
    line: 'A little social sounds nice. Ease in with a game or a good question.',
    glow: ['/games', '/icebreakers'],
    wash: '#F3E3C4'
  },
  charged: {
    label: 'Charged',
    icon: BatteryFull,
    line: "Feeling brave? Let's go find your people.",
    glow: ['/findpeople', '/icebreakers'],
    wash: '#F5DFD3'
  }
};

const BATTERY_KEY = 'socialish_battery';
const CLOUDS = [
  { top: '12%', width: 150, duration: 95, delay: -20 },
  { top: '58%', width: 110, duration: 120, delay: -70 },
  { top: '30%', width: 90, duration: 140, delay: -110 }
];

const today = () => new Date().toISOString().slice(0, 10);

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const readText = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

// The battery is a "how do I feel today" answer, so yesterday's answer doesn't count.
const readBattery = () => {
  const saved = readJson(BATTERY_KEY, null);
  return saved?.day === today() && BATTERY[saved.level] ? saved.level : null;
};

const ALL_QUESTIONS = Object.values(PROMPTS).flat().map(([question]) => question);
const questionOfTheDay = () => ALL_QUESTIONS[Math.floor(Date.now() / 86400000) % ALL_QUESTIONS.length];

function useCardNotes(isLoggedIn) {
  const [answered, setAnswered] = useState(null);

  useEffect(() => {
    if (!isLoggedIn) return;
    apiRequest('/api/interests/me')
      .then(({ interests }) => setAnswered(Object.values(interests || {}).filter((list) => list?.length).length))
      .catch(() => setAnswered(null));
  }, [isLoggedIn]);

  return useMemo(() => {
    const saved = readJson('socialish_saved_icebreakers', []).length;
    const favourites = readJson('socialish_favorite_moods', []).length;
    const best = Number(readText('bestScore')) || 0;
    const eventCode = readText('socialish_event');
    return {
      '/calmzone': 'Breathe · ground · 16 sounds',
      '/icebreakers': saved ? `${saved} saved for later` : '36 questions to try',
      '/mood': favourites ? `${favourites} favourite ${favourites === 1 ? 'mood' : 'moods'}` : '7 moods, plays right here',
      '/games': best ? `Best 2048: ${best}` : '4 tiny games',
      '/findpeople': eventCode ? `You're in event ${eventCode}` : 'Join a room code or scan nearby',
      '/interests': answered !== null ? `${answered} of 7 answered` : 'Tell us what you like'
    };
  }, [answered]);
}

const HomePage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [battery, setBattery] = useState(readBattery);
  const [code, setCode] = useState('');
  const notes = useCardNotes(Boolean(currentUser));
  const firstName = currentUser?.name?.split(' ')[0];
  const mood = battery ? BATTERY[battery] : null;

  const pickBattery = (level) => {
    const next = battery === level ? null : level;
    setBattery(next);
    try {
      if (next) localStorage.setItem(BATTERY_KEY, JSON.stringify({ level: next, day: today() }));
      else localStorage.removeItem(BATTERY_KEY);
    } catch {
      // storage unavailable: the choice just lasts this visit
    }
  };

  const joinEvent = (e) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed) navigate(`/findpeople?event=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div
      className="paper-page flex min-h-screen flex-col"
      style={{ '--accent': '#DAAA64', '--accent-ink': '#7A5320', '--accent-soft': '#F3E3C4', '--wash': mood?.wash || '#F3E3C4' }}
    >
      <div className="paper-wash" aria-hidden="true"><span /><span /></div>
      <div className="home-clouds" aria-hidden="true">
        {CLOUDS.map((cloud) => (
          <img
            key={cloud.top}
            src={cloudIcon}
            alt=""
            style={{ top: cloud.top, width: cloud.width, animationDuration: `${cloud.duration}s`, animationDelay: `${cloud.delay}s` }}
          />
        ))}
      </div>

      <Navbar />

      <main className="relative z-10 flex flex-1 flex-col gap-8 px-6 pb-24 sm:px-10 lg:flex-row lg:items-center lg:gap-6 lg:px-12">
        <div className="pt-4 lg:w-[42%] lg:pt-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-paper-line bg-paper-card/70 px-3 py-1 text-sm font-extrabold text-ink-soft">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            {firstName ? `Hey ${firstName}, good to see you` : 'Welcome to Social-ish'}
          </p>

          <h1 className="mt-4 font-darumadrop text-5xl leading-tight text-ink sm:text-6xl lg:text-5xl xl:text-6xl 2xl:text-7xl">
            Just The Right Amount of Social.
          </h1>

          <section className="mt-6" aria-labelledby="battery-label">
            <p id="battery-label" className="font-extrabold text-ink">How's your social battery today?</p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby="battery-label">
              {Object.entries(BATTERY).map(([level, { label, icon: Icon }]) => (
                <motion.button
                  key={level}
                  type="button"
                  aria-pressed={battery === level}
                  onClick={() => pickBattery(level)}
                  whileTap={{ scale: 0.94 }}
                  className="chip"
                >
                  <Icon size={20} aria-hidden="true" />
                  {label}
                </motion.button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.p
                key={battery || 'none'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="mt-3 min-h-[1.5rem] text-ink-soft"
                aria-live="polite"
              >
                {mood ? mood.line : 'Pick one and we will point you to the right corner.'}
              </motion.p>
            </AnimatePresence>
          </section>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link to="/findpeople" className="btn-primary !min-h-[52px] px-6 text-lg">
              <Users size={20} /> Find my people
            </Link>
            <form onSubmit={joinEvent} className="flex items-center gap-2 rounded-full border border-paper-line bg-paper-card/80 p-1.5 pl-4">
              <label htmlFor="home-event-code" className="sr-only">Event code</label>
              <input
                id="home-event-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Have a code?"
                maxLength={6}
                autoCapitalize="characters"
                className="w-32 min-w-0 flex-1 bg-transparent font-mono font-bold uppercase tracking-widest text-ink placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-faint focus:outline-none"
              />
              <button type="submit" disabled={!code.trim()} aria-label="Join event" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-ink)] text-paper-card transition disabled:opacity-40">
                <ArrowRight size={18} />
              </button>
            </form>
          </div>

          <Link
            to="/icebreakers"
            className="group mt-6 flex max-w-md items-start gap-3 rounded-2xl border border-paper-line bg-paper-card/80 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <MessageCircleQuestion className="mt-0.5 shrink-0 text-[var(--accent-ink)]" size={22} aria-hidden="true" />
            <span>
              <span className="block text-xs font-extrabold uppercase tracking-[0.16em] text-ink-faint">Question of the day</span>
              <span className="mt-1 block font-bold text-ink">{questionOfTheDay()}</span>
              <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-[var(--accent-ink)]">
                More like this <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </span>
          </Link>
        </div>

        <div className="lg:w-[58%]">
          <FeaturesGrid highlight={mood?.glow || []} notes={notes} />
        </div>
      </main>

      <Chatbot />
    </div>
  );
};

export default HomePage;
