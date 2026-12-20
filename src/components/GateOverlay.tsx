"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Loader2, Lock } from "lucide-react";
import { GirlGreeter } from "@/components/AdminGirl";
import type { AdminGirlCharacter } from "@/types/siteConfig";

// Entrance prompt. Whether you're already let in is decided by the server
// (a signed httpOnly cookie tied to the current entrance code), not by
// anything the browser can forge.
export default function GateOverlay() {
  const [unlocked, setUnlocked] = useState(false);
  const [checked, setChecked] = useState(false);
  const [girl, setGirl] = useState<AdminGirlCharacter | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/gate/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setUnlocked(!!d.unlocked);
        setGirl(d.girl || null);
      })
      .catch(() => undefined)
      .finally(() => alive && setChecked(true));
    return () => { alive = false; };
  }, []);

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/gate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) setUnlocked(true);
      else setError(d.error || "Incorrect code — try again.");
    } catch {
      setError("Couldn't reach the server — check your connection and retry.");
    } finally {
      setSubmitting(false);
    }
  }

  if (unlocked) return null;

  // Until the server has answered, keep the page covered so locked visitors
  // never see a flash of the site.
  if (!checked) {
    return <div style={{ position: "fixed", inset: 0, zIndex: 999, background: "var(--bg)" }} />;
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(4, 5, 7, 0.55)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", padding: "24px", overflowY: "auto" }}>
      <form onSubmit={handleStart} className="glass-panel-teal" style={{ width: "100%", maxWidth: "370px", borderRadius: "22px", padding: "30px 28px", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
        {girl ? <GirlGreeter character={girl} line={error ? "Eh? That's not it… try again!" : "Password, please~"} /> : <Lock size={28} color="var(--accent)" />}
        <div>
          <h1 style={{ fontSize: "20px", fontWeight: 900, letterSpacing: "0.22em", color: "var(--accent)", margin: 0, textShadow: "0 0 15px rgba(var(--accent-rgb),0.5)" }}>HEVAN</h1>
          <p style={{ fontSize: "12px", color: "#94a3b8", marginTop: "8px" }}>Enter your access code to continue</p>
        </div>
        <input type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ACCESS CODE" autoFocus autoComplete="current-password" style={{ width: "100%", textAlign: "center", letterSpacing: "0.3em", background: "rgba(4,5,7,0.6)", border: "1px solid rgba(var(--accent-rgb),0.35)", borderRadius: "10px", padding: "12px 16px", color: "#fff", fontSize: "14px", fontWeight: 700, outline: "none" }} />
        {error && <p style={{ fontSize: "12px", color: "#fbbf24", margin: 0 }}>{error}</p>}
        <button type="submit" disabled={submitting || !code} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "12px 20px", borderRadius: "999px", background: submitting || !code ? "rgba(var(--accent-dark-rgb),0.4)" : "var(--accent-dark)", color: "#fff", fontWeight: 800, fontSize: "13px", textTransform: "uppercase", letterSpacing: "0.05em", border: "none", cursor: submitting || !code ? "not-allowed" : "pointer" }}>
          {submitting ? <Loader2 size={15} className="skeleton-pulse" /> : <ArrowRight size={15} />} Start
        </button>
      </form>
    </div>
  );
}
