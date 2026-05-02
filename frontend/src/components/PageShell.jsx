import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

// One muted colour per feature: `accent` decorates, `ink` is the readable text/button colour on paper.
const ACCENTS = {
  calm: { accent: '#8FAE8B', ink: '#44603F', soft: '#E4ECDD' },
  icebreakers: { accent: '#E9A07A', ink: '#8A4A2B', soft: '#F8E3D6' },
  music: { accent: '#A797C4', ink: '#5B4C7A', soft: '#EAE4F2' },
  games: { accent: '#D8A93B', ink: '#7A5A12', soft: '#F5E8C4' },
  people: { accent: '#CF7F5B', ink: '#8A4027', soft: '#F5DFD3' },
  interests: { accent: '#D29AA3', ink: '#85414D', soft: '#F4E1E3' },
  profile: { accent: '#C9A27A', ink: '#7A5432', soft: '#F2E6D6' },
  help: { accent: '#93B4C4', ink: '#3F6274', soft: '#E1ECF1' },
  about: { accent: '#DAAA64', ink: '#7A5320', soft: '#F3E3C4' }
};

export default function PageShell({ accent = 'calm', tint, title, subtitle, icon: Icon, actions, children, width = 'max-w-5xl', back = { to: '/', label: 'Home' } }) {
  const colors = ACCENTS[accent];

  return (
    <div
      className="paper-page"
      style={{ '--accent': colors.accent, '--accent-ink': colors.ink, '--accent-soft': colors.soft, '--wash': tint || colors.soft }}
    >
      <div className="paper-wash" aria-hidden="true">
        <span />
        <span />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-5 sm:px-8 sm:pt-7">
        <Link to={back.to} className="back-pill">
          <ChevronLeft size={20} />
          <span>{back.label}</span>
        </Link>
        <div className="flex items-center gap-2">{actions}</div>
      </header>

      <div className="relative z-10 mx-auto mt-4 max-w-2xl px-6 text-center sm:mt-2">
        <h1 className="flex items-center justify-center gap-3 font-darumadrop text-4xl text-ink sm:text-6xl">
          {Icon && <Icon className="shrink-0 text-[var(--accent-ink)]" size={36} strokeWidth={2.2} aria-hidden="true" />}
          {title}
        </h1>
        {subtitle && <p className="mt-3 text-base text-ink-soft sm:text-lg">{subtitle}</p>}
      </div>

      <main className={`relative z-10 mx-auto w-full ${width} px-4 pb-16 pt-8 sm:px-8 sm:pt-10`}>
        {children}
      </main>
    </div>
  );
}
