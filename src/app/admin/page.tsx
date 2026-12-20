"use client";

import React, { useEffect, useRef, useState } from "react";
import Navbar from "@/components/Navbar";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Eye,
  HardDrive,
  KeyRound,
  Link2,
  Lock,
  RotateCw,
  Save,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Activity, EyeOff, Loader2, LogOut, Palette, Server, ShieldCheck, Sparkles, XCircle } from "lucide-react";
import { Plus, Pencil, X, ExternalLink } from "lucide-react";
import AdminGirl, { GirlGreeter, girlSay } from "@/components/AdminGirl";
import { ALL_SERVER_NAMES, ANILIST_STREAM_PROVIDERS, MAL_STREAM_PROVIDERS } from "@/lib/constants";
import { fetchRandomAnimeGirl } from "@/lib/orb";
import type { AdminGirlCharacter, AdminGirlConfig, CustomServer } from "@/types/siteConfig";
import { SAMPLE_ID, buildCustomUrl, validateCustomServer } from "@/lib/customServers";
import { resetSiteSettingsCache } from "@/hooks/useSiteSettings";
import ExternalVideoFrame from "@/components/ExternalVideoFrame";
import { isDirectVideoUrl } from "@/lib/videoUrl";
import {
  CropRect,
  DEFAULT_CROP,
  HeroVideo,
  VideoSourceType,
} from "@/types/siteConfig";
import {
  deleteLocalVideo,
  getLocalVideoObjectUrl,
  loadLocalVideoHistory,
  localVideoToHero,
  saveLocalVideo,
  StoredLocalVideoMeta,
} from "@/lib/localVideoStore";

const DEFAULT_HERO: HeroVideo = {
  url: "/hero-loop.mp4",
  sourceType: "blob",
  trimStart: 0,
  trimEnd: 0,
  muted: true,
  rotate: 0,
  crop: DEFAULT_CROP,
};

const buttonBase: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "6px",
  padding: "9px 14px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 800,
};

function modeButtonStyle(active: boolean): React.CSSProperties {
  return {
    ...buttonBase,
    background: active ? "rgba(var(--accent-rgb),0.16)" : "rgba(255,255,255,0.05)",
    border: `1px solid ${active ? "rgba(var(--accent-rgb),0.45)" : "rgba(255,255,255,0.12)"}`,
    color: active ? "var(--accent)" : "#94a3b8",
  };
}

function fieldStyle(): React.CSSProperties {
  return {
    background: "rgba(4,5,7,0.6)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "8px",
    padding: "10px 12px",
    color: "#fff",
    fontSize: "13px",
  };
}

type TabId = "appearance" | "servers" | "content" | "security" | "assistant" | "storage";

interface StorageInfo {
  blob: boolean;
  tokenLooksValid: boolean;
  hint?: string;
  kv: boolean;
}

const glass: React.CSSProperties = { borderRadius: "18px", padding: "20px 22px" };

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [girl, setGirl] = useState<AdminGirlCharacter | null>(null);

  useEffect(() => {
    fetch("/api/gate/status")
      .then((r) => r.json())
      .then((d) => setGirl(d.girl || null))
      .catch(() => undefined);
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) setAuthed(true);
      else setError(d.error || "Incorrect admin code.");
    } catch {
      setError("Couldn't reach the server — check your connection.");
    } finally {
      setLoading(false);
    }
  }

  if (authed) {
    return <AdminShell code={code} onCodeChange={setCode} onLogout={() => { setAuthed(false); setCode(""); }} />;
  }

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
        <form onSubmit={login} className="glass-panel-teal" style={{ width: "100%", maxWidth: "380px", borderRadius: "22px", padding: "30px 28px", display: "flex", flexDirection: "column", gap: "16px", alignItems: "center", textAlign: "center" }}>
          {girl ? (
            <GirlGreeter character={girl} line={error ? "Eh? That's not it… try again!" : "Admin password, please~"} />
          ) : (
            <Lock size={28} color="var(--accent)" />
          )}
          <div>
            <h1 style={{ fontSize: "18px", fontWeight: 900, margin: 0 }}>Admin access</h1>
            <p style={{ fontSize: "12px", color: "#94a3b8", margin: "6px 0 0" }}>Enter the admin code to open the control room.</p>
          </div>
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Admin code" autoFocus autoComplete="current-password" style={{ ...fieldStyle(), textAlign: "center", letterSpacing: "0.2em" }} />
          {error && <p style={{ color: "#fbbf24", fontSize: "12px", margin: 0 }}>{error}</p>}
          <button type="submit" disabled={loading || !code} style={{ ...buttonBase, width: "100%", justifyContent: "center", padding: "12px", borderRadius: "999px", background: "var(--accent-dark)", color: "#fff", fontWeight: 800 }}>
            {loading ? <Loader2 size={15} className="skeleton-pulse" /> : null} Enter
          </button>
        </form>
      </main>
    </div>
  );
}

function StatusChip({ ok, label }: { ok: boolean | undefined; label: string }) {
  const color = ok ? "var(--accent)" : "#fbbf24";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "5px 12px", borderRadius: "999px", fontSize: "11px", fontWeight: 800, color, border: `1px solid ${color}`, background: "rgba(255,255,255,0.04)" }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: color, boxShadow: `0 0 8px ${color}` }} /> {label} {ok ? "ready" : "check"}
    </span>
  );
}

function AdminShell({ code, onCodeChange, onLogout }: { code: string; onCodeChange: (c: string) => void; onLogout: () => void }) {
  const [tab, setTab] = useState<TabId>("appearance");
  const [girl, setGirl] = useState<AdminGirlConfig>({ enabled: true, character: null });
  const [disabled, setDisabled] = useState<string[]>([]);
  const [customServers, setCustomServers] = useState<CustomServer[]>([]);
  const [mature, setMature] = useState(false);
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  const [loaded, setLoaded] = useState(false);
  const autoPicked = useRef(false);

  useEffect(() => {
    fetch("/api/admin/config")
      .then((r) => r.json())
      .then((d) => {
        if (d.config?.adminGirl) setGirl(d.config.adminGirl);
        if (Array.isArray(d.config?.disabledServers)) setDisabled(d.config.disabledServers);
        if (Array.isArray(d.config?.customServers)) setCustomServers(d.config.customServers);
        setMature(d.config?.matureContent === true);
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
    fetch("/api/admin/storage-info").then((r) => r.json()).then(setStorage).catch(() => undefined);
  }, []);

  async function patch(body: Record<string, unknown>) {
    const res = await fetch("/api/admin/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, ...body }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "Save failed");
    return d;
  }

  async function changeGirl(next: AdminGirlConfig) {
    setGirl(next);
    await patch({ adminGirl: next });
    girlSay(next.enabled ? "Done~ ✨" : "Okay, I'll rest for now.");
  }

  // She's the admin: make sure she has a face the first time round.
  useEffect(() => {
    if (!loaded || autoPicked.current || !girl.enabled || girl.character) return;
    autoPicked.current = true;
    fetchRandomAnimeGirl().then((c) => changeGirl({ enabled: true, character: c })).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, girl.enabled, girl.character]);

  useEffect(() => {
    if (loaded && girl.enabled && girl.character) setTimeout(() => girlSay("Welcome back, Admin-sama! ✨"), 900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  async function saveServers(next: string[]) {
    await patch({ disabledServers: next });
    setDisabled(next);
    girlSay("Server list updated for every visitor!");
  }

  async function saveMature(next: boolean) {
    await patch({ matureContent: next });
    setMature(next);
    resetSiteSettingsCache();
    girlSay(next ? "All adult titles are now allowed." : "Adult titles are hidden again.");
  }

  async function saveCustomServers(next: CustomServer[]) {
    const d = await patch({ customServers: next });
    setCustomServers(next);
    // the server drops removed servers from the disabled list — mirror that
    if (Array.isArray(d.config?.disabledServers)) setDisabled(d.config.disabledServers);
    girlSay("Server list updated for every visitor!");
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "appearance", label: "Appearance", icon: <Palette size={15} /> },
    { id: "servers", label: "Servers", icon: <Server size={15} /> },
    { id: "content", label: "Content", icon: <Eye size={15} /> },
    { id: "security", label: "Security", icon: <ShieldCheck size={15} /> },
    { id: "assistant", label: "Assistant", icon: <Sparkles size={15} /> },
    { id: "storage", label: "Storage", icon: <HardDrive size={15} /> },
  ];

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ maxWidth: "980px", margin: "0 auto", width: "100%", padding: "30px 24px 120px", flex: 1 }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "20px" }}>
          <div>
            <div style={{ fontSize: "10px", letterSpacing: "0.22em", fontWeight: 900, color: "var(--accent)" }}>HEVAN</div>
            <h1 style={{ fontSize: "28px", fontWeight: 900, margin: "2px 0 0" }}>Control room</h1>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <StatusChip ok={storage?.blob && storage?.tokenLooksValid} label="Blob" />
            <StatusChip ok={storage?.kv} label="KV" />
            <button onClick={onLogout} style={{ ...buttonBase, borderRadius: "999px", padding: "6px 14px", fontSize: "11px" }}><LogOut size={13} /> Log out</button>
          </div>
        </header>

        <nav className="glass-panel" style={{ display: "flex", gap: "6px", flexWrap: "wrap", padding: "6px", borderRadius: "16px", marginBottom: "22px" }}>
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: "1 1 130px", display: "flex", alignItems: "center", justifyContent: "center", gap: "7px", padding: "10px 12px", borderRadius: "12px", border: "none", cursor: "pointer", fontSize: "12px", fontWeight: 800, background: tab === t.id ? "var(--accent-dark)" : "transparent", color: tab === t.id ? "#fff" : "#94a3b8", transition: "background 0.2s ease" }}>
              {t.icon} {t.label}
            </button>
          ))}
        </nav>

        {tab === "appearance" && <AppearanceTab code={code} />}
        {tab === "servers" && <ServersTab disabled={disabled} customServers={customServers} onSave={saveServers} onSaveCustom={saveCustomServers} />}
        {tab === "content" && <ContentTab mature={mature} onSave={saveMature} />}
        {tab === "security" && <SecurityTab code={code} onCodeChange={onCodeChange} />}
        {tab === "assistant" && <AssistantTab girl={girl} onChange={changeGirl} />}
        {tab === "storage" && <StorageTab code={code} storage={storage} />}
      </main>
      <AdminGirl girl={girl} onChange={changeGirl} />
    </div>
  );
}

function AppearanceTab({ code }: { code: string }) {
  const [background, setBackground] = useState<HeroVideo>(DEFAULT_HERO);
  const [textVideo, setTextVideo] = useState<HeroVideo>({ ...DEFAULT_HERO, url: "/text-loop.mp4" });
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/config")
      .then((r) => r.json())
      .then((d) => {
        if (d.config?.background) setBackground(d.config.background);
        if (d.config?.textVideo) setTextVideo(d.config.textVideo);
      })
      .catch(() => undefined);
  }, []);

  async function saveVideos() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, background, textVideo }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus({ ok: true, text: "Saved — visitors see the new videos on their next page load." });
        girlSay("Videos saved! Looking good~");
      } else {
        setStatus({ ok: false, text: d.error || "Save failed — check your code." });
      }
    } catch {
      setStatus({ ok: false, text: "Couldn't reach the server." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <p style={{ fontSize: "12px", color: "#94a3b8", margin: 0 }}>
        Pick the entrance background and the video that fills the HEVAN lettering. Local files stay on this device; Blob uploads and URLs work for every visitor.
      </p>
      <VideoPicker label="Background video" kind="background" code={code} value={background} onChange={setBackground} />
      <VideoPicker label="Text video (fills the HEVAN lettering)" kind="text" code={code} value={textVideo} onChange={setTextVideo} />
      <div style={{ position: "sticky", bottom: "86px", zIndex: 5 }}>
        <button onClick={saveVideos} disabled={saving} className="glass-panel-teal" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "14px", borderRadius: "14px", color: "#fff", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>
          {saving ? <Loader2 size={16} className="skeleton-pulse" /> : <Save size={16} />} {saving ? "Saving…" : "Save video selections"}
        </button>
      </div>
      {status && (
        <p style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: status.ok ? "var(--accent)" : "#fbbf24", margin: 0 }}>
          {status.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {status.text}
        </p>
      )}
    </div>
  );
}

const PROVIDER_META = new Map(
  [...MAL_STREAM_PROVIDERS, ...ANILIST_STREAM_PROVIDERS].map((p) => [p.name, p] as const)
);

const PLACEHOLDERS = ["{id}", "{ep}", "{audio}"] as const;

function CustomServerForm({ initial, others, onSubmit, onCancel }: { initial?: CustomServer; others: CustomServer[]; onSubmit: (s: CustomServer) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [template, setTemplate] = useState(initial?.urlTemplate ?? "https://");
  const [idType, setIdType] = useState<"mal" | "anilist">(initial?.idType ?? "mal");
  const [subValue, setSubValue] = useState(initial?.subValue ?? "sub");
  const [dubValue, setDubValue] = useState(initial?.dubValue ?? "dub");
  const [note, setNote] = useState(initial?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const templateRef = useRef<HTMLInputElement>(null);

  const candidate = { id: initial?.id, name, urlTemplate: template, idType, subValue, dubValue, note };
  const checked = validateCustomServer(candidate);
  const clash = others.some((o) => o.id !== initial?.id && o.name.toLowerCase() === name.trim().toLowerCase());
  const sample = (audio: "sub" | "dub") => buildCustomUrl({ urlTemplate: template, subValue, dubValue }, SAMPLE_ID, 1, audio);

  function insert(token: string) {
    const el = templateRef.current;
    const start = el?.selectionStart ?? template.length;
    const end = el?.selectionEnd ?? template.length;
    setTemplate(template.slice(0, start) + token + template.slice(end));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + token.length, start + token.length); });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!checked.ok) return setError(checked.error);
    if (clash) return setError(`You already have a server called "${name.trim()}".`);
    setBusy(true);
    try {
      await onSubmit(checked.value);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const label: React.CSSProperties = { fontSize: "11px", fontWeight: 800, color: "#94a3b8", marginBottom: "5px", display: "block" };

  return (
    <form onSubmit={submit} className="glass-card" style={{ borderRadius: "16px", padding: "18px", display: "flex", flexDirection: "column", gap: "14px", border: "1px solid rgba(var(--accent-rgb),0.35)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 900 }}>{initial ? `Edit ${initial.name}` : "Add an embed server"}</h3>
        <button type="button" onClick={onCancel} aria-label="Close" style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", display: "flex" }}><X size={16} /></button>
      </div>

      <div>
        <label style={label}>Name</label>
        <input style={fieldStyle()} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. MyEmbed" maxLength={30} />
      </div>

      <div>
        <label style={label}>Embed URL (use the placeholders where the anime id, episode and Sub/Dub go)</label>
        <input ref={templateRef} style={{ ...fieldStyle(), fontFamily: "monospace", fontSize: "12px" }} value={template} onChange={(e) => setTemplate(e.target.value)} placeholder="https://example.com/embed/anime/{id}/{ep}/{audio}" spellCheck={false} />
        <div style={{ display: "flex", gap: "6px", marginTop: "7px", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: "10px", color: "#64748b" }}>Insert:</span>
          {PLACEHOLDERS.map((t) => (
            <button type="button" key={t} onClick={() => insert(t)} style={{ ...buttonBase, padding: "3px 10px", borderRadius: "999px", fontSize: "11px", fontFamily: "monospace" }}>{t}</button>
          ))}
        </div>
      </div>

      <div>
        <label style={label}>Which id does this server use?</label>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {([["mal", "MyAnimeList id"], ["anilist", "AniList id"]] as const).map(([v, text]) => (
            <button type="button" key={v} onClick={() => setIdType(v)} style={{ ...buttonBase, padding: "7px 16px", borderRadius: "999px", fontSize: "12px", fontWeight: 800, background: idType === v ? "var(--accent-dark)" : "rgba(255,255,255,0.05)", color: idType === v ? "#fff" : "#94a3b8" }}>{text}</button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
        <div>
          <label style={label}>{"{audio}"} when viewer picks Sub</label>
          <input style={fieldStyle()} value={subValue} onChange={(e) => setSubValue(e.target.value)} placeholder="sub" />
        </div>
        <div>
          <label style={label}>{"{audio}"} when viewer picks Dub</label>
          <input style={fieldStyle()} value={dubValue} onChange={(e) => setDubValue(e.target.value)} placeholder="dub" />
        </div>
      </div>

      <div>
        <label style={label}>Note shown next to the server name (optional)</label>
        <input style={fieldStyle()} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. French audio only" maxLength={60} />
      </div>

      <div style={{ borderRadius: "12px", padding: "10px 12px", background: "rgba(4,5,7,0.45)", fontSize: "11px", color: "#94a3b8", lineHeight: 1.6 }}>
        <div style={{ fontWeight: 800, color: "#e2e8f0", marginBottom: "4px" }}>Preview (id {SAMPLE_ID}, episode 1)</div>
        {checked.ok ? (
          <>
            <div style={{ fontFamily: "monospace", wordBreak: "break-all" }}>Sub: {sample("sub")}</div>
            <div style={{ fontFamily: "monospace", wordBreak: "break-all" }}>Dub: {sample("dub")}</div>
            <div style={{ display: "flex", gap: "8px", marginTop: "8px", flexWrap: "wrap" }}>
              <a href={sample("sub")} target="_blank" rel="noopener noreferrer" style={{ ...buttonBase, textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11px" }}><ExternalLink size={12} /> Test Sub in new tab</a>
              <a href={sample("dub")} target="_blank" rel="noopener noreferrer" style={{ ...buttonBase, textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11px" }}><ExternalLink size={12} /> Test Dub</a>
            </div>
          </>
        ) : (
          <span style={{ color: "#fbbf24" }}>{checked.error}</span>
        )}
      </div>

      {error && <p style={{ margin: 0, fontSize: "12px", color: "#fbbf24" }}>{error}</p>}
      <div style={{ display: "flex", gap: "8px" }}>
        <button type="submit" disabled={busy || !checked.ok} style={{ ...buttonBase, padding: "10px 22px", borderRadius: "999px", background: checked.ok ? "var(--accent-dark)" : "rgba(255,255,255,0.06)", color: "#fff", fontWeight: 800 }}>
          {busy ? <Loader2 size={14} className="skeleton-pulse" /> : <Save size={14} />} {busy ? "Saving…" : initial ? "Save changes" : "Add server"}
        </button>
        <button type="button" onClick={onCancel} style={{ ...buttonBase, padding: "10px 20px", borderRadius: "999px" }}>Cancel</button>
      </div>
    </form>
  );
}

function ServersTab({ disabled, customServers, onSave, onSaveCustom }: { disabled: string[]; customServers: CustomServer[]; onSave: (next: string[]) => Promise<void>; onSaveCustom: (next: CustomServer[]) => Promise<void> }) {
  const [draft, setDraft] = useState<string[]>(disabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CustomServer | null>(null);

  useEffect(() => setDraft(disabled), [disabled]);

  const allNames = [...ALL_SERVER_NAMES, ...customServers.map((s) => s.name)];
  const dirty = draft.slice().sort().join("|") !== disabled.slice().sort().join("|");
  const enabledCount = allNames.length - draft.filter((n) => allNames.includes(n)).length;
  const toggle = (name: string) => setDraft((d) => (d.includes(name) ? d.filter((n) => n !== name) : [...d, name]));

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave(draft);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function saveCustom(server: CustomServer) {
    const next = editing ? customServers.map((s) => (s.id === editing.id ? server : s)) : [...customServers, server];
    await onSaveCustom(next);
    // keep the on/off choice when a server is renamed
    if (editing && editing.name !== server.name && draft.includes(editing.name)) setDraft((d) => d.map((n) => (n === editing.name ? server.name : n)));
    setFormOpen(false);
    setEditing(null);
  }

  async function removeCustom(server: CustomServer) {
    if (!window.confirm(`Remove "${server.name}"? Visitors will no longer see it.`)) return;
    try {
      await onSaveCustom(customServers.filter((s) => s.id !== server.id));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div className="glass-panel" style={glass}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "6px" }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 900, margin: 0 }}>Streaming servers</h2>
            <p style={{ fontSize: "12px", color: "#94a3b8", margin: "4px 0 0" }}>Choose which servers every visitor sees on the player. {enabledCount} of {allNames.length} enabled.</p>
          </div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button onClick={() => { setEditing(null); setFormOpen(true); }} style={{ ...buttonBase, borderRadius: "999px", padding: "7px 16px", fontSize: "12px", fontWeight: 800, background: "var(--accent-dark)", color: "#fff" }}><Plus size={14} /> Add server</button>
            <button style={{ ...buttonBase, borderRadius: "999px", padding: "6px 14px", fontSize: "11px" }} onClick={() => setDraft([])}>Enable all</button>
            <button style={{ ...buttonBase, borderRadius: "999px", padding: "6px 14px", fontSize: "11px" }} onClick={() => setDraft([...allNames])}>Disable all</button>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "10px", margin: "16px 0" }}>
          {allNames.map((name) => {
            const meta = PROVIDER_META.get(name);
            const custom = customServers.find((s) => s.name === name);
            const on = !draft.includes(name);
            const sub = custom
              ? `Custom · ${custom.idType === "mal" ? "MyAnimeList" : "AniList"} id${custom.note ? ` · ${custom.note}` : ""}`
              : name === "AnimePahe" ? "Title search · has its own Sub/Dub switcher" : `${meta?.idType === "mal" ? "MyAnimeList" : "AniList"} id${meta?.audioNote ? ` · ${meta.audioNote}` : ""}`;
            return (
              <div key={name} className="glass-card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", padding: "12px 14px", borderRadius: "14px", opacity: on ? 1 : 0.55 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "13px", fontWeight: 800, display: "flex", alignItems: "center", gap: "6px" }}>
                    {name}
                    {custom && <span style={{ fontSize: "9px", fontWeight: 900, color: "var(--accent)", border: "1px solid var(--accent)", borderRadius: "999px", padding: "1px 7px" }}>CUSTOM</span>}
                  </div>
                  <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>{sub}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: "0 0 auto" }}>
                  {custom && (
                    <>
                      <button onClick={() => { setEditing(custom); setFormOpen(true); }} aria-label={`Edit ${name}`} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", display: "flex" }}><Pencil size={14} /></button>
                      <button onClick={() => removeCustom(custom)} aria-label={`Remove ${name}`} style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer", display: "flex" }}><Trash2 size={14} /></button>
                    </>
                  )}
                  <button className={`z-switch${on ? " on" : ""}`} onClick={() => toggle(name)} aria-label={`${on ? "Disable" : "Enable"} ${name}`} />
                </div>
              </div>
            );
          })}
        </div>
        {error && <p style={{ color: "#fbbf24", fontSize: "12px" }}>{error}</p>}
        <button onClick={save} disabled={!dirty || saving} style={{ ...buttonBase, padding: "11px 24px", borderRadius: "999px", background: dirty ? "var(--accent-dark)" : "rgba(255,255,255,0.06)", color: dirty ? "#fff" : "#64748b", fontWeight: 800, cursor: dirty ? "pointer" : "default" }}>
          {saving ? <Loader2 size={14} className="skeleton-pulse" /> : <Save size={14} />} {saving ? "Saving…" : dirty ? "Save on/off changes" : "Saved"}
        </button>
      </div>

      {formOpen && (
        <CustomServerForm key={editing?.id ?? "new"} initial={editing ?? undefined} others={customServers} onSubmit={saveCustom} onCancel={() => { setFormOpen(false); setEditing(null); }} />
      )}

      <div className="glass-card" style={{ borderRadius: "14px", padding: "14px 18px", fontSize: "11px", color: "#94a3b8", lineHeight: 1.7 }}>
        <b style={{ color: "#e2e8f0" }}>How custom servers work.</b> Paste the provider&apos;s embed link and replace the changing parts with placeholders — e.g. <code>https://example.com/embed/anime/{"{id}"}/{"{ep}"}/{"{audio}"}</code>. {"{id}"} becomes the anime&apos;s MyAnimeList or AniList id, {"{ep}"} the episode number, and {"{audio}"} the Sub/Dub value you choose. Use the test links to confirm the provider has the title before saving. Only add providers you trust — whatever you add is embedded for every visitor, and each provider decides for itself whether it allows embedding on your site.
      </div>
    </div>
  );
}


function ContentTab({ mature, onSave }: { mature: boolean; onSave: (next: boolean) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function flip() {
    setBusy(true);
    setError(null);
    try {
      await onSave(!mature);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass-panel" style={{ ...glass, display: "flex", flexDirection: "column", gap: "18px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: "16px", fontWeight: 900, margin: 0 }}>Adult content</h2>
          <p style={{ fontSize: "12px", color: "#94a3b8", margin: "4px 0 0", maxWidth: "520px", lineHeight: 1.6 }}>
            Controls all age-restricted titles: R+ / Ecchi, hentai, erotica and Rx-rated anime, plus suggestive, erotica and pornographic manga. It is <b>off</b> by default.
          </p>
        </div>
        <button className={`z-switch${mature ? " on" : ""}`} onClick={flip} disabled={busy} aria-label="Toggle adult content" style={{ transform: "scale(1.3)", transformOrigin: "right center" }} />
      </div>
      <div className="glass-card" style={{ borderRadius: "14px", padding: "14px 18px", fontSize: "12px", color: "#94a3b8", lineHeight: 1.7 }}>
        <div style={{ color: mature ? "var(--accent)" : "#e2e8f0", fontWeight: 800, marginBottom: "6px" }}>{mature ? "ON — all adult content is shown" : "OFF — all adult content is hidden"}</div>
        Applies to the home rows, catalogue, search, genre pages, calendars, the player page and the manga library.
        <br />
        This includes explicit adult content (hentai / erotica / Rx-rated) and all MangaDex adult ratings.
        <br />
        This filters what HEVAN lists. The streaming servers are third-party embeds and are not controlled by it.
      </div>
      {error && <p style={{ margin: 0, color: "#fbbf24", fontSize: "12px" }}>{error}</p>}
    </div>
  );
}

function strength(code: string): { label: string; pct: number; color: string } {
  let score = 0;
  if (code.length >= 8) score++;
  if (code.length >= 12) score++;
  if (/[a-z]/.test(code) && /[A-Z]/.test(code)) score++;
  if (/\d/.test(code)) score++;
  if (/[^A-Za-z0-9]/.test(code)) score++;
  if (code.length < 4) return { label: "Too short", pct: 10, color: "#ef4444" };
  if (score <= 1) return { label: "Weak", pct: 30, color: "#f97316" };
  if (score <= 3) return { label: "Okay", pct: 60, color: "#fbbf24" };
  return { label: "Strong", pct: 100, color: "var(--accent)" };
}

function CodeCard({ title, description, target, code, minLen, onSuccess }: { title: string; description: string; target: "access" | "admin"; code: string; minLen: number; onSuccess: (newCode: string) => void }) {
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const s = strength(next);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (next.length < minLen) return setMsg({ ok: false, text: `Use at least ${minLen} characters.` });
    if (next !== confirm) return setMsg({ ok: false, text: "The two codes don't match." });
    setBusy(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentCode: code, newCode: next, target }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Couldn't update the code.");
      onSuccess(next);
      setNext("");
      setConfirm("");
      setMsg({
        ok: true,
        text: target === "admin" ? "Admin code updated. You stay signed in with the new code." : "Entrance code updated. Every visitor — including people already inside — must enter the new code.",
      });
      girlSay(target === "admin" ? "Admin code changed. Don't forget it!" : "Entrance code changed. Everyone must re-enter it!");
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="glass-panel" style={{ ...glass, display: "flex", flexDirection: "column", gap: "12px" }}>
      <div>
        <h3 style={{ fontSize: "15px", fontWeight: 900, margin: 0, display: "flex", alignItems: "center", gap: "8px" }}><KeyRound size={15} color="var(--accent)" /> {title}</h3>
        <p style={{ fontSize: "12px", color: "#94a3b8", margin: "4px 0 0" }}>{description}</p>
      </div>
      <div style={{ position: "relative" }}>
        <input type={show ? "text" : "password"} value={next} onChange={(e) => setNext(e.target.value)} placeholder={`New code (min ${minLen} characters)`} autoComplete="new-password" style={{ ...fieldStyle(), paddingRight: "40px" }} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide code" : "Show code"} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#94a3b8", cursor: "pointer", display: "flex" }}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {next && (
        <div>
          <div style={{ height: "5px", borderRadius: "999px", background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
            <div style={{ width: `${s.pct}%`, height: "100%", background: s.color, transition: "width 0.25s ease" }} />
          </div>
          <div style={{ fontSize: "10px", color: s.color, marginTop: "4px", fontWeight: 800 }}>{s.label}</div>
        </div>
      )}
      <input type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new code" autoComplete="new-password" style={fieldStyle()} />
      <button type="submit" disabled={busy || !next || !confirm} style={{ ...buttonBase, justifyContent: "center", padding: "11px", borderRadius: "999px", background: "var(--accent-dark)", color: "#fff", fontWeight: 800 }}>
        {busy ? <Loader2 size={14} className="skeleton-pulse" /> : <ShieldCheck size={14} />} {busy ? "Updating…" : "Update code"}
      </button>
      {msg && (
        <p style={{ display: "flex", gap: "8px", alignItems: "flex-start", fontSize: "12px", margin: 0, color: msg.ok ? "var(--accent)" : "#fbbf24" }}>
          {msg.ok ? <CheckCircle2 size={14} style={{ flex: "0 0 auto", marginTop: 1 }} /> : <AlertCircle size={14} style={{ flex: "0 0 auto", marginTop: 1 }} />} {msg.text}
        </p>
      )}
    </form>
  );
}

function SecurityTab({ code, onCodeChange }: { code: string; onCodeChange: (c: string) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
      <CodeCard title="Entrance code" description="What visitors type on the start screen. Changing it signs everyone out." target="access" code={code} minLen={4} onSuccess={() => undefined} />
      <CodeCard title="Admin code" description="Opens this control room. Use something long and different from the entrance code." target="admin" code={code} minLen={8} onSuccess={onCodeChange} />
      <div className="glass-card" style={{ gridColumn: "1 / -1", borderRadius: "14px", padding: "14px 18px", fontSize: "11px", color: "#94a3b8", lineHeight: 1.6 }}>
        Codes are stored as salted hashes (never as plain text) and checked in constant time. Too many wrong attempts from one address are temporarily blocked. Changing the entrance code immediately invalidates every visitor&apos;s saved entry.
        {" "}If you set <code>GATE_ACCESS_CODE</code> / <code>ADMIN_ACCESS_CODE</code> on Vercel they act as the starting codes until you change them here.
      </div>
    </div>
  );
}

function AssistantTab({ girl, onChange }: { girl: AdminGirlConfig; onChange: (g: AdminGirlConfig) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<AdminGirlConfig>) {
    setBusy(true);
    setError(null);
    try {
      await onChange(await fn());
    } catch (e) {
      setError((e as Error).message || "Couldn't reach AniList — try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass-panel" style={{ ...glass, display: "grid", gridTemplateColumns: "minmax(0, 150px) 1fr", gap: "22px", alignItems: "start" }}>
      <div>
        {girl.character ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={girl.character.image} alt={girl.character.name} referrerPolicy="no-referrer" style={{ width: "100%", aspectRatio: "2/3", objectFit: "cover", borderRadius: "16px", border: "2px solid var(--accent)", opacity: girl.enabled ? 1 : 0.4 }} />
        ) : (
          <div style={{ aspectRatio: "2/3", borderRadius: "16px", border: "2px dashed rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b", fontSize: "12px" }}>No one yet</div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div>
          <h2 style={{ fontSize: "16px", fontWeight: 900, margin: 0 }}>Admin assistant</h2>
          <p style={{ fontSize: "12px", color: "#94a3b8", margin: "4px 0 0" }}>
            {girl.character ? <><b style={{ color: "#e2e8f0" }}>{girl.character.name}</b>{girl.character.series ? ` · ${girl.character.series}` : ""}</> : "Pick someone to run the place."}
          </p>
        </div>
        <p style={{ fontSize: "12px", color: "#94a3b8", margin: 0, lineHeight: 1.6 }}>
          She asks for the password on the entrance screen and on this panel, and keeps you company here with idle floating plus bounce, spin, wave, salute, shy and sparkle moves. She is a portrait with motion effects — not a rigged animation.
        </p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button disabled={busy} onClick={() => run(async () => ({ enabled: !girl.enabled, character: girl.character ?? (await fetchRandomAnimeGirl()) }))} style={{ ...buttonBase, padding: "10px 20px", borderRadius: "999px", background: girl.enabled ? "var(--accent-dark)" : "rgba(255,255,255,0.06)", color: "#fff", fontWeight: 800 }}>
            {girl.enabled ? "Turn off" : "Turn on"}
          </button>
          <button disabled={busy} onClick={() => run(async () => ({ enabled: true, character: await fetchRandomAnimeGirl() }))} style={{ ...buttonBase, padding: "10px 20px", borderRadius: "999px", fontWeight: 800 }}>
            {busy ? "Picking…" : "Random girl"}
          </button>
        </div>
        {error && <p style={{ color: "#fbbf24", fontSize: "12px", margin: 0 }}>{error}</p>}
      </div>
    </div>
  );
}

interface CheckStep { name: string; ok: boolean; detail?: string }

function StorageTab({ code, storage }: { code: string; storage: StorageInfo | null }) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; steps: CheckStep[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/admin/storage-info", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Check failed");
      setResult(d);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  const rows: [string, boolean | undefined, string][] = [
    ["Blob token", storage?.blob && storage?.tokenLooksValid, storage?.hint || "Used for video uploads."],
    ["KV store", storage?.kv, storage?.kv ? "Saves settings, servers and codes." : "Not configured — settings only persist locally."],
  ];

  return (
    <div className="glass-panel" style={{ ...glass, display: "flex", flexDirection: "column", gap: "16px" }}>
      <div>
        <h2 style={{ fontSize: "16px", fontWeight: 900, margin: 0 }}>Storage</h2>
        <p style={{ fontSize: "12px", color: "#94a3b8", margin: "4px 0 0" }}>If a video upload fails (for example &ldquo;Cannot get token from authorization header&rdquo;), run the check to see exactly which step is broken.</p>
      </div>
      {rows.map(([label, ok, hint]) => (
        <div key={label} style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "12px" }}>
          {ok ? <CheckCircle2 size={16} color="var(--accent)" style={{ flex: "0 0 auto" }} /> : <XCircle size={16} color="#fbbf24" style={{ flex: "0 0 auto" }} />}
          <div><b>{label}</b><div style={{ color: "#94a3b8", marginTop: 2 }}>{hint}</div></div>
        </div>
      ))}
      <button onClick={run} disabled={running} style={{ ...buttonBase, width: "fit-content", padding: "10px 22px", borderRadius: "999px", background: "var(--accent-dark)", color: "#fff", fontWeight: 800 }}>
        {running ? <Loader2 size={14} className="skeleton-pulse" /> : <Activity size={14} />} {running ? "Testing…" : "Run storage check"}
      </button>
      {error && <p style={{ color: "#fbbf24", fontSize: "12px", margin: 0 }}>{error}</p>}
      {result && (
        <div className="glass-card" style={{ borderRadius: "14px", padding: "14px 16px", display: "flex", flexDirection: "column", gap: "10px" }}>
          {result.steps.map((s) => (
            <div key={s.name} style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "12px" }}>
              {s.ok ? <CheckCircle2 size={15} color="var(--accent)" style={{ flex: "0 0 auto" }} /> : <XCircle size={15} color="#f87171" style={{ flex: "0 0 auto" }} />}
              <div><b>{s.name}</b>{s.detail && <div style={{ color: "#fca5a5", marginTop: 2, wordBreak: "break-word" }}>{s.detail}</div>}</div>
            </div>
          ))}
          <p style={{ margin: 0, fontSize: "11px", color: result.ok ? "var(--accent)" : "#94a3b8", lineHeight: 1.6 }}>
            {result.ok
              ? "Uploads should work. If the browser still fails, hard-refresh the page (an old build may be cached)."
              : "Fix the failed step: re-copy BLOB_READ_WRITE_TOKEN from your Blob store's .env.local tab (no quotes or spaces), make sure it's set for the Production environment, then redeploy — env var changes only apply to new deployments."}
          </p>
        </div>
      )}
    </div>
  );
}


function normalizeSource(
  sourceType?: VideoSourceType,
): "local" | "blob" | "url" {
  if (sourceType === "url") return "url";
  if (sourceType === "local") return "local";
  return "blob";
}

function VideoPicker({
  label,
  kind,
  code,
  value,
  onChange,
}: {
  label: string;
  kind: "background" | "text";
  code: string;
  value: HeroVideo;
  onChange: (v: HeroVideo) => void;
}) {
  const [mode, setMode] = useState<"local" | "blob" | "url">(
    normalizeSource(value.sourceType),
  );
  const [urlInput, setUrlInput] = useState(
    value.sourceType === "url" ? value.url : "",
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [duration, setDuration] = useState(0);
  const [history, setHistory] = useState<StoredLocalVideoMeta[]>([]);
  const [previewSrc, setPreviewSrc] = useState(value.url);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => setHistory(loadLocalVideoHistory(kind)), [kind]);
  useEffect(() => {
    setMode(normalizeSource(value.sourceType));
    if (value.sourceType === "url") setUrlInput(value.url);
  }, [value.sourceType, value.url]);
  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;
    async function resolve() {
      if (value.sourceType === "local") {
        const objectUrl = await getLocalVideoObjectUrl(
          value.url.replace(/^local:/, ""),
        );
        if (!cancelled) {
          setPreviewSrc(objectUrl || "");
          revoked = objectUrl;
        }
      } else {
        setPreviewSrc(value.url);
      }
    }
    resolve();
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [value.url, value.sourceType]);

  const externalPreview =
    value.sourceType === "url" && previewSrc && !isDirectVideoUrl(previewSrc);

  async function handleLocalFile(file: File) {
    if (!file.type.startsWith("video/")) {
      setUploadError("Choose a video file.");
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      const meta = await saveLocalVideo(kind, file);
      setHistory(loadLocalVideoHistory(kind));
      onChange(localVideoToHero(meta));
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Local upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleBlobFile(file: File) {
    if (file.size > 500 * 1024 * 1024) {
      setUploadError("File is larger than 500 MB.");
      return;
    }
    setUploading(true);
    setUploadError(null);
    setUploadPct(0);

    async function viaServer(): Promise<string> {
      const form = new FormData();
      form.append("code", code);
      form.append("kind", kind);
      form.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({ error: "Upload failed" }));
      if (!res.ok) throw new Error(data.error || "Upload failed");
      return data.url as string;
    }

    try {
      const info = await fetch("/api/admin/storage-info").then((r) => r.json()).catch(() => ({ blob: false }));
      let url: string;

      if (info.blob) {
        try {
          // Browser -> Vercel Blob directly: avoids Vercel's 4.5 MB function
          // body limit. ASCII-only pathname on purpose.
          const { upload } = await import("@vercel/blob/client");
          const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
          const blob = await upload(`hevan/${kind}-${Date.now()}.${ext}`, file, {
            access: "public",
            handleUploadUrl: "/api/admin/upload-token",
            clientPayload: JSON.stringify({ code }),
            multipart: file.size > 20 * 1024 * 1024,
            contentType: file.type || "video/mp4",
            onUploadProgress: ({ percentage }) => setUploadPct(Math.round(percentage)),
          });
          url = blob.url;
        } catch (directError) {
          // Small files can still go through our own server route.
          if (file.size <= 4 * 1024 * 1024) {
            url = await viaServer();
          } else {
            const reason = directError instanceof Error ? directError.message : "Direct upload failed";
            throw new Error(`${reason}. Open the Storage tab and run the storage check to see what's wrong.`);
          }
        }
      } else {
        url = await viaServer();
      }

      setUploadPct(100);
      onChange({ url, sourceType: "blob", trimStart: 0, trimEnd: 0, muted: true, rotate: 0, crop: DEFAULT_CROP });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Upload failed — check your connection and admin code.";
      setUploadError(/Cannot get token|forbidden/i.test(msg) ? `${msg} — your Blob token looks unusable; run the storage check in the Storage tab.` : msg);
    } finally {
      setUploading(false);
    }
  }

  function applyUrl() {
    const url = urlInput.trim();
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
        throw new Error("bad");
    } catch {
      setUploadError("Enter a complete URL, like https://...");
      return;
    }
    setUploadError(null);
    onChange({
      ...value,
      url,
      sourceType: "url",
      trimStart: 0,
      trimEnd: 0,
      rotate: 0,
      crop: DEFAULT_CROP,
    });
  }

  function cycleRotate() {
    const next = { 0: 90, 90: 180, 180: 270, 270: 0 }[value.rotate] as
      0 | 90 | 180 | 270;
    onChange({ ...value, rotate: next });
  }

  function updateCrop(edge: keyof CropRect, amount: number) {
    onChange({ ...value, crop: { ...value.crop, [edge]: amount } });
  }

  async function useLocal(meta: StoredLocalVideoMeta) {
    setUploadError(null);
    onChange(localVideoToHero(meta));
  }

  async function removeLocal(meta: StoredLocalVideoMeta) {
    await deleteLocalVideo(kind, meta.id);
    setHistory(loadLocalVideoHistory(kind));
    if (value.url === `local:${meta.id}`)
      onChange({
        ...DEFAULT_HERO,
        url: kind === "text" ? "/text-loop.mp4" : "/hero-loop.mp4",
      });
  }

  const selectedLocalId =
    value.sourceType === "local" ? value.url.replace(/^local:/, "") : "";

  return (
    <div
      className="glass-panel"
      style={{
        borderRadius: "16px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <h3
        style={{
          fontSize: "13px",
          fontWeight: 800,
          margin: 0,
          textTransform: "uppercase",
          color: "var(--accent)",
        }}
      >
        {label}
      </h3>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => setMode("local")}
          style={modeButtonStyle(mode === "local")}
        >
          <HardDrive size={14} /> Local
        </button>
        <button
          type="button"
          onClick={() => setMode("blob")}
          style={modeButtonStyle(mode === "blob")}
        >
          <Database size={14} /> Blob
        </button>
        <button
          type="button"
          onClick={() => setMode("url")}
          style={modeButtonStyle(mode === "url")}
        >
          <Link2 size={14} /> URL
        </button>
      </div>

      {mode === "local" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <UploadLabel
            disabled={uploading}
            text={
              uploading
                ? "Saving to this machine..."
                : "Local upload (stores on this machine only)"
            }
            onFile={handleLocalFile}
          />
          <LocalHistory
            items={history}
            selectedId={selectedLocalId}
            onUse={useLocal}
            onDelete={removeLocal}
          />
        </div>
      )}

      {mode === "blob" && (
        <UploadLabel
          disabled={uploading}
          text={
            uploading
              ? "Uploading to Vercel Blob…"
              : "Blob upload for visitors (MP4/WebM/MOV/M4V, max 500MB)"
          }
          onFile={handleBlobFile}
          progress={uploading ? uploadPct : null}
        />
      )}

      {mode === "url" && (
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Paste YouTube, Vimeo, Facebook, Instagram, Pinterest, or direct video URL"
            style={{
              ...fieldStyle(),
              flex: 1,
              minWidth: "220px",
              fontSize: "12px",
            }}
          />
          <button
            type="button"
            onClick={applyUrl}
            style={{
              ...buttonBase,
              background: "var(--accent-dark)",
              color: "#fff",
              border: 0,
            }}
          >
            Use URL
          </button>
        </div>
      )}

      {uploadError && (
        <p style={{ color: "#f59e0b", fontSize: "11px", margin: 0 }}>
          {uploadError}
        </p>
      )}

      <div
        style={{
          position: "relative",
          width: "100%",
          maxHeight: "220px",
          overflow: "hidden",
          borderRadius: "10px",
          background: "#000",
          minHeight: "140px",
        }}
      >
        {externalPreview ? (
          <div
            style={{ position: "relative", width: "100%", aspectRatio: "16/9" }}
          >
            <ExternalVideoFrame src={previewSrc} muted={value.muted} />
          </div>
        ) : previewSrc ? (
          <video
            ref={videoRef}
            src={previewSrc}
            controls
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            style={{
              width: "100%",
              maxHeight: "220px",
              display: "block",
              transform: `rotate(${value.rotate}deg)`,
            }}
          />
        ) : (
          <div
            style={{
              padding: "54px 16px",
              textAlign: "center",
              color: "#64748b",
              fontSize: "12px",
            }}
          >
            Local file not found on this machine.
          </div>
        )}
        {!externalPreview && previewSrc && (
          <div
            style={{
              position: "absolute",
              pointerEvents: "none",
              top: `${value.crop.top}%`,
              left: `${value.crop.left}%`,
              right: `${value.crop.right}%`,
              bottom: `${value.crop.bottom}%`,
              border: "2px dashed var(--accent)",
              boxShadow: "0 0 0 1000px rgba(0,0,0,0.45)",
            }}
          />
        )}
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={cycleRotate}
          style={{
            ...buttonBase,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.15)",
            color: "#fff",
            fontSize: "12px",
          }}
        >
          <RotateCw size={14} /> Rotate ({value.rotate}°)
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...value, muted: !value.muted })}
          style={{
            ...buttonBase,
            background: value.muted
              ? "rgba(255,255,255,0.06)"
              : "rgba(var(--accent-rgb),0.15)",
            border: `1px solid ${value.muted ? "rgba(255,255,255,0.15)" : "rgba(var(--accent-rgb),0.4)"}`,
            color: value.muted ? "#94a3b8" : "var(--accent)",
            fontSize: "12px",
          }}
        >
          {value.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}{" "}
          {value.muted ? "Sound Off" : "Sound On"}
        </button>
      </div>
      {!value.muted && (
        <p style={{ fontSize: "10px", color: "#475569", margin: 0 }}>
          URL embeds now request sound when Sound On is selected. Some browsers
          may still require one visitor click before audio can start.
        </p>
      )}

      {!externalPreview && previewSrc && (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <span
              style={{
                fontSize: "11px",
                color: "#94a3b8",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Crop (% trimmed from each edge)
            </span>
            {(["top", "right", "bottom", "left"] as const).map((edge) => (
              <div
                key={edge}
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    color: "#64748b",
                    width: "44px",
                    textTransform: "capitalize",
                  }}
                >
                  {edge}
                </span>
                <input
                  type="range"
                  min={0}
                  max={45}
                  step={1}
                  value={value.crop[edge]}
                  onChange={(e) => updateCrop(edge, Number(e.target.value))}
                  style={{ flex: 1 }}
                />
                <span
                  style={{ fontSize: "11px", color: "var(--accent)", width: "32px" }}
                >
                  {value.crop[edge]}%
                </span>
              </div>
            ))}
          </div>
          {duration > 0 && (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "6px" }}
            >
              <label style={{ fontSize: "11px", color: "#94a3b8" }}>
                Trim start: {value.trimStart.toFixed(1)}s
              </label>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={value.trimStart}
                onChange={(e) => {
                  const trimStart = Number(e.target.value);
                  onChange({ ...value, trimStart });
                  if (videoRef.current)
                    videoRef.current.currentTime = trimStart;
                }}
              />
              <label style={{ fontSize: "11px", color: "#94a3b8" }}>
                Trim end:{" "}
                {value.trimEnd
                  ? `${value.trimEnd.toFixed(1)}s`
                  : "end of video"}
              </label>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={value.trimEnd || duration}
                onChange={(e) => {
                  const trimEnd = Number(e.target.value);
                  onChange({
                    ...value,
                    trimEnd: trimEnd >= duration ? 0 : trimEnd,
                  });
                  if (videoRef.current) videoRef.current.currentTime = trimEnd;
                }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function UploadLabel({
  disabled,
  text,
  onFile,
  progress,
}: {
  disabled: boolean;
  text: string;
  onFile: (file: File) => void;
  progress?: number | null;
}) {
  const [drag, setDrag] = useState(false);
  const busy = typeof progress === "number" && disabled;
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const f = e.dataTransfer.files?.[0];
        if (f && !disabled) onFile(f);
      }}
      style={{
        position: "relative",
        overflow: "hidden",
        minHeight: "118px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "18px 14px",
        borderRadius: "14px",
        textAlign: "center",
        background: drag ? "rgba(var(--accent-rgb),0.18)" : "rgba(var(--accent-rgb),0.06)",
        border: `2px dashed rgba(var(--accent-rgb),${drag ? 0.9 : 0.4})`,
        color: "var(--accent)",
        fontSize: "12px",
        fontWeight: 700,
        cursor: disabled ? "wait" : "pointer",
        transition: "background 0.2s ease, border-color 0.2s ease",
      }}
    >
      {busy && (
        <div style={{ position: "absolute", left: 0, bottom: 0, height: "4px", width: `${progress}%`, background: "linear-gradient(90deg, var(--accent-dark), var(--accent))", transition: "width 0.2s ease" }} />
      )}
      <Upload size={26} />
      <span>{busy ? `${text} ${progress}%` : text}</span>
      {!busy && <span style={{ fontSize: "10px", color: "#64748b", fontWeight: 500 }}>Click to browse or drag &amp; drop a video here</span>}
      <input
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/*"
        disabled={disabled}
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </label>
  );
}

function LocalHistory({
  items,
  selectedId,
  onUse,
  onDelete,
}: {
  items: StoredLocalVideoMeta[];
  selectedId: string;
  onUse: (item: StoredLocalVideoMeta) => void;
  onDelete: (item: StoredLocalVideoMeta) => void;
}) {
  if (!items.length)
    return (
      <p style={{ margin: 0, color: "#64748b", fontSize: "11px" }}>
        No previous local uploads for this section yet.
      </p>
    );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <span
        style={{
          color: "#94a3b8",
          fontSize: "11px",
          textTransform: "uppercase",
        }}
      >
        Previous local uploads
      </span>
      {items.map((item) => (
        <div
          key={item.id}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
            padding: "8px",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px",
            background:
              item.id === selectedId
                ? "rgba(var(--accent-rgb),0.09)"
                : "rgba(255,255,255,0.04)",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                margin: 0,
                color: "#e2e8f0",
                fontSize: "12px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {item.name}
            </p>
            <p
              style={{ margin: "2px 0 0", color: "#64748b", fontSize: "10px" }}
            >
              {new Date(item.createdAt).toLocaleString()} ·{" "}
              {(item.size / (1024 * 1024)).toFixed(1)} MB
            </p>
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              onClick={() => onUse(item)}
              title="Use this upload"
              style={{
                ...buttonBase,
                padding: "7px 9px",
                color: "var(--accent)",
                border: "1px solid rgba(var(--accent-rgb),0.35)",
                background: "rgba(var(--accent-rgb),0.08)",
              }}
            >
              <Eye size={13} /> Use
            </button>
            <button
              type="button"
              onClick={() => onDelete(item)}
              title="Delete this upload"
              style={{
                ...buttonBase,
                padding: "7px 9px",
                color: "#ef4444",
                border: "1px solid rgba(239,68,68,0.35)",
                background: "rgba(239,68,68,0.08)",
              }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
