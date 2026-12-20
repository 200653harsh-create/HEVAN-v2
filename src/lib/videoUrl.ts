export type VideoProvider =
  | "direct"
  | "youtube"
  | "instagram"
  | "facebook"
  | "pinterest"
  | "vimeo"
  | "generic";

const HTTPS = "https:" + "//";

export function getVideoProvider(rawUrl: string): VideoProvider {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (
      /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url.pathname + url.search) ||
      host.includes("vercel-storage.com")
    ) {
      return "direct";
    }
    if (host === "youtu.be" || host.endsWith("youtube.com")) return "youtube";
    if (host.endsWith("instagram.com")) return "instagram";
    if (host.endsWith("facebook.com") || host === "fb.watch") return "facebook";
    if (host.endsWith("pinterest.com") || host === "pin.it") return "pinterest";
    if (host === "vimeo.com" || host.endsWith("player.vimeo.com"))
      return "vimeo";
    return "generic";
  } catch {
    return "generic";
  }
}

function youtubeId(url: URL) {
  if (url.hostname.replace(/^www\./, "") === "youtu.be") {
    return url.pathname.split("/").filter(Boolean)[0] || "";
  }
  if (
    url.pathname.startsWith("/shorts/") ||
    url.pathname.startsWith("/embed/")
  ) {
    return url.pathname.split("/")[2] || "";
  }
  return url.searchParams.get("v") || "";
}

export function getVideoEmbedUrl(rawUrl: string, muted = true): string | null {
  try {
    const url = new URL(rawUrl);
    const provider = getVideoProvider(rawUrl);
    if (provider === "direct") return null;
    const muteValue = muted ? "1" : "0";
    if (provider === "youtube") {
      const id = youtubeId(url);
      return id
        ? `${HTTPS}www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=${muteValue}&controls=0&loop=1&playlist=${id}&playsinline=1&rel=0&modestbranding=1`
        : null;
    }
    if (provider === "vimeo") {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id
        ? `${HTTPS}player.vimeo.com/video/${id}?autoplay=1&muted=${muted ? "1" : "0"}&background=0&controls=0&loop=1&autopause=0`
        : null;
    }
    if (provider === "facebook") {
      return `${HTTPS}www.facebook.com/plugins/video.php?href=${encodeURIComponent(rawUrl)}&show_text=0&autoplay=1&mute=${muteValue}`;
    }
    if (provider === "instagram") return `${rawUrl.replace(/\/$/, "")}/embed/`;
    if (provider === "pinterest") return rawUrl;
    return rawUrl;
  } catch {
    return null;
  }
}

export function isDirectVideoUrl(rawUrl: string) {
  return (
    rawUrl.startsWith("/") ||
    rawUrl.startsWith("blob:") ||
    getVideoProvider(rawUrl) === "direct"
  );
}
