"use client";
import React, { useEffect, useRef, useState } from "react";
import Navbar from "@/components/Navbar";
import GetStartedModal from "@/components/GetStartedModal";
import UpcomingAnime from "@/components/anime/UpcomingAnime";
import MonthCalendar from "@/components/anime/MonthCalendar";
import VideoText from "@/components/VideoText";
import { ChevronDown } from "lucide-react";
import {
  HeroVideo,
  CropRect,
  DEFAULT_CROP,
  VideoSourceType,
} from "@/types/siteConfig";
import { drawCroppedRotatedFrame } from "@/lib/videoCanvas";
import ExternalVideoFrame from "@/components/ExternalVideoFrame";
import { isDirectVideoUrl } from "@/lib/videoUrl";
import { resolveVideoUrl } from "@/lib/localVideoStore";

const DEFAULT_HERO: HeroVideo = {
  url: "/hero-loop.mp4",
  sourceType: "blob",
  trimStart: 0,
  trimEnd: 0,
  muted: true,
  rotate: 0,
  crop: DEFAULT_CROP,
};

// This is the START page — a one-time entry/splash experience. The
// actual browsing hub (carousel + latest episodes) lives at /home,
// reached via the Get Started -> Anime flow below.
export default function StartPage() {
  const [showModal, setShowModal] = useState(false);
  const [background, setBackground] = useState<HeroVideo>(DEFAULT_HERO);
  const [textVideo, setTextVideo] = useState<HeroVideo>({
    ...DEFAULT_HERO,
    url: "/text-loop.mp4",
  });
  const [backgroundSrc, setBackgroundSrc] = useState(DEFAULT_HERO.url);
  const [textVideoSrc, setTextVideoSrc] = useState(DEFAULT_HERO.url);

  useEffect(() => {
    fetch("/api/admin/config")
      .then((r) => r.json())
      .then((d) => {
        if (d.config?.background) setBackground(d.config.background);
        if (d.config?.textVideo) setTextVideo(d.config.textVideo);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    resolveVideoUrl(background)
      .then((url) => {
        if (cancelled) return;
        objectUrl = url.startsWith("blob:") ? url : "";
        setBackgroundSrc(url);
      })
      .catch(() => setBackgroundSrc(background.url));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [background]);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    resolveVideoUrl(textVideo)
      .then((url) => {
        if (cancelled) return;
        objectUrl = url.startsWith("blob:") ? url : "";
        setTextVideoSrc(url);
      })
      .catch(() => setTextVideoSrc(textVideo.url));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [textVideo]);

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100vh",
        backgroundColor: "var(--bg)",
        color: "#e2e8f0",
      }}
    >
      <HeroBackgroundVideo
        src={backgroundSrc}
        trimStart={background.trimStart}
        trimEnd={background.trimEnd}
        crop={background.crop}
        rotate={background.rotate}
        muted={background.muted}
        sourceType={background.sourceType}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
        }}
      >
        <Navbar />

        {/* Hero */}
        <section
          style={{
            position: "relative",
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse at center, rgba(4,5,7,0.45) 0%, rgba(4,5,7,0.05) 65%)",
              zIndex: 0,
              pointerEvents: "none",
            }}
          />

          <div
            style={{
              position: "relative",
              zIndex: 1,
              maxWidth: "1200px",
              margin: "0 auto",
              padding: "0 24px",
              width: "100%",
              textAlign: "center",
            }}
            className="fade-in-up"
          >
            <VideoText
              text="HEVAN"
              videoSrc={textVideoSrc}
              trimStart={textVideo.trimStart}
              trimEnd={textVideo.trimEnd}
              crop={textVideo.crop}
              rotate={textVideo.rotate}
              muted={textVideo.muted}
              sourceType={textVideo.sourceType}
            />
            <p
              style={{
                color: "#94a3b8",
                fontSize: "16px",
                maxWidth: "480px",
                margin: "16px auto 0",
              }}
            >
              Stream anime and read manga in one place — fast, ad-aware, and
              built to work even when your connection isn&apos;t.
            </p>
          </div>

          <button
            onClick={() => {
              const el = document.getElementById("get-started-section");
              el?.scrollIntoView({ behavior: "smooth" });
            }}
            aria-label="Scroll down"
            style={{
              position: "absolute",
              bottom: "32px",
              zIndex: 1,
              background: "none",
              border: "none",
              color: "var(--accent)",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <span
              style={{
                fontSize: "10px",
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                color: "#64748b",
              }}
            >
              Scroll
            </span>
            <ChevronDown size={22} className="skeleton-pulse" />
          </button>
        </section>

        {/* Get Started */}
        <section
          id="get-started-section"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "80px 24px 48px",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              fontSize: "clamp(28px, 5vw, 44px)",
              fontWeight: "900",
              marginBottom: "16px",
              maxWidth: "600px",
            }}
          >
            Ready to dive in?
          </h2>
          <p
            style={{
              color: "#94a3b8",
              fontSize: "14px",
              maxWidth: "440px",
              marginBottom: "32px",
            }}
          >
            Pick anime or manga and jump straight into the catalog.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="glass-panel-teal"
            style={{
              padding: "16px 40px",
              borderRadius: "999px",
              color: "#fff",
              fontWeight: "800",
              fontSize: "13px",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              border: "none",
              cursor: "pointer",
            }}
          >
            Get Started
          </button>
        </section>

        {showModal && <GetStartedModal onClose={() => setShowModal(false)} />}

        {/* Only new-upcoming-anime info and a past/next month premiere
            calendar live on this page, as requested — the browsing hub
            (trending carousel, latest episodes) is at /home instead. */}
        <main style={{ width: "100%", padding: "0 24px 60px", flex: 1 }}>
          <UpcomingAnime />
          <MonthCalendar />
        </main>
      </div>
    </div>
  );
}

function HeroBackgroundVideo({
  src,
  trimStart,
  trimEnd,
  crop,
  rotate,
  muted,
  sourceType,
}: {
  src: string;
  trimStart: number;
  trimEnd: number;
  crop: CropRect;
  rotate: 0 | 90 | 180 | 270;
  muted: boolean;
  sourceType?: VideoSourceType;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const external = sourceType === "url" && !isDirectVideoUrl(src);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (external || !src || !video || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;

    // Arrow functions keep TypeScript's non-null narrowing of `canvas`,
    // `video` and `ctx` inside these closures (hoisted `function` declarations
    // do not, which is what caused the TS18047 errors).
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
    };
    resize();
    window.addEventListener("resize", resize);

    const handleTimeUpdate = () => {
      if (trimEnd && video.currentTime >= trimEnd) {
        video.currentTime = trimStart;
      }
    };

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      ctx.save();
      ctx.scale(dpr, dpr);
      drawCroppedRotatedFrame(
        ctx,
        video,
        crop,
        rotate,
        0,
        0,
        canvas.width / dpr,
        canvas.height / dpr,
      );
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };

    video.currentTime = trimStart;
    video.muted = muted;
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.play().catch(() => {});
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      video.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, [src, trimStart, trimEnd, crop, rotate, muted, external]);

  if (external)
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          opacity: 0.65,
          pointerEvents: "none",
        }}
      >
        <ExternalVideoFrame src={src} muted={muted} />
      </div>
    );

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 0,
        opacity: 0.65,
        pointerEvents: "none",
      }}
    >
      <video
        ref={videoRef}
        src={src}
        loop
        playsInline
        style={{ display: "none" }}
      />
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />
    </div>
  );
}
