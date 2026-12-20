"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Tv, BookOpen, Home, Search, Bookmark, Menu, X } from "lucide-react";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const links = (
    <>
      <Link href="/home" onClick={() => setOpen(false)} style={{ color: "#94a3b8", textDecoration: "none", display: "flex", gap: "6px" }}>
        <Home size={15} color="var(--accent)" /> Home
      </Link>
      <Link href="/catalog" onClick={() => setOpen(false)} style={{ color: "#94a3b8", textDecoration: "none", display: "flex", gap: "6px" }}>
        <Tv size={15} color="var(--accent)" /> Anime
      </Link>
      <Link href="/manga" onClick={() => setOpen(false)} style={{ color: "#94a3b8", textDecoration: "none", display: "flex", gap: "6px" }}>
        <BookOpen size={15} color="#f59e0b" /> Manga
      </Link>
      <Link href="/search" onClick={() => setOpen(false)} style={{ color: "#94a3b8", textDecoration: "none", display: "flex", gap: "6px" }}>
        <Search size={15} color="var(--accent)" /> Search
      </Link>
      <Link href="/profile" onClick={() => setOpen(false)} style={{ color: "#94a3b8", textDecoration: "none", display: "flex", gap: "6px" }}>
        <Bookmark size={15} color="#f59e0b" /> My List
      </Link>
    </>
  );

  return (
    <header className="glass-panel" style={{ position: "sticky", top: 0, zIndex: 50, borderBottom: "1px solid rgba(var(--accent-rgb), 0.15)" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative" }}>
        <Link href="/" style={{ fontSize: "18px", fontWeight: "900", letterSpacing: "0.2em", color: "var(--accent)", textDecoration: "none", textShadow: "0 0 15px rgba(var(--accent-rgb),0.5)" }}>
          HEVAN
        </Link>

        <nav
          className={`z-navbar-links${open ? " z-navbar-links-open" : ""}`}
          style={{ display: "flex", gap: "24px", alignItems: "center", fontSize: "13px", fontWeight: "700", textTransform: "uppercase" }}
        >
          {links}
        </nav>

        <button
          className="z-navbar-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", padding: "4px" }}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
