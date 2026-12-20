import Link from "next/link";
import Navbar from "@/components/Navbar";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "var(--bg)", color: "#e2e8f0" }}>
      <Navbar />
      <main
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          padding: "40px 24px",
          textAlign: "center",
        }}
      >
        <Compass size={40} color="var(--accent)" />
        <h1 style={{ fontSize: "28px", fontWeight: "900", letterSpacing: "0.05em" }}>
          404 — <span style={{ color: "var(--accent)" }}>Lost Signal</span>
        </h1>
        <p style={{ color: "#94a3b8", fontSize: "14px", maxWidth: "420px" }}>
          This title doesn&apos;t exist in our catalog, or the link is broken.
        </p>
        <Link
          href="/catalog"
          style={{
            marginTop: "8px",
            padding: "10px 24px",
            borderRadius: "999px",
            background: "var(--accent-dark)",
            color: "#fff",
            fontSize: "13px",
            fontWeight: "700",
            textDecoration: "none",
            textTransform: "uppercase",
          }}
        >
          Back to Catalog
        </Link>
      </main>
    </div>
  );
}
