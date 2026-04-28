import { useCallback, useState } from 'react';

const readNumber = (key) => {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
};

// Best score kept per device. `lowerIsBetter` is for times and move counts.
export function useBest(key, { lowerIsBetter = false } = {}) {
  const [best, setBest] = useState(() => readNumber(key));
  const submit = useCallback((value) => {
    const current = readNumber(key);
    const better = !current || (lowerIsBetter ? value < current : value > current);
    if (!better || !value) return false;
    try {
      localStorage.setItem(key, String(value));
    } catch {
      // storage blocked: best just lasts this visit
    }
    setBest(value);
    return true;
  }, [key, lowerIsBetter]);
  return [best, submit];
}

// Canvas that stays crisp on retina screens and follows its CSS size.
export function fitCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const { width, height } = canvas.getBoundingClientRect();
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  return { ctx: canvas.getContext('2d'), width, height, dpr };
}
