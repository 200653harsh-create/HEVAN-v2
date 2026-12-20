"use client";
import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import MangaCard from "@/components/manga/MangaCard";
import LoadMoreButton from "@/components/LoadMoreButton";
import { AlertCircle, RotateCcw, Search } from "lucide-react";
import { usePaged } from "@/hooks/usePaged";
import { fetchMangaPage } from "@/lib/mangaClient";
import { FALLBACK_MANGA } from "@/data/failsafe/mangaFailsafe";
import type { Manga } from "@/types/manga";

const keyOf = (m: Manga) => m.id;

export default function MangaPage() {
  const [search, setSearch] = useState("");
  const { items, loading, loadingMore, error, hasNext, loadMore, retry } = usePaged<Manga>(
    (page) => fetchMangaPage(search, page),
    [search],
    keyOf,
    { debounceMs: 450 }
  );
  const offline = error !== null && items.length === 0;
  const shown = offline ? FALLBACK_MANGA : items;

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ maxWidth: "1280px", margin: "0 auto", width: "100%", padding: "40px 24px", flex: 1 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "16px", marginBottom: "30px" }}>
          <h1 style={{ fontSize: "22px", fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.1em", margin: 0 }}>
            Manga <span style={{ color: "#f59e0b" }}>Library</span>
          </h1>
          <div style={{ position: "relative", width: "100%", maxWidth: "340px" }}>
            <input type="text" placeholder="Search manga…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: "100%", background: "rgba(13,20,26,0.2)", backdropFilter: "blur(10px)", borderRadius: "99px", padding: "10px 16px 10px 38px", fontSize: "13px", color: "#fff", outline: "none", border: "1px solid rgba(245,158,11,0.3)" }} />
            <Search size={16} color="#64748b" style={{ position: "absolute", left: "14px", top: "12px" }} />
          </div>
        </div>

        {error && (
          <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", border: "1px solid rgba(245,158,11,0.3)", borderRadius: "12px", background: "rgba(245,158,11,0.1)", marginBottom: "20px", color: "#f59e0b", flexWrap: "wrap" }}>
            <span style={{ display: "flex", gap: "10px", alignItems: "center", fontSize: "13px", fontWeight: 700 }}><AlertCircle size={18} /> {offline ? "Network blocked. Showing the offline cache." : error}</span>
            <button onClick={retry} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 14px", borderRadius: "999px", background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.4)", color: "#f59e0b", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}><RotateCcw size={13} /> Retry</button>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "20px" }}>
          {loading
            ? Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton-pulse glass-card" style={{ aspectRatio: "3/4.6", borderRadius: "16px" }} />)
            : shown.map((m) => <MangaCard key={m.id} manga={m} />)}
        </div>
        {!loading && shown.length === 0 && !error && <p style={{ textAlign: "center", color: "#64748b", fontSize: "13px", marginTop: "30px" }}>No manga found.</p>}

        {!offline && !loading && <LoadMoreButton hasNext={hasNext} loading={loadingMore} count={shown.length} onClick={loadMore} accent="#f59e0b" />}
      </main>
    </div>
  );
}
