"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export default function LoadMoreButton({ hasNext, loading, count, onClick, accent = "var(--accent)" }: { hasNext: boolean; loading: boolean; count: number; onClick: () => void; accent?: string }) {
  if (count === 0) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", marginTop: "28px" }}>
      {hasNext ? (
        <button onClick={onClick} disabled={loading} className="glass-panel-teal" style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 34px", borderRadius: "999px", color: "#fff", fontWeight: 800, fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.05em", cursor: loading ? "wait" : "pointer", borderColor: accent }}>
          {loading && <Loader2 size={14} className="skeleton-pulse" />} {loading ? "Loading…" : "Load more"}
        </button>
      ) : (
        <span style={{ fontSize: "11px", color: "#64748b" }}>You&apos;ve reached the end.</span>
      )}
      <span style={{ fontSize: "10px", color: "#475569" }}>{count} shown</span>
    </div>
  );
}
