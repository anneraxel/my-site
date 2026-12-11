"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const mq = window.matchMedia(motionQuery);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

/**
 * Index of the slide to show. Moves on every few seconds unless paused,
 * and never moves on its own for visitors who turned off animations.
 */
export function useAutoRotate(count: number, seconds: number) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => true);

  useEffect(() => {
    if (count < 2 || paused || reducedMotion || seconds === 0) return;
    const timer = setInterval(() => setCurrent((i) => (i + 1) % count), seconds * 1000);
    return () => clearInterval(timer);
  }, [count, paused, reducedMotion, seconds]);

  return {
    current: count > 0 ? current % count : 0,
    go: (i: number) => setCurrent(((i % count) + count) % count),
    pauseHandlers: {
      onMouseEnter: () => setPaused(true),
      onMouseLeave: () => setPaused(false),
      onFocus: () => setPaused(true),
      onBlur: () => setPaused(false),
    },
  };
}
