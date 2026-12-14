"use client";

import { useEffect, useState } from "react";

/**
 * Index of the slide to show. Moves on every few seconds by itself.
 * Clicking a dot or arrow jumps to that slide and restarts the timer.
 * Visitors can stop it with the pause button (needed for anything that
 * moves on its own). For visitors who turned off animations, slides still
 * change but without the fade (handled with motion-reduce: classes).
 */
export function useAutoRotate(count: number, seconds: number) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const rotates = count > 1 && seconds > 0;

  useEffect(() => {
    if (!rotates || paused) return;
    // A fresh timer after every change, so a click gives the full time before the next picture.
    const timer = setTimeout(() => setCurrent((i) => (i + 1) % count), seconds * 1000);
    return () => clearTimeout(timer);
  }, [current, count, paused, rotates, seconds]);

  return {
    current: count > 0 ? current % count : 0,
    go: (i: number) => setCurrent(((i % count) + count) % count),
    rotates,
    paused,
    togglePause: () => setPaused((p) => !p),
  };
}
