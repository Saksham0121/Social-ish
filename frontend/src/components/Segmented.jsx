import React from 'react';
import { motion } from 'framer-motion';

// Pill tabs with a highlight that glides to the selected option.
export default function Segmented({ options, value, onChange, label, id }) {
  return (
    <div role="tablist" aria-label={label} className="mx-auto flex w-full max-w-xl flex-wrap justify-center gap-1 rounded-full border border-paper-line bg-paper-card/80 p-1.5 shadow-sm sm:flex-nowrap">
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => {
        const selected = optionValue === value;
        return (
          <button
            key={optionValue}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(optionValue)}
            className={`relative flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 sm:px-4 text-sm font-extrabold transition-colors sm:text-base ${selected ? 'text-[#FFFDF8]' : 'text-ink-soft hover:text-ink'}`}
          >
            {selected && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-full bg-[var(--accent-ink)] shadow-md"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative flex items-center gap-2 whitespace-nowrap">
              {Icon && <Icon size={18} aria-hidden="true" className="hidden sm:block" />}
              {optionLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
