"use client";

import React from "react";
import { FACE_SVG, shapeMask } from "@/lib/orb";
import type { OrbAnim, OrbShape } from "@/context/SettingsContext";

interface Props {
  size: number;
  shape: OrbShape;
  anim: OrbAnim;
  imageUrl?: string;
}

/** The energy orb: animated swirl inside, pulsing rings + sparks outside. */
export default function OrbAvatar({ size, shape, anim, imageUrl }: Props) {
  const masked = shape === "cat" || shape === "dog";
  const photo = (shape === "anime" || shape === "image") && !!imageUrl;
  const mask = masked ? shapeMask(shape as "cat" | "dog") : undefined;

  return (
    <div className={`z-orb z-orb-anim-${anim}`} style={{ ["--orb-size" as string]: `${size}px` } as React.CSSProperties}>
      <div className="z-orb-shape">
        {masked ? (
          <div className="z-orb-body z-orb-masked" style={{ WebkitMaskImage: mask, maskImage: mask }}>
            <div className="z-orb-swirl" />
            <div className="z-orb-core" />
          </div>
        ) : photo ? (
          <div className="z-orb-body z-orb-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="" draggable={false} referrerPolicy="no-referrer" />
            <div className="z-orb-swirl z-orb-swirl-soft" />
          </div>
        ) : (
          <div className="z-orb-body">
            <div className="z-orb-swirl" />
            <div className="z-orb-core" />
          </div>
        )}
        {masked && (
          <svg className="z-orb-face" viewBox="0 0 100 100" aria-hidden dangerouslySetInnerHTML={{ __html: FACE_SVG[shape as "cat" | "dog"] }} />
        )}
      </div>
      <div className="z-orb-spark" aria-hidden>
        <i style={{ top: 0, left: "50%" }} />
        <i style={{ bottom: "8%", left: "12%" }} />
        <i style={{ top: "34%", right: 0 }} />
      </div>
    </div>
  );
}
