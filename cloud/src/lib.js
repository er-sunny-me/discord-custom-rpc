// Pure logic for Discord Custom RPC — Cloud mode.
// No network, no Cloudflare APIs: everything here is unit-testable with node --test.

export const ACTIVITY_TYPES = {
  playing: 0,
  streaming: 1,
  listening: 2,
  watching: 3,
  competing: 5,
};

export const DEFAULT_CONFIG = {
  name: "Discord Custom RPC",
  details: "Building something cool",
  state: "",
  type: "playing",
  platform: "desktop",
  large_image: "",
  large_text: "",
  small_image: "",
  small_text: "",
  buttons: [],
  timer: true, // elapsed timer from start
  countdown_minutes: 0, // >0 = countdown instead of elapsed
  stream_url: "",
  rotator: { enabled: false, interval_seconds: 60, entries: [] },
};

const MAX_TEXT = 128;
const MAX_BUTTON_LABEL = 32;
// Image fields accept an art-asset key ("logo") or a full https URL
// (game-library icons, simple-icons). Discord proxies external URLs.
export const MAX_IMAGE = 300;

function isHttpUrl(v) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Validate one activity config. Returns array of error strings (empty = ok). */
export function validateActivity(cfg) {
  const errors = [];
  if (!cfg || typeof cfg !== "object") return ["config must be an object"];
  if (!cfg.name || typeof cfg.name !== "string" || !cfg.name.trim())
    errors.push("name is required");
  for (const f of ["name", "details", "state", "large_text", "small_text"]) {
    if (cfg[f] != null && String(cfg[f]).length > MAX_TEXT)
      errors.push(`${f} must be at most ${MAX_TEXT} characters`);
  }
  for (const f of ["large_image", "small_image"]) {
    const v = cfg[f];
    if (v == null || v === "") continue;
    if (typeof v !== "string" || v.length > MAX_IMAGE)
      errors.push(`${f} must be at most ${MAX_IMAGE} characters`);
    else if (v.includes("://") && !isHttpUrl(v))
      errors.push(`${f} must be an art-asset key or an https image URL`);
  }
  const type = cfg.type ?? "playing";
  if (!(type in ACTIVITY_TYPES)) errors.push(`unknown activity type: ${type}`);
  if (type === "streaming" && !isHttpUrl(cfg.stream_url || ""))
    errors.push("streaming needs a valid stream_url (https://...)");
  if (cfg.buttons != null) {
    if (!Array.isArray(cfg.buttons) || cfg.buttons.length > 2)
      errors.push("buttons: at most 2");
    else
      for (const b of cfg.buttons) {
        if (!b.label || b.label.length > MAX_BUTTON_LABEL)
          errors.push(`button label must be 1-${MAX_BUTTON_LABEL} characters`);
        if (!isHttpUrl(b.url || "")) errors.push("button url must be http(s)");
      }
  }
  if (cfg.countdown_minutes != null) {
    const m = Number(cfg.countdown_minutes);
    if (!Number.isFinite(m) || m < 0 || m > 10080)
      errors.push("countdown_minutes must be 0-10080");
  }
  return errors;
}

export function validateConfig(cfg) {
  const errors = validateActivity(cfg);
  const r = cfg?.rotator;
  if (r?.enabled) {
    if (!Array.isArray(r.entries) || r.entries.length === 0)
      errors.push("rotator needs at least one entry");
    const iv = Number(r.interval_seconds ?? 60);
    if (!Number.isFinite(iv) || iv < 15 || iv > 86400)
      errors.push("rotator interval_seconds must be 15-86400");
    for (const [i, e] of (r.entries || []).entries())
      for (const err of validateActivity({ ...cfg, ...e, rotator: undefined }))
        errors.push(`rotator entry ${i + 1}: ${err}`);
  }
  return errors;
}

/** Merge user config over defaults, keeping only known fields. */
export function normalizeConfig(input = {}) {
  const cfg = { ...DEFAULT_CONFIG, ...input };
  cfg.buttons = Array.isArray(cfg.buttons) ? cfg.buttons.slice(0, 2) : [];
  cfg.rotator = {
    enabled: !!cfg.rotator?.enabled,
    interval_seconds: Math.max(15, Number(cfg.rotator?.interval_seconds) || 60),
    entries: Array.isArray(cfg.rotator?.entries) ? cfg.rotator.entries.slice(0, 20) : [],
  };
  return cfg;
}

/** Which rotator entry is active at `nowMs`, given the run started at `startedAtMs`. */
export function pickRotatorEntry(cfg, startedAtMs, nowMs) {
  const r = cfg.rotator;
  if (!r?.enabled || !r.entries?.length) return { config: cfg, index: -1 };
  const intervalMs = Math.max(15, r.interval_seconds) * 1000;
  const elapsed = Math.max(0, nowMs - startedAtMs);
  const index = Math.floor(elapsed / intervalMs) % r.entries.length;
  return { config: normalizeConfig({ ...cfg, ...r.entries[index], rotator: cfg.rotator }), index };
}

export function fillPlaceholders(text, nowMs, startedAtMs) {
  if (!text) return text;
  const d = new Date(nowMs);
  const elapsedMin = Math.max(0, Math.floor((nowMs - startedAtMs) / 60000));
  return String(text)
    .replaceAll("{time}", d.toISOString().slice(11, 16) + " UTC")
    .replaceAll("{date}", d.toISOString().slice(0, 10))
    .replaceAll("{day}", ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][d.getUTCDay()])
    .replaceAll("{elapsed}", elapsedMin < 60 ? `${elapsedMin}m` : `${Math.floor(elapsedMin/60)}h ${elapsedMin%60}m`);
}

/**
 * Build the activity object for POST /users/@me/headless-sessions.
 * Discord requires name, type, platform and application_id on headless activities.
 * Buttons travel as labels + metadata.button_urls (gateway activity format).
 */
export function buildActivity(cfg, applicationId, startedAtMs, nowMs) {
  const activity = {
    name: fillPlaceholders(cfg.name, nowMs, startedAtMs).slice(0, MAX_TEXT),
    type: ACTIVITY_TYPES[cfg.type ?? "playing"] ?? 0,
    platform: cfg.platform || "desktop",
    application_id: String(applicationId),
  };
  const details = fillPlaceholders(cfg.details, nowMs, startedAtMs);
  const state = fillPlaceholders(cfg.state, nowMs, startedAtMs);
  if (details) activity.details = details.slice(0, MAX_TEXT);
  if (state) activity.state = state.slice(0, MAX_TEXT);
  if (activity.type === 1 && cfg.stream_url) activity.url = cfg.stream_url;

  const assets = {};
  if (cfg.large_image) assets.large_image = cfg.large_image;
  if (cfg.large_text) assets.large_text = cfg.large_text.slice(0, MAX_TEXT);
  if (cfg.small_image) assets.small_image = cfg.small_image;
  if (cfg.small_text) assets.small_text = cfg.small_text.slice(0, MAX_TEXT);
  if (Object.keys(assets).length) activity.assets = assets;

  // Discord activity timestamps are Unix SECONDS (Social SDK docs:
  // SetStart(time(nullptr))). Sending milliseconds puts the start in the
  // far future, so Discord forever shows "00:00 elapsed".
  const startSec = Math.floor(startedAtMs / 1000);
  if (cfg.countdown_minutes > 0) {
    activity.timestamps = { start: String(startSec), end: String(startSec + cfg.countdown_minutes * 60) };
  } else if (cfg.timer) {
    activity.timestamps = { start: String(startSec) };
  }

  if (cfg.buttons?.length) {
    activity.buttons = cfg.buttons.map((b) => b.label);
    activity.metadata = { button_urls: cfg.buttons.map((b) => b.url) };
  }
  return activity;
}

/**
 * Snapshot of everything persisted for a user record. The cron heartbeat
 * compares before/after and only writes to KV when something actually
 * changed (session-token rotation, token refresh, error state) — a steady
 * heartbeat costs zero KV writes, so 24/7 fits the free-tier write cap.
 */
export function recordSnapshot(record) {
  return JSON.stringify({
    profile: record.profile ?? null,
    config: record.config ?? null,
    active: !!record.active,
    started_at: record.started_at ?? 0,
    config_updated_at: record.config_updated_at ?? 0,
    session_token: record.session_token ?? null,
    last_error: record.last_error ?? null,
    tokens: record.tokens ?? null,
  });
}

export function recordChanged(beforeSnapshot, record) {
  return recordSnapshot(record) !== beforeSnapshot;
}

/**
 * Race guard: the cron heartbeat and a dashboard save can overlap, and KV
 * is eventually consistent, so cron may hold a record from BEFORE the
 * user's latest edit. Writing that whole record back (token rotation is
 * enough to trigger a save) reverts the new name/details — on Discord and
 * in storage. config_updated_at (set on every dashboard save/start) is
 * the last-write-wins clock.
 */
export function isNewerConfig(a, b) {
  // true when record a carries a strictly newer config than record b
  return (a?.config_updated_at || 0) > (b?.config_updated_at || 0);
}

/**
 * Merge a possibly-stale heartbeat record into the latest stored record.
 * When latest has a newer config, latest wins for config/active/started_at
 * and only the heartbeat's tokens/session_token/last_error carry over.
 * Otherwise the heartbeat record is returned unchanged.
 * Returns { record, configWasNewer }.
 */
export function mergeHeartbeatRecord(heartbeat, latest) {
  if (!latest || !isNewerConfig(latest, heartbeat))
    return { record: heartbeat, configWasNewer: false };
  return {
    record: {
      ...latest,
      tokens: heartbeat.tokens,
      session_token: heartbeat.session_token ?? latest.session_token ?? null,
      last_error: heartbeat.last_error ?? null,
    },
    configWasNewer: true,
  };
}

/**
 * True when Discord says the stored login is dead for good: the refresh
 * token was revoked (user removed the app in Discord settings) or expired.
 * Retrying can never fix that — the user must log in again — so the cron
 * heartbeat deactivates the record instead of failing every 2 minutes
 * forever. Everything else (5xx, network, wrong server secret) is treated
 * as transient and keeps retrying.
 */
export function isPermanentAuthError(err) {
  return !!err && err.code === "invalid_grant";
}

// ---------- game library (Discord detectable games) ----------
// Discord publishes every game it can detect (25,000+) with icons at
// GET /applications/detectable. The worker caches that list for a day and
// searches it here; picking a game fills name + large_image with its icon.

export const POPULAR_GAMES = [
  "Minecraft", "Grand Theft Auto V Enhanced", "VALORANT", "Fortnite",
  "ROBLOX", "PUBG: BATTLEGROUNDS", "Overwatch", "League of Legends",
  "Counter-Strike 2", "Apex Legends", "Rocket League", "EA Sports FC 26",
  "Call of Duty: Modern Warfare 2", "Among Us", "Genshin Impact",
  "ELDEN RING", "Red Dead Redemption 2", "Cyberpunk 2077",
];

export function gameIconUrl(game) {
  return `https://cdn.discordapp.com/app-icons/${game.id}/${game.icon_hash}.png`;
}

const toResult = (g) => ({ id: String(g.id), name: g.name, icon: gameIconUrl(g), source: "discord" });

/**
 * Check Discord's headless-session echo against what we sent. Discord can
 * accept a POST yet keep showing the old activity when an existing session
 * token is reused, so "no error" is not proof the new name/details stuck.
 * Returns null when the echo matches, else a user-visible error string.
 */
export function activityEchoError(sent, data) {
  const echoed = data?.activities?.[0];
  if (!echoed) return null; // no echo to verify against; don't cry wolf
  if (echoed.name !== sent.name)
    return `Discord kept showing "${echoed.name}" instead of "${sent.name}" — press Start again to force a fresh session.`;
  if ((echoed.details || "") !== (sent.details || ""))
    return `Discord kept the old details instead of "${sent.details || ""}" — press Start again to force a fresh session.`;
  if ((echoed.state || "") !== (sent.state || ""))
    return `Discord kept the old state instead of "${sent.state || ""}" — press Start again to force a fresh session.`;
  return null;
}

/** Steam store search item -> library result (capsule image as the logo). */
export function steamToResult(item) {
  if (!item?.name || !item?.tiny_image) return null;
  return { id: String(item.id ?? ""), name: item.name, icon: item.tiny_image, source: "steam" };
}

/**
 * Real per-game info from a Steam appdetails `data` object: genres as
 * details, "Developer · Year" as state. Empty strings when Steam has no
 * data — never invented text.
 */
export function gameInfoFromSteam(data) {
  if (!data) return { details: "", state: "", large_image: "" };
  const genres = (data.genres || []).map((g) => g.description).filter(Boolean);
  const dev = (data.developers || [])[0] || "";
  const year = String(data.release_date?.date || "").match(/\d{4}/)?.[0] || "";
  return {
    details: genres.slice(0, 3).join(", ").slice(0, MAX_TEXT),
    state: [dev, year].filter(Boolean).join(" · ").slice(0, MAX_TEXT),
    large_image: data.header_image || "",
  };
}

/**
 * Real per-game info from a Discord detectable entry: its themes as
 * details (e.g. "Action, Fantasy, Open world"), no state — Discord
 * publishes no developer/year, so state stays honestly empty unless the
 * worker enriches it from Steam.
 */
export function gameInfoFromDiscord(game) {
  if (!game) return { details: "", state: "", large_image: "" };
  return {
    details: (game.themes || []).slice(0, 3).join(", ").slice(0, MAX_TEXT),
    state: "",
    large_image: game.icon_hash ? gameIconUrl(game) : "",
  };
}

/**
 * Merge Discord + Steam results, deduped by lowercase name. Discord wins
 * ties (square app icon beats Steam's wide capsule). Discord results keep
 * their ranking first, then Steam-only titles fill the rest.
 */
export function mergeGameResults(discordResults, steamItems, limit = 24) {
  const seen = new Set();
  const out = [];
  for (const r of discordResults || []) {
    const key = r.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  for (const item of steamItems || []) {
    const r = steamToResult(item);
    if (!r) continue;
    const key = r.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out.slice(0, limit);
}

/** Curated popular games, in POPULAR_GAMES order, only ones Discord lists. */
export function popularGames(games) {
  const byName = new Map();
  for (const g of games || [])
    if (g?.name && g.icon_hash && !byName.has(g.name.toLowerCase()))
      byName.set(g.name.toLowerCase(), g);
  return POPULAR_GAMES.map((n) => byName.get(n.toLowerCase()))
    .filter(Boolean)
    .map(toResult);
}

/**
 * Search detectable games by name or alias (case-insensitive contains).
 * Exact name first, then name-prefix, then alias-prefix, then the rest;
 * shorter names win ties. Entries without an icon are skipped.
 */
export function searchGames(games, query, limit = 24) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return popularGames(games).slice(0, limit);
  const scored = [];
  for (const g of games || []) {
    if (!g?.name || !g.icon_hash) continue;
    const name = g.name.toLowerCase();
    const aliases = (g.aliases || []).map((a) => String(a).toLowerCase());
    let rank = -1;
    if (name === q) rank = 0;
    else if (name.startsWith(q)) rank = 1;
    else if (aliases.some((a) => a.startsWith(q))) rank = 2;
    else if (name.includes(q) || aliases.some((a) => a.includes(q))) rank = 3;
    if (rank >= 0) scored.push({ rank, len: g.name.length, g });
  }
  scored.sort((a, b) => a.rank - b.rank || a.len - b.len || a.g.name.localeCompare(b.g.name));
  return scored.slice(0, limit).map(({ g }) => toResult(g));
}
