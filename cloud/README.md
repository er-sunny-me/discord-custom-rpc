# Xyz RPC — Cloud mode ☁️

The 24/7 mode: your Rich Presence stays alive **even when your PC is off**,
hosted on Cloudflare Workers. You log in with Discord (official OAuth2),
edit your activity in a dashboard, press Start — a cron heartbeat keeps the
session alive, rotates statuses, and refreshes tokens.

No user tokens. No selfbot. Your OAuth tokens are stored
AES-GCM-encrypted in your own Cloudflare KV.

## ⚠️ Read this first — the scope situation (honest)

Cloud RPC works through Discord's **Headless Sessions API**
(`POST /users/@me/headless-sessions`). The narrow `activities.write` OAuth
scope that used to power this is **no longer available to new apps**
(Discord's own docs say so, verified Dec 2026). The current route is the
Social SDK umbrella scope **`sdk.social_layer_presence`**, which also grants
relationships/gateway permissions this app never uses — Discord declined
requests to narrow it. That is the default here; override with the
`DISCORD_SCOPES` var if Discord ever re-opens `activities.write`
(`identify activities.write`).

Risks that follow, plainly:

- Discord can change or revoke scope access; if the authorize screen rejects
  the scope, cloud mode cannot start until Discord allows your app. Local
  mode (repo root) is unaffected — it needs no scope at all.
- Anyone who logs into *your* deployment grants *your app* that broad scope.
  Deploy it for yourself / people who trust you, and never share your
  `SESSION_SECRET` or client secret.
- Don't fake presence deceptively (pretending to play games you don't, etc.) —
  Discord's terms prohibit misleading presence and accounts can be restricted.

## Deploy

### 1. Discord application
1. [Discord Developer Portal](https://discord.com/developers/applications) →
   **New Application** → name it (this name can be your activity name).
2. **OAuth2** tab → copy **Client ID** and **Client Secret**.
3. Add a redirect URI — you'll know the exact URL after step 3, it is
   `https://discord-custom-rpc.<your-subdomain>.workers.dev/auth/callback`.
   (Deploy once, then come back and add it, then login works.)
4. Optional: **Rich Presence → Art Assets** → upload images; the asset keys
   go into the dashboard's image fields.

### 2. Cloudflare
```bash
npm install -g wrangler@4
wrangler login
cd cloud
wrangler kv namespace create RPC_KV
```
Paste the returned namespace `id` into `wrangler.toml`.

### 3. Secrets + deploy
```bash
wrangler secret put DISCORD_CLIENT_ID
wrangler secret put DISCORD_CLIENT_SECRET
wrangler secret put SESSION_SECRET     # any long random string
wrangler deploy
```
Open the printed `workers.dev` URL, add `<url>/auth/callback` as the Discord
redirect URI (step 1.3), then **Login with Discord → edit → Start 24/7**.

Local dev: copy `.dev.vars.example` to `.dev.vars`, fill it in,
`wrangler dev` (add `http://localhost:8787/auth/callback` as a redirect URI).

## Share page & policy pages

Dashboard → **Profiles → Public share page** (off by default) publishes
`/u/<discord-username>`: a public card of your live status with embed
tags and a "Make your own free status" button. Only the status card is
public — never tokens or settings — and turning it off 404s the page at
once. `/privacy`, `/terms`, `/about`, `/robots.txt` and `/sitemap.xml`
are served too. **Backups → Delete my account & data** erases a user's
record, share page and stored sign-in. Share cards take a theme —
`/u/<name>?theme=mint` (lavender, mint, sky, rose, amber, mono); the
embed and OG image follow the same parameter.

## Developer API, MCP & CLI

Dashboard → **Profiles → Developer API** generates a token (shown once,
hash stored). With `Authorization: Bearer <redacted>`:

- `GET /api/v1/status` — your live status as JSON.
- `POST /mcp` — MCP (Model Context Protocol) stateless JSON-RPC with
  one read-only tool, `get_status`, for AI agents.
- `XYZ_RPC_TOKEN=<redacted> python3 scripts/xyz_rpc_cli.py status` — the
  same status in your terminal (`--json` for scripts).

## RPC Copilot

Open **Copilot** from the cloud dashboard. Try “GTA 5 laga do PS5 par”,
then “Xbox kar do” to revise the preview. This changes the Discord
activity label. It does not connect to a console or start a game.

- **Ask** starts with a preview. Review the changes, edit the draft or
  apply it. Ask for status ideas, troubleshooting, timers, custom emoji,
  buttons, weather, rotating messages or a weekly schedule with profiles.
- **Agent** can publish simple edits and start or stop presence immediately.
  New links, location, profile and schedule changes need review. Deleting
  or overwriting profiles, resetting and undoing require confirmation.
  Undo restores the last Copilot edit in this page session, including the
  previous profiles and power state. A newer saved revision invalidates it.
- **Voice** sends up to 20 seconds to Workers AI for transcription after
  confirmation. Review the transcript before sending it as a command.
- **Image** compresses the chosen file to JPEG in the browser. Uploading
  creates a public link in KV for 30 days. Anyone with the URL can view it.
  Use a permanent hosted image for longer-lived artwork.

### Limits and deployment

Deploy from `cloud/` with Wrangler 4. Existing installations should keep
their KV namespace and secrets. The included [Workers AI binding](https://developers.cloudflare.com/workers-ai/configuration/bindings/)
is `AI`. Keep the `copilot-v1` migration and `COPILOT_QUOTA` binding in
`wrangler.toml`. They create one [SQLite-backed Durable Object](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)
per signed-in Discord user on first use. Chat uses Llama 3.3 70B Instruct
FP8 Fast and transcription uses Whisper Large V3 Turbo through Workers AI.
No separate model API key is required.

The defaults are **6 requests per rolling 60 seconds** (`AI_RPM`) and
**60 per UTC day** (`AI_RPD`, reset at 05:30 IST). Change the variables
in `wrangler.toml` and redeploy to tune them. Tabs and devices share both
counters. Each chat, regeneration, transcription and image upload costs one
request. Sending a transcribed command uses a second request. Failed calls
after reservation count. Reading usage, previewing, applying and undoing
do not use AI quota. A full quota returns HTTP 429 with `Retry-After`.
If usage storage fails, inference is blocked. The general API throttle
still applies separately.

The per-user limits do not cap total account costs. Check Workers AI,
Durable Objects and KV usage in Cloudflare before opening a deployment to
others. A dry run checks packaging only. Real inference requires access
to the Cloudflare account.

### Privacy

Chat history and saved preferences stay in this browser, scoped by Discord
account. History retains up to ten chats of forty messages each. Clear
history and saved preferences separately on shared devices. Each chat
request sends up to eight recent messages, saved preferences, the current
draft, profile names and diagnostics to the model. The app excludes OAuth
credentials and session tokens. Keep secrets out of prompts, links and
status fields. Clearing history does not delete uploaded artwork.

## Worker and KV usage

- Workers free: **100,000 requests/day**. Dashboard/API use is tiny.
- Cron every 2 minutes = 720 invocations/day, each re-posting one headless
  session per active user. Even 50 active users ≈ 72k Discord calls/day
  inside ~1,440 Worker invocations — comfortably free for personal/small use.
- KV free: 100k reads + 1k writes/day. The heartbeat only writes when
  something actually changed — Discord rotating the session token, an OAuth
  token refresh, a change to the confirmed activity shown on Home, or an
  error appearing/clearing. A steady status costs
  **zero writes per heartbeat**, so 24/7 fits the free cap. (If Discord ever
  starts rotating the session token every heartbeat, writes return to
  ~720/day for one user.) Rotator entries may carry their own
  `duration_seconds` (15–86400; blank = the rotate-every default) —
  switches land on the 2-minute heartbeat, so under 120s rounds up.
- **Quiet hours** (Schedule tab): a window (e.g. 23:00–07:00, your
  city timezone) where the status hides itself and returns on its own.
  Pick the weekdays it starts on (e.g. Mon–Fri) — Friday's window covers
  Saturday morning, Saturday night stays visible.
  Inside the window the heartbeat deletes the session once, then costs
  no Discord call and no KV write until the window ends.
- **Profiles** (Profiles tab): save the current setup as Work / Gaming /
  Chill (up to 20), switch in one click, rename with the ✎ button,
  duplicate with ⧉ or delete with ×. Renaming never overwrites another
  profile, and profile-schedule entries follow the new name; duplicating
  copies a profile under a new name to tweak as a variant — live status
  untouched, scheduled switches stay on the original; deleting a profile
  removes its scheduled switches too (you're warned first).
- **Profile schedule** (Schedule tab): switch to a saved profile by
  the clock — e.g. Work at 09:00 on weekdays, Chill at 18:00 (your city
  timezone). Starting after a switch time catches up; a manual switch
  sticks until the next scheduled time. The schedule lives in the main
  config, survives profile switches, and travels in backups; a switch
  costs one KV write, then the heartbeat is back to zero-write steady.

## How it works

| Piece | What it does |
|---|---|
| `src/worker.js` | OAuth2 login/callback, signed session cookie, JSON API, cron heartbeat |
| `src/lib.js` | Pure logic: validation, rotator, activity payload (unit-tested) |
| `src/dashboard.js` | Cloud editor, draft controls and Discord preview |
| `src/home.js`, `src/theme.js`, `src/art.js` | Landing page, responsive styles and original SVG artwork |
| KV `active:<id>` | Independent membership keys for active sessions |
| KV `user:<id>` | AES-GCM-encrypted tokens + config + session token |
| Cron `*/2 * * * *` | Re-post headless session, advance rotator, refresh tokens |

The heartbeat lists `active:` keys every two minutes (720 list operations per day for a single page). It also reads the old `active` array for deployments upgraded in place. Inactive records are skipped. KV remains eventually consistent, so simultaneous edits to one account can still race.

Start submits the current draft in a single request. Save changes persists the draft without starting a stopped presence. Auto-apply is opt-in while running. If Discord fails to clear the session, Stop reports the failure and retains the handle for another attempt.

Stop = `POST /users/@me/headless-sessions/delete`. Logout only clears the
browser cookie; revoke access anytime in Discord **Settings → Authorized Apps**.

## Tests
```bash
cd cloud && npm test    # node --test, no network
```
