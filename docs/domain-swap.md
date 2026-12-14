# Domain swap plan — Xtranslate → nexusbot.in, Xyz RPC → zero0.in

Owner decision (14 Dec 2026): Xtranslate moves to **nexusbot.in**, Xyz RPC
moves to **zero0.in**. Both must keep working. This doc is the exact
runbook. Do the steps **in order**; nothing here has been executed yet
except the prep noted at the bottom.

## Current state (14 Dec 2026)

- Xyz RPC Worker (`discord-custom-rpc`) is live on **nexusbot.in** +
  **www.nexusbot.in** (Cloudflare custom domains, zone
  `32271b867a3fa37d4dea2c363ac15190` in the owner's Cloudflare account
  `aloneheart47315@gmail.com`). Workers Builds deploys on push to `main`.
- Xtranslate's site is live on **zero0.in**, hosted elsewhere — its source
  is **not** in the x-live-Translator repo, and the `zero0.in` zone is
  **not** in the owner's Cloudflare account above (nameservers are
  Cloudflare's, but under a different account).
- Email `hello@nexusbot.in` (Hostinger) depends on nexusbot.in DNS records
  (MX/SPF/DKIM/DMARC in the nexusbot.in zone). **Never delete those.**
- Backup of RPC before the swap: Git tag **`backup-2026-12-14`**
  (v2.31.1) on GitHub.

## Why the code is already swap-ready

- OAuth redirect URI is built from the request origin
  (`url.origin + "/auth/callback"` in `cloud/src/worker.js`), so login
  works on any hostname **as long as that exact redirect URI is added in
  the Discord app** (step 3).
- All page/OG/sitemap URLs are built from `url.origin`; no hostname is
  hardcoded in the Worker (only the contact email `hello@nexusbot.in`).
- `/xtranslate` landing page already lives on the Worker, so Xtranslate
  has a home on nexusbot.in before the swap.

## Steps

### 1. Bring zero0.in into the owner's Cloudflare account
- Cloudflare dashboard (account `aloneheart47315@gmail.com`) → Add a site
  → `zero0.in` → Free plan. Cloudflare assigns two nameservers.
- At the zero0.in registrar, replace the current nameservers with the new
  pair. Wait until the zone shows **Active** (minutes to a few hours).
- ⚠️ Adding the zone fresh drops the old DNS records. Before switching
  nameservers, note the records that serve the current Xtranslate site
  (from the old account) and recreate them in the new zone, or the
  Xtranslate site goes dark during the move. If the old account is
  reachable, export its DNS first.

### 2. Point Xtranslate at nexusbot.in (do this before moving RPC off)
- Decide Xtranslate's final home on nexusbot.in: either the Worker's
  `/xtranslate` page becomes the site, or the existing static site is
  deployed (e.g. Cloudflare Pages) and routed on nexusbot.in paths.
- Keep RPC reachable during transition: do **not** remove the Worker's
  nexusbot.in custom domain until Xtranslate is verified live there and
  RPC is verified live on zero0.in (step 4). If both must share
  nexusbot.in, route by path (`/xtranslate*` → Xtranslate,
  everything else → RPC) with Workers Routes, or put Xtranslate on a
  subdomain temporarily.
- Update Xtranslate links: GitHub About website, README, Microsoft Store
  listing/privacy URL if it references zero0.in.

### 3. Discord app redirect URIs (before RPC answers on zero0.in)
- Discord Developer Portal → app **Xyz RPC** (`1581241411913650309`) →
  OAuth2 → Redirects → **add** (keep the nexusbot ones during transition):
  - `https://zero0.in/auth/callback`
  - `https://www.zero0.in/auth/callback`
- Without this, login on zero0.in fails with `redirect_uri` mismatch.

### 4. Move the Worker's custom domains
- Cloudflare → Workers → `discord-custom-rpc` → Settings → Domains &
  Routes: **add** `zero0.in` and `www.zero0.in` as custom domains.
- Verify on zero0.in: `/` loads, Discord login completes, dashboard
  loads, a status starts/stops, `/u/<name>`, `/privacy`, `/xtranslate`
  (until removed) all return 200.
- Only after that, remove `nexusbot.in` / `www.nexusbot.in` from the
  Worker and attach nexusbot.in to Xtranslate's final hosting.
- Keep the `*.workers.dev` URL as a fallback throughout.

### 5. Update every public link
- This repo: README live URL, GitHub About website, CHANGELOG note.
- Discord server announcements / Sapphire, YouTube descriptions
  (Xyz RPC video), share links already sent (old nexusbot.in/u/... links
  will break — consider a redirect from nexusbot.in/u/* to zero0.in/u/*
  if nexusbot hosting allows it).
- Remove the temporary `/xtranslate` page + nav/footer links from the
  Worker once Xtranslate's real site is on nexusbot.in (or keep it as a
  cross-promo page — owner call).

### 6. Rollback
- Re-add `nexusbot.in` + `www.nexusbot.in` custom domains to the Worker
  (DNS records for email are untouched throughout), and/or redeploy tag
  `backup-2026-12-14`. Discord redirect URIs for nexusbot.in stay in
  place until the swap is confirmed stable, so rollback login works.

## Prep already done (14 Dec 2026)

- [x] Backup tag `backup-2026-12-14` pushed to GitHub.
- [x] `/xtranslate` landing page on the Worker + nav/footer links +
  sitemap entry (v2.32.0).
- [x] Hostname independence verified: OAuth + all URLs from
  `url.origin`, no hardcoded domain in Worker code.
- [ ] zero0.in zone in owner's Cloudflare account (needs owner: which
  account/registrar holds zero0.in).
- [ ] Xtranslate site source located (not in its GitHub repo).
