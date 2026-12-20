// Jikan allows roughly 3 requests/second. This spaces the *start* of each
// request ~340ms apart but lets them run concurrently once started.
// (The previous version waited for each request to FINISH before starting
// the next, so a page firing 7+ calls could exceed its own timeouts and
// show empty "Related" / "More like this" lists.)
let nextSlot = 0;
const MIN_GAP_MS = 340;

export async function throttledFetch(input: string, init?: RequestInit): Promise<Response> {
  const now = Date.now();
  const start = Math.max(now, nextSlot);
  nextSlot = start + MIN_GAP_MS;
  if (start > now) await new Promise((resolve) => setTimeout(resolve, start - now));
  return fetch(input, init);
}
