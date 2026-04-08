import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Phone, Wind, Eye, Music, Volume2, VolumeX, Play, Square, PhoneCall } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CalmZone() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('breathing');

  return (
    <div className="min-h-screen bg-[#Fdfbf7] text-stone-800 flex flex-col relative overflow-hidden transition-colors duration-700">
      {/* Background Aurora / Ambient gradient */}
      <div className="absolute inset-0 opacity-40 mix-blend-multiply pointer-events-none" style={{
        background: 'radial-gradient(circle at 50% 0%, #fbe6d4 0%, transparent 50%), radial-gradient(circle at 10% 100%, #e0e7ff 0%, transparent 50%), radial-gradient(circle at 90% 100%, #dcfce7 0%, transparent 50%)'
      }}></div>

      {/* Nav */}
      <nav className="relative z-50 flex items-center justify-between px-6 py-6 border-b border-stone-200 bg-white/50 backdrop-blur-sm">
        <button 
          onClick={() => navigate('/')}
          className="flex items-center text-stone-600 hover:text-amber-800 transition-colors px-3 py-2 rounded-full hover:bg-white/60"
        >
          <ChevronLeft size={28} className="mr-1" />
          <span className="font-medium hidden sm:block">Return Home</span>
        </button>
        <h1 className="text-3xl font-slackey tracking-wider text-amber-900 absolute left-1/2 -translate-x-1/2">Calm Zone</h1>
        <div className="w-24"></div> {/* Spacer for centering */}
      </nav>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col items-center justify-start pt-8 px-4 relative z-10">
        
        {/* Tab selection */}
        <div className="flex flex-wrap justify-center gap-3 mb-10 bg-white/40 p-2 rounded-2xl backdrop-blur-md shadow-sm border border-white/60">
          <TabButton active={activeTab === 'breathing'} onClick={() => setActiveTab('breathing')} icon={<Wind size={20} />} label="Breathe" />
          <TabButton active={activeTab === 'grounding'} onClick={() => setActiveTab('grounding')} icon={<Eye size={20} />} label="5-4-3-2-1" />
          <TabButton active={activeTab === 'escape'} onClick={() => setActiveTab('escape')} icon={<Phone size={20} />} label="Escape Call" />
          <TabButton active={activeTab === 'sounds'} onClick={() => setActiveTab('sounds')} icon={<Music size={20} />} label="Audio Escapes" />
        </div>

        {/* Dynamic Content */}
        <div className="w-full max-w-4xl flex-grow flex items-center justify-center">
          <AnimatePresence mode="wait">
            {activeTab === 'breathing' && <BreathingExercise key="breathing" />}
            {activeTab === 'grounding' && <GroundingExercise key="grounding" />}
            {activeTab === 'escape' && <FakeCall key="escape" />}
            {activeTab === 'sounds' && <Soundscapes key="sounds" />}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ----- Subcomponents -----

function TabButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
        active 
          ? 'bg-amber-600 text-white shadow-md transform scale-105' 
          : 'bg-white/60 text-stone-600 hover:bg-white hover:text-amber-700'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function BreathingExercise() {
  const [phase, setPhase] = useState('Inhale'); // Inhale, Hold, Exhale
  const [timeLeft, setTimeLeft] = useState(4);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let timer;
    if (isActive) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev > 1) return prev - 1;
          
          // Phase transition logic (4-7-8 trick)
          if (phase === 'Inhale') {
            setPhase('Hold');
            return 7;
          } else if (phase === 'Hold') {
            setPhase('Exhale');
            return 8;
          } else {
            setPhase('Inhale');
            return 4;
          }
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isActive, phase]);

  const circleVariants = {
    Inhale: { scale: 1.5, backgroundColor: '#86efac', transition: { duration: 4, ease: "easeInOut" } },
    Hold: { scale: 1.5, backgroundColor: '#fde047', transition: { duration: 7, ease: "linear" } },
    Exhale: { scale: 1, backgroundColor: '#93c5fd', transition: { duration: 8, ease: "easeInOut" } }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col items-center text-center">
      <h2 className="text-3xl font-bold mb-4 text-stone-700">4-7-8 Breathing</h2>
      <p className="text-stone-500 max-w-md mb-12">This technique rapidly calms the nervous system. Follow the circle.</p>
      
      <div className="relative w-64 h-64 flex items-center justify-center mb-12">
        <motion.div
          className="absolute w-40 h-40 rounded-full opacity-60 mix-blend-multiply"
          animate={isActive ? phase : "Exhale"}
          variants={circleVariants}
        />
        <div className="relative z-10 flex flex-col items-center justify-center bg-white/90 backdrop-blur-md rounded-full w-32 h-32 shadow-xl border border-white">
          <span className="text-2xl font-bold text-stone-700">{isActive ? phase : "Ready?"}</span>
          <span className="text-4xl font-light text-amber-600 font-mono mt-1">{isActive ? timeLeft : ""}</span>
        </div>
      </div>

      <button
        onClick={() => {
          setIsActive(!isActive);
          if (!isActive) { setPhase('Inhale'); setTimeLeft(4); }
        }}
        className="px-8 py-4 bg-stone-800 text-white rounded-full font-medium text-lg hover:bg-stone-700 hover:shadow-lg transition-all"
      >
        {isActive ? "Stop Exercise" : "Start Breathing"}
      </button>
    </motion.div>
  );
}

function GroundingExercise() {
  const steps = [
    { num: 5, action: "Things you can SEE", desc: "Look around you and notice five things you haven't noticed before.", color: "bg-blue-100/80" },
    { num: 4, action: "Things you can FEEL", desc: "Pay attention to your body. Do you feel the texture of your clothes? The floor?", color: "bg-green-100/80" },
    { num: 3, action: "Things you can HEAR", desc: "Listen closely. Focus on external sounds rather than your thoughts.", color: "bg-yellow-100/80" },
    { num: 2, action: "Things you can SMELL", desc: "Notice any scents around you. If none, imagine your favorite smell.", color: "bg-orange-100/80" },
    { num: 1, action: "Thing you can TASTE", desc: "What does the inside of your mouth taste like? Take a sip of water.", color: "bg-red-100/80" }
  ];

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full max-w-2xl px-4">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-3 text-stone-700">5-4-3-2-1 Grounding</h2>
        <p className="text-stone-500">Feeling overwhelmed? This technique brings your mind instantly back to the physical present.</p>
      </div>

      <div className="space-y-4">
        {steps.map((step, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.15 }}
            className={`flex items-start p-5 rounded-2xl ${step.color} border border-white/50 shadow-sm backdrop-blur-sm`}
          >
            <div className="flex-shrink-0 w-12 h-12 bg-white rounded-full flex items-center justify-center font-bold text-2xl text-stone-800 shadow-sm">
              {step.num}
            </div>
            <div className="ml-5">
              <h3 className="text-xl font-bold text-stone-800 mb-1">{step.action}</h3>
              <p className="text-stone-600">{step.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function FakeCall() {
  const [status, setStatus] = useState('idle'); // idle, ringing, answered
  const [timeoutId, setTimeoutId] = useState(null);

  const triggerCall = () => {
    setStatus('idle');
    const id = setTimeout(() => {
      setStatus('ringing');
      if (navigator.vibrate) navigator.vibrate([1000, 500, 1000, 500, 1000]); // Vibrate pattern
    }, 5000); // Ring after 5 seconds to let them put it in their pocket
    setTimeoutId(id);
  };

  const cancelCall = () => {
    if (timeoutId) clearTimeout(timeoutId);
    setStatus('idle');
    if (navigator.vibrate) navigator.vibrate(0);
  };

  if (status === 'ringing' || status === 'answered') {
    return (
      <motion.div initial={{ opacity: 0, y: "100%" }} animate={{ opacity: 1, y: 0 }} className="fixed inset-0 z-[100] bg-stone-900 flex flex-col items-center justify-between py-20">
        <div className="text-center text-white mt-10">
          <div className="text-slate-400 text-xl mb-4">Incoming call...</div>
          <h2 className="text-5xl font-light mb-2">Mom</h2>
          <div className="text-slate-400 text-lg">{status === 'answered' ? '00:04' : 'Mobile'}</div>
        </div>

        <div className="flex w-full justify-around px-12 mb-10">
          <button onClick={cancelCall} className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition-colors shadow-lg shadow-red-500/30">
            <Phone size={32} className="rotate-[135deg]" />
          </button>
          
          {status === 'ringing' && (
            <button onClick={() => { setStatus('answered'); if (navigator.vibrate) navigator.vibrate(0); }} className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-white p-4 hover:bg-green-600 transition-all shadow-lg shadow-green-500/30 animate-pulse">
              <Phone size={32} />
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center max-w-md">
      <div className="bg-amber-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 text-amber-600 shadow-inner">
        <PhoneCall size={48} />
      </div>
      <h2 className="text-3xl font-bold mb-4 text-stone-700">The Escape Hatch</h2>
      <p className="text-stone-500 mb-8 leading-relaxed">
        Stuck in an overwhelming conversation? Tap this button, lock your screen, and put your phone away. 
        In exactly 5 seconds, your phone will display a highly realistic incoming call screen so you have a polite excuse to step away.
      </p>
      
      <button 
        onClick={timeoutId ? cancelCall : triggerCall}
        className={`px-10 py-5 rounded-2xl w-full font-bold text-xl transition-all shadow-lg ${timeoutId ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-stone-800 text-white hover:bg-stone-700 hover:-translate-y-1'}`}
      >
        {timeoutId ? 'Cancel Timer' : 'Trigger Fake Call (5s delay)'}
      </button>
      
      {timeoutId && <p className="mt-4 text-amber-600 animate-pulse">Call scheduled in 5 seconds...</p>}
    </motion.div>
  );
}

// Keeping the original audioscapes logic wrapped in a nice clean component
function Soundscapes() {
  const [activeAudio, setActiveAudio] = useState(null);
  const audioRef = useRef(null);

  const ambientSounds = [
    { id: 'rain', name: 'Rainfall', src: 'src/Assets/calmzoneassets/rainfall_thunder.mp3', emoji: '🌧️', color: 'bg-blue-100' },
    { id: 'waves', name: 'Ocean Waves', src: 'src/Assets/calmzoneassets/ocean_waves.mp3', emoji: '🌊', color: 'bg-cyan-100' },
    { id: 'forest', name: 'Forest', src: 'src/Assets/calmzoneassets/forest_ambience.mp3', emoji: '🌲', color: 'bg-emerald-100' },
    { id: 'cafe', name: 'Cafe Hum', src: 'src/Assets/calmzoneassets/cafe_sounds.mp3', emoji: '☕', color: 'bg-amber-100' },
  ];

  const playAudio = (sound) => {
    if (activeAudio === sound.id) {
      audioRef.current.pause();
      setActiveAudio(null);
      return;
    }
    
    if (audioRef.current) audioRef.current.pause();
    
    setActiveAudio(sound.id);
    if (!audioRef.current) audioRef.current = new Audio();
    
    audioRef.current.src = sound.src;
    audioRef.current.loop = true;
    audioRef.current.volume = 0.6;
    audioRef.current.play().catch(e => console.error(e));
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full max-w-2xl text-center">
      <h2 className="text-3xl font-bold mb-3 text-stone-700">Audio Escapes</h2>
      <p className="text-stone-500 mb-10">Block out the crowded noise with continuous soothing background soundscapes.</p>
      
      <div className="grid grid-cols-2 gap-4">
        {ambientSounds.map((sound) => (
          <button
            key={sound.id}
            onClick={() => playAudio(sound)}
            className={`p-6 rounded-2xl border-2 transition-all group flex flex-col items-center justify-center gap-3 ${activeAudio === sound.id ? 'border-amber-500 shadow-md bg-white' : 'border-transparent bg-white/60 hover:bg-white hover:shadow-sm'}`}
          >
            <div className={`w-16 h-16 rounded-full ${sound.color} flex items-center justify-center text-3xl group-hover:scale-110 transition-transform`}>
              {sound.emoji}
            </div>
            <span className="font-bold text-stone-700 text-lg">{sound.name}</span>
            <div className={`mt-2 ${activeAudio === sound.id ? 'text-amber-500' : 'text-stone-400'}`}>
              {activeAudio === sound.id ? <Square size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}