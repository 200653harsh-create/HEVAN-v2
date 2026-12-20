"use client";

import React, { createContext, useContext, useState } from "react";

interface HoverPosterContextValue {
  hoverImage: string | null;
  setHoverImage: (url: string | null) => void;
}

const HoverPosterContext = createContext<HoverPosterContextValue | undefined>(undefined);

export function HoverPosterProvider({ children }: { children: React.ReactNode }) {
  const [hoverImage, setHoverImage] = useState<string | null>(null);
  return (
    <HoverPosterContext.Provider value={{ hoverImage, setHoverImage }}>
      {children}
    </HoverPosterContext.Provider>
  );
}

export function useHoverPoster() {
  const ctx = useContext(HoverPosterContext);
  if (!ctx) throw new Error("useHoverPoster must be used within HoverPosterProvider");
  return ctx;
}
