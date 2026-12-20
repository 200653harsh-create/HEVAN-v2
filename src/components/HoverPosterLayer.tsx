"use client";

import React from "react";
import { useHoverPoster } from "@/context/HoverPosterContext";

export default function HoverPosterLayer() {
  const { hoverImage } = useHoverPoster();

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        opacity: hoverImage ? 1 : 0,
        transition: "opacity 0.35s ease",
      }}
    >
      {hoverImage && (
        <>
          <img
            src={hoverImage}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "blur(2px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(4,5,7,0.45)",
            }}
          />
        </>
      )}
    </div>
  );
}
