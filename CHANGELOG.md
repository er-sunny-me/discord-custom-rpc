# Changelog

## v2.55.3 — 2026-12-18

- **Fix: the "Server error (500)" on save.** The 2-minute heartbeat
  was writing to KV on every run (Discord rotates the session token
  each post) — 720 writes/day per live user, blowing the free-tier
  1,000 writes/day cap once more than one status was live, after
  which every dashboard save failed with a 500. Volatile-only
  heartbeat changes now persist at most every 30 minutes, KV writes
  retry once, a storage-limit rejection answers with a clear 503
  message instead of a bare 500, real causes are logged, and
  dashboard reads auto-retry once on a transient server error.

## v2.55.2 — 2026-12-16

- **Fix: no more bare "500", and the timer restarts on a new status.**
  Discord/Workers-AI 5xx errors are retried once automatically, and
  any server error now answers with a clear message instead of a
  naked "500" box. Applying a different status while live (Save &
  Apply, Copilot Apply, profile switch, schedule switch) restarts
  the elapsed timer from 00:00 instead of keeping the old status's
  clock.

## v2.55.1 — 2026-12-16

- **Fix: playlist import works with every link shape.** Single
  YouTube videos (youtu.be, watch, Shorts, live), Spotify tracks and
  albums now import too — a single song/video loops itself. Also
  fixed the Import button silently doing nothing, and import errors
  now show the real reason on screen.

## v2.55.0 — 2026-12-16

- **Playlist playback — YouTube / Spotify import.** Paste a public
  YouTube or Spotify playlist link in the Spotify section; real songs
  are imported (title, artist, cover, exact length) and your status
  plays them one by one like real playback — Listening activity,
  live progress bar, next song exactly on time, loops forever.
  Shuffle and Watch/Listen button included. Spotify live status
  still wins while a song is really playing on your Spotify.

## v2.54.1 — 2026-12-15

- **Fix: empty custom status no longer blocks changes.** In Both mode
  the custom message/emoji is optional — leave it empty to show just
  the game activity. Saving and Copilot game changes work either way.
  Pure Custom Status mode still asks for a message or emoji, now with
  a clearer hint.

## v2.54.0 — 2026-12-15

- **GitHub followers:** your real GitHub follower and repository
  counts (username or URL), with your avatar.
- **TETR.IO XP:** your real TETR.IO XP and games played/won
  (username or URL).
- **JSR package score:** real score and dependent count for your
  JSR package (@scope/name or URL).
- **WordPress theme installs:** real active installs and downloads
  for your WordPress.org theme (slug or URL).
- **OGS Go rating:** your real Online Go Server rating
  (username or profile URL).

## v2.53.0 — 2026-12-15

- **SpigotMC plugin downloads:** real downloads, likes and rating
  for your SpigotMC resource (resource id or URL).
- **Audius followers:** your real Audius follower and track counts
  (handle or URL), with your avatar.
- **iNaturalist observations:** your real observations, species and
  identification counts (login or profile URL).
- **Open Collective backers:** your real collective balance and
  backer count (slug or URL).
- **Puppet Forge downloads:** real download count for your Puppet
  Forge module (owner-module or URL).

## v2.52.0 — 2026-12-15

- **Dailymotion channel:** your real Dailymotion follower, video and
  view counts (username or URL), with your avatar.
- **Hex.pm downloads:** real total and weekly download counts for
  your Hex.pm (Elixir/Erlang) package (name or URL).
- **pub.dev package:** real likes and 30-day downloads for your
  Dart/Flutter package (name or URL).
- **Terraform module downloads:** real download count for your
  Terraform Registry module (namespace/name/provider or URL).
- **Hangar plugin downloads:** real downloads and stars for your
  Hangar (PaperMC) plugin (slug or URL).

## v2.51.0 — 2026-12-15

- **Modrinth downloads:** real download and follower counts for your
  Modrinth project (slug or URL), with the project icon.
- **Minecraft server players:** real online player count for a
  Minecraft server address; an offline server is reported honestly.
- **AUR package votes:** real vote count and popularity for your
  Arch User Repository package (name or URL).
- **Kick channel:** your real Kick follower count, or your live
  stream title and viewer count when you are live.
- **Mixcloud followers:** your real Mixcloud follower and show
  counts (username or URL).

## v2.50.0 — 2026-12-15

- **Discord server members:** real member and online counts for
  your Discord server from its invite link, with a Join button.
- **Open VSX downloads:** real download count and rating for your
  Open VSX extension (namespace/name or URL).
- **Flathub installs:** real total install count for your Flathub
  app (app id or URL).
- **JetBrains plugin downloads:** real download count for your
  JetBrains Marketplace plugin (id or URL).
- **AtCoder rating:** your real AtCoder rating, best rating and
  rated-contest count.

## v2.49.0 — 2026-12-15

- **GitLab project stars:** real star and fork counts for your
  GitLab project (group/project or gitlab.com URL).
- **Packagist downloads:** real total and monthly download counts
  for your PHP package (vendor/package or packagist.org URL).
- **NuGet downloads:** real total download count for your .NET
  package (package id or nuget.org URL).
- **Homebrew installs:** real install count for the last 30 days
  for your formula.
- **Codeberg followers:** real follower and following counts for
  your Codeberg account.

## v2.48.0 — 2026-12-15

- **Mastodon latest post:** your newest real public post on your
  status (`@you@instance`), with a button to the post.
- **Hugging Face creator:** real followers plus model and Space
  counts for a user or organization.
- **Firefox add-on users:** real daily users and weekly downloads
  for your add-on (slug or AMO URL).
- **WordPress plugin installs:** real active installs and rating
  for your plugin (slug or wordpress.org URL).
- **RubyGems downloads:** real total and current-version download
  counts for your gem.

## v2.47.0 — 2026-12-15

- **Hacker News karma:** real karma and submission count on your
  status, with a profile button.
- **PyPI downloads:** real last-week download count for your package.
- **crates.io downloads:** real total and 90-day download counts
  for your Rust crate.
- **Docker Hub pulls:** real pull and star counts for your image
  (`nginx` or `user/app`).
- **Wikipedia edits:** real edit count and editor-since year on
  your status.

## v2.46.0 — 2026-12-15

- **Stack Overflow reputation:** real reputation and gold/silver/bronze
  badges on your status (user id or profile URL).
- **npm downloads:** real last-week download count for your package.
- **Bluesky latest post:** newest real post (reposts skipped) with a
  button to the post.
- **DEV latest article:** newest dev.to article with reactions,
  comments and cover art.
- **YouTube latest video:** newest video from your channel (channel id
  or URL) with thumbnail and Watch button.

## v2.45.0 — 2026-12-15

- **Codeforces rating:** enter your handle — real rating, rank and max
  rating on your status, with a profile button.
- **LeetCode solved:** real Easy / Medium / Hard solved counts and
  global rank on your status.
- **Letterboxd latest film:** newest film from your real diary as a
  Watching status, with poster, year and your rating.
- **Reading a book:** search Open Library and put the book on your
  status with its real cover art.
- **Duolingo streak:** real day streak and top language course XP on
  your status.

## v2.44.0 — 2026-12-15

- **Twitch live:** a live channel becomes a Streaming status with the
  real title, game and viewer count.
- **Calendar status:** public iCalendar (.ics) URL shows the real
  current or next event (timezones and recurring events handled).
- **RSS latest:** newest item from any RSS/Atom feed as your status,
  with a Read button.
- **Chess rating:** real Lichess or Chess.com ratings on your status.
- **Backup import from URL:** restore a hosted backup JSON directly.

## v2.43.0 — 2026-12-15

- **Weather status:** real current weather for your city as a custom
  status with live placeholders.
- **Steam now playing:** a public Steam profile's real in-game game
  goes on your status.
- **Emoji picker** for the custom status, **avatar frame presets**
  for share/embed cards, and **city auto-detect** (opt-in location,
  coordinates never stored).

## v2.42.0 — 2026-12-15

- **Share card themes:** Lavender, Mint, Sky, Rose, Amber and Mono for
  the share page, embed and OG image (`?theme=mint`). Pick in
  Profiles → Public share page; link, embed code and README badge
  follow. Unknown themes safely fall back to Lavender.
- **MCP server for AI agents:** `POST /mcp` (stateless JSON-RPC) with
  your developer API token exposes one read-only tool, `get_status`,
  so agents can read your live Discord status.
- **CLI companion:** `scripts/xyz_rpc_cli.py status` prints your live
  status in the terminal (stdlib only, token via `XYZ_RPC_TOKEN`,
  `--json` for scripts).
- **Accessibility:** skip links, visible keyboard focus rings,
  screen-reader live toast announcements and reduced-motion support
  across the dashboard and public pages.
- **Copilot quick commands:** party size ("party 3/5 kar do"), quiet
  hours ("quiet hours 23:00 se 07:00"), AutoStop ("2 ghante baad band
  kar do"), countdown and timer now parse locally — instant, no AI
  quota.

## v2.41.0 — 2026-12-15

- **Custom share slug:** claim `/u/your-name` in Profiles → Public
  share page (unique, reserved words blocked; username link keeps
  working, clearing restores it). Works for share, embed and OG.
- **Webhook:** save an https URL (Discord webhooks work) and get a
  POST on status start/stop — event, time, username, activity only.
  Test ping button included; private/local hosts are rejected.
- **Watching anime (AniList):** search AniList from the dashboard and
  fill a Watching status with the show's real cover art and episodes.
- **Coding on GitHub:** enter a GitHub username and the status fills
  from the latest real public activity (repo + action).
- **README badge:** copyable markdown badge pointing at your live OG
  card, for GitHub profile READMEs.

## v2.40.0 — 2026-12-14

- **Embed widget:** `/embed/<name>` is an iframe-friendly status card
  (same opt-in gate as the share page; frameable only on this route).
  The dashboard's Public share page section gives a copyable iframe
  snippet for your website or blog.
- **Dynamic OG image:** `/og/<name>.svg` (1200x630) renders your name,
  real activity and a live dot; share-page link previews now use it.
  Sharing off = 404, exactly like the share page.
- **Developer API token:** generate/revoke a token in Profiles →
  Developer API (shown once, only its SHA-256 hash is stored).
  `GET /api/v1/status` with `Authorization: Bearer <token>` returns
  your live status as JSON — activity name/type, profile name, active
  state; never secrets. Rate-limited, CORS-open for GET.
- **Birthday / Exam countdown preset:** pick a date in the Presets
  section and the real days-to-go fill the activity fields — nothing
  starts until you Save & Apply.

## v2.39.0 — 2026-12-14

- **Theme picker:** dashboard accent colors (Mint default, Lavender,
  Sky, Rose, Amber) in Backups → Appearance, saved in your browser,
  applied through CSS variables with accessible pressed states.
- **Game library favorites:** star any game card to favorite it
  (browser-local, up to 24), a Favorites row above the library and a
  "Favorites only" filter.
- **Countdown + focus quick presets:** New Year countdown (real
  computed days to January 1), Focus 25m, Study, AFK and Sleep fill
  the activity fields (focus/study also set the countdown timer) —
  nothing starts until you Save & Apply.
- **Status history:** your last 20 status starts, stops and applies
  (time + activity name) under Backups → Recent activity. Private to
  your account — never on the public share page.

## v2.38.0 — 2026-12-14

- **Admin stats (owner-only):** `GET /api/admin/stats` returns real KV
  counts (users, live now, share pages) only when `OWNER_DISCORD_ID`
  matches the logged-in Discord user; everyone else gets a plain 404.
  The dashboard shows an admin line for the owner.
- **Copilot Spotify commands:** "spotify on kar do", "spotify status
  band karo", "gaana na baje to status hide kar do", "spotify button
  hata do" parse locally — instant, no AI quota. AI plans can patch
  `spotify` too.
- **Keyboard shortcuts:** Ctrl/Cmd+S save, Ctrl/Cmd+Enter start/stop,
  Alt+1–9 switch dashboard tabs.
- **PWA install:** web app manifest + network-only service worker
  (never serves stale pages), theme color and touch icon — Xyz RPC
  can be installed to the home screen where the browser supports it.
- **Recently used games:** the last 8 picked games stay one tap away
  above the library search (stored only in your browser).

## v2.37.0 — 2026-12-14

- **Spotify live status:** new Spotify dashboard section. Connect
  Spotify (OAuth, tokens encrypted on the user record) and the song
  playing right now becomes your Discord status — Listening to
  Spotify, album art, artist, progress timestamps and a Listen
  button, refreshed by the 2-minute heartbeat. Fallback when nothing
  plays: keep normal status or hide. Disconnect anytime. Needs owner
  secrets `SPOTIFY_CLIENT_ID`/`SPOTIFY_CLIENT_SECRET` with redirect
  `https://zero0.in/auth/spotify/callback`; until then the section
  says so honestly and nothing breaks.
- **Health endpoint** `GET /api/health` + security headers on the
  dashboard. Overnight backlog: `docs/overnight-backlog.md`.

## v2.36.0 — 2026-12-14

- **Animated GIF artwork:** large/small image accept .gif URLs and
  animate on Discord + dashboard preview. New animated lavender cat
  logo (bounce + blink loop) at `/logo.gif` (asset `assets/logo.gif`),
  one-tap "Use animated cat GIF" in dashboard Images, and Copilot
  understands "gif laga do <url>" / "badge me gif <url>" locally
  without an AI call.

## v2.35.4 — 2026-12-14

- **Button emoji removed:** button labels are plain proper names again
  (YouTube, GitHub) — no emoji prefix anywhere (Copilot, dashboard
  preview, presence, heartbeat self-heal turns old "▶️ YouTube" back
  into "YouTube").

## v2.35.3 — 2026-12-14

- **Button emoji icons:** Discord activity buttons are text-only (no
  image icons), so known button names now get an emoji prefix as the
  icon — ▶️ YouTube, 🐙 GitHub, 💬 Discord, 𝕏 X, 📸 Instagram,
  🟣 Twitch, 🌐 Website, 🎮 Steam, 🎵 Spotify, ✈️ Telegram,
  💼 LinkedIn. Applied everywhere labels normalize (Copilot,
  dashboard save + preview, profiles, presence, heartbeat self-heal);
  custom labels untouched, prefix never doubles.

## v2.35.2 — 2026-12-14

- **Button label names:** "yt"/"github" style labels now normalize to
  proper names (YouTube, GitHub, Discord, X, Instagram, Twitch, Website)
  everywhere — Copilot, dashboard save, profiles, presence apply and the
  heartbeat, so old saved configs self-heal without user action. Generic
  labels infer the name from the URL domain; custom labels stay untouched.

## v2.35.1 — 2026-12-14

- **Copilot button fix:** "add button yt <url> github <url>" now parses
  locally (instant, no AI quota) with short-name labels (yt → YouTube).
  Link verification accepts model-rewritten URLs (www/trailing slash)
  as the user's own link instead of rejecting the whole plan.

## v2.34.0 — 2026-12-14

- **Premium RPC landing:** glass topbar, gradient headline, trust strip,
  6 feature cards (Copilot, game+custom status, share page), "Live in
  under a minute" steps, free-forever pricing card, hover lift + rise-in
  animations (reduced-motion respected). Xtranslate root untouched.

## v2.33.0 — 2026-12-14

- **Domain swap step 1:** nexusbot.in root now serves the Xtranslate
  website; Xyz RPC moved to `/rpc` (landing + dashboard) until it
  moves to zero0.in. `/xtranslate` 301-redirects to `/`. Auth/API/
  share/policy routes unchanged, login returns to `/rpc`.

## v2.32.1 — 2026-12-14

- **Real Xtranslate website** at `/xtranslate`: the full static site
  from Xyzz-4/xtranslate-website replaces the placeholder landing
  page, design/content intact, canonical/OG pointing at
  nexusbot.in/xtranslate.

## v2.32.0 — 2026-12-14

- **Xtranslate landing page** at `/xtranslate` (real-time voice /
  live-caption translator for Windows, Rust + Gemini Live, Microsoft
  Store certification), linked from nav, footer and sitemap. Prepares
  Xtranslate's move to nexusbot.in without displacing RPC.
- **Domain swap runbook** `docs/domain-swap.md`: exact steps to move
  Xtranslate → nexusbot.in and Xyz RPC → zero0.in (zone, Discord
  redirect URIs, custom domains, rollback). Backup tag
  `backup-2026-12-14`. Live domains/DNS unchanged.

## v2.31.1 — 2026-12-14

- **New logo.** Owner-supplied lavender cat face, traced to clean SVG,
  set everywhere: `/logo.svg`, `/favicon.svg`, header, landing avatar,
  policy/share pages and `assets/logo.svg`.

## v2.31.0 — 2026-12-14

- **Public share pages.** Opt-in (off by default) `/u/<username>` card
  showing your live status — game/custom status, artwork, platform,
  party — with Discord/Twitter embed tags and a "Make your own free
  status" call to action. Toggle + copy link in Dashboard → Profiles.
  Unknown or opted-out links get the same friendly 404; tokens and
  settings never appear on the card.
- **Privacy, Terms and About pages** (`/privacy`, `/terms`, `/about`)
  plus `robots.txt` and `sitemap.xml`; footer links on every page.
- **Delete my account & data** (Dashboard → Backups): stops the status
  and erases settings, profiles, share page and stored sign-in.
- Footer license line corrected to GPLv3.

## v2.30.2 — 2026-12-13

- `/logo.svg`, `/favicon.svg` and `assets/logo.svg` now carry the same
  original mascot logo as the header (owner: keep the SVG the same);
  the short-lived bold-X design is gone everywhere.

## v2.30.1 — 2026-12-13

- Header logo reverted to the original mascot (owner's choice); the SVG
  logo stays available at `/logo.svg` and `assets/logo.svg`.

## v2.30.0 — 2026-12-13

- **Xyz RPC logo (SVG).** Bold X with a green presence dot on a blurple
  tile: header logo, `/logo.svg` + `/favicon.svg` routes, favicon and
  social-preview image, `assets/logo.svg` in the repo and README.

## v2.29.2 — 2026-12-13

- Party object now also carries the `id` Discord's headless sessions
  require (per-user), completing the v2.29.1 party-size fix.

## v2.29.1 — 2026-12-13

- **Party size now actually goes live in cloud mode.** Headless
  sessions reject the gateway array form `party.size: [current, max]`
  with 400 MODEL_TYPE_CONVERT; the activity now sends
  `party: { current_size, max_size }` (live-verified). This also fixes
  Copilot game changes (which set a party size) failing to go live.

## v2.29.0 — 2026-12-13

- **Multi status in cloud mode: game activity + custom status at the
  same time.** The dashboard's presence mode gains **Both** next to
  Rich Presence / Custom Status. One headless session carries one
  activity, so "both" runs two sessions — one per activity, each with
  its own stored session token and echo verification; the heartbeat
  re-posts both, Stop/quiet hours/AutoStop clear both, and switching
  away from Both deletes the leftover session. The rotator cycles the
  RPC activity while the custom status stays fixed; profiles and
  backups carry the mode like any other setting. Local IPC mode still
  shows one activity, so importing a "both" backup locally keeps the
  game activity and warns that the custom status was dropped.
- **Copilot game changes actually change the game.** "Minecraft PS5
  par laga do" could answer "Minecraft on PS5 ready." while only the
  platform changed and the old activity (name, artwork, details,
  buttons) stayed, when the model dropped the plan's game field. The
  prompt now insists on it, and the client falls back to the game
  named in the patch or in the user's own message, resolving artwork
  and lines from the game library. Game/app applies also set the
  curated buttons and party size instead of leaving the old ones.
- Tests: 220 → 222 Python ("both" backup import warns and keeps the
  game activity) and 80 → 86 cloud (both-mode activities/validation,
  rotator keeps custom fixed, backup round-trip, snapshot/merge keep
  the custom token, two-session start/heartbeat/stop, mode switch
  clears the custom session, Copilot game-change regression).

## v2.28.0 — 2026-12-13

- **Rotator entries: per-entry activity type in both dashboards, and
  the cloud dashboard stops dropping entry fields.** An entry could
  already carry its own type from config.json / a backup ("Listening
  to lo-fi" between two "Playing" lines), but neither dashboard could
  edit it — and worse, the cloud editor rebuilt entries from
  details/state/seconds alone, so saving anything silently stripped
  an entry's type, buttons and images, deleted type/buttons-only
  entries outright, and turned "inherit the base line" into "clear
  it". Cloud rows now mirror the local editor: untouched fields keep
  inheriting, a cleared field stays cleared, extra fields ride along
  untouched (named under the row), and every row has a type select
  (inherit / Playing / Listening to / Watching / Competing in /
  Streaming). The local rows gained the same select; the cloud
  preview now shows the live entry's inherited lines and type instead
  of blank lines under the base verb.
- Tests: 217 → 220 Python (entry types round-trip, edit back to
  inherit, starter/added rows typeless) and 60 → 61 cloud (row
  round-trip keeps type/buttons/images and inherit-vs-clear, empty
  rows drop, durations clamp).

## v2.27.1 — 2026-12-13

- **Windows autostart shortcut renamed to Xyz RPC.** The rebrand
  missed the Startup shortcut name; `autostart-windows.bat` now
  creates `Xyz RPC.lnk` and removes the old `Discord Custom RPC.lnk`
  so existing installs don't autostart twice.

## v2.27.0 — 2026-12-13

- **Rebrand: Discord Custom RPC is now Xyz RPC.** New name across the
  cloud dashboard and landing page, local dashboard, CLI, docs and
  default activity name; GitHub links point at the renamed
  `er-sunny-me/xyz-rpc` repo and backup downloads are now
  `xyz-rpc-backup.json`. Nothing under the hood changed: worker name,
  KV bindings, config format, backup format id and OAuth routes are
  untouched, so existing installs and the live deploy keep working.

## v2.26.0 — 2026-12-13

- **Placeholder typo validation, local + cloud.** Unknown config keys
  were refused with a "did you mean", but placeholder typos sailed
  through: `{tim}` showed literally on Discord, `{Time}` / `{ time }`
  never expanded, `{countdown}` and `{random:}` rendered empty, and
  `{countdown:2027-02-30}` rendered empty locally while cloud's
  `Date.parse` silently rolled it over to March 2. Saving (dashboard,
  CLI `validate`, backup import, rotator entries) now refuses
  near-misses of a known placeholder with the fix spelled out —
  `{tim}` → "did you mean {time}?", a bare `{countdown}` asks for
  its date, an impossible date is named as such. Only near-misses
  are refused: unrelated braces (`{hello}`, `{code}`) stay literal
  text, so a status that means its braces keeps working. Checked
  fields are exactly the rendered ones (local details/state/image
  text/platform; cloud name/details/state/custom-status message —
  cloud image text is sent as-is, so its braces stay literal).
- Tests: 207 → 217 Python (valid set, literal braces, near-miss
  hints, case/spaces, argument rules, impossible dates, empty
  random, every rendered field, rotator entry naming; the v2.6
  empty-render test now bypasses validation, which refuses its
  impossible date up front) and 59 → 60 cloud (same scenarios).
  Cross-verified: identical verdicts on a 20-case list in both modes.

## v2.25.0 — 2026-12-13

- **AutoStop deadline preview, local + cloud.** The profile schedule
  and quiet hours previewed their next boundary (v2.21, v2.24), but
  AutoStop was still invisible until the status vanished — and its
  clock runs from when you pressed Start, so lowering the limit
  mid-session below the time already elapsed stopped you on the next
  check with no warning. Both dashboards now show one live line under
  the AutoStop field: "AutoStop: status stops at 14:30 today (in 1h
  5m)", refreshing with the existing status poll (local 3s, cloud
  15s; cloud uses your city timezone and the deadline also comes back
  immediately on save/start). Stopped with a limit set, the line says
  the clock counts from when you press Start; an already-passed
  deadline says so instead of counting negative minutes; beyond a
  week the date is named (a weekday alone is ambiguous at the 30-day
  maximum). The local CLI prints the deadline at startup too.
- Tests: 200 → 207 Python (deadline from session start, off/invalid,
  today/tomorrow/weekday/date labels, under-a-minute, overdue,
  status field running/stopped/off, lowered-mid-session overdue,
  dashboard line) and 53 → 54 cloud (same scenarios in Asia/Kolkata).
  Cross-verified: same wall clock, same label in both modes.

## v2.24.0 — 2026-12-13

- **Quiet-hours next-transition preview, local + cloud.** The profile
  schedule previewed its next switch (v2.21), but quiet hours were
  invisible until the status vanished — and the weekdays-only
  semantics (the day is the day the window *starts*, so Friday 23:00
  covers Saturday morning but Saturday night stays visible) had no
  way to check before they fired. Both dashboards now show one live
  line under the quiet editor: "Quiet hours: status hides at 23:00
  today (in 5h 10m)", or "status returns at 07:00 tomorrow" while
  hidden, refreshing with the existing status poll (local 3s, cloud
  15s; cloud uses your city timezone). The preview is the exact
  mirror of the hiding logic: a boundary in the current minute has
  already landed, not "next"; a weekdays-only window on Saturday
  correctly previews the Monday-night hide, named by day. Quiet off
  = no line.
- Tests: 191 → 200 Python (hide/return, after-midnight, exact
  boundaries, weekdays weekend lookahead, same-day window,
  off/invalid, labels, status field, dashboard line) and 52 → 53
  cloud (same scenarios in Asia/Kolkata). Cross-verified: same wall
  clock, same label in both modes.

## v2.23.0 — 2026-12-13

- **Local rotator row editor — cloud parity, no more raw JSON.** Cloud
  mode edited rotator entries row by row; the local dashboard still
  made you hand-write a JSON list in a textarea, where one stray comma
  broke the save. Local entries are now rows too: details, state and
  per-entry seconds, with add / duplicate / move up-down / remove, and
  a live line under the card ("Now showing entry 2 of 3 · next in
  12s"). The editor is lossless for hand-written configs: extra entry
  fields (`activity_type`, images, buttons…) ride along untouched and
  are labelled under their row, a field you never touch keeps
  inheriting the base status, and an explicit `""` keeps clearing it
  for that entry — absent and empty are never blurred. A blank new row
  is dropped on save, a bad duration errors clearly instead of
  vanishing, and a disabled entry-less rotator stays entry-less (no
  starter rows silently injected; toggling the rotator on offers them).
- Tests: 184 → 191 Python (fill→collect round-trip with extra fields +
  absent-vs-empty, reorder/duplicate/delete/add, cleared-field,
  bad-duration error, absent/starter/empty rotator, editor HTML; the
  v2.16 dashboard harness stub learned `append`). Cloud unchanged at
  52 — it already had the row editor.

## v2.22.0 — 2026-12-13

- **Duplicate profiles, local + cloud.** Making a variant (Work →
  Work2 to tweak) used to mean switching to the profile — changing
  your live status — editing, then saving under a new name. Both
  dashboards now copy a profile in one click (local Duplicate button,
  cloud ⧉ on the profile chip, name prefilled "Work copy"; CLI too:
  `python main.py duplicate-profile work work2`). A copy is a new
  setup, not a moved one: the live status is untouched and scheduled
  switches keep pointing at the original. Duplicating refuses a
  missing source and an existing target — it never overwrites another
  profile (same-name save stays the update path); cloud also refuses
  at the 20-profile cap. The local copy goes through load + save, so
  it is validated and carries no profile schedule, like every saved
  profile.
- Tests: 179 → 184 Python (copy matches + original stays, copy
  independence, schedule stripped from copy, refusals write nothing,
  API leaves status/schedule alone, CLI) and 50 → 52 cloud (copy +
  deep-copy independence, refusals incl. profile cap + case-only).

## v2.21.0 — 2026-12-13

- **Next scheduled switch preview, local + cloud.** The profile
  schedule (v2.18) was invisible until it fired — no way to check
  your setup was right. Both dashboards now show one live line under
  the schedule editor: "Next scheduled switch: chill at 18:00 today
  (in 3h 12m)", refreshing with the existing status poll (local 3s,
  cloud 15s; cloud uses your city timezone). `python main.py
  profiles` prints the same line. The preview is the exact mirror of
  the firing logic: a boundary right now counts as due, not next;
  ties name the last-listed profile (the one that will actually
  switch); a weekdays-only schedule on Friday evening correctly
  previews Monday, named by day. No schedule = no line.
- Tests: 169 → 179 Python (soonest-boundary, due-not-next,
  weekend lookahead, tie, junk entries, label formatting, status
  field, CLI preview + broken-config listing) and 48 → 50 cloud
  (next entry in timezone + label, tie + weekday lookahead).
  Cross-verified: same wall clock, same label in both modes.

## v2.20.0 — 2026-12-13

- **Deleting a profile cleans its scheduled switches, local + cloud.**
  Renaming followed the profile schedule (v2.19), but deleting left
  the entries behind — the clock kept switching to a profile that no
  longer exists, reported as an error at every boundary, forever, and
  the dashboard editor showed switches that could never work. Delete
  now removes that profile's schedule entries everywhere (live config
  + persisted, CLI too: `python main.py delete-profile work`), and
  both dashboards warn in the confirm dialog when scheduled switches
  will go with it and drop the rows from the form, so a later save
  can't revive them; cloud delete also gained the confirm dialog
  local mode already had. The live status is untouched, and deleting
  never makes the status jump: the current boundary of the remaining
  schedule counts as fired, so the current setup sticks until the
  next scheduled time — deleting is a manual action, like a manual
  switch. Deleting a profile the schedule doesn't reference changes
  nothing else.
- Tests: 162 → 169 Python (schedule cleanup purity, delete-latest-
  boundary no-jump + next-boundary-fires, unreferenced delete keeps
  the fired boundary, only-profile delete, API + CLI persistence)
  and 46 → 48 cloud (deleteProfile switches/fired-key, refusals,
  unreferenced, only-profile).

## v2.19.0 — 2026-12-13

- **Rename profiles, local + cloud — schedule references follow.**
  Profiles could be saved, switched and deleted, but renaming one meant
  save-under-a-new-name + delete-the-old — and any profile-schedule
  entry pointing at the old name then switched to a profile that no
  longer exists. Both dashboards now rename in place (local Rename
  button, cloud ✎ on the profile chip; CLI too:
  `python main.py rename-profile work job`). Renaming refuses a missing
  source and an existing target — it never overwrites another profile
  (same-name save stays the update path) — and a case-only rename
  (Work → work) works locally even on case-insensitive filesystems.
  Every schedule entry for the old name is rewritten and persisted,
  and the already-fired boundary stays fired under its new name, so
  renaming right after a manual switch does not make the schedule
  switch again — the manual choice still sticks until the next
  boundary. The live status is untouched; only names change. Unsaved
  dashboard edits (including schedule rows) survive the rename.
- Tests: 153 → 162 Python (rename move/refusals/case-only, schedule
  rewrite purity, boundary-key rewrite, engine manual-sticks-after-
  rename, API + CLI schedule persistence) and 44 → 46 cloud
  (renameProfile map/schedule/fired-key, refusals, case-only).

## v2.18.0 — 2026-12-13

- **Profile schedule: switch profiles by the clock, local + cloud.**
  Profiles and quiet hours existed, but changing setup by time of day
  still meant clicking — Work in the morning, Chill in the evening,
  every day. `profile_schedule: [{"time": "09:00", "profile": "work",
  "days": [1,2,3,4,5]}, {"time": "18:00", "profile": "chill"}]` now
  does it automatically (days 0=Sunday … 6=Saturday, absent = daily,
  max 20 entries; editor in both dashboards). Semantics are identical
  in both modes: each boundary fires exactly once, starting after a
  switch time catches up to the profile that should be live, and a
  manual switch sticks until the next scheduled time. The schedule is
  global automation — it lives in the main config, survives every
  profile switch, is never stored inside a profile snapshot, and
  travels in backups (same shape both modes). A scheduled profile
  that doesn't exist is reported once per boundary and the current
  status stays; editing the schedule re-evaluates immediately. Local
  switches persist to `config.json` and print in the CLI; cloud uses
  the city timezone, switches on the 2-minute heartbeat (one KV write
  per switch, steady heartbeat stays zero-write), and also catches up
  on Start. A switch inside quiet hours lands hidden and returns
  wearing the new profile.
- Tests: 140 → 153 Python (due-boundary/weekday/tie logic, validation,
  catch-up + manual-sticks + edited-schedule + missing-profile +
  quiet-hours engine behaviour, profile-strip, API preservation,
  backup round-trip, dashboard fill→collect under node) and 42 → 44
  cloud (due entry in timezone, validation, profile-strip, backup).
  Cross-verified: a local backup with a schedule parses through the
  real cloud `parseBackup`, and both modes resolve the same boundary
  key for the same instant.

## v2.17.0 — 2026-12-13

- **Backup bridge: local ⇄ cloud.** Cloud mode could export/import its
  whole setup as one JSON file (v2.15), but local mode used a different
  config schema, so moving a setup between the two meant retyping it.
  The local dashboard now exports/imports the *same* backup file —
  export locally, import in the cloud dashboard, or bring a cloud backup
  home. Conversion is field-by-field and whitelist-based: unknown keys
  are dropped, `client_id` and party/join/spectate/match secrets never
  enter a backup, and importing keeps the Application ID already
  configured locally. Anything that cannot cross over exactly (activity
  name, custom status → normal activity, fixed timer/countdown,
  platform labels, cloud's 15s rotator minimum) is reported as a note
  instead of silently changing. Import replaces config + all profiles,
  all-or-nothing, and applies live; export refuses setups cloud cannot
  hold whole (>20 profiles or rotator entries) instead of truncating.
  CLI too: `export-backup` / `import-backup`. Image fields now accept
  up to 300 chars locally (same cap as cloud), so cloud image URLs
  import cleanly.
- Tests: 128 → 140 Python (export schema, secret/client_id exclusion,
  lossy-field warnings, round-trip, all-or-nothing refusal, file
  replacement, API + CLI; both directions also verified against the
  real cloud `makeBackup`/`parseBackup`). Cloud unchanged at 42.

## v2.16.0 — 2026-12-13

- **Local dashboard: party size + countdown timer editors.** Cloud mode
  always had both; local mode only had them as hand-edited `config.json`
  fields (`party`, `end_timestamp`). The local dashboard now edits party
  current/max (blank = off, invalid combinations refused with a hint
  before saving) and countdown minutes, and the live preview shows
  "(2 of 5)" and the time left like Discord does.
- **Bug fix: dashboard saves no longer destroy epoch timestamps.** An
  epoch `start_timestamp` (elapsed timer running since a fixed time)
  read as "unchecked" in the form, so any dashboard save silently wrote
  `false` and killed the timer; a fixed epoch `end_timestamp` could be
  dropped the same way. Both are now recognised, shown, and preserved
  exactly — entering countdown minutes replaces a fixed end time, with
  a hint saying so.
- Tests: 123 → 128 Python (dashboard `collect()`/`fill()` exercised for
  real under node with a DOM stub, API round-trip). Cloud unchanged
  at 42.

## v2.15.0 — 2026-12-13

- **Cloud backup: export & import your whole setup.** Local mode's
  config and profiles are plain files you can copy; cloud's lived only
  in KV, so moving accounts (or sharing a setup) meant retyping
  everything. The dashboard now downloads one JSON backup — current
  config + every profile — and imports it back: import replaces both,
  applies live when your status is on (respecting quiet hours, like a
  profile switch), and is all-or-nothing, so a bad profile or an
  over-cap list refuses the whole file with the reason instead of
  silently dropping pieces. Files over 256 KB and non-backup JSON are
  refused with a clear error.
- **Hardening: unknown config keys are now dropped, never stored.**
  `normalizeConfig` used to spread the input, so junk fields (in the
  config, buttons, rotator entries, custom status) were persisted as-is.
  It now whitelists known fields everywhere — which is also why a
  backup can never contain a token: only normalized configs go in.
- Tests: 38 → 42 cloud (backup round-trip, token-smuggling refusal,
  all-or-nothing junk handling, unknown-key dropping). Python
  unchanged at 123.

## v2.14.0 — 2026-12-13

- **Local profiles: save & delete from the dashboard.** Cloud got
  one-click profile saving in v2.13; local could only switch, so saving
  a setup meant hand-writing JSON into `profiles/`. Now the local
  dashboard saves the current setup under a name (Work / Gaming /
  Chill) and deletes profiles too. Saving captures the form as-is,
  even before Save & apply, and never touches the live status or
  `config.json`; saving the same name again updates that profile.
  Names follow cloud's 1–40 character rule plus filename safety (no
  path separators or Windows-reserved characters, no leading dot), the
  config is validated before anything is written, and delete refuses
  names that don't exist. Profile/preset dropdowns now build options
  with `textContent`, so a name containing `<` can't inject markup.
- Tests: 112 → 123 Python (name validation, save/update/delete,
  traversal refusal, API save-without-touching-live). Cloud unchanged
  at 38.

## v2.13.0 — 2026-12-12

- **Cloud profiles.** Local mode always had `profiles/`; cloud now matches:
  save the current dashboard setup as a named profile (Work / Gaming /
  Chill, up to 20) and switch in one click — applying to Discord
  immediately when live, respecting quiet hours (applying inside the
  window arms it hidden), and just loading the fields when stopped.
  Saving captures the form as-is, even before Save. Profile writes bump
  the record's last-write-wins clock and profiles join the heartbeat
  snapshot, so a concurrent cron heartbeat can never wipe them.
  Names are validated (1–40 chars); the 21st profile is refused with a
  hint instead of silently dropping one.
- Tests: 35 → 38 cloud (name validation, junk/cap handling in
  normalizeProfiles, heartbeat-merge survival). Python unchanged at 112.

## v2.12.0 — 2026-12-12

- **Rotator shuffle (local + cloud).** New optional `rotator.shuffle`:
  entries play in a fresh random order every cycle instead of the same
  fixed sequence forever. Each entry still shows exactly once per
  cycle and keeps its own `duration_seconds`; the same status never
  repeats back-to-back across a cycle boundary (that looked like the
  rotator was stuck). The order is a pure function of the run's start
  time and the cycle number — local mode, the stateless cloud
  heartbeat, and both dashboard previews run the identical algorithm,
  so the preview always matches what Discord gets, and restarting
  deals a new shuffle. Toggle in both dashboards; junk values are
  rejected on save. Local `/api/status` rotator block now reports
  `shuffle` and the current cycle's `order`. (Also: local `VERSION`
  was stale at 2.10.0 — now tracks the release again.)
- Tests: 102 → 112 Python, 32 → 35 cloud (shared exact-order vectors
  proving local/cloud parity, boundary no-repeat over 200 cycles,
  durations following shuffled entries, validation).

## v2.11.0 — 2026-12-12

- **Quiet hours pick their weekdays (local + cloud).** New optional
  `quiet_hours.days` — weekday numbers 0=Sunday … 6=Saturday, absent =
  every day (old configs unchanged). The day is the day the window
  *starts*, so Mon–Fri 23:00–07:00 covers Saturday morning but leaves
  Saturday night visible — weekend sleep-ins no longer need the toggle.
  Day checkboxes in both dashboards (all seven ticked = plain daily
  window, stored without `days` locally); picking none is rejected with
  a hint instead of silently never hiding. Junk days are rejected on
  save in both modes.
- Tests: 97 → 102 Python, 31 → 32 cloud (weekday windows, wrap into
  Saturday morning, non-wrapping same-day, validation/normalize).

## v2.10.0 — 2026-12-12

- **Quiet hours (local + cloud).** Set a daily window — e.g. 23:00 to
  07:00 — and your status hides itself inside it and comes back on its
  own. No more fake "online" while you sleep, no remembering to press
  Stop/Start. Windows wrap midnight; start is inclusive, end exclusive,
  so the status returns exactly at `end`. Same config shape both modes:
  `quiet_hours: {"enabled": true, "start": "23:00", "end": "07:00"}`.
  Local uses the PC clock and clears once (engine keeps running, CLI
  and dashboard say "quiet hours"); cloud uses your city timezone (UTC
  until a city is set — the dashboard says so), the heartbeat deletes
  the headless session once and then costs no Discord call and no KV
  write until the window ends. Start or Save inside the window arms it
  hidden instead of posting; top bar shows "Quiet hours" with a banner.
  Equal start/end is rejected with a hint instead of silently never
  (or always) hiding.
- Tests: 90 → 97 Python, 29 → 31 cloud (window wrap, boundaries,
  timezone, validation, engine hide/return, start-inside-quiet).

## v2.9.0 — 2026-12-12

- **Rotator entries get their own duration.** An entry's optional
  `duration_seconds` is how long *that* status stays up; entries
  without it keep the rotator's `interval_seconds`. One status can hold
  for 5 minutes and the next flash for 10s in the same cycle — local
  and cloud, same field name. Local bounds 5–86400, cloud 15–86400
  (cloud switches land on the 2-minute cron heartbeat, so under 120s
  rounds up to the next heartbeat — the dashboard says so). Cloud
  dashboard rotator rows gain a per-status seconds box (blank =
  default) and the preview follows the mixed cycle; local dashboard
  documents the field in the entries hint.
- **Fix: local dashboard deleted your rotator entries on save when the
  rotator was off.** Turning it off (or saving any other field while
  off) dropped the whole rotator from config.json; entries now survive
  with `enabled: false`, matching config.example.json's shape.
- Local `/api/status` rotator block now reports `durations`,
  `cycle_seconds` and `next_in_seconds`.
- Tests: 84 → 90 Python, 27 → 29 cloud (mixed cycles, boundaries,
  validation, junk-duration fallback).

## v2.8.0 — 2026-12-12

- **Local mode catches up with cloud weather placeholders.**
  `{weather}`, `{temp}`, `{city}` and `{country}` now work in the local
  Python mode too, completing placeholder parity with cloud. Set your
  city once — new dashboard city search (Open-Meteo geocoding, free, no
  key) fills the new `place` config (`city`/`country`/`latitude`/
  `longitude`, same shape as cloud) — and `"{weather} {temp} in {city}"`
  renders live, e.g. "Clear sky 31°C in Delhi".
- Weather comes from the same Open-Meteo call as cloud mode, cached
  30 minutes; refreshes run in a background thread so a slow network
  never stalls presence updates, failures cache empty for 5 minutes
  instead of hammering the API offline, and rotator entries warm the
  cache before they rotate in. No city, no coordinates or offline =
  placeholders stay empty — never fake weather. `place` is validated
  strictly (both coordinates or neither, real lat/lon ranges, typo'd
  keys rejected with a hint).
- Tests: 64 → 84 Python (WMO labels, place validation, placeholders,
  cache TTL/retry, fetch parsing, engine weather), 25 cloud unchanged.

## v2.7.0 — 2026-12-12

- **Live preview rebuilt as a faithful Discord profile popout.** Real
  banner (or accent colour), avatar with presence dot, display name +
  username, custom-status line under the username, and an activity card
  exactly like Discord's: "Playing on PlayStation 5" / "Playing on Xbox"
  header with a platform icon, large image with the small image overlaid
  bottom-right, name/details/state, party "(x of y)", ticking
  elapsed/countdown, stream URL, and Discord-style buttons. Empty lines
  hide like Discord hides them — no fake data.
- **Every field updates the preview instantly** — platform, images and
  image hover texts, buttons, party, timer mode, custom status, and the
  rotator (preview shows the entry live right now, with its position).
  Placeholders resolve with real values in the preview, including live
  weather/temp from Open-Meteo when a city is set; the preview refreshes
  itself every 15s so {time}/rotator never go stale.
- Login now stores display name, banner and accent colour for the
  preview (existing users: log out/in once to refresh).

## v2.6.0 — 2026-12-12

- **Local mode catches up with cloud placeholders.** `{greeting}`,
  `{countdown:YYYY-MM-DD}`, `{countup:YYYY-MM-DD}`, `{age:YYYY-MM-DD}`,
  `{random:a,b,c}` (same 2-minute bucket + hash as cloud, no flicker),
  `{uptime}` / `{session}` (compact "1h 5m") now work in the local
  Python mode too, in local time. `{elapsed}` keeps its clock format.
  Invalid dates render empty — never a fake value — and a
  placeholder-only line that renders empty is omitted from the
  activity instead of sending Discord an empty string.
- **AutoStop in local mode.** `autostop_minutes` (0/absent = never,
  max 43200, same bounds as cloud): the engine clears the status and
  stops when the limit hits, the CLI says so and exits, and the
  dashboard gets an AutoStop field plus an "auto-stopped" status.
- Local `VERSION` aligned with the release line (was stuck at 2.1.4).
- Tests: 55 → 64 Python (placeholders, AutoStop), 24 cloud unchanged.

## v2.5.0 — 2026-12-12

- **Platforms.** Device selector with the values Discord actually
  accepts on headless sessions (verified against Discord Userdoccers):
  Desktop, Xbox, PlayStation 5/4, Meta Quest, Android, iOS, Samsung,
  Console (Embedded) — preview shows "Playing … on Xbox" etc. There is
  no web/mobile/console/VR activity platform in Discord's API; mobile =
  android/ios, VR = meta_quest, console = embedded, labelled honestly.
- **Custom status mode.** Emoji + message as a type-4 activity.
  Headless sessions carry exactly one activity, so this is a mode that
  replaces the game activity, not a stackable layer. Online/Idle/DND
  cannot be set through the official API — the dashboard says so.
- **Party size** current/max → "(35 of 50)".
- **Config city + dynamic placeholders.** City search (Open-Meteo
  geocoding, free, no key) stores city/country/timezone/coordinates.
  Placeholders: `{time} {date} {day} {greeting}` in your timezone,
  `{weather} {temp}` live from Open-Meteo (30-min cache, blank on
  failure — never fake), `{city} {country}`, `{countdown:YYYY-MM-DD}`,
  `{countup:YYYY-MM-DD}`, `{age:YYYY-MM-DD}`, `{random:a,b,c}`
  (stable per 2-minute heartbeat, no flicker), `{uptime} {session}`.
- **AutoStop** after X minutes; cron deletes the session and stops.
- **Details verified real:** Counter-Strike 2 → "Action, Free To Play"
  / "Valve · 2012" from live Steam appdetails; preset text never leaks.
- Tests: 17 → 24 cloud (platforms, party, custom status, placeholders,
  weather labels, CS2 mapping), 55 Python.

## v2.4.0 — 2026-12-12

- **Real data per game, no fake text.** Every game showed the same
  preset leftovers because picking a game never touched details/state.
  Now a game click clears them, then fills this game's real metadata:
  Steam genres + "Developer · Year" (e.g. Dota 2 → "Action, Strategy,
  Free To Play" / "Valve · 2013") via new `GET /api/game-info`, Discord
  themes for detectable games (ELDEN RING → "Action, Fantasy, Open
  world") enriched with Steam developer/year on an exact name match.
  No metadata anywhere = honestly empty. Presets set only name + type;
  app chips fill their real category (Spotify → "Music").
- **Fix: elapsed stuck at 00:00.** Activity timestamps were sent in
  milliseconds; Discord expects Unix seconds, so the start sat in the
  far future. Start/end now send seconds, and the dashboard preview
  timer ticks for real from the actual start time.
- Tests: 16 → 17 cloud (timestamp seconds, game-info mapping), 55 Python.

## v2.3.1 — 2026-12-12

- **Fix: text edits reverting minutes later (cron race).** The 2-minute
  heartbeat could hold the record from before a dashboard edit (overlap
  or KV eventual consistency) and write the whole stale record back when
  its session token rotated — reverting the new name/details on Discord
  and in storage. Records now carry `config_updated_at` (set on every
  save/start); cron re-loads before saving, merges only tokens/session
  into the newest record, and re-applies so Discord gets the newest
  text. Same guard on the cron error path and on save itself
  (last-write-wins). Echo verification now covers state too.
- Tests: 14 → 16 cloud (heartbeat merge race, state echo), 55 Python.

## v2.3.0 — 2026-12-12

- **Fix: name/details not updating on Discord.** Saving while live (and
  Start) now deletes the old headless session and creates a fresh one —
  reusing the session token left the old activity on the profile. The
  server also verifies Discord's echoed activity and reports honestly:
  the dashboard only says "Applied to Discord" when the server confirms
  `applied:true`, otherwise the real error is shown. The save button reads
  "Save & Apply" while live, and clicking a game/app card while live now
  saves and applies immediately instead of only filling the form.
- **100,000+ games searchable.** Game search now merges Discord's
  detectable-games library (25,000+, square icons) with Steam store
  search (Steam's 100,000+ catalog), deduped by name with Discord's icon
  preferred. Cards carry a small Discord/Steam source badge. Nothing is
  stored — both libraries are searched live and edge-cached.
- Tests: 12 → 14 cloud (Steam merge/dedupe, activity echo verification),
  55 Python unchanged.

## v2.2.0 — 2026-12-12

- **Game library (cloud mode)**: 25,000+ games preconfigured with logos,
  straight from Discord's own detectable-games list. Search any game in
  the new dashboard section, click it, and the activity name plus logo
  fill in automatically — no art-asset uploads, no manual keys. Popular
  games (Minecraft, GTA V, Valorant, Fortnite, Roblox, PUBG, CS2, …) are
  shown up front. The list is cached at the edge for a day, so searching
  is fast and Discord is hit at most once daily.
- **Apps & tools logos**: one-click chips for VS Code, Spotify, YouTube,
  Chrome, GitHub, Twitch, Steam and more, with their real logos.
- Image fields now accept a full https image URL (up to 300 characters)
  as well as the classic art-asset key; the live preview shows the logo.
- Tests: 10 → 12 cloud (image URL validation, game search ranking),
  55 Python unchanged.

## v2.1.5 — 2026-12-12

- **Cloud dashboard redesign**: warm charcoal with a single blurple accent
  (mint reserved for "live"), sticky top bar with a proper logo mark,
  grouped sections (Activity, Images, Buttons, Timer, Rotator) with hints,
  one-click preset chips (Coding, Gaming, Music, Studying, Streaming),
  128-character counters on details/state, toast confirmations instead of
  plain text, a calmer login screen, and a sticky live preview styled like
  a real Discord profile popout (banner, avatar, presence dot). Same fields,
  same API — nothing about how presence works has changed.
- Tests: 10 cloud + 55 Python, all passing.

## v2.1.4 — 2026-12-12

- **Dead-login handling (cloud mode)**: if you removed the app in Discord
  settings or your refresh token expired, the cron heartbeat used to fail
  every 2 minutes forever — status stuck on "LIVE", Discord hit ~720
  times a day for nothing. A permanent auth failure (`invalid_grant`) now
  deactivates the record and the dashboard says "Discord login expired or
  was revoked — log in again, then press Start." A 401 on a not-yet-expired
  access token forces one refresh first, so a revoked authorization is
  detected immediately instead of at token expiry. Transient errors
  (Discord 5xx, network) still retry as before. Pressing Start with a dead
  login now returns that same clear message instead of a Worker error page.
- Tests: 9 → 10 cloud (permanent-vs-transient auth classification),
  55 Python unchanged.

## v2.1.3 — 2026-12-12

- **Config typo detection (local mode)**: unknown config keys are now
  rejected with a did-you-mean suggestion instead of being silently
  ignored — `"detail"` instead of `"details"` used to pass `validate`
  and quietly drop that line of your status. Covers the top level,
  rotator and its entries, buttons, party and `end_timestamp`. All
  bundled presets/profiles and dashboard saves are unaffected.
- Tests: 52 → 55 Python (unknown-key cases), 9 cloud unchanged.

## v2.1.2 — 2026-12-12

- **Placeholder overflow fix (local mode)**: validation caps config text at
  Discord's 128 chars, but placeholders expand after that check
  (`{date}` is 6 chars, `2026-12-12` is 10), so a valid config could
  render past the limit, get its update rejected by Discord, and loop
  the reconnect. Rendered details/state/image text is now capped at 128
  after placeholder substitution — same as cloud mode already did.
- Tests: 51 → 52 Python (rendered-length cap), 9 cloud unchanged.

## v2.1.1 — 2026-12-12

- **Dashboard CSRF / DNS-rebinding guard**: binding to `127.0.0.1` alone let
  any website you visit blind-POST to the dashboard (change your status and
  buttons, start/stop) and let a rebinding domain read the API. The local
  dashboard now checks `Host` on every request (localhost names only),
  requires `Content-Type: application/json` plus a same-origin `Origin` on
  POST, and caps request bodies at 64 KB. The dashboard UI is unaffected;
  local scripts (curl) keep working.
- Version string now matches the changelog (`2.1.1`, was stuck at `2.0.0`).
- Tests: 46 → 51 Python (request-guard cases), 9 cloud unchanged.

## v2.1.0 — 2026-12-12

- **Cloud mode** (`cloud/`): 24/7 Rich Presence on a free Cloudflare Worker —
  Discord OAuth2 login, dashboard, cron heartbeat, rotator, AES-GCM-encrypted
  tokens in your own KV. No user token, no selfbot. See `cloud/README.md`
  for the honest scope situation (`sdk.social_layer_presence`).
- **Cloud heartbeat KV saver**: the every-minute cron now writes to KV only
  when something changed (session-token rotation, token refresh, error
  state) instead of once per user per minute — a steady 24/7 status fits
  the free-tier 1k writes/day cap. Config saves persist once, and a Discord
  hiccup while applying a config now reports `last_error` instead of a 500.
- Tests: +2 cloud (change detection), 46 Python + 9 cloud total.

## v2.0.0 — 2026-12-12

Everything, 100x. Still local, still open source, still no token.
v1 configs and CLI flags keep working unchanged.

- **Status rotator**: cycle activities on an interval, per-entry overrides.
- **Profiles**: `profiles/*.json`, `--profile`, dashboard switching without restart.
- **All activity types**: playing / listening / watching / competing /
  streaming (with `stream_url`), plus `platform` label helper.
- **Dynamic placeholders**: `{time}` `{date}` `{day}` `{elapsed}` in
  details/state/image text, refreshed every tick (sent only on change).
- **Countdowns**: `end_timestamp` as epoch or `{"minutes_from_now": N}`.
- **Party secrets**: `party_id`, `join_secret`, `spectate_secret`,
  `match_secret` pass through.
- **Game presets**: minecraft, valorant, gta-v, coding, music, studying,
  streaming, anime (+ gaming from v1).
- **Local web dashboard**: `python main.py dashboard` — premium dark UI at
  `127.0.0.1:8767`, live preview card, full editor, rotator editor, profile
  and preset switchers, start/stop, connection status, JSON API.
  Stdlib only, single embedded HTML file, no CDN, localhost-only bind.
- **Hot-reload**: config file edits apply automatically while running.
- **Autostart helpers**: Windows Startup shortcut script, Linux systemd
  user unit script.
- **CLI subcommands**: `run` (default), `dashboard`, `profiles`, `presets`,
  `validate`, `doctor` (Python / pypresence / Discord IPC pipes / config).
- Tests: 18 → 46 (rotator cycling, placeholders, engine with fake
  presence/clock, dashboard API, profiles/presets).

## v1.0.0 — 2026-12-12

- Custom Rich Presence from `config.json` via pypresence IPC.
- Details/state, large/small images, 2 buttons, start timestamp, party size.
- 3 presets (coding, gaming, music), validation with friendly errors,
  auto-reconnect, Ctrl+C clean clear. 18 tests.
