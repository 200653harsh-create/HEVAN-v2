export interface Manga {
  id: string;
  title: string;
  description?: string;
  coverUrl: string;
  status?: string;
  lastChapter?: string;
}

export interface MangaChapter {
  id: string;
  chapter: string;
  title?: string;
  pages: number;
  lang?: string;
}

export interface ReadProgress {
  mangaId: string;
  title: string;
  coverUrl: string;
  chapterId: string;
  chapterNumber: string;
  updatedAt: number;
}
