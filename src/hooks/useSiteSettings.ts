"use client";

import { useEffect, useMemo, useState } from "react";
import type { Anime } from "@/types/anime";
import { allowAnime } from "@/lib/mature";

// One shared request for the public site settings (the admin's mature-content switch).
let pending: Promise<{ mature: boolean }> | null = null;

function load() {
  if (!pending) {
    pending = fetch("/api/admin/config", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => ({ mature: d.config?.matureContent === true }))
      .catch(() => ({ mature: false })); // fail closed
  }
  return pending;
}

export function resetSiteSettingsCache() {
  pending = null;
}

export function useSiteSettings() {
  const [state, setState] = useState({ mature: false, ready: false });
  useEffect(() => {
    let alive = true;
    load().then((v) => alive && setState({ mature: v.mature, ready: true }));
    return () => { alive = false; };
  }, []);
  return state;
}

/** Applies the admin's content policy to both mature and explicit titles. */
export function useAllowedAnime(list: Anime[]): Anime[] {
  const { mature } = useSiteSettings();
  return useMemo(() => list.filter((a) => allowAnime(a, mature)), [list, mature]);
}
