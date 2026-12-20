export interface AnimeImages {
  webp: {
    image_url?: string;
    large_image_url?: string;
  };
}

export interface Anime {
  mal_id: number;
  title: string;
  score?: number;
  episodes?: number | null;
  synopsis?: string;
  status?: string;
  images: AnimeImages;
  genres?: string[];
  duration?: string;
  rating?: string;
  banner?: string; // wide banner image (AniList only)
  broadcastDay?: string; // e.g. "Mondays" — from Jikan's schedule data
}

export interface StreamServer {
  name: string;
  url: string;
  audioNote?: string;
}

export interface WatchProgress {
  malId: number;
  title: string;
  image: string;
  episode: number;
  totalEpisodes: number | null;
  updatedAt: number;
}

export interface AnimeEpisode {
  malId: number;
  number: number;
  title: string;
  aired?: string | null;
  filler?: boolean;
  recap?: boolean;
}

export interface AnimeRelation {
  relation: string; // "Sequel", "Prequel", "Alternative version", etc.
  entries: { mal_id: number; name: string; type: string }[];
}

export interface AnimeRecommendation {
  mal_id: number;
  title: string;
  image: string;
  votes: number;
}

export interface Genre {
  mal_id: number;
  name: string;
  count?: number;
}
