import type { OrbCharacter } from "@/context/SettingsContext";
import { gql } from "@/lib/anilist";

export interface DockItemDef { id: string; label: string }

export const BUILTIN_ITEMS: DockItemDef[] = [
  { id: "back", label: "Back" },
  { id: "forward", label: "Forward" },
  { id: "home", label: "Home" },
  { id: "catalog", label: "Catalogue" },
  { id: "search", label: "Search" },
  { id: "mylist", label: "My List" },
  { id: "manga", label: "Manga" },
  { id: "random", label: "Random anime" },
  { id: "top", label: "Back to top" },
  { id: "settings", label: "Settings" },
];

// Well-known, all-ages MyAnimeList ids for the "Random anime" button.
export const RANDOM_ANIME_IDS = [1, 20, 21, 1535, 5114, 9253, 11061, 16498, 30276, 31964, 32281, 34599, 38000, 40748, 44511, 52991, 5081, 11757, 22319, 28977, 2904, 1575, 6547, 918, 199, 4181, 10620, 23273, 35760, 37520];

const SVG_OPEN = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>";

const SHAPES = {
  cat: `${SVG_OPEN}<circle cx='50' cy='58' r='34'/><polygon points='15,44 20,6 46,26'/><polygon points='85,44 80,6 54,26'/></svg>`,
  dog: `${SVG_OPEN}<circle cx='50' cy='56' r='31'/><ellipse cx='19' cy='46' rx='13' ry='25' transform='rotate(14 19 46)'/><ellipse cx='81' cy='46' rx='13' ry='25' transform='rotate(-14 81 46)'/></svg>`,
} as const;

/** CSS mask-image value that cuts the energy orb into a cat / dog head. */
export function shapeMask(shape: "cat" | "dog"): string {
  return `url("data:image/svg+xml,${encodeURIComponent(SHAPES[shape])}")`;
}

// Eyes, nose and whiskers drawn over the masked energy body.
export const FACE_SVG: Record<"cat" | "dog", string> = {
  cat: "<ellipse cx='36' cy='56' rx='5' ry='7.5' fill='#040507'/><ellipse cx='64' cy='56' rx='5' ry='7.5' fill='#040507'/><circle cx='37.5' cy='53' r='1.8' fill='#fff'/><circle cx='65.5' cy='53' r='1.8' fill='#fff'/><path d='M46 67 L54 67 L50 72 Z' fill='#040507'/><path d='M50 72 Q44 79 38 75 M50 72 Q56 79 62 75' stroke='#040507' stroke-width='2' fill='none' stroke-linecap='round'/><path d='M18 62 L34 65 M18 70 L34 69 M82 62 L66 65 M82 70 L66 69' stroke='#040507' stroke-width='1.6' stroke-linecap='round'/>",
  dog: "<circle cx='38' cy='50' r='5' fill='#040507'/><circle cx='62' cy='50' r='5' fill='#040507'/><circle cx='39.5' cy='48' r='1.7' fill='#fff'/><circle cx='63.5' cy='48' r='1.7' fill='#fff'/><ellipse cx='50' cy='64' rx='7' ry='5' fill='#040507'/><path d='M50 69 L50 74 M50 74 Q44 80 39 76 M50 74 Q56 80 61 76' stroke='#040507' stroke-width='2' fill='none' stroke-linecap='round'/>",
};

interface CharacterNode {
  name?: { full?: string };
  gender?: string;
  image?: { large?: string };
  media?: { nodes?: { isAdult?: boolean; title?: { romaji?: string; english?: string } }[] };
}

/** A random female character from one of AniList's most-favourited characters. */
export async function fetchRandomAnimeGirl(): Promise<OrbCharacter> {
  const page = 1 + Math.floor(Math.random() * 5);
  const query = `query ($page: Int) {
    Page(page: $page, perPage: 50) {
      characters(sort: FAVOURITES_DESC) {
        name { full } gender image { large }
        media(perPage: 1, sort: POPULARITY_DESC) { nodes { isAdult title { romaji english } } }
      }
    }
  }`;
  const data = await gql(query, { page });
  const list = (data.Page.characters as CharacterNode[]).filter((c) => {
    const m = c.media?.nodes?.[0];
    return c.gender === "Female" && c.image?.large && !/default/i.test(c.image.large) && m && !m.isAdult;
  });
  if (list.length === 0) throw new Error("No characters returned");
  const c = list[Math.floor(Math.random() * list.length)];
  const m = c.media!.nodes![0];
  return { name: c.name?.full || "Unknown", series: m.title?.english || m.title?.romaji || "", image: c.image!.large! };
}
