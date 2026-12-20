"use client";
import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { Bookmark, History, BookOpen } from "lucide-react";
import { useAnime } from "@/context/AnimeContext";

function Section({
  icon,
  title,
  color,
  children,
  empty,
}: {
  icon: React.ReactNode;
  title: string;
  color: string;
  children: React.ReactNode;
  empty: boolean;
}) {
  return (
    <section style={{ marginBottom: "40px" }}>
      <h2 style={{ fontSize: "14px", fontWeight: "900", textTransform: "uppercase", color, marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
        {icon} {title}
      </h2>
      {empty ? (
        <p style={{ color: "#64748b", fontSize: "13px" }}>Nothing here yet.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "16px" }}>
          {children}
        </div>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const { watchlist, history, readlist } = useAnime();

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "var(--bg)", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ maxWidth: "1200px", margin: "0 auto", width: "100%", padding: "40px 24px", flex: 1 }}>
        <h1 style={{ fontSize: "22px", fontWeight: "900", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "8px" }}>
          My <span style={{ color: "var(--accent)" }}>List</span>
        </h1>
        <p style={{ color: "#64748b", fontSize: "12px", marginBottom: "36px" }}>
          Stored locally on this device — sign-in and cross-device sync coming soon.
        </p>

        <Section icon={<History size={16} />} title="Continue Watching" color="var(--accent)" empty={history.length === 0}>
          {history.map((h) => (
            <Link key={h.malId} href={`/watch/${h.malId}`} style={{ textDecoration: "none", borderRadius: "12px", overflow: "hidden", background: "rgba(13,20,26,0.16)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ width: "100%", aspectRatio: "3/4", background: "#0b0f14" }}>
                {h.image && <img src={h.image} alt={h.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              </div>
              <div style={{ padding: "10px" }}>
                <p style={{ fontSize: "12px", fontWeight: "700", color: "#fff", margin: 0 }} className="line-clamp-2">{h.title}</p>
                <p style={{ fontSize: "11px", color: "var(--accent)", margin: "4px 0 0" }}>Ep {h.episode}{h.totalEpisodes ? ` / ${h.totalEpisodes}` : ""}</p>
              </div>
            </Link>
          ))}
        </Section>

        <Section icon={<Bookmark size={16} />} title="Anime Watchlist" color="var(--accent)" empty={watchlist.length === 0}>
          {watchlist.map((a) => (
            <Link key={a.mal_id} href={`/watch/${a.mal_id}`} style={{ textDecoration: "none", borderRadius: "12px", overflow: "hidden", background: "rgba(13,20,26,0.16)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ width: "100%", aspectRatio: "3/4" }}>
                <img src={a.images?.webp?.large_image_url} alt={a.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <p style={{ fontSize: "12px", fontWeight: "700", color: "#fff", padding: "10px", margin: 0 }} className="line-clamp-2">{a.title}</p>
            </Link>
          ))}
        </Section>

        <Section icon={<BookOpen size={16} />} title="Manga Reading List" color="#f59e0b" empty={readlist.length === 0}>
          {readlist.map((m) => (
            <Link key={m.id} href={`/manga/${m.id}`} style={{ textDecoration: "none", borderRadius: "12px", overflow: "hidden", background: "rgba(13,20,26,0.16)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ width: "100%", aspectRatio: "3/4", background: "#0b0f14" }}>
                {m.coverUrl && <img src={m.coverUrl} alt={m.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              </div>
              <p style={{ fontSize: "12px", fontWeight: "700", color: "#fff", padding: "10px", margin: 0 }} className="line-clamp-2">{m.title}</p>
            </Link>
          ))}
        </Section>
      </main>
    </div>
  );
}
