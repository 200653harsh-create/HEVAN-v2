import { Anime } from "@/types/anime";

// Hardcoded offline cache. Injected whenever the Jikan fetch fails or
// exceeds the timeout in lib/jikan.ts. DO NOT remove — this is what keeps
// the catalog usable on connections that throttle/block Jikan.
export const FALLBACK_ANIME: Anime[] = [
  {
    mal_id: 5114,
    title: "Fullmetal Alchemist: Brotherhood",
    score: 9.1,
    episodes: 64,
    status: "Finished Airing",
    images: {
      webp: {
        large_image_url:
          "https://cdn.myanimelist.net/images/anime/1208/94745l.webp",
      },
    },
  },
  {
    mal_id: 40748,
    title: "Jujutsu Kaisen",
    score: 8.6,
    episodes: 24,
    status: "Finished Airing",
    images: {
      webp: {
        large_image_url:
          "https://cdn.myanimelist.net/images/anime/1171/109222l.webp",
      },
    },
  },
  {
    mal_id: 21,
    title: "One Piece",
    score: 8.7,
    episodes: 1100,
    status: "Currently Airing",
    images: {
      webp: {
        large_image_url:
          "https://cdn.myanimelist.net/images/anime/1244/138851l.webp",
      },
    },
  },
  {
    mal_id: 16498,
    title: "Attack on Titan",
    score: 8.5,
    episodes: 25,
    status: "Finished Airing",
    images: {
      webp: {
        large_image_url:
          "https://cdn.myanimelist.net/images/anime/10/47347l.webp",
      },
    },
  },
  {
    mal_id: 38000,
    title: "Demon Slayer: Kimetsu no Yaiba",
    score: 8.5,
    episodes: 26,
    status: "Finished Airing",
    images: {
      webp: {
        large_image_url:
          "https://cdn.myanimelist.net/images/anime/1286/99889l.webp",
      },
    },
  },
  {
    mal_id: 1535,
    title: "Death Note",
    score: 8.6,
    episodes: 37,
    status: "Finished Airing",
    images: {
      webp: {
        large_image_url:
          "https://cdn.myanimelist.net/images/anime/9/9453l.webp",
      },
    },
  },
];
