"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Dices, Power, Sparkles } from "lucide-react";
import type { AdminGirlCharacter, AdminGirlConfig } from "@/types/siteConfig";
import { fetchRandomAnimeGirl } from "@/lib/orb";

// A static portrait can't be re-posed like a rigged model, so "signature
// moves" are motion effects applied to the portrait — bounce, spin, wave,
// salute-pop, shy shake, sparkle — with a matching line of dialogue.
const MOVES = [
  { id: "bounce", line: "Let's get to work, Admin-sama!" },
  { id: "spin", line: "Ta-da~ ✨" },
  { id: "wave", line: "Hi hi! Need anything?" },
  { id: "pop", line: "Admin on duty! Salute!" },
  { id: "shy", line: "D-don't stare so much…" },
  { id: "sparkle", line: "Everything looks sparkly today!" },
] as const;
type MoveId = (typeof MOVES)[number]["id"] | "idle";

/** Other components can make her talk: window.dispatchEvent(new CustomEvent("hevan-girl-say", { detail: "text" })) */
export function girlSay(text: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("hevan-girl-say", { detail: text }));
}

function useGirlMoves(active: boolean, fixedLine?: string) {
  const [move, setMove] = useState<MoveId>("idle");
  const [line, setLine] = useState<string>("");
  const last = useRef<MoveId>("idle");
  const lineTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showLine = useCallback((text: string, ms = 4500) => {
    setLine(text);
    if (lineTimer.current) clearTimeout(lineTimer.current);
    if (ms > 0) lineTimer.current = setTimeout(() => setLine(""), ms);
  }, []);

  useEffect(() => {
    if (!active) return;
    const perform = () => {
      const options = MOVES.filter((m) => m.id !== last.current);
      const pick = options[Math.floor(Math.random() * options.length)];
      last.current = pick.id;
      setMove(pick.id);
      if (!fixedLine) showLine(pick.line);
      setTimeout(() => setMove("idle"), 1700);
    };
    const first = setTimeout(perform, 1500);
    const timer = setInterval(perform, 7000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [active, fixedLine, showLine]);

  useEffect(() => {
    const onSay = (e: Event) => showLine(String((e as CustomEvent).detail || ""));
    window.addEventListener("hevan-girl-say", onSay);
    return () => window.removeEventListener("hevan-girl-say", onSay);
  }, [showLine]);

  useEffect(() => () => { if (lineTimer.current) clearTimeout(lineTimer.current); }, []);
  return { move, line: fixedLine || line };
}

function Portrait({ character, width, move }: { character: AdminGirlCharacter; width: number; move: MoveId }) {
  return (
    <div className="z-girl-float" style={{ width }}>
      <div className={`z-girl-portrait z-girl-move-${move}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={character.image} alt={character.name} draggable={false} referrerPolicy="no-referrer" />
      </div>
      {move === "sparkle" && <div className="z-girl-fx" aria-hidden><i style={{ left: "6%", top: "30%" }}>✨</i><i style={{ right: "4%", top: "12%", animationDelay: "0.25s" }}>✨</i><i style={{ left: "40%", top: "-4%", animationDelay: "0.5s" }}>⭐</i></div>}
      {move === "shy" && <div className="z-girl-fx" aria-hidden><i style={{ left: "10%", top: "20%" }}>💗</i><i style={{ right: "8%", top: "34%", animationDelay: "0.3s" }}>💗</i></div>}
    </div>
  );
}

/** The gatekeeper shown on the entrance prompt and the admin login. */
export function GirlGreeter({ character, line, width = 104 }: { character: AdminGirlCharacter; line: string; width?: number }) {
  const { move } = useGirlMoves(true, line);
  return (
    <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
      <div className="z-girl-bubble z-girl-bubble-static">{line}</div>
      <Portrait character={character} width={width} move={move} />
      <div style={{ fontSize: "10px", color: "#94a3b8", fontWeight: 700 }}>{character.name}{character.series ? ` · ${character.series}` : ""}</div>
    </div>
  );
}

interface AssistantProps {
  girl: AdminGirlConfig;
  onChange: (next: AdminGirlConfig) => Promise<void>;
}

/** The floating admin assistant (admin panel only): on / off / random. */
export default function AdminGirl({ girl, onChange }: AssistantProps) {
  const [busy, setBusy] = useState(false);
  const active = girl.enabled && !!girl.character;
  const { move, line } = useGirlMoves(active);

  async function run(fn: () => Promise<AdminGirlConfig>) {
    setBusy(true);
    try {
      await onChange(await fn());
    } catch {
      girlSay("Hmm, that didn't work… could you try again?");
    } finally {
      setBusy(false);
    }
  }
  const random = () => run(async () => ({ enabled: true, character: await fetchRandomAnimeGirl() }));
  const toggle = () =>
    run(async () => {
      if (girl.enabled) return { ...girl, enabled: false };
      return { enabled: true, character: girl.character ?? (await fetchRandomAnimeGirl()) };
    });

  if (!girl.enabled || !girl.character) {
    return (
      <button className="z-girl-summon glass-panel-teal" onClick={toggle} disabled={busy} aria-label="Summon the admin assistant">
        <Sparkles size={15} /> {busy ? "Summoning…" : "Summon assistant"}
      </button>
    );
  }

  return (
    <div className="z-girl-dock" aria-live="polite">
      {line && <div className="z-girl-bubble">{line}</div>}
      <Portrait character={girl.character} width={132} move={move} />
      <div className="z-girl-tag glass-panel">
        <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{girl.character.name}</span>
        <button onClick={random} disabled={busy} title="Random girl" aria-label="Pick a random girl"><Dices size={14} /></button>
        <button onClick={toggle} disabled={busy} title="Turn off" aria-label="Turn the assistant off"><Power size={14} /></button>
      </div>
    </div>
  );
}
