// Theme definitions. Every theme is dark (the UI is built around light
// text on dark glass), but accent, background tint and glass tint change.
export type ThemeId = "cyber" | "violet" | "crimson" | "ocean" | "sakura" | "matrix";

export interface Theme {
  id: ThemeId;
  name: string;
  accent: string; // hex
  accentRgb: string; // "r,g,b"
  accentDark: string;
  accentDarkRgb: string;
  bg: string;
  glassRgb: string;
}

export const THEMES: Theme[] = [
  { id: "cyber", name: "Cyber Teal", accent: "#2dd4bf", accentRgb: "45,212,191", accentDark: "#0d9488", accentDarkRgb: "13,148,136", bg: "#040507", glassRgb: "13,20,26" },
  { id: "violet", name: "Neon Violet", accent: "#a78bfa", accentRgb: "167,139,250", accentDark: "#7c3aed", accentDarkRgb: "124,58,237", bg: "#07050f", glassRgb: "18,13,30" },
  { id: "crimson", name: "Crimson Night", accent: "#fb7185", accentRgb: "251,113,133", accentDark: "#e11d48", accentDarkRgb: "225,29,72", bg: "#0a0405", glassRgb: "28,12,16" },
  { id: "ocean", name: "Deep Ocean", accent: "#38bdf8", accentRgb: "56,189,248", accentDark: "#0284c7", accentDarkRgb: "2,132,199", bg: "#040810", glassRgb: "10,20,32" },
  { id: "sakura", name: "Sakura", accent: "#f472b6", accentRgb: "244,114,182", accentDark: "#db2777", accentDarkRgb: "219,39,119", bg: "#0d0509", glassRgb: "30,13,22" },
  { id: "matrix", name: "Matrix Green", accent: "#4ade80", accentRgb: "74,222,128", accentDark: "#16a34a", accentDarkRgb: "22,163,74", bg: "#030a05", glassRgb: "10,26,16" },
];

export const DEFAULT_THEME: ThemeId = "cyber";

export function getTheme(id: string | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

// Glass slider is 0-100; maps to a panel alpha between 0.10 and 0.60.
export function glassAlpha(level: number): number {
  const clamped = Math.min(100, Math.max(0, level));
  return +(0.1 + (clamped / 100) * 0.5).toFixed(3);
}

export function applyTheme(themeId: string, glass: number) {
  if (typeof document === "undefined") return;
  const t = getTheme(themeId);
  const root = document.documentElement;
  root.style.setProperty("--accent", t.accent);
  root.style.setProperty("--accent-rgb", t.accentRgb);
  root.style.setProperty("--accent-dark", t.accentDark);
  root.style.setProperty("--accent-dark-rgb", t.accentDarkRgb);
  root.style.setProperty("--bg", t.bg);
  root.style.setProperty("--glass-rgb", t.glassRgb);
  root.style.setProperty("--glass-alpha", String(glassAlpha(glass)));
}

export const SETTINGS_KEY = "z-anime:settings";

// Runs before first paint (inlined in <head>) so a saved theme never
// flashes the default colors on load.
export function themeInitScript(): string {
  return `(function(){try{var T=${JSON.stringify(THEMES)};var s=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")||"{}");var t=T.filter(function(x){return x.id===s.theme})[0]||T[0];var g=typeof s.glass==="number"?s.glass:40;var a=(0.1+Math.min(100,Math.max(0,g))/100*0.5).toFixed(3);var r=document.documentElement.style;r.setProperty("--accent",t.accent);r.setProperty("--accent-rgb",t.accentRgb);r.setProperty("--accent-dark",t.accentDark);r.setProperty("--accent-dark-rgb",t.accentDarkRgb);r.setProperty("--bg",t.bg);r.setProperty("--glass-rgb",t.glassRgb);r.setProperty("--glass-alpha",a);}catch(e){}})();`;
}
