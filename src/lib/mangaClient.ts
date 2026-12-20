import type { Manga } from "@/types/manga";

const PAGE_SIZE = 24;

/** One page of MangaDex results through our own API (which applies the content-rating policy). */
export async function fetchMangaPage(query: string, page: number): Promise<{ items: Manga[]; hasNext: boolean }> {
  const q = query.trim();
  const offset = (page - 1) * PAGE_SIZE;
  const url = q ? `/api/manga?type=search&q=${encodeURIComponent(q)}&offset=${offset}` : `/api/manga?type=list&offset=${offset}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Manga API blocked");
  const json = await res.json();
  return { items: json.data || [], hasNext: !!json.hasMore };
}
