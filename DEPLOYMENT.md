# HEVAN — Deployment Guide

## Prerequisites
- Node.js 18.18+ installed
- Git installed
- A GitHub account (free)
- A Vercel account (free at vercel.com — sign up with your GitHub account)

---

## Step 1 — Prepare the project locally

Run this once to confirm the project builds without errors before touching GitHub:
```bash
npm install
npm run build
```
Fix any TypeScript errors shown before continuing.

---

## Step 2 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit — HEVAN"
```

Go to github.com → New repository → name it `hevan` → **do not** tick "Add README" or any other option → Create repository.

Then connect your local project to it:
```bash
git remote add origin https://github.com/YOUR_USERNAME/hevan.git
git branch -M main
git push -u origin main
```

---

## Step 3 — Connect to Vercel

1. Go to **vercel.com** → Add New → Project
2. Click **Import** next to your `hevan` repository
3. Vercel auto-detects Next.js — leave Framework as **Next.js**, leave Build Command and Output Directory as default
4. **Do not deploy yet** — click **Environment Variables** first (next step)

---

## Step 4 — Add environment variables on Vercel

You need to add these before deploying. In the Vercel project settings → Environment Variables:

### Required
```
GATE_ACCESS_CODE     your-visitor-code-here
ADMIN_ACCESS_CODE    a-different-strong-admin-code
```
`GATE_ACCESS_CODE` is the visitor gate code. `ADMIN_ACCESS_CODE` is a separate credential used only at `/admin`; do not set them to the same value.
Pick something strong — it's the only thing keeping the site private.

### Required for admin panel to persist settings (Vercel KV)

1. In Vercel dashboard → Storage tab → Create → **KV** → name it `hevan-kv` → Create
2. On the KV store page → `.env.local` tab → copy the two values:
   ```
   KV_REST_API_URL       https://xxx.kv.vercel-storage.com
   KV_REST_API_TOKEN     AXxx...
   ```
3. Add both to your project's Environment Variables on Vercel

Without these, the admin panel works locally but settings don't persist between Vercel function invocations.

### Required for video uploads to persist (Vercel Blob)

1. In Vercel dashboard → Storage tab → Create → **Blob** → name it `hevan-blob` → Create
2. On the Blob store page → `.env.local` tab → copy:
   ```
   BLOB_READ_WRITE_TOKEN    vercel_blob_rw_xxx...
   ```
3. Add to your project's Environment Variables on Vercel

Uploads now go directly from the browser to Vercel Blob, so they are not restricted by Vercel’s small serverless request-body limit. The admin accepts MP4, WebM, MOV, and M4V files up to 100MB. Without this token, production uploads are disabled; URL mode still works.

---

## Step 5 — Deploy

Click **Deploy**. Vercel builds your project and gives you a URL like `hevan-abc123.vercel.app`.

Every future `git push` to `main` triggers an automatic redeploy.

---

## Step 6 — Add a custom domain (optional)

Vercel dashboard → your project → Settings → Domains → Add → type your domain → follow the DNS instructions.

---

## Step 7 — Update your gate code after deployment

Your initial gate code is whatever you set in `GATE_ACCESS_CODE`. To change it without redeploying:
1. Go to `your-site.vercel.app/admin`
2. Enter your current admin code
3. Use the "Change Access Code" section

The new code is stored in Vercel KV and takes effect immediately.

---

## Local development after this setup

1. Copy `.env.example` to `.env.local`
2. Fill in `GATE_ACCESS_CODE` (can be anything for local testing)
3. Leave KV and Blob env vars commented out — the app auto-detects their absence and uses local files instead
4. `npm run dev`

---

## Architecture notes for this deployment

- **Gate code**: stored in Vercel KV in production, `data/site-config.json` locally
- **Hero video config** (crop/trim/rotate settings from admin panel): stored in Vercel KV in production
- **Uploaded videos**: stored in Vercel Blob in production, `public/uploads/` locally
- **All anime/manga data**: fetched live from Jikan/AniList/MangaDex — no database needed
- **Watch history, watchlist, readlist**: stored in the visitor's `localStorage` (client-side only, not synced across devices)

---

## Known issues and limitations

See `README.md` for notes on specific streaming servers (MegaPlay referrer blocking, VidPlus per-title coverage gaps).

The AnimePahe integration uses a scraper-backed API (`myapi-psi-wheat.vercel.app`) that can occasionally return 403/503 — this is documented expected behavior, not a bug in HEVAN.

Jikan/MangaDex may be blocked or throttled on certain ISP configurations. The app falls back to AniList for most data when Jikan is unavailable.
