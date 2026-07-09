"use client";

import { useEffect, useState } from "react";

/** Real elapsed time since `startedAt`, ticking every 100ms while `active`.
 * Freezes at the last value once `active` goes false, so a finished job
 * still shows how long it actually took. */
export function useElapsedTimer(startedAt: number | undefined, active: boolean) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!startedAt || !active) return;
    const tick = () => setElapsedMs(Date.now() - startedAt);
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [startedAt, active]);

  return elapsedMs;
}

export function formatElapsed(ms: number): string {
  const totalSeconds = ms / 1000;
  return `${totalSeconds.toFixed(1)}s`;
}
