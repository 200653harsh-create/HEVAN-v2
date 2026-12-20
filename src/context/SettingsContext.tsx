"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_THEME, SETTINGS_KEY, ThemeId, applyTheme } from "@/lib/themes";

export interface FxSettings { sharp: number; bright: number; contrast: number; sat: number; hue: number }
export interface OrbCustomItem { id: string; label: string; href: string; image?: string }
export interface OrbCharacter { name: string; series: string; image: string }
export type OrbShape = "orb" | "cat" | "dog" | "anime" | "image";
export type OrbAnim = "energy" | "plasma" | "ripple" | "sparkle" | "calm" | "none";

export const DEFAULT_FX: FxSettings = { sharp: 0, bright: 100, contrast: 100, sat: 100, hue: 0 };
export const DEFAULT_ORB_ITEMS = ["back", "forward", "home", "catalog", "search", "settings"];

export interface Settings {
  theme: ThemeId;
  glass: number; // 0-100
  defaultAudio: "sub" | "dub";
  reduceMotion: boolean;
  fx: FxSettings;
  dockFloating: boolean; // can be dragged anywhere
  dockMode: "bar" | "orb";
  dockPos: { x: number; y: number } | null; // centre as a fraction of the viewport
  orbShape: OrbShape;
  orbAnim: OrbAnim;
  orbSize: number;
  orbSpeed: number; // 0 = ring stays still
  orbItems: string[];
  orbCustom: OrbCustomItem[];
  orbImage: string;
  orbCharacter: OrbCharacter | null;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: DEFAULT_THEME,
  glass: 40,
  defaultAudio: "sub",
  reduceMotion: false,
  fx: DEFAULT_FX,
  dockFloating: true,
  dockMode: "bar",
  dockPos: null,
  orbShape: "orb",
  orbAnim: "energy",
  orbSize: 72,
  orbSpeed: 30,
  orbItems: DEFAULT_ORB_ITEMS,
  orbCustom: [],
  orbImage: "",
  orbCharacter: null,
};

interface SettingsContextValue {
  settings: Settings;
  update: (partial: Partial<Settings>) => void;
  reset: () => void;
  panelOpen: boolean;
  openPanel: () => void;
  closePanel: () => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

function load(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const saved = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...saved, fx: { ...DEFAULT_FX, ...(saved.fx || {}) } };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    setSettings(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    applyTheme(settings.theme, settings.glass);
    document.documentElement.classList.toggle("z-reduce-motion", settings.reduceMotion);
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage full / blocked — settings still apply for this session */
    }
  }, [settings, hydrated]);

  const update = useCallback((partial: Partial<Settings>) => setSettings((s) => ({ ...s, ...partial })), []);
  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const value = useMemo(
    () => ({
      settings,
      update,
      reset,
      panelOpen,
      openPanel: () => setPanelOpen(true),
      closePanel: () => setPanelOpen(false),
    }),
    [settings, update, reset, panelOpen]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
