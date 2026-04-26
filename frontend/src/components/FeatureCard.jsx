import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import calmZoneCard from '../Assets/Calzone_card.png';
import icebreakersCard from '../Assets/Icebreakers_card.png';
import interestsCard from '../Assets/Interests_card.png';
import gamesCard from '../Assets/Games_card.png';
import findPeopleCard from '../Assets/Findpeople_card.png';
import musicCard from '../Assets/Music_card.png';

// left/width are % of the canvas width, top is % of its height; z is the resting layer (low → high).
// Each PNG has its heading drawn at the top, so cards are placed so nothing above covers that strip.
const features = [
  { label: 'Calm Zone', image: calmZoneCard, route: '/calmzone', left: 4, top: 4, width: 36, z: 1, tilt: -3 },
  { label: 'Icebreakers', image: icebreakersCard, route: '/icebreakers', left: 37, top: 1, width: 37, z: 2, tilt: 2 },
  { label: 'Interests', image: interestsCard, route: '/interests', left: 0, top: 41, width: 30, z: 3, tilt: 3 },
  { label: 'Games', image: gamesCard, route: '/games', left: 29, top: 33, width: 27, z: 4, tilt: -2 },
  { label: 'Find My People', image: findPeopleCard, route: '/findpeople', left: 25, top: 59, width: 36, z: 5, tilt: -1.5 },
  { label: 'Music Moods', image: musicCard, route: '/mood', left: 62, top: 17, width: 33, z: 6, tilt: 2.5 }
];

const canParallax = () =>
  window.matchMedia?.('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const FeaturesGrid = ({ highlight = [], notes = {} }) => {
  const ref = useRef(null);
  const frame = useRef(0);

  // Cards drift a few pixels with the mouse; deeper (higher z) cards move more, which reads as depth.
  const onPointerMove = (e) => {
    if (!ref.current || !canParallax()) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const box = ref.current.getBoundingClientRect();
      ref.current.style.setProperty('--mx', (((clientX - box.left) / box.width) * 2 - 1).toFixed(3));
      ref.current.style.setProperty('--my', (((clientY - box.top) / box.height) * 2 - 1).toFixed(3));
    });
  };

  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current);
    ref.current?.style.setProperty('--mx', 0);
    ref.current?.style.setProperty('--my', 0);
  };

  return (
    <nav ref={ref} aria-label="Features" className="collage" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      {features.map(({ label, image, route, left, top, width, z, tilt }) => {
        const glowing = highlight.includes(route);
        return (
          <Link
            key={route}
            to={route}
            aria-label={notes[route] ? `${label}: ${notes[route]}` : label}
            className="collage-card"
            data-glow={glowing || undefined}
            style={{ '--l': `${left}%`, '--t': `${top}%`, '--w': `${width}%`, '--z': z, '--r': `${tilt}deg` }}
          >
            <img src={image} alt="" draggable="false" className="block w-full h-auto select-none" />
            {glowing && <span className="card-badge" aria-hidden="true">for you</span>}
            {notes[route] && <span className="card-note" aria-hidden="true">{notes[route]}</span>}
          </Link>
        );
      })}
    </nav>
  );
};

export default FeaturesGrid;
