import { Manga } from "@/types/manga";

// Hardcoded offline cache for the manga catalog. Injected whenever the
// MangaDex fetch fails or exceeds the timeout in lib/mangadex.ts.
export const FALLBACK_MANGA: Manga[] = [
  {
    id: "a1c7c817-4e59-43b7-9365-09675a149a6f",
    title: "Solo Leveling",
    status: "Completed",
    coverUrl:
      "https://cdn.myanimelist.net/images/manga/3/222295l.webp",
  },
  {
    id: "b0b721ff-c388-4486-aa0f-c2b0bb321512",
    title: "Chainsaw Man",
    status: "Ongoing",
    coverUrl:
      "https://cdn.myanimelist.net/images/manga/3/216464l.webp",
  },
  {
    id: "196c26d7-4b21-4a80-b46d-e97a41cb5f4b",
    title: "Jujutsu Kaisen",
    status: "Ongoing",
    coverUrl:
      "https://cdn.myanimelist.net/images/manga/2/258245l.webp",
  },
  {
    id: "6b958786-3fed-4055-b58b-b45c99f2216e",
    title: "One Piece",
    status: "Ongoing",
    coverUrl:
      "https://cdn.myanimelist.net/images/manga/2/253146l.webp",
  },
];
