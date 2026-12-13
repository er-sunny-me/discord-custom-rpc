# Xyz RPC 🌹

<p align="center"><img src="assets/logo.svg" width="120" alt="Xyz RPC logo"></p>

**Your Discord status, your rules — local, open source, free forever.**

🌐 **Live cloud dashboard: [nexusbot.in](https://nexusbot.in)** — log in with
Discord and your status stays up 24/7, even with your PC off.

Set a fully custom Discord Rich Presence (activity status) from your own PC:
playing / listening / watching / competing / streaming, images, buttons,
party size, timers, countdowns, an auto-rotating status, profiles, game
presets and a local web dashboard with live preview.

No account. No login. No token. No cloud server watching your status.
It talks to your Discord desktop app over local IPC, using an Application ID
**you** create — that's the whole trick, and it's how Rich Presence is
supposed to work.

## Why not a cloud RPC service?

| | Cloud RPC services | Xyz RPC |
|---|---|---|
| Price | Free tier + ₹79–129/month plans | **Free forever** |
| Login | Discord OAuth to their server | **None — no token ever** |
| Your data | Config + activity on their server | **Only on your PC** |
| Open source | Closed, "all rights reserved" | **MIT, read every line** |
| Rotator / presets / profiles | Paid or limited | **All included** |
| Platforms, custom status, party, weather placeholders, AutoStop | Paid plans | **All included (cloud); weather + AutoStop also local** |
| Dashboard | Their website | **Local, `127.0.0.1` only** |
| Works when PC is off | Yes (their server) | **Yes — Cloud mode, your own free server** |

## ☁️ Cloud mode (24/7, even with your PC off)

Want the status alive while your PC sleeps? Deploy the included
**Cloudflare Worker** ([`cloud/`](cloud/README.md)) on the free tier:
login with Discord (official OAuth2), edit in the dashboard, press Start —
a cron heartbeat keeps your presence up 24/7, rotator included. Cloud
mode also does **multi status**: pick **Both** in the dashboard and the
game activity and your custom status (emoji + text bubble) show at the
same time, as two headless sessions; the rotator cycles the activity
while the custom status stays fixed. (Local IPC mode shows one activity
only, so a "both" backup imported locally keeps the game activity and
warns that the custom status was dropped.) Tokens are
AES-GCM-encrypted in your own KV; no user token, no selfbot, no paid plan.

Honest catch, up front: Discord retired the narrow `activities.write`
scope for new apps, so cloud mode uses the broader Social SDK scope
`sdk.social_layer_presence` (configurable). Details, deploy steps and
free-tier math: [`cloud/README.md`](cloud/README.md).

## Quick start

1. **Create your Discord application** (one time, 1 minute):
   [Discord Developer Portal](https://discord.com/developers/applications) →
   **New Application** → name it whatever your status should say →
   copy the **Application ID**.
   - Optional: **Rich Presence → Art Assets** → upload images. The asset
     *key* (e.g. `logo`) is what you put in `large_image` / `small_image`.
2. **Install and configure:**

   ```bash
   git clone https://github.com/er-sunny-me/xyz-rpc.git
   cd xyz-rpc
   pip install -r requirements.txt
   cp config.example.json config.json   # then put your Application ID in it
   ```

3. **Run it** (Discord desktop app must be open):

   ```bash
   python main.py                 # activity on, hot-reloads config edits
   python main.py dashboard       # + web UI at http://127.0.0.1:8767
   ```

## Dashboard

`python main.py dashboard` serves a premium dark UI on **localhost only**
(never exposed to your network): a live Discord-style preview card, editors
for every field, the rotator, profile switcher, preset picker, and
start/stop with connection status. Saving writes `config.json` and applies
instantly — no restart. Other websites can't drive it either: every request
must carry a localhost `Host`, and POSTs need a JSON content type with a
same-origin `Origin` (CSRF / DNS-rebinding guard).

## Features

- **Status rotator** — cycle through activities every N seconds:
  ```json
  "rotator": {"enabled": true, "interval_seconds": 30, "entries": [
    {"details": "Coding", "state": "In the zone", "duration_seconds": 300},
    {"activity_type": "listening", "details": "Lo-fi beats", "state": "Chilling"},
    {"details": "Taking a break", "state": "Back soon", "duration_seconds": 10}]}
  ```
  Each entry overrides only the fields it sets. An entry's optional
  `duration_seconds` (5–86400) is how long *that* status stays up —
  above: Coding holds 5 minutes, Lo-fi gets the 30s default, the break
  flashes for 10s. Cloud mode supports the same field (15–86400, set
  per status in its dashboard; switches land on the 2-minute heartbeat).
  Add `"shuffle": true` and the entries play in a fresh random order
  every cycle — each entry exactly once per cycle, durations follow
  their entry, and the same status never repeats back-to-back across
  cycles. Toggle in both dashboards; restarting deals a new shuffle.
  Both dashboards edit entries row by row (details / state / activity
  type / seconds — so one entry can be "Listening to lo-fi" between two
  "Playing" lines; local also duplicates and reorders) — no hand-written
  JSON. Extra entry fields (images, buttons…) are kept as-is in both
  modes, a field you never touch keeps inheriting the base status, and
  the card shows which entry is live and when it flips.
- **Profiles** — save the current setup as Work / Gaming / Chill right in
  the dashboard (captures the form as-is, same name again = update), switch,
  rename, duplicate or delete in one click, or drop JSON files in `profiles/`
  yourself.
  Renaming never overwrites another profile, and profile-schedule entries
  follow the new name (CLI: `python main.py rename-profile work job`);
  duplicating copies a profile under a new name to tweak as a variant —
  live status untouched, scheduled switches stay on the original
  (CLI: `python main.py duplicate-profile work work2`);
  deleting a profile removes its scheduled switches too (the dashboard
  warns first; CLI: `python main.py delete-profile work`) —
  `python main.py --profile work`, `python main.py profiles`. Cloud mode
  has them too (up to 20, applying live when your status is on), plus
  **Export/Import backup** — the whole cloud setup (config + every
  profile) as one JSON file you can keep or share as a setup; importing
  replaces both, applies live when your status is on, and a backup never
  contains tokens.
- **Profile schedule** — switch profiles by the clock:
  `profile_schedule: [{"time": "09:00", "profile": "work", "days": [1,2,3,4,5]},
  {"time": "18:00", "profile": "chill"}]` (`days` 0=Sunday … 6=Saturday,
  absent = every day). Work profile on weekday mornings, Chill in the
  evening, no clicks. Starting after a switch time catches up to the
  profile that should be live; a manual switch sticks until the next
  scheduled time. The schedule is global automation — it survives every
  profile switch and is never stored inside a profile (profiles stay
  pure status snapshots, quiet hours and all). A scheduled profile that
  doesn't exist is reported once and your current status stays. Editor
  in both dashboards; cloud uses your city timezone and switches land
  on the 2-minute heartbeat. The schedule also travels in backups.
  Both dashboards preview the next switch live ("Next scheduled
  switch: chill at 18:00 today (in 3h 12m)"), and
  `python main.py profiles` prints it too.
- **Backup — local ⇄ cloud** — both dashboards export/import the *same*
  backup file, so your setup moves between local and cloud mode without
  retyping: export here, import in the cloud dashboard (or the reverse).
  Importing replaces config + all profiles, keeps your Application ID,
  and applies live. Fields that can't cross over exactly (activity name,
  custom status, party secrets, a fixed timer start) are reported as
  notes instead of silently changing — and secrets/`client_id` are never
  written into a backup. CLI too: `python main.py export-backup`,
  `python main.py import-backup xyz-rpc-backup.json`.
- **All activity types** — `playing`, `listening`, `watching`, `competing`,
  `streaming` (with `stream_url`). Plus a `platform` label (`PC`, `Xbox`,
  `PlayStation`…) appended to your details.
- **Dynamic placeholders** in details/state/image text, refreshed live —
  same set as cloud mode, in your local time: `{time}` `{date}` `{day}`
  `{greeting}` `{elapsed}` `{uptime}` `{session}`
  `{countdown:2027-01-01}` `{countup:2026-01-01}` `{age:2004-04-04}`
  `{random:a,b,c}` (stable per 2 minutes, no flicker), plus
  `{weather}` `{temp}` `{city}` `{country}` — set your city once in the
  dashboard (free Open-Meteo, no key, 30-minute cache) and e.g.
  `"{weather} {temp} in {city}"` stays live. No city or offline =
  placeholders stay empty, never fake weather. Typos are refused on
  save in both modes instead of showing literally on Discord:
  `{tim}` suggests `{time}`, and `{Time}`, `{countdown}` (no date),
  `{countdown:2027-02-30}` or `{random:}` explain the fix — while
  unrelated braces (`{hello}`) stay literal text.
- **AutoStop** — `autostop_minutes: 120` clears your status and stops
  after 2 hours (0/absent = never). Also in the dashboard, with a live
  deadline preview ("AutoStop: status stops at 14:30 today (in 1h
  5m)") so the stop time is checkable before it fires — the clock runs
  from when you pressed Start, so lowering the limit below the time
  already elapsed previews as already passed and stops on the next
  check. Local CLI prints the deadline at startup too.
- **Quiet hours** — `quiet_hours: {"enabled": true, "start": "23:00",
  "end": "07:00", "days": [1, 2, 3, 4, 5]}` hides your status inside that
  window (wraps midnight) and brings it back by itself — sleep without a
  fake "online" status. `days` (0=Sunday … 6=Saturday, absent = every
  day) picks which days the window starts on, so weekdays-only quiet
  still covers Saturday morning but leaves Saturday night visible.
  Local uses your PC clock; cloud uses your city timezone and lands on
  the 2-minute heartbeat. Day checkboxes in both dashboards, plus a
  live preview of the next boundary ("Quiet hours: status hides at
  23:00 today (in 5h 10m)" / "status returns at 07:00 tomorrow") so
  the weekday setup is checkable before it fires.
- **Timers & countdowns** — `start_timestamp: true` for elapsed time,
  `end_timestamp: {"minutes_from_now": 50}` for a study-session countdown
  (or an epoch number). Both are editable in the local dashboard
  (countdown minutes + elapsed toggle), as is party size
  (`party: {"current": 2, "max": 5}`, blank = off) — saving from the
  dashboard preserves epoch timestamps instead of resetting them.
- **Game presets** — `minecraft`, `valorant`, `gta-v`, `coding`, `music`,
  `studying`, `streaming`, `anime`, `gaming`:
  `python main.py --preset minecraft` (put your Application ID in first, or
  apply from the dashboard to keep yours). Upload matching art keys to your
  Discord app for images.
- **Party & secrets** — `party: {"current": 1, "max": 4}`, `party_id`,
  `join_secret`, `spectate_secret`, `match_secret` pass through to Discord.
- **Hot-reload** — edit `config.json` while it runs; changes apply in a second.
- **Auto-reconnect** — Discord restarts? It reconnects and re-sets your status.
- **Autostart** — `scripts/autostart-windows.bat` (Startup shortcut) or
  `bash scripts/autostart-linux.sh` (systemd user unit).

## Commands

```
python main.py [run] [--config FILE] [--preset NAME] [--profile NAME]
                     [--dashboard] [--port 8767]
python main.py dashboard [--port 8767]   # local web UI
python main.py profiles                  # list profiles/ + next scheduled switch
python main.py rename-profile work job   # rename; schedule references follow
python main.py duplicate-profile work work2  # copy; schedule stays on original
python main.py delete-profile work       # delete; its scheduled switches go too
python main.py presets                   # list presets/
python main.py validate                  # check config (typos caught too), don't run
python main.py doctor                    # Python / pypresence / Discord IPC / config
python main.py export-backup             # config + profiles -> one backup file
python main.py import-backup FILE        # restore a backup (local or cloud export)
```

v1 commands (`python main.py --config x.json`, `--preset coding`) still work,
and v1 configs need no changes.

## Config reference

| Field | Meaning |
|---|---|
| `client_id` | Your Discord Application ID (digits, required) |
| `activity_type` | `playing` (default) / `listening` / `watching` / `competing` / `streaming` |
| `stream_url` | Required for `streaming` |
| `platform` | Label appended to details, e.g. `"Xbox"` |
| `details`, `state` | The two text lines (128 chars, placeholders allowed) |
| `large_image`, `small_image` | Art asset keys from your Discord app |
| `large_text`, `small_text` | Hover text for the images |
| `buttons` | Up to 2 × `{"label", "url"}` |
| `party` | `{"current": 1, "max": 4}` |
| `start_timestamp` | `true`, `false`, or epoch |
| `end_timestamp` | Epoch or `{"minutes_from_now": 50}` |
| `rotator` | `{enabled, interval_seconds, entries[], shuffle}` — entry may add `duration_seconds`; `shuffle: true` = fresh random order every cycle, each entry once |
| `autostop_minutes` | Stop + clear after N minutes (0/absent = never, max 43200) |
| `quiet_hours` | `{"enabled", "start": "23:00", "end": "07:00", "days": [1,2,3,4,5]}` — status hides inside the window on those start-days (0=Sun, absent = daily), returns by itself |
| `profile_schedule` | `[{"time": "09:00", "profile": "work", "days": [1,2,3,4,5]}]` — switch to that profile at that time on those days (0=Sun, absent = daily, max 20); manual switches stick until the next scheduled time |
| `place` | `{"city", "country", "latitude", "longitude"}` for `{weather}`/`{temp}`/`{city}` (dashboard city search fills it) |

## FAQ

**Do I need a token or to log in anywhere?** Never. Rich Presence uses your
local Discord client; anyone asking for your token is scamming you.

**My status doesn't show.** Discord desktop app must be running (browser
Discord can't do RPC), and Discord Settings → Activity Privacy → "Share your
detected activities with others" must be on. Run `python main.py doctor`.

**Images don't appear.** The key must exactly match an art asset uploaded to
*your* application in the Developer Portal, and new assets can take a few
minutes to propagate.

**Does it work with PC off / phone only?** No — it runs where Discord desktop
runs. That's the price of no cloud, no login, no subscription.

**Is this against Discord ToS?** Rich Presence via the official IPC with your
own application is a supported feature. Don't impersonate other people/games
deceptively.

## Development

```bash
python -m unittest discover -s tests -v   # 217 tests, no Discord needed
cd cloud && node --test                   # 60 cloud tests
```

Stdlib + [pypresence](https://github.com/qwertyquerty/pypresence) only.
The dashboard is one embedded HTML file, no CDN, bound to `127.0.0.1`.

## License

MIT — do what you want, credit appreciated. Built by
[er-sunny-me](https://github.com/er-sunny-me) · [YouTube](https://www.youtube.com/@xyzzz-ai)
· [Discord](https://discord.gg/YTW8A4EvrQ)
