import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Music, Heart, Share2, Play, Pause, Disc, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Sample mood cards data
const moodCards = [
  { id: 1, title: "CALM & COZY", image: "src/Assets/calmCozy.jpeg", playlistUrl: "https://www.youtube.com/watch?v=jO2viLEW-1A&list=RDQM6kxYRcZhHgs", color: "#d97706" }, // amber-600
  { id: 2, title: "SOFT & GENTLE", image: "src/Assets/softGentle.jpeg", playlistUrl: "https://youtube.com/playlist?list=PLn7MDcB_f91fNExr4gSl4SiRmE90dy5QF", color: "#f472b6" }, // pink-400
  { id: 3, title: "SWEET & NOSTALGIC", image: "src/Assets/sweetNostalgic.jpeg", playlistUrl: "https://youtu.be/LqgxOmbkvAA", color: "#8b5cf6" }, // violet-500
  { id: 4, title: "UPBEAT & FUN", image: "src/Assets/upbat_and_fun.jpeg", playlistUrl: "https://youtube.com/playlist?list=PLgzTt0k8mXzF2fleyxQ17JxeccHFC8Gxp", color: "#eab308" }, // yellow-500
  { id: 5, title: "DREAMY & CALM", image: "src/Assets/dreamy_and_calm.jpeg", playlistUrl: "https://youtube.com/playlist?list=PLHixPvcKjkxBmPF7Ty6vk0qJdKaY2Z7XH", color: "#38bdf8" }, // sky-400
  { id: 6, title: "RELAXED & FOCUS", image: "src/Assets/relaxedFocus.jpeg", playlistUrl: "https://youtu.be/xgc1SlB9gk4", color: "#22c55e" }, // green-500
  { id: 7, title: "AMBIENT & CHILL", image: "src/Assets/ambient_and_chill.jpeg", playlistUrl: "https://youtu.be/FPEJZ2NN8wE", color: "#64748b" }, // slate-500
];

export default function MoodCarousel() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(3);
  const [isPlaying, setIsPlaying] = useState(false);
  const [favorites, setFavorites] = useState(new Set());
  const [toastMessage, setToastMessage] = useState("");

  const activeCard = moodCards[activeIndex];

  const handleNext = () => setActiveIndex((prev) => (prev + 1) % moodCards.length);
  const handlePrev = () => setActiveIndex((prev) => (prev === 0 ? moodCards.length - 1 : prev - 1));

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
    if (!isPlaying) {
      window.open(activeCard.playlistUrl, '_blank');
    }
  };

  const toggleFavorite = (e, id) => {
    e.stopPropagation();
    const newFavs = new Set(favorites);
    if (newFavs.has(id)) newFavs.delete(id);
    else newFavs.add(id);
    setFavorites(newFavs);
    showToast(newFavs.has(id) ? "Added to favorites!" : "Removed from favorites");
  };

  const handleShare = (e, title, url) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`Check out this ${title} playlist on Social-ish: ${url}`).then(() => {
      showToast("Link copied to clipboard!");
    });
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 2500);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === ' ') { e.preventDefault(); togglePlay(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, isPlaying]);

  return (
    <div
      className="min-h-screen flex flex-col relative overflow-hidden transition-colors duration-1000 ease-in-out"
      style={{ backgroundColor: activeCard.color, opacity: 0.95 }}
    >
      <div className="absolute inset-0 bg-[#Fdfbf7] opacity-90 z-0 pointer-events-none"></div>

      {/* Background gradients that react to the active card color */}
      <motion.div
        className="absolute inset-0 z-0 opacity-20 pointer-events-none mix-blend-multiply"
        animate={{ backgroundColor: activeCard.color }}
        transition={{ duration: 1.5 }}
        style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, currentColor 0%, transparent 60%)', color: 'black' }}
      />
      <div className="absolute inset-0 z-0 opacity-30 bg-[#Fdfbf7] pointer-events-none"></div>

      {/* Navigation */}
      <nav className="relative z-50 flex items-center justify-between px-6 py-6">
        <button
          onClick={() => navigate('/')}
          className="flex items-center text-stone-600 hover:text-amber-800 transition-colors px-3 py-2 rounded-full hover:bg-white/60"
        >
          <ChevronLeft size={28} className="mr-1" />
          <span className="font-medium hidden sm:block">Return Home</span>
        </button>
      </nav>

      {/* Header */}
      <div className="text-center relative z-20 mt-4 mb-4 px-4">
        <h1 className="text-5xl md:text-6xl font-slackey tracking-widest text-[#3A220E] mb-2 flex justify-center items-center gap-3 drop-shadow-sm">
          <Music size={42} className="text-amber-700" />
          Music Moods
        </h1>
        <p className="text-stone-600 text-lg font-medium">Swipe to match the frequency of your mind.</p>
      </div>

      {/* Carousel Container */}
      <div className="flex-grow flex items-center justify-center relative z-10 perspective-[1200px] overflow-hidden pb-10">

        {/* Buttons */}
        <button onClick={handlePrev} className="absolute left-4 md:left-20 z-50 p-4 rounded-full bg-white/70 backdrop-blur-md shadow-lg text-amber-900 hover:scale-110 transition-transform">
          <ChevronLeft size={32} />
        </button>
        <button onClick={handleNext} className="absolute right-4 md:right-20 z-50 p-4 rounded-full bg-white/70 backdrop-blur-md shadow-lg text-amber-900 hover:scale-110 transition-transform">
          <ChevronRight size={32} />
        </button>

        {/* The Cards */}
        <div className="relative w-full max-w-6xl h-[450px] flex items-center justify-center">
          <AnimatePresence>
            {moodCards.filter((card, idx) => {
              const diff = (idx - activeIndex + moodCards.length) % moodCards.length;
              const distance = diff > moodCards.length / 2 ? diff - moodCards.length : diff;
              return Math.abs(distance) <= 2;
            }).map((card) => {
              const idx = moodCards.findIndex(c => c.id === card.id);
              const diff = (idx - activeIndex + moodCards.length) % moodCards.length;
              const distance = diff > moodCards.length / 2 ? diff - moodCards.length : diff;
              const isCenter = distance === 0;

              return (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, scale: 0.5, x: distance * 220 }}
                  animate={{
                    x: distance * 220,
                    scale: isCenter ? 1 : 0.8,
                    opacity: 1 - (Math.abs(distance) * 0.35)
                  }}
                  exit={{ opacity: 0, scale: 0.5, x: distance * 220 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  onClick={() => isCenter ? togglePlay() : setActiveIndex(idx)}
                  className={`absolute rounded-3xl overflow-hidden shadow-2xl flex flex-col cursor-pointer bg-white group border-4 ${isCenter ? 'border-amber-200 shadow-amber-900/20' : 'border-transparent shadow-black/10'}`}
                  style={{ width: '300px', height: '400px', zIndex: 10 - Math.abs(distance) }}
                >

                  {/* Vinyl Record that slides up when playing */}
                  {isCenter && (
                    <motion.div
                      className="absolute left-1/2 -top-24 w-48 h-48 rounded-full bg-stone-900 shadow-2xl flex items-center justify-center -translate-x-1/2"
                      initial={{ y: 50, opacity: 0 }}
                      animate={{
                        y: isPlaying ? -40 : 50,
                        opacity: isPlaying ? 1 : 0,
                        rotate: isPlaying ? 360 : 0
                      }}
                      transition={{
                        rotate: { repeat: Infinity, duration: 4, ease: "linear" },
                        y: { type: "spring", stiffness: 100, damping: 20 }
                      }}
                      style={{ zIndex: 0 }} // sits behind the actual album art until drawn upwards
                    >
                      <div className="w-16 h-16 rounded-full border-4 border-stone-800 flex items-center justify-center" style={{ backgroundColor: card.color }}>
                        <div className="w-4 h-4 rounded-full bg-[#fdfbf7]"></div>
                      </div>
                      {/* Vinyl grooves */}
                      <div className="absolute inset-2 rounded-full border border-stone-800/50"></div>
                      <div className="absolute inset-6 rounded-full border border-stone-800/50"></div>
                      <div className="absolute inset-10 rounded-full border border-stone-800/80"></div>
                    </motion.div>
                  )}

                  {/* Album Cover */}
                  <div className="w-full h-3/4 relative z-10 bg-stone-200">
                    <img src={card.image} alt={card.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />

                    {/* Dark gradient overlay on the cover */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-80" />

                    {/* Center Icon (Play/Pause) for active card */}
                    {isCenter && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <motion.div
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/40 shadow-xl"
                        >
                          {isPlaying ? <Music size={28} className="animate-pulse" /> : <Play size={32} className="ml-1" />}
                        </motion.div>
                      </div>
                    )}

                    {/* Quick Action Buttons (Top Right) */}
                    <div className="absolute top-4 right-4 flex flex-col gap-3">
                      <button
                        onClick={(e) => toggleFavorite(e, card.id)}
                        className="p-2.5 rounded-full bg-white/20 backdrop-blur-md hover:bg-white/40 transition-colors shadow-sm"
                      >
                        <Heart size={20} className={favorites.has(card.id) ? "fill-white stroke-white" : "stroke-white"} />
                      </button>
                      <button
                        onClick={(e) => handleShare(e, card.title, card.playlistUrl)}
                        className="p-2.5 rounded-full bg-white/20 backdrop-blur-md hover:bg-white/40 transition-colors shadow-sm"
                      >
                        <Share2 size={20} className="stroke-white" />
                      </button>
                    </div>
                  </div>

                  {/* Info Banner */}
                  <div className="w-full h-1/4 flex flex-col items-center justify-center bg-[#Fdfbf7] relative z-10 border-t-2" style={{ borderTopColor: card.color }}>
                    <h3 className="text-xl font-bold text-stone-800 tracking-wide text-center px-2 z-10">{card.title}</h3>
                    <div className="flex items-center text-stone-500 text-sm mt-1 z-10">
                      <Disc size={14} className="mr-1" /> Custom Playlist
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Progress/Dot Indicator */}
      <div className="flex justify-center mb-10 space-x-3 z-10">
        {moodCards.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setActiveIndex(idx)}
            className={`transition-all duration-300 rounded-full ${idx === activeIndex ? 'w-10 h-3 bg-amber-700 shadow-md' : 'w-3 h-3 bg-stone-300 hover:bg-stone-400'
              }`}
          />
        ))}
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 px-6 py-3 bg-stone-800 text-white rounded-full shadow-2xl shadow-stone-800/30 flex items-center gap-2 z-[100]"
          >
            <Sparkles size={18} className="text-amber-400" />
            <span className="font-medium">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}