"use client";

import React, { useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { DEFAULT_FX, FxSettings, useSettings } from "@/context/SettingsContext";

/** CSS `filter` value for the player, or "none" when everything is default. */
export function filterCss(fx: FxSettings): string {
  const parts: string[] = [];
  if (fx.sharp > 0) parts.push("url(#z-sharpen)");
  if (fx.bright !== 100) parts.push(`brightness(${fx.bright / 100})`);
  if (fx.contrast !== 100) parts.push(`contrast(${fx.contrast / 100})`);
  if (fx.sat !== 100) parts.push(`saturate(${fx.sat / 100})`);
  if (fx.hue !== 0) parts.push(`hue-rotate(${fx.hue}deg)`);
  return parts.length ? parts.join(" ") : "none";
}

/** Hidden SVG holding the unsharp-mask convolution used for "Sharpness". */
export function SharpenDefs({ amount }: { amount: number }) {
  const a = (Math.max(0, Math.min(100, amount)) / 100) * 0.9;
  const kernel = `0 ${-a} 0 ${-a} ${1 + 4 * a} ${-a} 0 ${-a} 0`;
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden focusable="false">
      <filter id="z-sharpen" colorInterpolationFilters="sRGB">
        <feConvolveMatrix order="3" kernelMatrix={kernel} divisor="1" bias="0" edgeMode="duplicate" preserveAlpha="true" />
      </filter>
    </svg>
  );
}

const PRESETS: { name: string; fx: FxSettings }[] = [
  { name: "Default", fx: DEFAULT_FX },
  { name: "Crisp", fx: { sharp: 45, bright: 100, contrast: 108, sat: 105, hue: 0 } },
  { name: "Vivid", fx: { sharp: 25, bright: 104, contrast: 112, sat: 140, hue: 0 } },
  { name: "Cinema", fx: { sharp: 20, bright: 96, contrast: 120, sat: 90, hue: -6 } },
  { name: "Anime pop", fx: { sharp: 35, bright: 106, contrast: 110, sat: 160, hue: 4 } },
  { name: "Soft", fx: { sharp: 0, bright: 106, contrast: 92, sat: 95, hue: 0 } },
  { name: "Night", fx: { sharp: 15, bright: 82, contrast: 105, sat: 90, hue: 0 } },
];

export default function PlayerFilters() {
  const { settings, update } = useSettings();
  const [open, setOpen] = useState(false);
  const fx = settings.fx;
  const set = (partial: Partial<FxSettings>) => update({ fx: { ...fx, ...partial } });
  const changed = filterCss(fx) !== "none";

  const slider = (label: string, key: keyof FxSettings, min: number, max: number, unit = "") => (
    <label style={{ display: "grid", gridTemplateColumns: "86px 1fr 44px", alignItems: "center", gap: "10px", fontSize: "11px", color: "#94a3b8" }}>
      {label}
      <input type="range" min={min} max={max} value={fx[key]} onChange={(e) => set({ [key]: Number(e.target.value) } as Partial<FxSettings>)} />
      <span style={{ textAlign: "right", color: "var(--accent)", fontWeight: 800 }}>{fx[key]}{unit}</span>
    </label>
  );

  return (
    <div className="glass-panel" style={{ borderRadius: "14px", padding: "10px 14px", marginBottom: "14px" }}>
      <button onClick={() => setOpen((o) => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", background: "none", border: "none", color: "#e2e8f0", cursor: "pointer", fontSize: "12px", fontWeight: 800 }}>
        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><SlidersHorizontal size={14} color="var(--accent)" /> Sharpness &amp; filters {changed && <span style={{ fontSize: "9px", color: "var(--accent)", border: "1px solid var(--accent)", borderRadius: "999px", padding: "1px 7px" }}>ON</span>}</span>
        <span style={{ color: "#64748b" }}>{open ? "Hide" : "Adjust"}</span>
      </button>
      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {PRESETS.map((p) => (
              <button key={p.name} onClick={() => update({ fx: p.fx })} style={{ padding: "5px 12px", borderRadius: "999px", fontSize: "11px", fontWeight: 800, cursor: "pointer", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", color: "#cbd5e1" }}>{p.name}</button>
            ))}
            <button onClick={() => update({ fx: DEFAULT_FX })} style={{ padding: "5px 12px", borderRadius: "999px", fontSize: "11px", fontWeight: 800, cursor: "pointer", background: "none", border: "1px solid rgba(248,113,113,0.4)", color: "#f87171", display: "flex", alignItems: "center", gap: "4px" }}><RotateCcw size={11} /> Reset</button>
          </div>
          {slider("Sharpness", "sharp", 0, 100)}
          {slider("Brightness", "bright", 50, 150, "%")}
          {slider("Contrast", "contrast", 50, 150, "%")}
          {slider("Saturation", "sat", 0, 200, "%")}
          {slider("Hue shift", "hue", -40, 40, "°")}
          <p style={{ margin: 0, fontSize: "10px", color: "#475569" }}>
            Applied on top of the player by your browser, so it works with every server and is remembered. Sharpness uses a real convolution filter and can cost frame rate on slower devices. A host&apos;s own full-screen mode may bypass these filters.
          </p>
        </div>
      )}
    </div>
  );
}
