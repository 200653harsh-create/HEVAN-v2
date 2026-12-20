"use client";

import React, { useState } from "react";
import { Plus, Shuffle, Trash2 } from "lucide-react";
import OrbAvatar from "@/components/Orb";
import { OrbAnim, OrbShape, useSettings } from "@/context/SettingsContext";
import { BUILTIN_ITEMS, fetchRandomAnimeGirl } from "@/lib/orb";

const SHAPES: { id: OrbShape; label: string }[] = [
  { id: "orb", label: "Energy orb" },
  { id: "cat", label: "Cat" },
  { id: "dog", label: "Dog" },
  { id: "anime", label: "Anime girl" },
  { id: "image", label: "Own image" },
];
const ANIMS: { id: OrbAnim; label: string }[] = [
  { id: "energy", label: "Energy" },
  { id: "plasma", label: "Plasma" },
  { id: "ripple", label: "Ripple" },
  { id: "sparkle", label: "Sparkle" },
  { id: "calm", label: "Calm" },
  { id: "none", label: "None" },
];

const chip = (active: boolean): React.CSSProperties => ({
  padding: "6px 13px", borderRadius: "999px", fontSize: "11px", fontWeight: 800, cursor: "pointer",
  background: active ? "var(--accent-dark)" : "rgba(255,255,255,0.05)", color: active ? "#fff" : "#94a3b8",
  border: `1px solid ${active ? "var(--accent)" : "rgba(255,255,255,0.1)"}`,
});
const input: React.CSSProperties = { width: "100%", background: "rgba(4,5,7,0.6)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", padding: "8px 10px", color: "#fff", fontSize: "12px" };

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "8px 0" }}>
      <div>
        <div style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0" }}>{label}</div>
        {hint && <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>{hint}</div>}
      </div>
      {children}
    </div>
  );
}

export default function OrbSettings() {
  const { settings, update } = useSettings();
  const [shuffling, setShuffling] = useState(false);
  const [shuffleError, setShuffleError] = useState(false);
  const [label, setLabel] = useState("");
  const [href, setHref] = useState("");
  const [img, setImg] = useState("");

  async function shuffle() {
    setShuffling(true);
    setShuffleError(false);
    try {
      update({ orbCharacter: await fetchRandomAnimeGirl(), orbShape: "anime" });
    } catch {
      setShuffleError(true);
    } finally {
      setShuffling(false);
    }
  }

  const enabled = new Set(settings.orbItems);
  const toggleItem = (id: string) => {
    const next = new Set(enabled);
    if (next.has(id)) next.delete(id); else next.add(id);
    update({ orbItems: BUILTIN_ITEMS.filter((b) => next.has(b.id)).map((b) => b.id) });
  };

  function addCustom() {
    if (!label.trim() || !href.trim()) return;
    update({ orbCustom: [...settings.orbCustom, { id: `c${Date.now()}`, label: label.trim(), href: href.trim(), image: img.trim() || undefined }] });
    setLabel(""); setHref(""); setImg("");
  }

  const previewImage = settings.orbShape === "anime" ? settings.orbCharacter?.image : settings.orbShape === "image" ? settings.orbImage : undefined;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "center", padding: "22px 0 18px" }}>
        <OrbAvatar size={Math.min(96, settings.orbSize)} shape={settings.orbShape} anim={settings.orbAnim} imageUrl={previewImage} />
      </div>

      <Row label="Floating (drag anywhere)" hint="Drag the bar or orb to any spot on screen">
        <button className={`z-switch${settings.dockFloating ? " on" : ""}`} onClick={() => update({ dockFloating: !settings.dockFloating })} aria-label="Toggle floating" />
      </Row>
      <Row label="Show as orb" hint="Collapse the bar into an energy orb; click it to open the orbit menu">
        <button className={`z-switch${settings.dockMode === "orb" ? " on" : ""}`} onClick={() => update({ dockMode: settings.dockMode === "orb" ? "bar" : "orb" })} aria-label="Toggle orb mode" />
      </Row>
      <Row label="Position" hint="Put it back to the default spot">
        <button style={chip(false)} onClick={() => update({ dockPos: null })}>Reset position</button>
      </Row>

      <div style={subTitle}>Shape</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {SHAPES.map((s) => <button key={s.id} style={chip(settings.orbShape === s.id)} onClick={() => update({ orbShape: s.id })}>{s.label}</button>)}
      </div>
      {settings.orbShape === "anime" && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", marginTop: "10px" }}>
          <div style={{ fontSize: "11px", color: "#94a3b8", minWidth: 0 }}>
            {settings.orbCharacter ? <><b style={{ color: "#e2e8f0" }}>{settings.orbCharacter.name}</b><br />{settings.orbCharacter.series}</> : "No character picked yet"}
            {shuffleError && <div style={{ color: "#f87171" }}>Couldn&apos;t reach AniList — try again.</div>}
          </div>
          <button style={{ ...chip(false), display: "flex", alignItems: "center", gap: "6px", flex: "0 0 auto" }} onClick={shuffle} disabled={shuffling}><Shuffle size={12} /> {shuffling ? "Picking…" : "Random girl"}</button>
        </div>
      )}
      {settings.orbShape === "image" && (
        <input style={{ ...input, marginTop: "10px" }} placeholder="Image URL (https://…)" value={settings.orbImage} onChange={(e) => update({ orbImage: e.target.value })} />
      )}

      <div style={subTitle}>Animation</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {ANIMS.map((a) => <button key={a.id} style={chip(settings.orbAnim === a.id)} onClick={() => update({ orbAnim: a.id })}>{a.label}</button>)}
      </div>

      <Row label="Orb size">
        <input type="range" min={48} max={120} value={settings.orbSize} onChange={(e) => update({ orbSize: Number(e.target.value) })} style={{ width: "130px" }} />
      </Row>
      <Row label="Orbit speed" hint="0 keeps the buttons still">
        <input type="range" min={0} max={100} value={settings.orbSpeed} onChange={(e) => update({ orbSpeed: Number(e.target.value) })} style={{ width: "130px" }} />
      </Row>

      <div style={subTitle}>Buttons on the bar / orbit</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {BUILTIN_ITEMS.map((b) => <button key={b.id} style={chip(enabled.has(b.id))} onClick={() => toggleItem(b.id)}>{b.label}</button>)}
      </div>

      <div style={subTitle}>Your own buttons</div>
      {settings.orbCustom.map((c) => (
        <div key={c.id} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "5px 0", fontSize: "12px", color: "#cbd5e1" }}>
          {c.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.image} alt="" style={{ width: 22, height: 22, borderRadius: "50%", objectFit: "cover" }} referrerPolicy="no-referrer" />}
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.label} <span style={{ color: "#64748b" }}>→ {c.href}</span></span>
          <button onClick={() => update({ orbCustom: settings.orbCustom.filter((x) => x.id !== c.id) })} aria-label={`Remove ${c.label}`} style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer" }}><Trash2 size={14} /></button>
        </div>
      ))}
      <div style={{ display: "grid", gap: "6px", marginTop: "8px" }}>
        <input style={input} placeholder="Label (e.g. My site)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <input style={input} placeholder="Link — /catalog or https://…" value={href} onChange={(e) => setHref(e.target.value)} />
        <input style={input} placeholder="Image URL (optional)" value={img} onChange={(e) => setImg(e.target.value)} />
        <button onClick={addCustom} disabled={!label.trim() || !href.trim()} style={{ ...chip(true), display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}><Plus size={13} /> Add button</button>
      </div>
    </div>
  );
}

const subTitle: React.CSSProperties = { fontSize: "10px", fontWeight: 900, letterSpacing: "0.1em", textTransform: "uppercase", color: "#64748b", margin: "18px 0 8px" };
