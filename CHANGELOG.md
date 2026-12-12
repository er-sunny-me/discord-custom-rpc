# Changelog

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
