import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Apple, AudioWaveform, Building2, CloudRain, Coffee, Ear, Eye, Feather, Flower2, Footprints, Guitar,
  Hand, Headphones, HeartPulse, Leaf, Moon, Pause, Phone, PhoneCall, PhoneOff, Piano, Play, Radio,
  RotateCcw, Snowflake, Sparkles, Trees, Waves, Wind
} from 'lucide-react';
import PageShell from '../components/PageShell';
import Segmented from '../components/Segmented';
import rainSrc from '../Assets/calmzoneassets/rainfall_thunder.mp3';
import oceanSrc from '../Assets/calmzoneassets/ocean_waves.mp3';
import forestSrc from '../Assets/calmzoneassets/forest_ambience.mp3';
import windSrc from '../Assets/calmzoneassets/winter_winds.mp3';
import cafeSrc from '../Assets/calmzoneassets/cafe_sounds.mp3';
import citySrc from '../Assets/calmzoneassets/city_sounds.mp3';
import whiteSrc from '../Assets/calmzoneassets/white_noise.mp3';
import greenSrc from '../Assets/calmzoneassets/green_noise.mp3';
import pianoSrc from '../Assets/calmzoneassets/piano_melody.mp3';
import guitarSrc from '../Assets/calmzoneassets/acoustic_guitar.mp3';
import sitarSrc from '../Assets/calmzoneassets/sitar_melody.mp3';
import synthSrc from '../Assets/calmzoneassets/ambient_synth.mp3';
import breathingSrc from '../Assets/calmzoneassets/breathing_exercise.mp3';
import bodyScanSrc from '../Assets/calmzoneassets/body_scan.mp3';
import mindfulnessSrc from '../Assets/calmzoneassets/mindfullness_meditation.mp3';
import sleepSrc from '../Assets/calmzoneassets/sleep_meditation.mp3';

const TABS = [
  { value: 'breathe', label: 'Breathe', icon: Wind },
  { value: 'ground', label: 'Ground', icon: Footprints },
  { value: 'sounds', label: 'Sounds', icon: Headphones },
  { value: 'escape', label: 'Escape', icon: PhoneCall }
];

const panelMotion = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2 } }
};

export default function CalmZone() {
  const [tab, setTab] = useState('breathe');

  return (
    <PageShell
      accent="calm"
      title="Calm Zone"
      icon={Leaf}
      subtitle="A quiet corner for when the room gets loud. Take as long as you need."
      width="max-w-4xl"
    >
      <Segmented id="calm" label="Calm tools" options={TABS} value={tab} onChange={setTab} />
      <div className="mt-8">
        <AnimatePresence mode="wait">
          <motion.div key={tab} {...panelMotion}>
            {tab === 'breathe' && <Breathing />}
            {tab === 'ground' && <Grounding />}
            {tab === 'sounds' && <Soundscapes />}
            {tab === 'escape' && <EscapeCall />}
          </motion.div>
        </AnimatePresence>
      </div>
    </PageShell>
  );
}

/* ---------------- Breathing ---------------- */

const PATTERNS = {
  relax: { label: '4-7-8 Relax', hint: 'Slows a racing heart', steps: [['in', 4], ['hold', 7], ['out', 8]] },
  box: { label: 'Box 4-4-4-4', hint: 'Steady and focused', steps: [['in', 4], ['hold', 4], ['out', 4], ['hold', 4]] },
  even: { label: 'Even 5-5', hint: 'Gentle and easy', steps: [['in', 5], ['out', 5]] }
};

const PHASE_TEXT = { in: 'Breathe in', hold: 'Hold', out: 'Breathe out' };

function Breathing() {
  const [patternKey, setPatternKey] = useState('relax');
  const [running, setRunning] = useState(false);
  const [state, setState] = useState({ step: 0, left: PATTERNS.relax.steps[0][1], cycles: 0 });
  const steps = PATTERNS[patternKey].steps;

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setState((current) => {
        if (current.left > 1) return { ...current, left: current.left - 1 };
        const next = (current.step + 1) % steps.length;
        return { step: next, left: steps[next][1], cycles: current.cycles + (next === 0 ? 1 : 0) };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, steps]);

  // A soft tap on each phase change lets people follow with their eyes closed.
  useEffect(() => {
    if (running) navigator.vibrate?.(35);
  }, [state.step, running]);

  const start = (key = patternKey) => {
    setPatternKey(key);
    setState({ step: 0, left: PATTERNS[key].steps[0][1], cycles: 0 });
    setRunning(true);
  };

  const [phase, seconds] = steps[state.step];
  // Hold keeps whatever size the previous in/out step reached.
  const lastMove = [...steps.slice(0, state.step + 1)].reverse().find(([p]) => p !== 'hold')?.[0] ?? 'out';
  const scale = !running ? 0.72 : lastMove === 'in' ? 1 : 0.62;

  return (
    <div className="flex flex-col items-center">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Breathing pattern">
        {Object.entries(PATTERNS).map(([key, pattern]) => (
          <button
            key={key}
            type="button"
            aria-pressed={patternKey === key}
            onClick={() => (running ? start(key) : setPatternKey(key))}
            className="chip"
          >
            {pattern.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-faint">{PATTERNS[patternKey].hint}</p>

      <div className="relative my-8 flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
        <motion.div
          className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
          animate={{ scale: scale * 1.08 }}
          transition={{ duration: running ? seconds : 1.2, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute inset-6 rounded-full bg-[var(--accent)] opacity-40 blur-[2px]"
          animate={{ scale }}
          transition={{ duration: running ? seconds : 1.2, ease: 'easeInOut' }}
        />
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" fill="none" stroke="#E6D8C3" strokeWidth="1" />
          {running && (
            <motion.circle
              key={`${state.cycles}-${state.step}`}
              cx="50" cy="50" r="48" fill="none" stroke="var(--accent-ink)" strokeWidth="1.5" strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: seconds, ease: 'linear' }}
            />
          )}
        </svg>
        <div className="relative flex h-36 w-36 flex-col items-center justify-center rounded-full bg-paper-card shadow-lg" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.span
              key={running ? phase + state.step : 'ready'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="px-4 text-center text-lg font-extrabold leading-tight text-ink"
            >
              {running ? PHASE_TEXT[phase] : 'Ready?'}
            </motion.span>
          </AnimatePresence>
          {running && <span className="mt-1 font-darumadrop text-4xl text-[var(--accent-ink)]">{state.left}</span>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button type="button" onClick={() => (running ? setRunning(false) : start())} className="btn-primary px-8">
          {running ? <Pause size={18} /> : <Play size={18} />}
          {running ? 'Pause' : 'Start breathing'}
        </button>
      </div>
      <p className="mt-4 h-5 text-sm text-ink-soft">
        {state.cycles > 0 && `${state.cycles} calm ${state.cycles === 1 ? 'breath' : 'breaths'} so far`}
      </p>
    </div>
  );
}

/* ---------------- Grounding (5-4-3-2-1) ---------------- */

const SENSES = [
  { count: 5, verb: 'see', icon: Eye, prompt: 'Look around slowly. Name five things you can see, even small ones.' },
  { count: 4, verb: 'feel', icon: Hand, prompt: 'Notice four things you can touch: your sleeve, the chair, the floor under your feet.' },
  { count: 3, verb: 'hear', icon: Ear, prompt: 'Listen past the chatter. Find three separate sounds.' },
  { count: 2, verb: 'smell', icon: Flower2, prompt: 'Two things you can smell. If nothing, remember a smell you love.' },
  { count: 1, verb: 'taste', icon: Apple, prompt: 'One thing you can taste. A sip of water works too.' }
];

function Grounding() {
  const [step, setStep] = useState(0);
  const [noticed, setNoticed] = useState(0);
  const done = step >= SENSES.length;

  useEffect(() => {
    if (done || noticed < SENSES[step].count) return undefined;
    const id = setTimeout(() => {
      setStep((s) => s + 1);
      setNoticed(0);
    }, 700);
    return () => clearTimeout(id);
  }, [noticed, step, done]);

  const restart = () => {
    setStep(0);
    setNoticed(0);
  };

  return (
    <div className="mx-auto max-w-xl">
      <ol className="mb-6 flex items-center justify-center gap-2" aria-label="Progress">
        {SENSES.map((sense, index) => (
          <li
            key={sense.verb}
            className={`h-2 rounded-full transition-all duration-500 ${index < step ? 'w-8 bg-[var(--accent)]' : index === step ? 'w-12 bg-[var(--accent-ink)]' : 'w-8 bg-paper-line'}`}
          />
        ))}
      </ol>

      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="done" {...panelMotion} className="paper-card p-10 text-center">
            <Sparkles className="mx-auto text-[var(--accent-ink)]" size={40} />
            <h2 className="mt-4 font-darumadrop text-4xl text-ink">You're here.</h2>
            <p className="mt-3 text-ink-soft">Right here, right now. That's all you need to be. Notice how your shoulders feel.</p>
            <button type="button" onClick={restart} className="btn-soft mt-8">
              <RotateCcw size={18} /> Go again
            </button>
          </motion.div>
        ) : (
          <motion.div key={step} {...panelMotion} className="paper-card p-8 text-center sm:p-10">
            <GroundingStep sense={SENSES[step]} noticed={noticed} onNotice={() => setNoticed((n) => Math.min(n + 1, SENSES[step].count))} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GroundingStep({ sense, noticed, onNotice }) {
  const Icon = sense.icon;
  return (
    <>
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
        <Icon size={30} />
      </div>
      <h2 className="mt-4 font-darumadrop text-4xl text-ink sm:text-5xl">
        {sense.count} {sense.count === 1 ? 'thing' : 'things'} you can {sense.verb}
      </h2>
      <p className="mx-auto mt-3 max-w-sm text-ink-soft">{sense.prompt}</p>
      <div className="mt-8 flex justify-center gap-3">
        {Array.from({ length: sense.count }, (_, index) => (
          <motion.button
            key={index}
            type="button"
            onClick={onNotice}
            disabled={index < noticed}
            aria-label={index < noticed ? `Noticed ${index + 1}` : `Tap when you notice thing ${index + 1}`}
            whileTap={{ scale: 0.85 }}
            animate={index < noticed ? { scale: [1, 1.18, 1] } : { scale: 1 }}
            className={`h-12 w-12 rounded-full border-2 transition-colors duration-300 ${index < noticed ? 'border-[var(--accent-ink)] bg-[var(--accent)]' : 'border-paper-line bg-paper hover:border-[var(--accent)]'}`}
          />
        ))}
      </div>
      <p className="mt-4 text-sm text-ink-faint">Tap a circle each time you notice one.</p>
    </>
  );
}

/* ---------------- Sound mixer + guided sessions ---------------- */

const LAYERS = [
  { group: 'Nature', items: [
    { id: 'rain', name: 'Rain', icon: CloudRain, src: rainSrc },
    { id: 'ocean', name: 'Ocean', icon: Waves, src: oceanSrc },
    { id: 'forest', name: 'Forest', icon: Trees, src: forestSrc },
    { id: 'wind', name: 'Winter wind', icon: Snowflake, src: windSrc }
  ] },
  { group: 'Places', items: [
    { id: 'cafe', name: 'Café', icon: Coffee, src: cafeSrc },
    { id: 'city', name: 'City', icon: Building2, src: citySrc }
  ] },
  { group: 'Noise', items: [
    { id: 'white', name: 'White noise', icon: Radio, src: whiteSrc },
    { id: 'green', name: 'Green noise', icon: AudioWaveform, src: greenSrc }
  ] },
  { group: 'Melodies', items: [
    { id: 'piano', name: 'Piano', icon: Piano, src: pianoSrc },
    { id: 'guitar', name: 'Guitar', icon: Guitar, src: guitarSrc },
    { id: 'sitar', name: 'Sitar', icon: Feather, src: sitarSrc },
    { id: 'synth', name: 'Ambient', icon: Sparkles, src: synthSrc }
  ] }
];

const GUIDED = [
  { id: 'breathing', name: 'Guided breathing', icon: Wind, src: breathingSrc },
  { id: 'bodyscan', name: 'Body scan', icon: HeartPulse, src: bodyScanSrc },
  { id: 'mindful', name: 'Mindfulness', icon: Leaf, src: mindfulnessSrc },
  { id: 'sleep', name: 'Sleep', icon: Moon, src: sleepSrc }
];

const DEFAULT_VOLUME = 0.6;

// Ramp volume instead of cutting sound abruptly.
const fadeTo = (audio, target, ms = 600, onDone) => {
  const start = audio.volume;
  const startedAt = performance.now();
  const tick = (now) => {
    const t = Math.min((now - startedAt) / ms, 1);
    audio.volume = start + (target - start) * t;
    if (t < 1) requestAnimationFrame(tick);
    else onDone?.();
  };
  requestAnimationFrame(tick);
};

function Soundscapes() {
  const audios = useRef(new Map());
  const [volumes, setVolumes] = useState({}); // id -> volume, present only while playing

  useEffect(() => () => audios.current.forEach((audio) => audio.pause()), []);

  const toggleLayer = (layer) => {
    const existing = audios.current.get(layer.id);
    if (existing) {
      audios.current.delete(layer.id);
      fadeTo(existing, 0, 500, () => existing.pause());
      setVolumes((v) => {
        const next = { ...v };
        delete next[layer.id];
        return next;
      });
      return;
    }
    const audio = new Audio(layer.src);
    audio.loop = true;
    audio.volume = 0;
    audio.play().then(() => fadeTo(audio, DEFAULT_VOLUME)).catch(() => {});
    audios.current.set(layer.id, audio);
    setVolumes((v) => ({ ...v, [layer.id]: DEFAULT_VOLUME }));
  };

  const setVolume = (id, value) => {
    const audio = audios.current.get(id);
    if (audio) audio.volume = value;
    setVolumes((v) => ({ ...v, [id]: value }));
  };

  const stopAll = () => {
    audios.current.forEach((audio) => fadeTo(audio, 0, 500, () => audio.pause()));
    audios.current.clear();
    setVolumes({});
  };

  const playingCount = Object.keys(volumes).length;

  return (
    <div className="space-y-10">
      <section aria-labelledby="mixer-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="mixer-heading" className="font-darumadrop text-3xl text-ink">Mix your own calm</h2>
            <p className="text-ink-soft">Layer sounds together. Rain and piano is a good start.</p>
          </div>
          {playingCount > 0 && (
            <button type="button" onClick={stopAll} className="btn-ghost">
              <Pause size={18} /> Stop all ({playingCount})
            </button>
          )}
        </div>

        <div className="space-y-6">
          {LAYERS.map(({ group, items }) => (
            <div key={group}>
              <h3 className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-ink-faint">{group}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {items.map((layer) => (
                  <SoundTile
                    key={layer.id}
                    layer={layer}
                    volume={volumes[layer.id]}
                    onToggle={() => toggleLayer(layer)}
                    onVolume={(value) => setVolume(layer.id, value)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <GuidedSessions />
    </div>
  );
}

function SoundTile({ layer, volume, onToggle, onVolume }) {
  const Icon = layer.icon;
  const on = volume !== undefined;
  return (
    <div className={`paper-card flex flex-col gap-3 p-4 transition-all duration-300 ${on ? 'border-[var(--accent)] bg-[var(--accent-soft)] -translate-y-0.5' : 'hover:-translate-y-0.5'}`}>
      <button type="button" onClick={onToggle} aria-pressed={on} className="flex items-center gap-3 text-left">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${on ? 'bg-[var(--accent-ink)] text-[#FFFDF8]' : 'bg-paper text-[var(--accent-ink)]'}`}>
          <Icon size={22} />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-extrabold text-ink">{layer.name}</span>
          <span className="flex h-4 items-center gap-0.5 text-xs text-ink-faint">
            {on ? <EqBars /> : 'Tap to play'}
          </span>
        </span>
      </button>
      {on && (
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => onVolume(Number(e.target.value))}
          aria-label={`${layer.name} volume`}
          className="h-2 w-full cursor-pointer accent-[var(--accent-ink)]"
        />
      )}
    </div>
  );
}

function EqBars() {
  return (
    <span className="eq-bars" aria-hidden="true">
      <span /><span /><span />
    </span>
  );
}

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

function GuidedSessions() {
  const audioRef = useRef(null);
  const [current, setCurrent] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState({ time: 0, duration: 0 });

  useEffect(() => () => audioRef.current?.pause(), []);

  const select = (session) => {
    if (current?.id === session.id) {
      if (playing) audioRef.current.pause();
      else audioRef.current.play().catch(() => {});
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(session.src);
    audio.ontimeupdate = () => setProgress({ time: audio.currentTime, duration: audio.duration });
    audio.onloadedmetadata = () => setProgress({ time: 0, duration: audio.duration });
    audio.onplay = () => setPlaying(true);
    audio.onpause = () => setPlaying(false);
    audio.onended = () => setPlaying(false);
    audioRef.current = audio;
    setCurrent(session);
    setProgress({ time: 0, duration: 0 });
    audio.play().catch(() => {});
  };

  return (
    <section aria-labelledby="guided-heading">
      <h2 id="guided-heading" className="font-darumadrop text-3xl text-ink">Guided sessions</h2>
      <p className="mb-4 text-ink-soft">Put on headphones and let a voice lead the way.</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {GUIDED.map((session) => {
          const Icon = session.icon;
          const isCurrent = current?.id === session.id;
          const pct = isCurrent && progress.duration ? (progress.time / progress.duration) * 100 : 0;
          return (
            <button
              key={session.id}
              type="button"
              onClick={() => select(session)}
              className={`paper-card relative overflow-hidden p-4 text-left transition-all duration-300 hover:-translate-y-0.5 ${isCurrent ? 'border-[var(--accent)]' : ''}`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                  <Icon size={22} />
                </span>
                <span className="flex-1">
                  <span className="block font-extrabold text-ink">{session.name}</span>
                  <span className="text-xs text-ink-faint">
                    {isCurrent ? `${formatTime(progress.time)} / ${formatTime(progress.duration)}` : 'Tap to listen'}
                  </span>
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-ink)] text-[#FFFDF8]">
                  {isCurrent && playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
                </span>
              </div>
              <span className="absolute bottom-0 left-0 h-1 bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${pct}%` }} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- Escape call ---------------- */

const DELAYS = [5, 15, 30];

function EscapeCall() {
  const [caller, setCaller] = useState('Mom');
  const [delay, setDelay] = useState(15);
  const [status, setStatus] = useState('idle'); // idle | waiting | ringing | answered
  const [countdown, setCountdown] = useState(0);
  const [talkTime, setTalkTime] = useState(0);

  useEffect(() => {
    if (status !== 'waiting') return undefined;
    if (countdown <= 0) {
      setStatus('ringing');
      return undefined;
    }
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [status, countdown]);

  useEffect(() => {
    if (status !== 'ringing') return undefined;
    const buzz = () => navigator.vibrate?.([800, 400, 800]);
    buzz();
    const id = setInterval(buzz, 2400);
    return () => {
      clearInterval(id);
      navigator.vibrate?.(0);
    };
  }, [status]);

  useEffect(() => {
    if (status !== 'answered') return undefined;
    const id = setInterval(() => setTalkTime((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  const schedule = () => {
    setCountdown(delay);
    setTalkTime(0);
    setStatus('waiting');
  };

  const end = () => setStatus('idle');
  const name = caller.trim() || 'Mom';

  return (
    <>
      <div className="paper-card mx-auto max-w-lg p-8 text-center sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
          <PhoneCall size={30} />
        </div>
        <h2 className="mt-4 font-darumadrop text-4xl text-ink">The polite exit</h2>
        <p className="mt-3 text-ink-soft">
          Stuck in a conversation that's too much? Schedule a fake call, put your phone away, and it will ring so you can step out gracefully.
        </p>

        <label className="mt-6 block text-left text-sm font-extrabold text-ink-soft" htmlFor="caller-name">Who's calling?</label>
        <input
          id="caller-name"
          value={caller}
          onChange={(e) => setCaller(e.target.value)}
          maxLength={24}
          className="mt-1 w-full rounded-2xl border border-paper-line bg-paper px-4 py-3 font-bold text-ink"
        />

        <p className="mt-5 text-left text-sm font-extrabold text-ink-soft">Ring in</p>
        <div className="mt-2 flex gap-2" role="group" aria-label="Delay">
          {DELAYS.map((seconds) => (
            <button key={seconds} type="button" aria-pressed={delay === seconds} onClick={() => setDelay(seconds)} className="chip flex-1 justify-center">
              {seconds}s
            </button>
          ))}
        </div>

        {status === 'waiting' ? (
          <div className="mt-8">
            <p className="font-darumadrop text-5xl text-[var(--accent-ink)]" aria-live="polite">{countdown}</p>
            <button type="button" onClick={end} className="btn-ghost mt-2">Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={schedule} className="btn-primary mt-8 w-full">
            <Phone size={18} /> Schedule call
          </button>
        )}
      </div>

      <AnimatePresence>
        {(status === 'ringing' || status === 'answered') && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-gradient-to-b from-[#2b2018] to-[#120c08] px-6 py-20 text-white"
            role="dialog"
            aria-label={`Incoming call from ${name}`}
          >
            <div className="text-center">
              <p className="text-sm text-white/60">{status === 'answered' ? formatTime(talkTime) : 'mobile'}</p>
              <h2 className="mt-2 text-5xl font-light">{name}</h2>
              <div className="relative mx-auto mt-10 flex h-28 w-28 items-center justify-center">
                {status === 'ringing' && <span className="absolute inset-0 animate-ping rounded-full bg-white/15" />}
                <span className="flex h-28 w-28 items-center justify-center rounded-full bg-white/15 text-4xl font-semibold">
                  {name.charAt(0).toUpperCase()}
                </span>
              </div>
            </div>
            <div className="flex w-full max-w-xs justify-between">
              <button type="button" onClick={end} aria-label="Decline" className="flex h-20 w-20 items-center justify-center rounded-full bg-red-500 shadow-lg shadow-red-500/30 transition-transform active:scale-95">
                <PhoneOff size={30} />
              </button>
              {status === 'ringing' && (
                <button type="button" onClick={() => setStatus('answered')} aria-label="Accept" className="flex h-20 w-20 items-center justify-center rounded-full bg-green-500 shadow-lg shadow-green-500/30 transition-transform active:scale-95">
                  <Phone size={30} />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
