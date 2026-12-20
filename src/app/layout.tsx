import type { Metadata } from "next";
import { AnimeProvider } from "@/context/AnimeContext";
import { HoverPosterProvider } from "@/context/HoverPosterContext";
import GateOverlay from "@/components/GateOverlay";
import HoverPosterLayer from "@/components/HoverPosterLayer";
import { SettingsProvider } from "@/context/SettingsContext";
import FloatingDock from "@/components/FloatingDock";
import SettingsPanel from "@/components/SettingsPanel";
import { themeInitScript } from "@/lib/themes";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "HEVAN — Stream Anime & Read Manga",
    template: "%s | HEVAN",
  },
  description:
    "HEVAN is an ultra-fast anime streaming and manga reading platform with a sleek cyberpunk design.",
  keywords: ["anime", "manga", "streaming", "watch anime", "read manga"],
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "HEVAN — Stream Anime & Read Manga",
    description: "Ultra-fast anime streaming and manga reading in one place.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HEVAN",
    description: "Ultra-fast anime streaming and manga reading in one place.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
      </head>
      <body>
        <SettingsProvider>
          <HoverPosterProvider>
            <AnimeProvider>
              <GateOverlay />
              <HoverPosterLayer />
              {children}
              <FloatingDock />
              <SettingsPanel />
            </AnimeProvider>
          </HoverPosterProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
