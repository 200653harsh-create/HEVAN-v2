"use client";
import React from "react";
import { getVideoEmbedUrl } from "@/lib/videoUrl";

export default function ExternalVideoFrame({
  src,
  maskedText,
  muted = true,
}: {
  src: string;
  maskedText?: string;
  muted?: boolean;
}) {
  const embed = getVideoEmbedUrl(src, muted);
  if (!embed) return null;
  const safeText = maskedText?.replace(/[<>&]/g, "") || "";
  const mask = maskedText
    ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 260'><rect width='100%' height='100%' fill='transparent'/><text x='50%' y='54%' text-anchor='middle' dominant-baseline='middle' font-family='Arial,sans-serif' font-size='210' font-weight='900' fill='white'>${safeText}</text></svg>`)}") center / contain no-repeat`
    : undefined;
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        WebkitMask: mask,
        mask,
      }}
    >
      <iframe
        src={embed}
        title="Decorative video"
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        tabIndex={-1}
        style={{
          position: "absolute",
          border: 0,
          top: "50%",
          left: "50%",
          width: "177.78vh",
          minWidth: "100%",
          height: "56.25vw",
          minHeight: "100%",
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
