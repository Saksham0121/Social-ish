import React, { useState } from 'react';
import { ChevronLeft, RefreshCw, MessageCircle, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const initialIcebreakers = [
  "What's a movie or book you can watch or read over and over again?",
  "If you didn't have to sleep, what would you do with the extra time?",
  "What's a small thing that instantly makes your day better?",
  "What is the most interesting place you've ever visited?",
  "If you could instantly become an expert in one subject, what would it be?",
  "What's a hobby you've always wanted to pick up but haven't yet?",
  "Do you have a favorite comfort food that you could eat forever?",
  "What's the best piece of advice you've ever received?",
  "If you had to listen to one song for the rest of your life, what would it be?",
  "What is a weird or useless talent that you have?"
];

export default function IcebreakerPage() {
  const navigate = useNavigate();
  const [cards, setCards] = useState([...initialIcebreakers]);

  // Handler for swiping/removing the top card
  const handleNextCard = () => {
    setCards((prev) => prev.slice(1));
  };

  const resetCards = () => {
    // Shuffle cards for a new deck experience
    const shuffled = [...initialIcebreakers].sort(() => Math.random() - 0.5);
    setCards(shuffled);
  };

  const handleBackToWebsite = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#Fdfbf7] flex flex-col relative overflow-hidden font-sans">
      {/* Soft Background Gradients */}
      <div className="absolute inset-0 opacity-50 mix-blend-multiply pointer-events-none" style={{
        background: 'radial-gradient(circle at 80% 20%, #fbe6d4 0%, transparent 40%), radial-gradient(circle at 20% 80%, #fee2e2 0%, transparent 40%)'
      }}></div>

      {/* Navigation */}
      <nav className="relative z-50 flex items-center justify-between px-6 py-6">
        <button 
          onClick={handleBackToWebsite}
          className="flex items-center text-stone-600 hover:text-amber-800 transition-colors px-3 py-2 rounded-full hover:bg-white/60"
        >
          <ChevronLeft size={28} className="mr-1" />
          <span className="font-medium hidden sm:block">Return Home</span>
        </button>
      </nav>

      {/* Header */}
      <div className="text-center relative z-10 mt-4 mb-12 px-4">
        <h1 className="text-4xl md:text-5xl font-slackey tracking-wider text-amber-900 mb-4 flex justify-center items-center gap-3">
          <MessageCircle size={40} className="text-amber-600" />
          Icebreakers
        </h1>
        <p className="text-stone-500 max-w-lg mx-auto text-lg">
          Clueless on what to talk about? Draw a prompt from the deck below to spark a meaningful and low-pressure conversation.
        </p>
      </div>

      {/* Card Deck Area */}
      <div className="flex-grow flex items-center justify-center relative z-10 px-4 pb-20">
        <div className="relative w-full max-w-md h-[400px] flex items-center justify-center perspective-1000">
          
          <AnimatePresence mode="popLayout">
            {cards.length > 0 ? (
              cards.map((text, index) => {
                // Only render the top 3 cards for performance and visual stack effect
                if (index > 2) return null;
                
                const isTopCard = index === 0;

                return (
                  <motion.div
                    key={text}
                    layout
                    initial={{ scale: 0.8, opacity: 0, y: 50 }}
                    animate={{ 
                      scale: 1 - index * 0.05, 
                      y: index * 20,
                      opacity: 1 - index * 0.2,
                      zIndex: cards.length - index
                    }}
                    exit={{ 
                      x: 300, 
                      opacity: 0, 
                      rotate: 15,
                      transition: { duration: 0.4 }
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className={`absolute w-full h-[350px] rounded-3xl shadow-xl flex items-center justify-center p-8 border-2 border-white/60
                      ${isTopCard ? 'bg-amber-100 cursor-pointer shadow-amber-900/10' : 'bg-amber-50 cursor-default pointer-events-none'}`}
                    onClick={isTopCard ? handleNextCard : undefined}
                    whileHover={isTopCard ? { translateY: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1)" } : {}}
                    whileTap={isTopCard ? { scale: 0.98 } : {}}
                  >
                    {/* Decorative Card Elements */}
                    <div className="absolute top-4 left-4 text-amber-300 opacity-50"><Sparkles size={24} /></div>
                    <div className="absolute bottom-4 right-4 text-amber-300 opacity-50"><Sparkles size={24} /></div>
                    
                    <div className="text-center">
                      <div className="text-6xl text-amber-300/40 font-serif leading-none absolute -top-4 -left-2">"</div>
                      <p className="text-2xl md:text-3xl font-serif text-amber-900 leading-relaxed relative z-10">
                        {text}
                      </p>
                    </div>

                    {isTopCard && (
                      <div className="absolute bottom-6 left-0 w-full text-center text-amber-600/70 text-sm font-medium animate-pulse">
                        Tap anywhere to draw next
                      </div>
                    )}
                  </motion.div>
                );
              })
            ) : (
              /* Empty State (Deck Finished) */
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="absolute w-full h-[350px] bg-white/80 backdrop-blur-md rounded-3xl shadow-lg flex flex-col items-center justify-center p-8 border-2 border-white/60"
              >
                <div className="bg-amber-100 p-4 rounded-full text-amber-600 mb-6">
                  <RefreshCw size={48} />
                </div>
                <h2 className="text-2xl font-bold text-stone-700 mb-2">Deck Finished!</h2>
                <p className="text-stone-500 text-center mb-8">You've gone through all the prompts. Ready for another round?</p>
                <button 
                  onClick={resetCards}
                  className="px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-full font-bold shadow-md transition-transform hover:scale-105 active:scale-95"
                >
                  Shuffle & Restart
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}