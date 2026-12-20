"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Tv, BookOpen, X } from "lucide-react";

export default function GetStartedModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(4,5,7,0.7)",
        backdropFilter: "blur(10px)",
        padding: "24px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel-teal fade-in-up"
        style={{
          width: "100%",
          maxWidth: "480px",
          borderRadius: "20px",
          padding: "32px 28px",
          position: "relative",
        }}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          style={{ position: "absolute", top: "16px", right: "16px", background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
        >
          <X size={20} />
        </button>

        <h2 style={{ fontSize: "18px", fontWeight: "900", textAlign: "center", marginBottom: "4px" }}>
          What are you here for?
        </h2>
        <p style={{ fontSize: "12px", color: "#94a3b8", textAlign: "center", marginBottom: "24px" }}>
          Pick one — you can always switch later from the navbar.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <button
            onClick={() => router.push("/home")}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
              padding: "24px 12px",
              borderRadius: "16px",
              background: "rgba(var(--accent-rgb),0.1)",
              border: "1px solid rgba(var(--accent-rgb),0.35)",
              color: "var(--accent)",
              cursor: "pointer",
              fontWeight: "800",
              fontSize: "13px",
              textTransform: "uppercase",
            }}
          >
            <Tv size={28} />
            Anime
          </button>
          <button
            onClick={() => router.push("/manga")}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
              padding: "24px 12px",
              borderRadius: "16px",
              background: "rgba(245,158,11,0.1)",
              border: "1px solid rgba(245,158,11,0.35)",
              color: "#f59e0b",
              cursor: "pointer",
              fontWeight: "800",
              fontSize: "13px",
              textTransform: "uppercase",
            }}
          >
            <BookOpen size={28} />
            Manga
          </button>
        </div>
      </div>
    </div>
  );
}
