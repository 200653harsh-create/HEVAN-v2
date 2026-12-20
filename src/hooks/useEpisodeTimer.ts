"use client";

import { useEffect, useRef, useState } from "react";
import { EPISODE_TIME_PREFIX } from "@/lib/constants";

type TimeMap = Record<number, number>;

function read(malId: string): TimeMap {
  try {
    const raw = window.localStorage.getItem(EPISODE_TIME_PREFIX + malId);
    return raw ? (JSON.parse(raw) as TimeMap) : {};
  } catch {
    return {};
  }
}

function write(malId: string, map: TimeMap) {
  try {
    window.localStorage.setItem(EPISODE_TIME_PREFIX + malId, JSON.stringify(map));
  } catch {
    /* storage unavailable — tracking is best-effort */
  }
}

/**
 * Tracks how long an episode's player has been open while the tab is
 * visible, and persists it per title/episode in localStorage.
 *
 * Honest limit: the video itself plays inside a cross-origin iframe, so
 * the browser gives us no access to its real playback position. This is
 * "time spent with the player open", not an exact video timestamp.
 */
export function useEpisodeTimer(malId: string | undefined, episode: number, active: boolean) {
  const [times, setTimes] = useState<TimeMap>({});
  const pending = useRef(0);

  useEffect(() => {
    if (malId) setTimes(read(malId));
  }, [malId]);

  useEffect(() => {
    if (!malId || !active) return;
    pending.current = 0;

    const flush = () => {
      if (pending.current <= 0) return;
      const map = read(malId);
      map[episode] = (map[episode] ?? 0) + pending.current;
      pending.current = 0;
      write(malId, map);
      setTimes(map);
    };

    const tick = setInterval(() => {
      if (document.visibilityState === "visible") pending.current += 1;
    }, 1000);
    const save = setInterval(flush, 5000);
    window.addEventListener("pagehide", flush);

    return () => {
      clearInterval(tick);
      clearInterval(save);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [malId, episode, active]);

  return { times, currentSeconds: times[episode] ?? 0 };
}
