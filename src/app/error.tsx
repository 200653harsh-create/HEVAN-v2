"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production, wire this to real error logging (Sentry, etc.)
    console.error(error);
  }, [error]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        gap: "16px",
        backgroundColor: "var(--bg)",
        color: "#e2e8f0",
        padding: "40px 24px",
        textAlign: "center",
      }}
    >
      <AlertTriangle size={40} color="#f59e0b" />
      <h1 style={{ fontSize: "24px", fontWeight: "900" }}>
        Something <span style={{ color: "#f59e0b" }}>Glitched</span>
      </h1>
      <p style={{ color: "#94a3b8", fontSize: "14px", maxWidth: "420px" }}>
        An unexpected error occurred. This has been logged — try again.
      </p>
      <button
        onClick={reset}
        style={{
          marginTop: "8px",
          padding: "10px 24px",
          borderRadius: "999px",
          background: "#f59e0b",
          color: "var(--bg)",
          fontSize: "13px",
          fontWeight: "700",
          border: "none",
          cursor: "pointer",
          textTransform: "uppercase",
        }}
      >
        Try Again
      </button>
    </div>
  );
}
