import React from 'react';
import Navbar from '../components/Navbar';
import FeaturesGrid from '../components/FeatureCard';
import Chatbot from '../components/Chatbot';
import homepageBg from '../Assets/homepage_bg.png';

const HomePage = () => {
  return (
    <div
      className="min-h-screen flex flex-col bg-[#E2D6C3] bg-cover bg-center overflow-x-hidden"
      style={{ backgroundImage: `url(${homepageBg})` }}
    >
      <Navbar />
      <main className="flex-1 flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-4 px-6 sm:px-10 lg:px-12 pb-6">
        <div className="lg:w-2/5 pt-6 lg:pt-0">
          <h1 className="font-darumadrop text-5xl sm:text-6xl xl:text-7xl font-bold mb-4 lg:mb-6 text-[#3A220E] leading-tight">
            Just The Right Amount of Social.
          </h1>
          <p className="text-lg sm:text-xl text-[#3A220E]/80">
            Connect, play, and explore in a comfortable, engaging way.
          </p>
        </div>
        <div className="lg:w-3/5">
          <FeaturesGrid />
        </div>
      </main>
      <Chatbot />
    </div>
  );
};

export default HomePage;
