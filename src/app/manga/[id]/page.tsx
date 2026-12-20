"use client";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { ArrowLeft, AlertCircle, RotateCcw, ChevronDown } from "lucide-react";
import { useFetchWithTimeout } from "@/hooks/useFetchWithTimeout";
import { MangaChapter } from "@/types/manga";
import { useAnime } from "@/context/AnimeContext";

async function fetchChapterList(mangaId: string): Promise<MangaChapter[]> {
  const res = await fetch(`/api/manga?type=chapters&mangaId=${mangaId}`);
  if (!res.ok) throw new Error("Chapter list unavailable");
  const json = await res.json();
  return json.data || [];
}

async function fetchPages(chapterId: string): Promise<string[]> {
  const res = await fetch(`/api/manga?type=pages&chapterId=${chapterId}`);
  if (!res.ok) throw new Error("Pages unavailable");
  const json = await res.json();
  return json.data || [];
}

export default function MangaReaderPage() {
  const params = useParams();
  const mangaId = params?.id as string;
  const { recordReadProgress } = useAnime();
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [selectorOpen, setSelectorOpen] = useState(false);

  const {
    data: chapters,
    loading: chaptersLoading,
    error: chaptersError,
    retry: retryChapters,
  } = useFetchWithTimeout<MangaChapter[]>({
    fetcher: () => fetchChapterList(mangaId),
    fallback: [],
    errorMessage: "Chapter list blocked — check your connection and retry.",
    deps: [mangaId],
  });

  useEffect(() => {
    if (!activeChapterId && chapters.length > 0) {
      setActiveChapterId(chapters[0].id);
    }
  }, [chapters, activeChapterId]);

  const {
    data: pages,
    loading: pagesLoading,
    error: pagesError,
    retry: retryPages,
  } = useFetchWithTimeout<string[]>({
    fetcher: () => (activeChapterId ? fetchPages(activeChapterId) : Promise.resolve([])),
    fallback: [],
    errorMessage: "Pages blocked — the MangaDex image server may be down for your connection.",
    deps: [activeChapterId],
  });

  useEffect(() => {
    if (!activeChapterId || pagesLoading || pages.length === 0) return;
    const chapter = chapters.find((c) => c.id === activeChapterId);
    recordReadProgress({
      mangaId,
      title: chapter ? `Chapter ${chapter.chapter}` : "Manga",
      coverUrl: pages[0] || "",
      chapterId: activeChapterId,
      chapterNumber: chapter?.chapter || "?",
      updatedAt: Date.now(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapterId, pagesLoading, pages.length]);

  const activeIndex = chapters.findIndex((c) => c.id === activeChapterId);

  return (
    <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", color: "#e2e8f0" }}>
      <Navbar />
      <main style={{ maxWidth: "800px", margin: "0 auto", width: "100%", padding: "32px 16px", flex: 1 }}>
        <Link href="/manga" style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "#94a3b8", textDecoration: "none", fontSize: "12px", fontWeight: "700", textTransform: "uppercase", marginBottom: "20px" }}>
          <ArrowLeft size={16} /> Back to Library
        </Link>

        {/* Chapter selector */}
        <div style={{ position: "relative", marginBottom: "20px" }}>
          <button
            onClick={() => setSelectorOpen((o) => !o)}
            disabled={chaptersLoading || chapters.length === 0}
            style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderRadius: "12px", background: "rgba(13,20,26,0.2)", backdropFilter: "blur(10px)", border: "1px solid rgba(245,158,11,0.3)", color: "#f59e0b", fontWeight: "700", cursor: "pointer" }}
          >
            <span>
              {chaptersLoading
                ? "Loading chapters..."
                : chapters.length === 0
                ? "No chapters available"
                : `Chapter ${chapters[activeIndex]?.chapter ?? "?"}${
                    chapters[activeIndex]?.lang && chapters[activeIndex]?.lang !== "en"
                      ? ` (${chapters[activeIndex]?.lang})`
                      : ""
                  }`}
            </span>
            <ChevronDown size={16} />
          </button>
          {selectorOpen && chapters.length > 0 && (
            <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 10, maxHeight: "280px", overflowY: "auto", background: "rgba(13,20,26,0.97)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: "12px", marginTop: "6px" }}>
              {chapters.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setActiveChapterId(c.id);
                    setSelectorOpen(false);
                  }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 16px", background: c.id === activeChapterId ? "rgba(245,158,11,0.15)" : "transparent", border: "none", color: "#e2e8f0", cursor: "pointer", fontSize: "13px" }}
                >
                  Chapter {c.chapter} {c.title ? `— ${c.title}` : ""}
                </button>
              ))}
            </div>
          )}
        </div>

        {chaptersError && !chaptersLoading && (
          <div style={{ padding: "16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", border: "1px solid rgba(245,158,11,0.3)", borderRadius: "12px", background: "rgba(245,158,11,0.1)", marginBottom: "20px", color: "#f59e0b", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <AlertCircle size={20} />
              <span style={{ fontSize: "13px", fontWeight: "700" }}>{chaptersError}</span>
            </div>
            <button onClick={retryChapters} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 14px", borderRadius: "999px", background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.4)", color: "#f59e0b", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
              <RotateCcw size={13} /> Retry
            </button>
          </div>
        )}

        {pagesError && !pagesLoading && (
          <div style={{ padding: "16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", border: "1px solid rgba(245,158,11,0.3)", borderRadius: "12px", background: "rgba(245,158,11,0.1)", marginBottom: "20px", color: "#f59e0b", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <AlertCircle size={20} />
              <span style={{ fontSize: "13px", fontWeight: "700" }}>{pagesError}</span>
            </div>
            <button onClick={retryPages} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 14px", borderRadius: "999px", background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.4)", color: "#f59e0b", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
              <RotateCcw size={13} /> Retry
            </button>
          </div>
        )}

        {!chaptersLoading && !chaptersError && chapters.length === 0 && (
          <p style={{ color: "#64748b", fontSize: "13px", textAlign: "center", padding: "40px 0" }}>
            This title doesn&apos;t have any chapters uploaded to MangaDex yet.
          </p>
        )}

        {/* Vertical page reader */}
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {pagesLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton-pulse" style={{ width: "100%", aspectRatio: "0.7", borderRadius: "8px", background: "rgba(13,20,26,0.16)", backdropFilter: "blur(10px)" }} />
              ))
            : pages.map((src, i) => (
                <img key={i} src={src} alt={`Page ${i + 1}`} loading="lazy" style={{ width: "100%", display: "block" }} />
              ))}
        </div>

        {/* Next/prev chapter nav */}
        {chapters.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 24px", borderRadius: "12px", background: "rgba(13, 20, 26, 0.32)", marginTop: "24px" }}>
            <button
              onClick={() => activeIndex > 0 && setActiveChapterId(chapters[activeIndex - 1].id)}
              disabled={activeIndex <= 0}
              style={{ padding: "8px 16px", background: "rgba(255,255,255,0.05)", color: activeIndex <= 0 ? "#475569" : "#fff", border: "none", borderRadius: "8px", cursor: activeIndex <= 0 ? "not-allowed" : "pointer" }}
            >
              Prev Chapter
            </button>
            <button
              onClick={() => activeIndex < chapters.length - 1 && setActiveChapterId(chapters[activeIndex + 1].id)}
              disabled={activeIndex >= chapters.length - 1}
              style={{ padding: "8px 16px", background: "rgba(255,255,255,0.05)", color: activeIndex >= chapters.length - 1 ? "#475569" : "#fff", border: "none", borderRadius: "8px", cursor: activeIndex >= chapters.length - 1 ? "not-allowed" : "pointer" }}
            >
              Next Chapter
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
