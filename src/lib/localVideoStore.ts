"use client";

import { HeroVideo } from "@/types/siteConfig";

export interface StoredLocalVideoMeta {
  id: string;
  name: string;
  kind: "background" | "text";
  size: number;
  type: string;
  createdAt: string;
}

const DB_NAME = "z-anime-local-videos";
const STORE_NAME = "videos";
const META_KEY_PREFIX = "z-anime:local-video-history:";

function browserReady() {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!browserReady())
      return reject(new Error("Local storage is not available."));
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME))
        db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Could not open local video storage."));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const request = run(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Local video storage failed."));
    tx.oncomplete = () => db.close();
    tx.onerror = () =>
      reject(tx.error || new Error("Local video storage failed."));
  });
}

function metaKey(kind: "background" | "text") {
  return `${META_KEY_PREFIX}${kind}`;
}

export function loadLocalVideoHistory(
  kind: "background" | "text",
): StoredLocalVideoMeta[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(metaKey(kind)) || "[]");
  } catch {
    return [];
  }
}

function saveLocalVideoHistory(
  kind: "background" | "text",
  items: StoredLocalVideoMeta[],
) {
  window.localStorage.setItem(
    metaKey(kind),
    JSON.stringify(items.slice(0, 20)),
  );
}

export async function saveLocalVideo(
  kind: "background" | "text",
  file: File,
): Promise<StoredLocalVideoMeta> {
  const id = `${kind}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await withStore("readwrite", (store) => store.put(file, id));
  const meta: StoredLocalVideoMeta = {
    id,
    name: file.name,
    kind,
    size: file.size,
    type: file.type,
    createdAt: new Date().toISOString(),
  };
  saveLocalVideoHistory(kind, [
    meta,
    ...loadLocalVideoHistory(kind).filter((item) => item.id !== id),
  ]);
  return meta;
}

export async function deleteLocalVideo(
  kind: "background" | "text",
  id: string,
) {
  await withStore("readwrite", (store) => store.delete(id));
  saveLocalVideoHistory(
    kind,
    loadLocalVideoHistory(kind).filter((item) => item.id !== id),
  );
}

export async function getLocalVideoObjectUrl(
  id: string,
): Promise<string | null> {
  const file = await withStore<File | undefined>("readonly", (store) =>
    store.get(id),
  );
  return file ? URL.createObjectURL(file) : null;
}

export async function resolveVideoUrl(
  video: Pick<HeroVideo, "url" | "sourceType">,
): Promise<string> {
  if (video.sourceType !== "local") return video.url;
  const id = video.url.replace(/^local:/, "");
  const objectUrl = await getLocalVideoObjectUrl(id);
  return objectUrl || "";
}

export function localVideoToHero(meta: StoredLocalVideoMeta): HeroVideo {
  return {
    url: `local:${meta.id}`,
    sourceType: "local",
    trimStart: 0,
    trimEnd: 0,
    muted: true,
    rotate: 0,
    crop: { top: 0, right: 0, bottom: 0, left: 0 },
  };
}
