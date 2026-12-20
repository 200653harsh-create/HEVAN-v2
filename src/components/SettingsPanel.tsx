"use client";

import React, { useEffect } from "react";
import { X, Palette, PlayCircle, Trash2, RotateCcw, Orbit } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { THEMES } from "@/lib/themes";
import OrbSettings from "@/components/OrbSettings";
import { EPISODE_TIME_PREFIX, HISTORY_KEY } from "@/lib/constants";

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h3 style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--accent)", margin: "26px 0 12px" }}>
      {icon} {children}
    </h3>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "9px 0" }}>
      <div>
        <div style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0" }}>{label}</div>
        {hint && <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}

export default function SettingsPanel() {
  const { settings, update, reset, panelOpen, closePanel } = useSettings();

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePanel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen, closePanel]);

  if (!panelOpen) return null;

  function clearWatchData() {
    if (!window.confirm("Clear watch history, resume points and tracked watch time on this device?")) return;
    Object.keys(window.localStorage)
      .filter((k) => k === HISTORY_KEY || k.startsWith(EPISODE_TIME_PREFIX))
      .forEach((k) => window.localStorage.removeItem(k));
    window.location.reload();
  }

  return (
    <>
      <div className="z-settings-backdrop" onClick={closePanel} />
      <aside className="z-settings-panel glass-panel-teal" role="dialog" aria-label="Settings">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 900, margin: 0 }}>Settings</h2>
          <button onClick={closePanel} aria-label="Close settings" style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}>
            <X size={20} />
          </button>
        </div>

        <SectionTitle icon={<Palette size={14} />}>Appearance</SectionTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "8px" }}>
          {THEMES.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => update({ theme: t.id })}
                style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "12px", cursor: "pointer", textAlign: "left", background: active ? `rgba(${t.accentRgb},0.18)` : "rgba(255,255,255,0.04)", border: `1px solid ${active ? t.accent : "rgba(255,255,255,0.08)"}`, color: "#e2e8f0", fontSize: "12px", fontWeight: 700 }}
              >
                <span style={{ width: "18px", height: "18px", borderRadius: "50%", background: `linear-gradient(135deg, ${t.accent}, ${t.accentDark})`, boxShadow: `0 0 10px rgba(${t.accentRgb},0.6)`, flex: "0 0 auto" }} />
                {t.name}
              </button>
            );
          })}
        </div>
        <Row label="Glass transparency" hint="Higher = more solid panels, lower = see-through">
          <input type="range" min={0} max={100} value={settings.glass} onChange={(e) => update({ glass: Number(e.target.value) })} style={{ width: "130px" }} />
        </Row>
        <Row label="Reduce motion" hint="Turns off most animations">
          <button className={`z-switch${settings.reduceMotion ? " on" : ""}`} onClick={() => update({ reduceMotion: !settings.reduceMotion })} aria-label="Toggle reduce motion" />
        </Row>

        <SectionTitle icon={<Orbit size={14} />}>Floating bar &amp; orb</SectionTitle>
        <OrbSettings />

        <SectionTitle icon={<PlayCircle size={14} />}>Playback</SectionTitle>
        <Row label="Default audio" hint="Used when you open an episode">
          <div style={{ display: "flex", gap: "6px" }}>
            {(["sub", "dub"] as const).map((a) => (
              <button key={a} onClick={() => update({ defaultAudio: a })} style={{ ...miniBtn, background: settings.defaultAudio === a ? "var(--accent)" : "rgba(255,255,255,0.06)", color: settings.defaultAudio === a ? "#040507" : "#94a3b8" }}>
                {a === "sub" ? "Sub" : "Dub"}
              </button>
            ))}
          </div>
        </Row>

        <SectionTitle icon={<Trash2 size={14} />}>Data</SectionTitle>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button onClick={clearWatchData} style={{ ...miniBtn, color: "#f87171", borderColor: "rgba(248,113,113,0.4)" }}>Clear watch history</button>
          <button onClick={reset} style={miniBtn}><RotateCcw size={11} style={{ marginRight: 4, verticalAlign: -1 }} />Reset settings</button>
        </div>
        <p style={{ fontSize: "10px", color: "#475569", marginTop: "14px" }}>Settings and watch history are stored on this device only.</p>
      </aside>
    </>
  );
}

const miniBtn: React.CSSProperties = {
  padding: "6px 14px", borderRadius: "999px", cursor: "pointer", fontSize: "11px", fontWeight: 800,
  background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", color: "#cbd5e1",
};
