export interface CropRect {
  top: number; // percent cropped off each edge, 0-45
  right: number;
  bottom: number;
  left: number;
}

export type VideoSourceType = "local" | "blob" | "url" | "upload";

export interface HeroVideo {
  url: string;
  sourceType?: VideoSourceType;
  trimStart: number;
  trimEnd: number; // 0 means "no end trim, play to natural end"
  muted: boolean;
  rotate: 0 | 90 | 180 | 270;
  crop: CropRect;
}

export interface AdminGirlCharacter {
  name: string;
  series: string;
  image: string;
}

/**
 * An extra embed server the admin added. The URL is a template:
 *   {id}    -> the MyAnimeList or AniList id (see idType)
 *   {ep}    -> the episode number
 *   {audio} -> subValue or dubValue, depending on the viewer's Sub/Dub choice
 */
export interface CustomServer {
  id: string;
  name: string;
  urlTemplate: string;
  idType: "mal" | "anilist";
  subValue: string;
  dubValue: string;
  note?: string;
}

export interface AdminGirlConfig {
  enabled: boolean;
  character: AdminGirlCharacter | null;
}

export interface SiteConfig {
  // Server-only credential fields. They are never sent to the browser.
  // accessCode / adminCode are legacy plaintext values from older versions;
  // they keep working until the code is next changed, when it is replaced
  // by a salted hash.
  accessCode?: string;
  adminCode?: string;
  accessHash?: string;
  adminHash?: string;
  background: HeroVideo;
  textVideo: HeroVideo;
  // Servers the admin has switched off for every visitor.
  disabledServers: string[];
  customServers: CustomServer[];
  // Allows all age-restricted titles, including explicit hentai/erotica and Rx-rated anime.
  matureContent: boolean;
  adminGirl: AdminGirlConfig;
}

export type PublicSiteConfig = Omit<SiteConfig, "accessCode" | "adminCode" | "accessHash" | "adminHash">;

export const DEFAULT_CROP: CropRect = { top: 0, right: 0, bottom: 0, left: 0 };
