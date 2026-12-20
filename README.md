# HEVAN

Ultra-fast anime streaming & manga reading app. Next.js 15 App Router,
cyberpunk dark theme (teal = anime, amber = manga), glassmorphism throughout.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### One manual step: hero video
`src/app/page.tsx` references `/public/hero-loop.mp4` for the looping
background video on the landing page. Drop your own short loop there
(any `.mp4`, ideally < 5MB, muted-friendly). The page still renders fine
without it — the `<video>` tag just won't show anything.

## Why the timeouts and fallback arrays exist

This app is built for users on connections where ISPs throttle or block
Jikan/MangaDex. Every data fetch follows the same pattern, centralized in
`src/hooks/useFetchWithTimeout.ts`:

1. Race the real fetch against a 4s timeout (`FETCH_TIMEOUT_MS` in `lib/constants.ts`)
2. On failure or timeout, fall back to hardcoded data in `src/data/failsafe/`
3. Show an amber "using offline cache" banner with a Retry button

**Do not remove this pattern** when adding new data-fetching pages — reuse
the hook instead of writing a bare `fetch()`.

## Structure

```
src/
├── app/            routes (App Router) + api/ route handlers
├── components/     shared UI (Navbar)
├── context/        AnimeContext — watchlist/history/readlist, synced to localStorage
├── hooks/          useFetchWithTimeout (the resilience pattern)
├── lib/            API wrapper functions + constants
├── types/          shared TS interfaces
└── data/failsafe/  hardcoded offline data
```

## Known gaps / next steps

- Watchlist, history, and readlist currently live in `localStorage` only
  (no account, no cross-device sync). `lib/db.ts` + real auth is the
  planned next step (Supabase recommended).
- Streaming iframes (VidSrc/AutoEmbed) require the user to disable
  adblockers/Brave Shields — this warning is shown on `/watch/[id]`.
- PWA/offline shell caching not yet implemented.

## Access gate + hero videos + admin panel

The site now opens behind a code gate before showing anything. Setup:

### 1. Set your access code
Open `data/site-config.json` and change `"accessCode"`. This file is read
server-side only — the code is never sent to the browser except as a
pass/fail response. Default on first run: `ZCODE-2026`.

### 2. Where to put your background/text videos (manual method)
- **Background video** (plays behind the whole hero section): drop your
  `.mp4` file at `public/hero-loop.mp4` — or any filename, then update
  `data/site-config.json` → `"background": { "url": "/your-file.mp4", ... }`.
- **Text video** (the footage that fills the "HEVAN" lettering): drop
  your `.mp4` at `public/text-loop.mp4` — or update
  `data/site-config.json` → `"textVideo": { "url": "/your-file.mp4", ... }`.
- Both entries also take `trimStart`/`trimEnd` (in seconds) if you want
  to hand-edit the loop window instead of using the admin page's sliders.
- **Only use video you actually have the rights to use.** Don't paste
  links scraped from YouTube/TikTok/Instagram — see the admin page note
  below.

### 3. Where to put them (automatic method — the admin page)
Visit `/admin`, enter the separate `ADMIN_ACCESS_CODE`, and either upload a file directly (up to 100MB)
(saved to `public/uploads/bg-videos/` or `public/uploads/text-videos/`)
or switch to URL mode and paste a YouTube, Vimeo, Instagram, Facebook, Pinterest, or direct video URL you have rights to use. Provider autoplay/embedding remains subject to that provider’s own policy. Trim start/end with the
sliders — this is a *playback* trim (loops between those two points),
not a re-encode; the original file is untouched.

WARNING - Production note: uploads and the code-change form write to the
local filesystem via `data/site-config.json` and `public/uploads/`. This
works in `npm run dev`. It will NOT persist on Vercel or other
serverless hosting, since their filesystem is read-only at runtime and
resets between requests/deployments. Before deploying there, swap the
functions in `src/lib/siteConfig.ts` for a real store (Vercel KV,
Supabase, etc.) — everything else calls through that one file, so it's
a contained change.

### 4. How the gate works
`src/components/GateOverlay.tsx` renders a full-screen blurred overlay on
every page (mounted in `src/app/layout.tsx`) until a `z-gate=granted`
cookie is present. Entering the correct code calls
`src/app/api/gate/verify/route.ts`, which compares it server-side and
sets that cookie. This is a soft UX gate, not hardened security — no
rate limiting, and the cookie itself isn't httpOnly. Fine for keeping
casual visitors out; not sufficient if this app ever needs to protect
genuinely sensitive content.

## Streaming server notes (updated after 410 error reports)

- **MegaPlay returning 410:** confirmed via independent forum reports —
  MegaPlay appears to block embeds from domains it doesn't recognize with
  HTTP 410, even though our URL format matches their current official
  docs exactly. This looks like a server-side referrer/domain allowlist
  on their end, not something fixable from our side via URL params. Kept
  in the server list since enforcement may vary; use "Test All" on the
  watch page to see live reachability.
- **VidPlus returning 410 for a specific title/episode:** usually means
  that exact combination isn't in their catalog yet, not that the
  service is down (their docs/site are unchanged and still live). Try
  another title to confirm.
- **MoStream added** (`mostream.us`) — real, MAL-id-based, no extra
  lookup needed. Their own FAQ states anime audio is currently
  **French-only** ("tailored to a French-speaking audience... we plan to
  add original versions and subtitles in the future") — it does NOT
  provide Sub(JP)/Dub(EN) tracks, so the Sub/Dub toggle has no effect on
  it. The UI labels it "(French audio only)" rather than silently
  including it as if it matched.
- **AnimePlay NOT added**, despite being a real service. It's a
  "bring your own domain" wrapper around MegaPlay's legacy catalog IDs
  (`s-2` numeric IDs), and the only API that maps those IDs from a
  title or MAL ID (`anikotoapi.site`) has no documented search or
  lookup-by-MAL-id endpoint — only a paginated "recent anime" list and
  lookup by their own internal ID. Resolving MAL→their-ID would require
  scraping their website's search HTML rather than calling a stable
  API, which is a meaningfully more fragile approach than everything
  else this app relies on. Worth revisiting if they ever publish a real
  search endpoint.

## v11 — redesign notes

- **Floating dock** (bottom centre): Back, Forward, Home, Catalogue, Settings. Slides away while scrolling down.
- **Settings panel** (dock → gear): 6 themes, glass-transparency slider, reduce-motion, per-server on/off switches, default Sub/Dub, clear watch data. Saved per device in localStorage.
- **Player**: no `sandbox` attribute (some hosts detect it and refuse to play) and `referrerPolicy="origin"` (hosts that check the embedding site stop saying "embedding not allowed"). Reload and New-tab buttons for hosts that still refuse. Hosts that allow-list specific domains (e.g. MegaPlay's 410) can't be fixed from here.
- **Episode panel**: season switcher (direct prequel/sequel links from MyAnimeList), episode name over a progress bar, dashed clickable aired-only episodes, Previous/Next, next-episode air date + countdown (AniList), tabs: More like this / Related / Episodes.
- **Resume**: last episode is remembered; time spent with the player open is tracked per episode. This is *player-open time*, not the video's real timestamp — the video lives in a cross-origin iframe that the browser doesn't let us read.
- **Uploads**: the browser uploads straight to Vercel Blob via `/api/admin/upload-token` (progress bar, drag & drop, ASCII-safe file names). Vercel functions cannot receive request bodies over ~4.5 MB, so uploads must not go through a function.

## v12 notes

- **Home**: crisp hero carousel (AniList banner art, or a blurred backdrop behind a full-size poster), genre chips, and category + genre rows that load as you scroll. Every row has **See all** → `/browse/<collection>` with Load more.
- **Player panel**: Related / More like this now come from AniList first (with posters), Jikan as fallback. The Jikan throttle used to run requests one after another and starved these tabs; it now only spaces request *starts*.
- **Dock**: drag the bar anywhere; ✨ turns it into an energy orb (cat / dog / random anime girl / own image). Click the orb and the buttons revolve around it, shrinking near screen edges and corners. Configure in Settings → Floating bar & orb.
- **Servers added**: VidLink, VidNest, AniEmbed, AnimeEmbed, VidRift (from their published embed docs).
- **Sharpness & filters** under the player; remembered per device.
- **Manga**: all MangaDex covers/pages go through `/api/img` (same-origin proxy locked to MangaDex hosts) to avoid hotlink placeholders and ISP blocks.

## v13 — admin & security notes

- **Admin control room** (`/admin`): tabs for Appearance, Servers, Security, Assistant and Storage. Server on/off switches now live here and apply to **every visitor** (previously each visitor had their own).
- **Codes**: stored as salted scrypt hashes, compared in constant time, with rate limiting (KV-backed when KV is configured). The entrance cookie is an httpOnly HMAC tied to the current entrance code, so changing the code signs everyone out. Changing the admin code keeps you signed in. `GATE_ACCESS_CODE` / `ADMIN_ACCESS_CODE` are only the starting codes. Optional: set `AUTH_SECRET` to a long random string to key the cookie signature.
- **Assistant**: an AniList character who asks for the entrance and admin passwords and floats in the admin panel (on / off / random). Motion effects on a portrait, not a rigged animation.
- **Uploads**: direct browser → Blob, with an automatic server fallback for files under 4 MB. If Blob answers "Cannot get token from authorization header", open Admin → Storage → *Run storage check*. Env var changes only apply after a redeploy.

## Custom servers

Admin → Servers → **Add server**. Give it a name, paste the provider's embed link and swap the changing parts for placeholders: `{id}` (MyAnimeList or AniList id — you choose which), `{ep}` (episode) and `{audio}` (the Sub/Dub value you set). Example: `https://example.com/embed/anime/{id}/{ep}/{audio}`. Custom servers appear for every visitor, can be switched on/off like the built-in ones, and can be edited or removed. URLs must be `https://`.

## Search, paging and the content switch

- **Load more** on the catalogue, search (anime and manga separately), the manga library and every "See all" page.
- **Filters** (catalogue "Filters" tab and the search page): every MyAnimeList genre, theme and demographic — loaded live, with a built-in full list used when MyAnimeList is unreachable (then the filters run through AniList by name; the age-rating filter only works on MyAnimeList). Plus type, status, age rating, minimum score and sort order.
- **Admin → Content → Mature content** (off by default): allows R+ / Ecchi anime and suggestive manga. Explicit hentai / erotica is never shown or requested, whatever the switch says; the player page also refuses those titles.
