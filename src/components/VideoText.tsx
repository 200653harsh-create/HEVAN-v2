"use client";

import React, { useEffect, useRef } from "react";
import { CropRect, DEFAULT_CROP, VideoSourceType } from "@/types/siteConfig";
import { drawCroppedRotatedFrame } from "@/lib/videoCanvas";
import ExternalVideoFrame from "@/components/ExternalVideoFrame";
import { isDirectVideoUrl } from "@/lib/videoUrl";

interface Props {
  text: string;
  videoSrc: string;
  trimStart?: number;
  trimEnd?: number; // 0 = play to the video's natural end
  fontSize?: number;
  crop?: CropRect;
  rotate?: 0 | 90 | 180 | 270;
  muted?: boolean;
  sourceType?: VideoSourceType;
}

export default function VideoText({
  text,
  videoSrc,
  trimStart = 0,
  trimEnd = 0,
  fontSize = 120,
  crop = DEFAULT_CROP,
  rotate = 0,
  muted = true,
  sourceType,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const external = sourceType === "url" && !isDirectVideoUrl(videoSrc);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (external || !canvas || !video || !videoSrc) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;

    // Arrow functions (not hoisted declarations) so TypeScript keeps the
    // non-null narrowing of `canvas`, `video` and `ctx` inside these closures.
    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : 800;
      height = Math.round(width * 0.24);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);

      // Draw the text as the mask shape first.
      ctx.fillStyle = "#ffffff";
      const scaledFont = Math.min(fontSize, width / (text.length * 0.62));
      ctx.font = `900 ${scaledFont}px system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillText(text, width / 2, height / 2);

      // Draw video only inside the text shape so it never covers the lettering.
      ctx.globalCompositeOperation = "source-atop";
      drawCroppedRotatedFrame(ctx, video, crop, rotate, 0, 0, width, height);
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };

    const handleLoop = () => {
      if (trimEnd && video.currentTime >= trimEnd) {
        video.currentTime = trimStart;
      }
    };

    video.addEventListener("timeupdate", handleLoop);
    video.currentTime = trimStart;
    video.muted = muted;
    video.play().catch(() => {
      // Autoplay can be blocked before interaction; it will play once allowed.
    });
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      video.removeEventListener("timeupdate", handleLoop);
    };
  }, [
    videoSrc,
    trimStart,
    trimEnd,
    text,
    fontSize,
    crop,
    rotate,
    muted,
    external,
  ]);

  if (external) {
    return (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "clamp(110px, 24vw, 260px)",
        }}
      >
        <ExternalVideoFrame src={videoSrc} maskedText={text} muted={muted} />
      </div>
    );
  }

  return (
    <div style={{ width: "100%" }}>
      {videoSrc && (
        <video
          ref={videoRef}
          src={videoSrc}
          loop
          playsInline
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            opacity: 0,
            pointerEvents: "none",
          }}
        />
      )}
      <canvas ref={canvasRef} />
    </div>
  );
}
