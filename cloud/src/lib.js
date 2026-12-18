// Pure logic for Xyz RPC — Cloud mode.
// No network, no Cloudflare APIs: everything here is unit-testable with node --test.

export const ACTIVITY_TYPES = {
  playing: 0,
  streaming: 1,
  listening: 2,
  watching: 3,
  competing: 5,
};

// Activity platform values Discord actually accepts on headless sessions
// (Discord Userdoccers, Presences -> Activity Platform). There is no
// "web"/"mobile"/"console"/"vr" activity platform: mobile = android/ios,
// console = embedded (Xbox/PlayStation session), VR = meta_quest.
export const PLATFORMS = {
  desktop: "Desktop",
  xbox: "Xbox",
  ps5: "PlayStation 5",
  ps4: "PlayStation 4",
  meta_quest: "Meta Quest (VR)",
  android: "Android (Mobile)",
  ios: "iOS (Mobile)",
  samsung: "Samsung",
  embedded: "Console (Embedded)",
};

export const DEFAULT_CONFIG = {
  name: "Xyz RPC",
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
  rotator: { enabled: false, interval_seconds: 60, entries: [], shuffle: false },
  // "rpc" = rich-presence activity, "custom" = type-4 Custom Status,
  // "both" = the two together (multi status). One headless session
  // carries exactly ONE activity, so "both" runs two sessions — one
  // per activity — each with its own session token on the record.
  mode: "rpc",
  custom_status: { message: "", emoji_name: "", emoji_id: "", animated: false },
  party_current: 0, // >0 with party_max shows "(current of max)"
  party_max: 0,
  autostop_minutes: 0, // >0 = cron stops presence after this long
  // Quiet hours: presence hides itself inside this window (in the place
  // timezone) and comes back on its own. start > end wraps midnight.
  // days = weekdays the window starts on (0=Sunday … 6=Saturday).
  quiet_hours: { enabled: false, start: "23:00", end: "07:00", days: [0, 1, 2, 3, 4, 5, 6] },
  // Config place for {time}/{weather}/{city}... placeholders (Open-Meteo).
  place: { city: "", country: "", timezone: "", latitude: null, longitude: null },
  // Profile schedule: switch to a saved profile by the clock, e.g.
  // [{ time: "09:00", profile: "Work", days: [1,2,3,4,5] },
  //  { time: "18:00", profile: "Chill" }] (days 0=Sunday, absent = daily).
  // Global automation: it lives in the main config, survives profile
  // switches, and is never stored inside a profile snapshot.
  profile_schedule: [],
  // Spotify live status: when enabled + connected, the heartbeat shows
  // the track playing right now instead of the saved activity.
  // fallback "keep" = normal status when nothing plays, "hide" = no status.
  spotify: { enabled: false, fallback: "keep", show_button: true },
  // Imported playlist playback: real tracks imported from a public
  // YouTube/Spotify playlist link, played one by one on the clock —
  // anchor_ms is when track 1 started, each track lasts its real
  // duration, then it loops. Progress bar = Discord timestamps.
  playlist: { enabled: false, provider: "", url: "", name: "",
    anchor_ms: 0, shuffle: false, show_button: true, tracks: [] },
};

export const MAX_SCHEDULE = 20;

/** Identity of what Discord shows. When this changes while live, it is a
 * NEW status, so the elapsed timer restarts from 00:00 instead of
 * carrying the old status's clock (X: ANANTA applied, timer showed
 * 15:03:27 from the previous status). Settings that don't change the
 * visible activity (quiet hours, autostop, schedule) are excluded. */
export function activityIdentityKey(cfg) {
  const c = cfg || {};
  return JSON.stringify([
    c.mode, c.type, c.platform, c.name, c.details, c.state,
    c.large_image, c.large_text, c.small_image, c.small_text,
    c.stream_url, c.party_current, c.party_max, c.buttons,
    c.custom_status, c.rotator?.enabled ? c.rotator.entries : null,
    c.spotify?.enabled ? ["spotify", c.spotify.fallback] : null,
    c.playlist?.enabled
      ? ["playlist", c.playlist.url, (c.playlist.tracks || []).length]
      : null,
  ]);
}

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

// Placeholder names fillPlaceholders understands (same set as local).
const SIMPLE_PLACEHOLDERS = new Set([
  "time", "date", "day", "greeting", "elapsed", "uptime", "session",
  "city", "country", "weather", "temp",
]);
const ARG_PLACEHOLDERS = new Set(["random", "countdown", "countup", "age"]);

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

function closePlaceholder(lower) {
  let best = null, bestScore = Infinity;
  for (const known of [...SIMPLE_PLACEHOLDERS, ...ARG_PLACEHOLDERS]) {
    const prefix = Math.min(lower.length, known.length) >= 3
      && (lower.startsWith(known) || known.startsWith(lower));
    const dist = editDistance(lower, known);
    if ((prefix || dist <= 2) && dist < bestScore) {
      best = known; bestScore = dist;
    }
  }
  return best;
}

function isRealDate(arg) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(arg)) return false;
  const [y, m, d] = arg.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1
    && dt.getUTCDate() === d;
}

/**
 * Refuse placeholder typos instead of showing them literally — same
 * rule as local mode. "{tim}", "{Time}", "{ time }", "{countdown}"
 * (no date), "{countdown:2027-02-30}" and "{random:}" used to save
 * fine and then appear verbatim or render empty. Only near-misses of
 * a known name are refused; unrelated braces ("{hello}") stay literal.
 */
export function placeholderErrors(value, field) {
  const errors = [];
  if (typeof value !== "string") return errors;
  for (const match of value.matchAll(/\{\s*([A-Za-z][A-Za-z0-9_]*)\s*(?::([^{}]*))?\}/g)) {
    const [token, name, arg] = match;
    const lower = name.toLowerCase();
    if (SIMPLE_PLACEHOLDERS.has(lower)) {
      if (name !== lower || (arg == null && token !== `{${name}}`))
        errors.push(`${field} placeholder ${token} will not expand — write it exactly as {${lower}}`);
      else if (arg != null)
        errors.push(`${field} placeholder {${lower}} takes no argument — write {${lower}}, not ${token}`);
    } else if (ARG_PLACEHOLDERS.has(lower)) {
      if (name !== lower || !token.startsWith(`{${name}`)
          || !":}".includes(token[name.length + 1]))
        errors.push(`${field} placeholder ${token} will not expand — placeholder names are lowercase, no spaces: {${lower}:...}`);
      else if (arg == null)
        errors.push(`${field} placeholder {${lower}} needs ${lower === "random" ? "options" : "a date"} — write ${lower === "random" ? "{random:a,b,c}" : `{${lower}:2027-01-01}`}`);
      else if (lower === "random") {
        if (!arg.split(",").some((s) => s.trim()))
          errors.push(`${field} placeholder ${token} has no options — write {random:a,b,c}`);
      } else if (!isRealDate(arg))
        errors.push(`${field} placeholder ${token} is not a real date — use YYYY-MM-DD, e.g. {${lower}:2027-01-01}`);
    } else {
      const close = closePlaceholder(lower);
      if (close)
        errors.push(`${field} has unknown placeholder ${token} — did you mean {${close}}? (Unrelated braces are left as literal text; this one looks like a typo.)`);
    }
  }
  return errors;
}

/** True when the custom status has anything Discord can show. */
export function hasCustomStatus(cfg) {
  const cs = cfg?.custom_status || {};
  return !!(String(cs.message || "").trim()
    || String(cs.emoji_name || "").trim()
    || String(cs.emoji_id || "").trim());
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
  // Fields buildActivity runs through fillPlaceholders. large_text /
  // small_text are sent as-is in cloud mode, so their braces stay literal.
  for (const f of ["name", "details", "state"])
    errors.push(...placeholderErrors(cfg[f], f));
  errors.push(...placeholderErrors(cfg.custom_status?.message,
    "custom_status message"));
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
  if (cfg.mode !== "custom" && type === "streaming" && !isHttpUrl(cfg.stream_url || ""))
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
  if (cfg.platform != null && cfg.platform !== "" && !(cfg.platform in PLATFORMS))
    errors.push(`unknown platform: ${cfg.platform} (use ${Object.keys(PLATFORMS).join(", ")})`);
  if (cfg.spotify?.fallback != null && !["keep", "hide"].includes(cfg.spotify.fallback))
    errors.push("spotify fallback must be keep or hide");
  if (cfg.mode != null && !["rpc", "custom", "both"].includes(cfg.mode))
    errors.push("mode must be rpc, custom or both");
  // Only pure Custom Status mode requires a message/emoji — there is
  // nothing else to show. In "both" mode an empty custom status just
  // means "game activity only for now": it must never block saving or
  // a Copilot game change (user hit exactly that dead end 15 Dec).
  if (cfg.mode === "custom" && !hasCustomStatus(cfg))
    errors.push("Custom Status mode needs a message or an emoji — type one above, or switch to Rich Presence / Both to change just the game activity");
  const pc = Number(cfg.party_current || 0), pm = Number(cfg.party_max || 0);
  if (pc < 0 || pm < 0 || pc > 9999 || pm > 9999 || (pm > 0 && pc > pm))
    errors.push("party size must be current <= max, both 0-9999");
  const as = Number(cfg.autostop_minutes || 0);
  if (!Number.isFinite(as) || as < 0 || as > 43200)
    errors.push("autostop_minutes must be 0-43200");
  const q = cfg.quiet_hours;
  if (q?.enabled) {
    if (parseHHMM(q.start) === null || parseHHMM(q.end) === null)
      errors.push("quiet_hours start/end must be 24-hour HH:MM (e.g. 23:00)");
    else if (parseHHMM(q.start) === parseHHMM(q.end))
      errors.push("quiet_hours start and end must differ (equal = never quiet; turn it off instead)");
    if (q.days != null && (!Array.isArray(q.days) || q.days.length === 0
        || q.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)))
      errors.push("quiet_hours days must be weekday numbers 0-6 (0=Sunday; omit for every day)");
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
    if (r.shuffle != null && typeof r.shuffle !== "boolean")
      errors.push("rotator shuffle must be true or false");
    for (const [i, e] of (r.entries || []).entries()) {
      if (e?.duration_seconds != null) {
        const d = Number(e.duration_seconds);
        if (!Number.isFinite(d) || d < 15 || d > 86400)
          errors.push(`rotator entry ${i + 1}: duration_seconds must be 15-86400`);
      }
      const { duration_seconds, ...activity } = e || {};
      for (const err of validateActivity({ ...cfg, ...activity, rotator: undefined }))
        errors.push(`rotator entry ${i + 1}: ${err}`);
    }
  }
  const schedule = cfg?.profile_schedule;
  if (schedule != null) {
    if (!Array.isArray(schedule) || schedule.length > MAX_SCHEDULE)
      errors.push(`profile_schedule must be a list of at most ${MAX_SCHEDULE} entries`);
    else for (const [i, e] of schedule.entries()) {
      if (parseHHMM(e?.time) === null)
        errors.push(`profile schedule entry ${i + 1}: time must be 24-hour HH:MM (e.g. 09:00)`);
      const nameError = validateProfileName(e?.profile);
      if (nameError)
        errors.push(`profile schedule entry ${i + 1}: profile — ${nameError}`);
      if (e?.days != null && (!Array.isArray(e.days) || e.days.length === 0
          || e.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)))
        errors.push(`profile schedule entry ${i + 1}: days must be weekday numbers 0-6 (0=Sunday; omit for every day)`);
    }
  }
  return errors;
}

// Fields a rotator entry may override (plus its own duration_seconds).
const ENTRY_KEYS = [
  "name", "details", "state", "type", "platform",
  "large_image", "large_text", "small_image", "small_text", "stream_url",
  "buttons", "timer", "countdown_minutes", "mode", "custom_status",
  "party_current", "party_max",
];

/**
 * Schedule entries, whitelist-shaped but not silently repaired: a bad
 * time/profile/days stays visible so validateConfig can refuse it with
 * a reason instead of the entry quietly vanishing on save/import.
 */
function normalizeSchedule(input) {
  if (!Array.isArray(input)) return [];
  // No cap here: validateConfig refuses >MAX_SCHEDULE with a reason,
  // so an over-long list is never silently trimmed on save/import.
  return input.map((e) => {
    const out = {
      time: String(e?.time || "").trim(),
      profile: String(e?.profile || "").trim(),
    };
    if (Array.isArray(e?.days))
      out.days = [...new Set(e.days)].sort((a, b) => a - b);
    else if (e?.days != null) out.days = e.days; // validateConfig refuses it
    return out;
  });
}

// Proper display names for well-known button destinations. Users type
// "yt"/"github"; Discord should show "YouTube"/"GitHub" — plain text,
// no emoji prefix (X's call). Applied in
// normalizeButtons (every save/profile/rotator entry), buildActivity
// (every presence apply + heartbeat, so old saved configs self-heal),
// and the share view. Custom labels are never touched.
const BUTTON_LABEL_ALIASES = {
  yt: "YouTube", youtube: "YouTube", github: "GitHub", gh: "GitHub",
  discord: "Discord", twitter: "X", x: "X", insta: "Instagram",
  instagram: "Instagram", twitch: "Twitch", website: "Website",
  site: "Website", steam: "Steam", spotify: "Spotify",
  linkedin: "LinkedIn", telegram: "Telegram",
};
const BUTTON_DOMAIN_LABELS = [
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, "YouTube"],
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)discord\.(com|gg)$/, "Discord"],
  [/(^|\.)(twitter|x)\.com$/, "X"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)twitch\.tv$/, "Twitch"],
  [/(^|\.)steam(powered|community)\.com$/, "Steam"],
  [/(^|\.)spotify\.com$/, "Spotify"],
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)t\.me$/, "Telegram"],
];
export function normalizeButtonLabel(label, url = "") {
  const raw = String(label || "").trim();
  // Key ignores emoji/punctuation, so an old emoji-prefixed label
  // ("▶️ YouTube") maps back to the plain proper name.
  const key = raw.toLowerCase().replace(/[^a-z]/g, "");
  if (BUTTON_LABEL_ALIASES[key])
    return BUTTON_LABEL_ALIASES[key];
  // Short/generic labels ("link", "click", "go", one word <=3 chars):
  // infer the proper name from the URL domain instead.
  const generic = !raw || raw.length <= 3 ||
    /^(link|click|click here|open|visit|go|here|profile|channel|page)$/i.test(raw);
  if (generic) {
    try {
      const host = new URL(url).hostname.toLowerCase();
      for (const [re, name] of BUTTON_DOMAIN_LABELS)
        if (re.test(host)) return name;
    } catch { /* keep raw label below */ }
  }
  return raw;
}

function normalizeButtons(buttons) {
  if (!Array.isArray(buttons)) return [];
  return buttons.slice(0, 2).map((b) => ({
    label: normalizeButtonLabel(b?.label, b?.url), url: String(b?.url || ""),
  }));
}

function normalizeCustomStatus(cs) {
  return {
    message: String(cs?.message || "").slice(0, MAX_TEXT),
    emoji_name: String(cs?.emoji_name || "").slice(0, 64),
    emoji_id: /^\d+$/.test(String(cs?.emoji_id || ""))
      ? String(cs.emoji_id) : "",
    animated: !!cs?.animated,
  };
}

function normalizeEntry(entry) {
  const out = {};
  if (!entry || typeof entry !== "object") return out;
  for (const k of ENTRY_KEYS) if (k in entry) out[k] = entry[k];
  if ("buttons" in out) out.buttons = normalizeButtons(out.buttons);
  if ("custom_status" in out) out.custom_status = normalizeCustomStatus(out.custom_status);
  if (entry.duration_seconds != null) out.duration_seconds = entry.duration_seconds;
  return out;
}

/**
 * Merge user config over defaults, keeping only known fields. Unknown
 * keys are dropped, never stored — so a config (or an exported backup)
 * can never smuggle a token or other junk field along with it.
 */
export function normalizeConfig(input = {}) {
  const src = input && typeof input === "object" ? input : {};
  const cfg = { ...DEFAULT_CONFIG };
  for (const k of Object.keys(DEFAULT_CONFIG)) if (k in src) cfg[k] = src[k];
  cfg.buttons = normalizeButtons(cfg.buttons);
  cfg.rotator = {
    enabled: !!cfg.rotator?.enabled,
    interval_seconds: Math.max(15, Number(cfg.rotator?.interval_seconds) || 60),
    entries: Array.isArray(cfg.rotator?.entries)
      ? cfg.rotator.entries.slice(0, 20).map(normalizeEntry) : [],
    shuffle: !!cfg.rotator?.shuffle,
  };
  cfg.mode = ["custom", "both"].includes(cfg.mode) ? cfg.mode : "rpc";
  if (!(cfg.platform in PLATFORMS)) cfg.platform = "desktop";
  cfg.custom_status = normalizeCustomStatus(cfg.custom_status);
  cfg.party_current = Math.max(0, Math.floor(Number(cfg.party_current) || 0));
  cfg.party_max = Math.max(0, Math.floor(Number(cfg.party_max) || 0));
  cfg.autostop_minutes = Math.max(0, Math.floor(Number(cfg.autostop_minutes) || 0));
  cfg.profile_schedule = normalizeSchedule(cfg.profile_schedule);
  const sp = cfg.spotify || {};
  cfg.spotify = { enabled: !!sp.enabled,
    fallback: sp.fallback === "hide" ? "hide" : "keep",
    show_button: sp.show_button !== false };
  cfg.playlist = normalizePlaylist(cfg.playlist);
  const q = cfg.quiet_hours || {};
  cfg.quiet_hours = {
    enabled: !!q.enabled,
    start: parseHHMM(q.start) !== null ? String(q.start).trim() : "23:00",
    end: parseHHMM(q.end) !== null ? String(q.end).trim() : "07:00",
    // An explicit empty selection must reach validation. Omitted days
    // still mean every day for older saved configurations.
    days: q.enabled && Array.isArray(q.days) && !q.days.length ? [] : normalizeQuietDays(q.days),
  };
  const p = cfg.place || {};
  cfg.place = {
    city: String(p.city || "").slice(0, 80),
    country: String(p.country || "").slice(0, 80),
    timezone: String(p.timezone || "").slice(0, 64),
    latitude: Number.isFinite(Number(p.latitude)) && p.latitude !== null && p.latitude !== ""
      ? Number(p.latitude) : null,
    longitude: Number.isFinite(Number(p.longitude)) && p.longitude !== null && p.longitude !== ""
      ? Number(p.longitude) : null,
  };
  return cfg;
}

/**
 * Saved profiles (cloud parity with local profiles/): named snapshots of
 * the whole config — "Work", "Gaming", "Chill" — switchable in one click
 * without retyping fields. Stored on the user record, capped so one
 * record stays small in KV.
 */
export const MAX_PROFILES = 20;
export const MAX_PROFILE_NAME = 40;

/** Returns an error string, or null when the profile name is usable. */
export function validateProfileName(name) {
  const n = typeof name === "string" ? name.trim() : "";
  if (!n) return "profile name is required";
  if (n.length > MAX_PROFILE_NAME)
    return `profile name must be at most ${MAX_PROFILE_NAME} characters`;
  if (/[\u0000-\u001f\u007f]/.test(n)) return "profile name has invalid characters";
  return null;
}

/** Keep only validly-named profiles, each a normalized config, capped. */
export function normalizeProfiles(input) {
  const out = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  for (const [name, cfg] of Object.entries(input)) {
    if (Object.keys(out).length >= MAX_PROFILES) break;
    if (validateProfileName(name) || !cfg || typeof cfg !== "object") continue;
    const normalized = normalizeConfig(cfg);
    normalized.profile_schedule = []; // schedule is global, not per-profile
    out[name.trim()] = normalized;
  }
  return out;
}

/**
 * Rename a saved profile, keeping every reference working: the profile
 * map, the main config's profile_schedule entries, and the fired-
 * boundary key (which embeds the profile name — leaving it stale would
 * make the same boundary look unfired and switch again right after the
 * rename, breaking a manual switch that should stick). Pure: returns
 * { profiles, config, schedule_fired, schedule_refs } or { error }.
 * Refuses a missing source and an existing target — renaming never
 * overwrites another profile. Same semantics as local mode.
 */
export function renameProfile(profiles, config, scheduleFired, oldName, newName) {
  const old = typeof oldName === "string" ? oldName.trim() : "";
  const name = typeof newName === "string" ? newName.trim() : "";
  const nameError = validateProfileName(name);
  if (nameError) return { error: nameError };
  const map = normalizeProfiles(profiles);
  if (!(old in map)) return { error: "no such profile" };
  if (old === name) return { error: `profile is already named "${name}"` };
  if (name in map)
    return { error: `profile "${name}" already exists — pick another name (renaming never overwrites)` };
  const out = {};
  for (const [k, v] of Object.entries(map)) out[k === old ? name : k] = v;
  const cfg = normalizeConfig(config || {});
  let refs = 0;
  cfg.profile_schedule = (cfg.profile_schedule || []).map((e) => {
    if (e.profile !== old) return e;
    refs++;
    return { ...e, profile: name };
  });
  const fired = typeof scheduleFired === "string"
      && scheduleFired.endsWith(" " + old)
    ? scheduleFired.slice(0, -old.length) + name
    : scheduleFired ?? null;
  return { profiles: out, config: cfg, schedule_fired: fired, schedule_refs: refs };
}

/**
 * Duplicate a saved profile under a new name; both stay. Making a
 * variant (Work -> Work2 to tweak) used to mean switching to it —
 * changing the live status — editing, then saving under a new name.
 * The copy is a new setup, not a moved one: the profile schedule and
 * fired boundary are untouched and keep pointing at the original.
 * Pure: returns { profiles } or { error }. Refuses a missing source,
 * an existing target (duplicating never overwrites) and a full
 * profile list. Same semantics as local mode.
 */
export function duplicateProfile(profiles, oldName, newName) {
  const old = typeof oldName === "string" ? oldName.trim() : "";
  const name = typeof newName === "string" ? newName.trim() : "";
  const nameError = validateProfileName(name);
  if (nameError) return { error: nameError };
  const map = normalizeProfiles(profiles);
  if (!(old in map)) return { error: "no such profile" };
  if (old === name) return { error: `profile is already named "${name}"` };
  if (name in map)
    return { error: `profile "${name}" already exists — pick another name (duplicating never overwrites)` };
  if (Object.keys(map).length >= MAX_PROFILES)
    return { error: `profile limit reached (${MAX_PROFILES}) — delete one first` };
  // Deep copy: editing the copy later must never edit the original.
  return { profiles: { ...map,
    [name]: JSON.parse(JSON.stringify(map[old])) } };
}

/**
 * Delete a saved profile and every profile_schedule switch to it, so
 * the clock never switches to a setup that no longer exists (an error
 * at every boundary, forever). Pure: returns { profiles, config,
 * schedule_fired, schedule_removed } or { error }. When switches were
 * removed, the current boundary of the remaining schedule is marked
 * fired — otherwise removing the latest boundary would make the
 * previous one look unfired and the status would jump to that profile
 * the moment you delete this one. Deleting is a manual action: the
 * current status sticks until the next boundary. Same semantics as
 * local mode.
 */
export function deleteProfile(profiles, config, scheduleFired, name, nowMs) {
  const cleaned = typeof name === "string" ? name.trim() : "";
  const map = normalizeProfiles(profiles);
  if (!(cleaned in map)) return { error: "no such profile" };
  const out = { ...map };
  delete out[cleaned];
  const cfg = normalizeConfig(config || {});
  const before = cfg.profile_schedule || [];
  cfg.profile_schedule = before.filter((e) => e.profile !== cleaned);
  const removed = before.length - cfg.profile_schedule.length;
  const fired = removed
    ? dueScheduleEntry(cfg, nowMs)?.key ?? null
    : scheduleFired ?? null;
  return { profiles: out, config: cfg, schedule_fired: fired,
           schedule_removed: removed };
}

/**
 * Backup file: the whole cloud setup (current config + every profile)
 * as one JSON document the user can download, keep, share as a setup,
 * and import back — e.g. after moving to a new Cloudflare account.
 * Local mode needs no equivalent: its config/profiles are plain files.
 * Only normalized configs go in, so a backup can never contain a token
 * or session data (those live outside the config and are never read here).
 */
export const BACKUP_FORMAT = "discord-custom-rpc-backup";
export const BACKUP_VERSION = 1;

export function makeBackup(config, profiles, exportedAt = new Date().toISOString()) {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exported_at: exportedAt,
    config: normalizeConfig(config || {}),
    profiles: normalizeProfiles(profiles),
  };
}

/**
 * Validate an imported backup. Returns { config, profiles } ready to
 * store, or { errors } — import is all-or-nothing: a bad profile or an
 * over-cap list refuses the whole file instead of silently dropping
 * pieces of someone's setup. Unknown keys are dropped by normalize.
 */
export function parseBackup(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return { errors: ["backup must be a JSON object"] };
  if (input.format !== BACKUP_FORMAT)
    return { errors: ["not an Xyz RPC backup file"] };
  if (!Number.isInteger(input.version) || input.version < 1
      || input.version > BACKUP_VERSION)
    return { errors: [`unsupported backup version: ${input.version}`] };
  if (!input.config || typeof input.config !== "object" || Array.isArray(input.config))
    return { errors: ["backup has no config"] };
  const errors = [];
  const config = normalizeConfig(input.config);
  for (const e of validateConfig(config)) errors.push(`config: ${e}`);
  const rawProfiles = input.profiles ?? {};
  if (typeof rawProfiles !== "object" || Array.isArray(rawProfiles))
    return { errors: ["backup profiles must be an object"] };
  const names = Object.keys(rawProfiles);
  if (names.length > MAX_PROFILES)
    errors.push(`backup has ${names.length} profiles, max is ${MAX_PROFILES}`);
  const profiles = {};
  for (const name of names) {
    const nameError = validateProfileName(name);
    if (nameError) { errors.push(`profile "${name}": ${nameError}`); continue; }
    if (Object.hasOwn(profiles, name.trim())) {
      errors.push('duplicate profile name after trimming: ' + name.trim());
      continue;
    }
    const raw = rawProfiles[name];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      errors.push(`profile "${name.trim()}": must be an object`);
      continue;
    }
    const cfg = normalizeConfig(raw);
    cfg.profile_schedule = []; // schedule lives in the main config only
    for (const e of validateConfig(cfg)) errors.push(`profile "${name.trim()}": ${e}`);
    profiles[name.trim()] = cfg;
  }
  if (errors.length) return { errors };
  return { config, profiles };
}

/**
 * How long each rotator entry stays up, in seconds: the entry's own
 * duration_seconds when set, else the rotator interval. One status can
 * hold for 5 minutes and the next flash for 15s in the same cycle.
 * (Cloud changes land on the 2-minute cron heartbeat, so a duration
 * under 120s effectively rounds up to the next heartbeat.)
 */
export function rotatorDurations(cfg) {
  const r = cfg?.rotator;
  const interval = Math.max(15, Number(r?.interval_seconds) || 60);
  return (r?.entries || []).map((e) => {
    const d = Number(e?.duration_seconds);
    return Number.isFinite(d) && d >= 15 ? Math.min(d, 86400) : interval;
  });
}

/**
 * Entry order for one shuffled cycle: a permutation of 0..count-1,
 * different every cycle, each entry exactly once, and the first entry
 * is never the previous cycle's last (that would look like the rotator
 * got stuck on one status for double its duration). Pure function of
 * (seed, cycle) — the local Python mode and the dashboard preview run
 * the identical algorithm, so the stateless heartbeat and the preview
 * always agree without storing any shuffle state.
 */
export function shuffleOrder(count, cycleIndex, seed = 0) {
  if (count <= 1) return Array.from({ length: count }, (_, i) => i);
  const raw = (cycle) => {
    let state = ((seed >>> 0) ^ Math.imul(cycle, 0x9e3779b1)) >>> 0;
    const rng = () => { // mulberry32
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const order = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  };
  const order = raw(cycleIndex);
  if (cycleIndex > 0) {
    // Previous cycle's last entry. Its boundary swap only ever touched
    // the first two slots, so for count > 2 the raw last stands; for
    // count == 2 the adjusted order is always cycle 0's (plain
    // alternation — shuffling two entries can do no more).
    const prevLast = count > 2 ? raw(cycleIndex - 1)[count - 1] : raw(0)[count - 1];
    if (order[0] === prevLast) [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}

/** Which rotator entry is active at `nowMs`, given the run started at `startedAtMs`. */
export function pickRotatorEntry(cfg, startedAtMs, nowMs) {
  const r = cfg.rotator;
  if (!r?.enabled || !r.entries?.length) return { config: cfg, index: -1 };
  const durations = rotatorDurations(cfg);
  const cycleMs = durations.reduce((a, b) => a + b, 0) * 1000;
  const elapsedMs = Math.max(0, nowMs - startedAtMs);
  let position = elapsedMs % cycleMs;
  // Shuffle seed is the run start, so pressing Start deals a new order.
  const order = r.shuffle
    ? shuffleOrder(durations.length, Math.floor(elapsedMs / cycleMs),
                   Math.floor(startedAtMs / 1000))
    : durations.map((_, i) => i);
  let index = order[order.length - 1];
  for (const i of order) {
    if (position < durations[i] * 1000) { index = i; break; }
    position -= durations[i] * 1000;
  }
  const { duration_seconds, ...entry } = r.entries[index];
  // Multi status: the rotator cycles the RPC activity while the custom
  // status stays fixed — an entry's own mode/custom_status never
  // replaces the pair the user set up in "both" mode.
  if (cfg.mode === "both") { delete entry.mode; delete entry.custom_status; }
  return { config: normalizeConfig({ ...cfg, ...entry, rotator: cfg.rotator }), index };
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function fmtDuration(ms) {
  const min = Math.max(0, Math.floor(ms / 60000));
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ${min % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

/** "23:00" -> minutes since midnight, or null when not valid 24h HH:MM. */
export function parseHHMM(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? "").trim());
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  return h <= 23 && min <= 59 ? h * 60 + min : null;
}

/**
 * Quiet weekdays (0=Sunday … 6=Saturday) as a sorted unique list.
 * Absent/junk/empty = every day, so old configs keep their daily window.
 */
export function normalizeQuietDays(days) {
  if (!Array.isArray(days)) return [0, 1, 2, 3, 4, 5, 6];
  const valid = [...new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))]
    .sort((a, b) => a - b);
  return valid.length ? valid : [0, 1, 2, 3, 4, 5, 6];
}

/**
 * True when quiet hours are on and `nowMs` falls inside the window, in the
 * place timezone (UTC when unset — same rule as the {time} placeholder).
 * start > end wraps midnight (23:00-07:00). Start is inclusive, end
 * exclusive, so the status returns exactly at `end`. `days` picks which
 * days the window *starts* on — a Friday 23:00-07:00 window covers
 * Saturday morning; Saturday night stays visible unless Saturday is listed.
 */
export function isQuietTime(cfg, nowMs) {
  const q = cfg?.quiet_hours;
  if (!q?.enabled) return false;
  const start = parseHHMM(q.start), end = parseHHMM(q.end);
  if (start === null || end === null || start === end) return false;
  const parts = tzParts(nowMs, cfg.place?.timezone);
  const now = (Number(parts.time.slice(0, 2)) % 24) * 60 + Number(parts.time.slice(3, 5));
  const today = DAYS.indexOf(parts.day);
  let startDay;
  if (start < end) {
    if (!(now >= start && now < end)) return false;
    startDay = today;
  } else if (now >= start) {
    startDay = today;
  } else if (now < end) { // after midnight: the window started yesterday
    startDay = (today + 6) % 7;
  } else {
    return false;
  }
  return normalizeQuietDays(q.days).includes(startDay);
}

/** Compact wait from whole minutes: '3h 12m', '45m', '2d 3h'. */
function waitLabel(waitMinutes) {
  const hours = Math.floor(waitMinutes / 60), mins = waitMinutes % 60;
  return hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h`
    : hours ? `${hours}h ${mins}m`
    : mins ? `${mins}m` : "under a minute";
}

/**
 * Next quiet-hours boundary strictly after `nowMs`, in the place
 * timezone — the mirror of isQuietTime, for showing when the status
 * will hide or come back. Returns { hides, time: "HH:MM", days_ahead,
 * weekday, label } or null when quiet hours are off/invalid; label
 * reads 'status hides at 23:00 today (in 5h 10m)' or 'status returns
 * at 07:00 tomorrow (in 6h 0m)'. A boundary in the current minute has
 * already landed (start inclusive, end exclusive), so it is not
 * "next"; `days` names the day the window starts, so a weekdays-only
 * window previews Friday night -> Saturday morning return, then
 * Monday night for the next hide. Same semantics as local mode's
 * next_quiet_transition + format_quiet_transition.
 */
export function nextQuietTransition(cfg, nowMs) {
  const q = cfg?.quiet_hours;
  if (!q?.enabled) return null;
  const start = parseHHMM(q.start), end = parseHHMM(q.end);
  if (start === null || end === null || start === end) return null;
  const days = normalizeQuietDays(q.days);
  const duration = (end - start + 1440) % 1440;
  const parts = tzParts(nowMs, cfg.place?.timezone);
  const nowMinutes = (Number(parts.time.slice(0, 2)) % 24) * 60
    + Number(parts.time.slice(3, 5));
  const today = DAYS.indexOf(parts.day);
  let best = null; // { rel, hides } — rel = minutes from today's 00:00
  for (let offset = -1; offset < 9; offset++) { // yesterday's may be open
    const weekday = ((today + offset) % 7 + 7) % 7;
    if (!days.includes(weekday)) continue;
    const hide = offset * 1440 + start;
    for (const [rel, hides] of [[hide, true], [hide + duration, false]])
      if (rel > nowMinutes && (!best || rel < best.rel))
        best = { rel, hides };
  }
  if (!best) return null;
  const ahead = Math.floor(best.rel / 1440);
  const minutes = best.rel - ahead * 1440;
  const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  const weekday = ((today + ahead) % 7 + 7) % 7;
  const when = ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : DAYS[weekday];
  const verb = best.hides ? "hides" : "returns";
  return { hides: best.hides, time: `${hh}:${mm}`,
           days_ahead: ahead, weekday,
           label: `status ${verb} at ${hh}:${mm} ${when} `
             + `(in ${waitLabel(best.rel - nowMinutes)})` };
}

/**
 * When AutoStop will stop the presence, in the place timezone — the
 * mirror of the heartbeat check (started_at + autostop_minutes), for
 * showing the deadline before it fires. Returns { at, in_seconds,
 * overdue, time: "HH:MM", days_ahead, weekday, label } or null when
 * AutoStop is off/invalid or the presence never started. Editing
 * autostop_minutes mid-session moves the deadline against the same
 * start, so lowering it below the elapsed time makes it overdue:
 * the label then says the status stops on the next check instead of
 * counting negative minutes. Beyond a week the date is named, since
 * a weekday alone would be ambiguous at the 30-day maximum. Same
 * semantics as local mode's autostop_deadline + format_autostop.
 */
export function autostopDeadline(cfg, startedAtMs, nowMs) {
  const minutes = Number(cfg?.autostop_minutes) || 0;
  if (!(minutes > 0) || minutes > 43200 || !startedAtMs) return null;
  const at = startedAtMs + minutes * 60000;
  const nowParts = tzParts(nowMs, cfg.place?.timezone);
  const parts = tzParts(at, cfg.place?.timezone);
  const hh = String(Number(parts.time.slice(0, 2)) % 24).padStart(2, "0");
  const time = `${hh}:${parts.time.slice(3, 5)}`;
  const daysAhead = Math.round(
    (Date.parse(parts.date) - Date.parse(nowParts.date)) / 86400000);
  const overdue = at <= nowMs;
  const when = daysAhead === 0 ? "today"
    : daysAhead === 1 ? "tomorrow"
    : daysAhead <= 6 ? parts.day : `on ${parts.date}`;
  return { at, in_seconds: Math.round((at - nowMs) / 100) / 10, overdue,
           time, days_ahead: daysAhead, weekday: DAYS.indexOf(parts.day),
           label: overdue
             ? "AutoStop time has passed — status stops on the next check"
             : `status stops at ${time} ${when} `
               + `(in ${waitLabel(Math.floor((at - nowMs) / 60000))})` };
}

/**
 * Latest profile-schedule boundary at or before `nowMs`, in the place
 * timezone (UTC when unset — same rule as quiet hours). Returns
 * { key, profile } or null. The key names one concrete boundary
 * ("2026-12-13 09:00 Work") so the heartbeat can fire each boundary
 * exactly once: a manual switch sticks until the next boundary, while
 * starting after a boundary catches up to the profile that should be
 * live. Looks back 8 days, so a weekdays-only schedule still resolves
 * on Sunday. Same semantics as local mode's due_schedule_entry.
 */
export function dueScheduleEntry(cfg, nowMs) {
  const schedule = cfg?.profile_schedule;
  if (!Array.isArray(schedule) || !schedule.length) return null;
  const parts = tzParts(nowMs, cfg.place?.timezone);
  const nowMinutes = (Number(parts.time.slice(0, 2)) % 24) * 60
    + Number(parts.time.slice(3, 5));
  const today = DAYS.indexOf(parts.day);
  const [y, m, d] = parts.date.split("-").map(Number);
  let best = null; // { date, minutes, profile }
  for (const entry of schedule) {
    const minutes = parseHHMM(entry?.time);
    const profile = String(entry?.profile || "").trim();
    if (minutes === null || !profile) continue;
    const days = Array.isArray(entry.days)
      ? entry.days.filter((x) => Number.isInteger(x) && x >= 0 && x <= 6)
      : null;
    for (let back = 0; back < 8; back++) {
      const weekday = ((today - back) % 7 + 7) % 7;
      if (days && !days.includes(weekday)) continue;
      if (back === 0 && minutes > nowMinutes) continue; // still ahead today
      const date = new Date(Date.UTC(y, m - 1, d - back))
        .toISOString().slice(0, 10);
      if (!best || date > best.date
          || (date === best.date && minutes >= best.minutes))
        best = { date, minutes, profile }; // last listed wins ties
      break; // only this entry's most recent boundary can win
    }
  }
  if (!best) return null;
  const hh = String(Math.floor(best.minutes / 60)).padStart(2, "0");
  const mm = String(best.minutes % 60).padStart(2, "0");
  return { key: `${best.date} ${hh}:${mm} ${best.profile}`, profile: best.profile };
}

/**
 * Earliest profile-schedule boundary strictly after `nowMs`, in the
 * place timezone — the mirror of dueScheduleEntry, for showing when
 * the next switch will land. A boundary in the current minute is
 * already due, so it is not "next". Ties resolve like
 * dueScheduleEntry: the last listed entry wins, because that is the
 * profile the heartbeat will actually switch to. Looks ahead 8 days.
 * Returns { profile, time: "HH:MM", days_ahead, weekday, label } or
 * null; label reads 'chill at 18:00 today (in 3h 12m)'. Same
 * semantics as local mode's next_schedule_entry + format_next_switch.
 */
export function nextScheduleEntry(cfg, nowMs) {
  const schedule = cfg?.profile_schedule;
  if (!Array.isArray(schedule) || !schedule.length) return null;
  const parts = tzParts(nowMs, cfg.place?.timezone);
  const nowMinutes = (Number(parts.time.slice(0, 2)) % 24) * 60
    + Number(parts.time.slice(3, 5));
  const today = DAYS.indexOf(parts.day);
  let best = null; // { ahead, minutes, profile }
  for (const entry of schedule) {
    const minutes = parseHHMM(entry?.time);
    const profile = String(entry?.profile || "").trim();
    if (minutes === null || !profile) continue;
    const days = Array.isArray(entry.days)
      ? entry.days.filter((x) => Number.isInteger(x) && x >= 0 && x <= 6)
      : null;
    for (let ahead = 0; ahead < 8; ahead++) {
      const weekday = (today + ahead) % 7;
      if (days && !days.includes(weekday)) continue;
      if (ahead === 0 && minutes <= nowMinutes) continue; // already due
      if (!best || ahead < best.ahead
          || (ahead === best.ahead && minutes <= best.minutes))
        best = { ahead, minutes, profile }; // last listed wins ties
      break; // only this entry's soonest boundary can win
    }
  }
  if (!best) return null;
  const hh = String(Math.floor(best.minutes / 60)).padStart(2, "0");
  const mm = String(best.minutes % 60).padStart(2, "0");
  const weekday = (today + best.ahead) % 7;
  const when = best.ahead === 0 ? "today"
    : best.ahead === 1 ? "tomorrow" : DAYS[weekday];
  const wait = waitLabel(best.ahead * 1440 + best.minutes - nowMinutes);
  return { profile: best.profile, time: `${hh}:${mm}`,
           days_ahead: best.ahead, weekday,
           label: `${best.profile} at ${hh}:${mm} ${when} (in ${wait})` };
}

function tzParts(nowMs, timezone) {
  // Wall-clock parts in the configured timezone; UTC when unset/invalid.
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone || "UTC", hour12: false, weekday: "long",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
    }).formatToParts(new Date(nowMs));
    const get = (t) => parts.find((x) => x.type === t)?.value || "";
    return {
      time: `${get("hour")}:${get("minute")}`,
      date: `${get("year")}-${get("month")}-${get("day")}`,
      day: get("weekday"),
      hour: Number(get("hour")) % 24,
    };
  } catch {
    const d = new Date(nowMs);
    return {
      time: d.toISOString().slice(11, 16),
      date: d.toISOString().slice(0, 10),
      day: DAYS[d.getUTCDay()],
      hour: d.getUTCHours(),
    };
  }
}

function daysUntil(dateStr, nowMs) {
  const target = Date.parse(dateStr + "T00:00:00Z");
  if (!Number.isFinite(target)) return null;
  return Math.ceil((target - nowMs) / 86400000);
}

/**
 * Dynamic placeholders (Roxy-style config). ctx carries the configured
 * place + live weather from the worker: { timezone, city, country,
 * weather, temp }. Weather/temp are empty when unavailable — never faked.
 * {random:a,b,c} is deterministic per 2-minute heartbeat bucket so the
 * status does not flicker between re-posts.
 */
export function fillPlaceholders(text, nowMs, startedAtMs, ctx = {}) {
  if (!text) return text;
  const tz = tzParts(nowMs, ctx.timezone);
  const greeting = tz.hour < 5 ? "Good night" : tz.hour < 12 ? "Good morning"
    : tz.hour < 17 ? "Good afternoon" : tz.hour < 21 ? "Good evening" : "Good night";
  const bucket = Math.floor(nowMs / 120000);
  return String(text)
    .replace(/\{random:([^}]*)\}/g, (_, list) => {
      const opts = list.split(",").map((s) => s.trim()).filter(Boolean);
      if (!opts.length) return "";
      let h = bucket;
      for (const ch of list) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      return opts[h % opts.length];
    })
    .replace(/\{countdown:(\d{4}-\d{2}-\d{2})\}/g, (_, d) => {
      const n = daysUntil(d, nowMs);
      return n === null ? "" : n > 0 ? `${n} days left` : n === 0 ? "today" : `${-n} days ago`;
    })
    .replace(/\{countup:(\d{4}-\d{2}-\d{2})\}/g, (_, d) => {
      const n = daysUntil(d, nowMs);
      return n === null ? "" : n < 0 ? `${-n} days` : "0 days";
    })
    .replace(/\{age:(\d{4}-\d{2}-\d{2})\}/g, (_, d) => {
      const birth = Date.parse(d + "T00:00:00Z");
      if (!Number.isFinite(birth)) return "";
      const now = new Date(nowMs), b = new Date(birth);
      let age = now.getUTCFullYear() - b.getUTCFullYear();
      if (now.getUTCMonth() < b.getUTCMonth()
          || (now.getUTCMonth() === b.getUTCMonth() && now.getUTCDate() < b.getUTCDate())) age--;
      return String(Math.max(0, age));
    })
    .replaceAll("{time}", tz.time)
    .replaceAll("{date}", tz.date)
    .replaceAll("{day}", tz.day)
    .replaceAll("{greeting}", greeting)
    .replaceAll("{city}", ctx.city || "")
    .replaceAll("{country}", ctx.country || "")
    .replaceAll("{weather}", ctx.weather || "")
    .replaceAll("{temp}", ctx.temp || "")
    .replaceAll("{elapsed}", fmtDuration(nowMs - startedAtMs))
    .replaceAll("{uptime}", fmtDuration(nowMs - startedAtMs))
    .replaceAll("{session}", fmtDuration(nowMs - startedAtMs))
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** WMO weather code (Open-Meteo) -> short human label. */
export function weatherLabel(code) {
  const c = Number(code);
  if (c === 0) return "Clear sky";
  if ([1, 2].includes(c)) return "Partly cloudy";
  if (c === 3) return "Overcast";
  if ([45, 48].includes(c)) return "Fog";
  if ([51, 53, 55, 56, 57].includes(c)) return "Drizzle";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(c)) return "Rain";
  if ([71, 73, 75, 77, 85, 86].includes(c)) return "Snow";
  if ([95, 96, 99].includes(c)) return "Thunderstorm";
  return "";
}

/**
 * Build the activity object for POST /users/@me/headless-sessions.
 * Discord requires name, type, platform and application_id on headless activities.
 * Buttons travel as labels + metadata.button_urls (gateway activity format).
 */
export function buildActivity(cfg, applicationId, startedAtMs, nowMs, ctx = {}) {
  const fill = (t) => fillPlaceholders(t, nowMs, startedAtMs, ctx);
  if (cfg.mode === "custom") {
    // Type 4 Custom Status: name is always "Custom Status", the message
    // travels in state, emoji beside it. One activity per headless
    // session, so in "both" mode this gets its own session next to the
    // RPC activity's (see buildActivities).
    const cs = cfg.custom_status || {};
    const activity = {
      name: "Custom Status",
      type: 4,
      platform: cfg.platform in PLATFORMS ? cfg.platform : "desktop",
      application_id: String(applicationId),
    };
    const message = fill(cs.message || "");
    if (message) activity.state = message.slice(0, MAX_TEXT);
    if (cs.emoji_name) {
      activity.emoji = { name: cs.emoji_name };
      if (cs.emoji_id) activity.emoji.id = String(cs.emoji_id);
      if (cs.animated) activity.emoji.animated = true;
    }
    return activity;
  }
  const activity = {
    name: fill(cfg.name).slice(0, MAX_TEXT),
    type: ACTIVITY_TYPES[cfg.type ?? "playing"] ?? 0,
    platform: cfg.platform in PLATFORMS ? cfg.platform : "desktop",
    application_id: String(applicationId),
  };
  const details = fill(cfg.details);
  const state = fill(cfg.state);
  if (details) activity.details = details.slice(0, MAX_TEXT);
  if (state) activity.state = state.slice(0, MAX_TEXT);
  if (activity.type === 1 && cfg.stream_url) activity.url = cfg.stream_url;

  const assets = {};
  if (cfg.large_image) assets.large_image = cfg.large_image;
  if (cfg.large_text) assets.large_text = cfg.large_text.slice(0, MAX_TEXT);
  if (cfg.small_image) assets.small_image = cfg.small_image;
  if (cfg.small_text) assets.small_text = cfg.small_text.slice(0, MAX_TEXT);
  if (Object.keys(assets).length) activity.assets = assets;

  // Headless-session activity timestamps are Unix MILLISECONDS (gateway
  // format). Verified live 12 Dec 2026: sending seconds made Discord show
  // 498689 hours elapsed (start read as 1970). The earlier 00:00 was the
  // start resetting on every fresh-session apply, not the unit.
  if (cfg.countdown_minutes > 0) {
    activity.timestamps = { start: String(startedAtMs), end: String(startedAtMs + cfg.countdown_minutes * 60000) };
  } else if (cfg.timer) {
    activity.timestamps = { start: String(startedAtMs) };
  }

  if (cfg.buttons?.length) {
    // REST /users/@me/headless-sessions expects [{label, url}] objects (verified live:
    // passing strings triggers 400 MODEL_TYPE_CONVERT: Expected an object/dictionary).
    activity.buttons = cfg.buttons.map((b) => ({ label: normalizeButtonLabel(b.label, b.url), url: b.url }));
  }
  // Party size shows as "(35 of 50)" under the state line. Headless
  // sessions want an object here (live-verified 13 Dec 2026: the gateway
  // array form [current, max] fails 400 MODEL_TYPE_CONVERT "Expected an
  // object/dictionary" on party.size).
  const pc = Math.floor(Number(cfg.party_current) || 0);
  const pm = Math.floor(Number(cfg.party_max) || 0);
  if (pm > 0) activity.party = {
    id: "xyz-rpc-" + String(ctx.partyId || applicationId),
    current_size: Math.min(pc, pm), max_size: pm,
  };
  return activity;
}

/**
 * Every activity a config wants live, as [{ kind, activity }]. "rpc" and
 * "custom" yield one; "both" (multi status) yields the RPC activity AND
 * the type-4 custom status. Each kind gets its own headless session —
 * Discord carries one activity per session — so the worker posts these
 * one by one and stores one session token per kind.
 */
export function buildActivities(cfg, applicationId, startedAtMs, nowMs, ctx = {}) {
  if (cfg.mode === "custom")
    return [{ kind: "custom",
              activity: buildActivity(cfg, applicationId, startedAtMs, nowMs, ctx) }];
  const rpc = { kind: "rpc",
    activity: buildActivity({ ...cfg, mode: "rpc" }, applicationId,
                            startedAtMs, nowMs, ctx) };
  // "both" with an empty custom status shows the game only — no
  // empty type-4 session is posted (and the worker deletes any stale
  // custom session, since that kind is no longer wanted).
  if (cfg.mode !== "both" || !hasCustomStatus(cfg)) return [rpc];
  return [rpc, { kind: "custom",
    activity: buildActivity({ ...cfg, mode: "custom" }, applicationId,
                            startedAtMs, nowMs, ctx) }];
}

/**
 * Snapshot of everything persisted for a user record. The cron heartbeat
 * compares before/after and only writes to KV when something actually
 * changed (session-token rotation, token refresh, error state) — a steady
 * heartbeat costs zero KV writes, so 24/7 fits the free-tier write cap.
 */
export function recordSnapshot(record, volatile = true) {
  return JSON.stringify({
    profile: record.profile ?? null,
    config: record.config ?? null,
    profiles: record.profiles ?? null,
    active: !!record.active,
    started_at: record.started_at ?? 0,
    config_updated_at: record.config_updated_at ?? 0,
    // Volatile fields rotate on (almost) every heartbeat post: Discord
    // hands back a fresh session token and the echo carries moving
    // playlist timestamps. Persisting those every 2 minutes burned
    // 720 KV writes/day per active user and blew the free-tier
    // 1,000 writes/day cap once a second user was live — every save
    // then failed with a bare 500. The heartbeat only persists
    // volatile-only changes on a slow cadence (see worker scheduled).
    session_token: volatile ? record.session_token ?? null : null,
    session_token_custom: volatile ? record.session_token_custom ?? null : null,
    // Home reads the last confirmed activity even when a rotation keeps
    // the same session token. Ignore unrelated gateway metadata.
    activity: record.last_echo ? [
      record.last_echo.type, record.last_echo.name, record.last_echo.details,
      record.last_echo.state, record.last_echo.assets?.large_image,
      record.last_echo.emoji?.name,
    ] : null,
    activity_custom: record.last_echo_custom ? [
      record.last_echo_custom.type, record.last_echo_custom.name,
      record.last_echo_custom.state, record.last_echo_custom.emoji?.name,
    ] : null,
    last_error: record.last_error ?? null,
    quiet: !!record.quiet,
    share_enabled: !!record.share_enabled,
    schedule_fired: record.schedule_fired ?? null,
    tokens: record.tokens ?? null,
    spotify: record.spotify ?? null,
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
      spotify: heartbeat.spotify ?? latest.spotify ?? null,
      session_token: heartbeat.session_token ?? latest.session_token ?? null,
      session_token_custom: heartbeat.session_token_custom
        ?? latest.session_token_custom ?? null,
      last_error: heartbeat.last_error ?? null,
      quiet: !!heartbeat.quiet,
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
  const echoedLabels = (echoed.buttons || []).map((b) =>
    typeof b === "string" ? b : b?.label).filter(Boolean);
  const sentLabels = (sent.buttons || []).map((b) => b.label);
  if (echoedLabels.length && sentLabels.length &&
      echoedLabels.join("|") !== sentLabels.join("|"))
    return `Discord kept the old button labels (${echoedLabels.join(", ")}) instead of "${sentLabels.join(", ")}" — press Start again to force a fresh session.`;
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

/**
 * Extract rich extras from Steam appdetails (website, store URL, developer,
 * multiplayer flag) so any of Steam's 100k+ games gets real buttons/badges/party.
 */
export function gameRichExtras(data, appid) {
  const cleanId = /^\d+$/.test(String(appid || "")) ? String(appid) : "";
  const store_url = cleanId ? `https://store.steampowered.com/app/${cleanId}` : "";
  if (!data) {
    return { website: "", store_url, developer: "", is_multiplayer: false };
  }
  const rawSite = String(data.website || "").trim();
  const website = isHttpUrl(rawSite) ? rawSite : "";
  const developer = (data.developers || [])[0] || "";
  const cats = (data.categories || []).map((c) => String(c?.description || "").toLowerCase());
  const is_multiplayer = cats.some((c) => c.includes("multi-player") || c.includes("co-op") || c.includes("pvp") || c.includes("mmo"));
  return { website, store_url, developer, is_multiplayer };
}

/**
 * Extract Discord 429 retry_after (in seconds) from JSON body or Retry-After header.
 * Returns a positive finite number of seconds, or null if unavailable.
 */
export function parseRetryAfter(bodyText, headerVal = null) {
  try {
    const j = JSON.parse(String(bodyText || ""));
    const ra = Number(j?.retry_after);
    if (Number.isFinite(ra) && ra > 0) return ra;
  } catch {}
  const h = Number(headerVal);
  return Number.isFinite(h) && h > 0 ? h : null;
}

/**
 * Public share-page view of a user record — or null when the user has
 * not opted in (share is OFF by default). Whitelist only: profile name/
 * avatar and the status card the user already shows on Discord. Tokens,
 * session handles, saved profiles, schedule, quiet hours and place
 * coordinates never leave through here. When live, Discord's own echo
 * is the truth; otherwise the saved config (placeholders filled, weather
 * blank rather than faked) is shown as "not live right now".
 */
export function publicShareView(record, nowMs = Date.now()) {
  if (!record?.share_enabled || !record.profile?.id) return null;
  const cfg = normalizeConfig(record.config || {});
  const { config } = pickRotatorEntry(cfg, record.started_at || nowMs, nowMs);
  const ctx = { timezone: config.place?.timezone || "",
                city: config.place?.city || "", country: config.place?.country || "",
                weather: "", temp: "" };
  const fill = (t) => fillPlaceholders(t || "", nowMs, record.started_at || nowMs, ctx);
  const echo = record.active && !record.quiet ? record.last_echo : null;
  const echoCustom = record.active && !record.quiet ? record.last_echo_custom : null;
  const https = (v) => (typeof v === "string" && /^https:\/\//.test(v) ? v : "");
  const partyOf = (p) => {
    const cur = Number(p?.current_size ?? p?.size?.[0] ?? 0);
    const max = Number(p?.max_size ?? p?.size?.[1] ?? 0);
    return max > 0 ? { current: Math.min(cur, max), max } : null;
  };
  const typeName = Object.keys(ACTIVITY_TYPES)
    .find((k) => ACTIVITY_TYPES[k] === (echo?.type ?? ACTIVITY_TYPES[config.type])) || "playing";
  const showRpc = config.mode !== "custom";
  const customMsg = echoCustom?.state || (config.mode !== "rpc" ? fill(config.custom_status?.message) : "");
  const customEmoji = echoCustom?.emoji?.name || (config.mode !== "rpc" ? config.custom_status?.emoji_name || "" : "");
  return {
    username: String(record.profile.username || ""),
    display_name: String(record.profile.global_name || record.profile.username || ""),
    avatar: record.profile.avatar
      ? `https://cdn.discordapp.com/avatars/${record.profile.id}/${record.profile.avatar}.png?size=256` : "",
    banner: record.profile.banner
      ? `https://cdn.discordapp.com/banners/${record.profile.id}/${record.profile.banner}.png?size=1024` : "",
    live: !!(record.active && !record.quiet),
    quiet: !!(record.active && record.quiet),
    started_at: record.active ? record.started_at || 0 : 0,
    activity: showRpc ? {
      type: typeName,
      name: String(echo?.name || fill(config.name) || "Xyz RPC").slice(0, MAX_TEXT),
      details: String(echo?.details || fill(config.details) || "").slice(0, MAX_TEXT),
      state: String(echo?.state || fill(config.state) || "").slice(0, MAX_TEXT),
      platform: PLATFORMS[config.platform] || "Desktop",
      large_image: https(echo?.assets?.large_image) || https(config.large_image),
      large_text: String(echo?.assets?.large_text || config.large_text || "").slice(0, MAX_TEXT),
      small_image: https(echo?.assets?.small_image) || https(config.small_image),
      party: partyOf(echo?.party) || partyOf({ current_size: config.party_current, max_size: config.party_max }),
      buttons: (config.buttons || []).filter((b) => https(b.url))
        .map((b) => ({ label: normalizeButtonLabel(b.label, b.url).slice(0, MAX_BUTTON_LABEL), url: b.url })),
    } : null,
    custom_status: customMsg || customEmoji
      ? { message: String(customMsg).slice(0, MAX_TEXT), emoji: String(customEmoji).slice(0, 64) } : null,
  };
}

/** Share slug for a Discord username (lowercase, URL-safe) or "" if unusable. */
export function shareSlug(username) {
  const s = String(username || "").trim().toLowerCase();
  return /^[a-z0-9._]{2,32}$/.test(s) ? s : "";
}

/** Spotify currently-playing JSON -> plain track, or null when nothing
 * is actually playing (paused / ad / episode / empty). Never invents. */
export function parseSpotifyNowPlaying(json, nowMs = Date.now()) {
  const item = json?.item;
  if (!json?.is_playing || !item || item.type !== "track") return null;
  const progress = Math.max(0, Number(json.progress_ms) || 0);
  const duration = Math.max(0, Number(item.duration_ms) || 0);
  return {
    id: String(item.id || ""),
    title: String(item.name || "").slice(0, MAX_TEXT),
    artists: (item.artists || []).map((a) => a?.name).filter(Boolean).join(", ").slice(0, MAX_TEXT),
    album: String(item.album?.name || "").slice(0, MAX_TEXT),
    art: item.album?.images?.[0]?.url || "",
    url: item.external_urls?.spotify || "",
    started_at: nowMs - progress,
    ends_at: duration ? nowMs - progress + duration : 0,
  };
}

/** Track -> Discord Listening activity (album art, progress bar via
 * timestamps, Listen button). Same headless-session shape as buildActivity. */
export function spotifyActivity(track, applicationId, showButton = true) {
  const activity = {
    name: "Spotify", type: ACTIVITY_TYPES.listening, platform: "desktop",
    application_id: String(applicationId),
    details: track.title, state: track.artists ? "by " + track.artists : undefined,
    timestamps: { start: String(track.started_at),
      ...(track.ends_at ? { end: String(track.ends_at) } : {}) },
  };
  if (!activity.state) delete activity.state;
  if (track.art) activity.assets = { large_image: track.art,
    large_text: (track.album || track.title).slice(0, MAX_TEXT) };
  if (showButton && track.url)
    activity.buttons = [{ label: "Listen on Spotify", url: track.url }];
  return activity;
}


/** ---- Imported playlist playback (YouTube / Spotify) ----
 * Real tracks only: imported from a public playlist link (title,
 * artist, real duration, cover art). Playback is a clock, not a
 * preset: anchor_ms = when track 1 started; the current track is
 * wherever elapsed time lands inside the real track lengths, looping
 * forever. Discord timestamps give a live progress bar, so it looks
 * exactly like the song is playing. */
export const MAX_PLAYLIST_TRACKS = 100;
export function normalizePlaylist(input) {
  const p = input && typeof input === "object" ? input : {};
  const tracks = (Array.isArray(p.tracks) ? p.tracks : [])
    .filter((t) => t && String(t.title || "").trim()
      && Number(t.duration_ms) >= 3000)
    .slice(0, MAX_PLAYLIST_TRACKS)
    .map((t) => ({
      title: String(t.title).trim().slice(0, MAX_TEXT),
      artist: String(t.artist || "").trim().slice(0, MAX_TEXT),
      duration_ms: Math.min(4 * 3600000, Math.floor(Number(t.duration_ms))),
      art: isHttpUrl(t.art) ? String(t.art).slice(0, MAX_IMAGE) : "",
      url: isHttpUrl(t.url) ? String(t.url).slice(0, MAX_IMAGE) : "",
    }));
  return {
    enabled: !!p.enabled && tracks.length > 0,
    provider: ["youtube", "spotify"].includes(p.provider) ? p.provider : "",
    url: isHttpUrl(p.url) ? String(p.url).slice(0, MAX_IMAGE) : "",
    name: String(p.name || "").trim().slice(0, MAX_TEXT),
    anchor_ms: Math.max(0, Math.floor(Number(p.anchor_ms) || 0)),
    shuffle: !!p.shuffle,
    show_button: p.show_button !== false,
    tracks,
  };
}

/** Music link -> { provider, kind, id, fetchUrl } or null. Accepts
 * every shape users actually paste: YouTube playlist (list=), single
 * video (youtu.be/<id>, watch?v=, shorts/, live/, embed/,
 * music.youtube.com), Spotify playlist / album / track (intl- prefix
 * ok) and spotify: URIs. A watch link with a real list= imports the
 * whole playlist; a Mix list (RD…) has no playlist page, so the
 * single video itself loops. */
export function parsePlaylistUrl(raw) {
  const s = String(raw || "").trim();
  const spUri = s.match(/^spotify:(playlist|album|track):([A-Za-z0-9]{10,40})$/);
  if (spUri) return { provider: "spotify", kind: spUri[1], id: spUri[2],
    fetchUrl: "https://open.spotify.com/embed/" + spUri[1] + "/" + spUri[2] };
  let u; try { u = new URL(s); } catch { return null; }
  const host = u.hostname.toLowerCase();
  if (/(^|\.)spotify\.com$/.test(host)) {
    const m = u.pathname.match(
      /\/(?:intl-[a-z-]+\/)?(playlist|album|track)\/([A-Za-z0-9]{10,40})/);
    if (m) return { provider: "spotify", kind: m[1], id: m[2],
      fetchUrl: "https://open.spotify.com/embed/" + m[1] + "/" + m[2] };
    return null;
  }
  if (/(^|\.)youtube\.com$/.test(host) || host === "youtu.be"
      || host === "youtube-nocookie.com") {
    const list = u.searchParams.get("list") || "";
    if (/^[A-Za-z0-9_-]{10,60}$/.test(list) && !/^RD/.test(list))
      return { provider: "youtube", kind: "playlist", id: list,
        fetchUrl: "https://www.youtube.com/playlist?list=" + list };
    let vid = "";
    if (host === "youtu.be") vid = u.pathname.split("/")[1] || "";
    else if (u.pathname === "/watch") vid = u.searchParams.get("v") || "";
    else vid = u.pathname.match(/^\/(?:shorts|live|embed|v)\/([\w-]{6,20})/)?.[1] || "";
    if (/^[\w-]{6,20}$/.test(vid))
      return { provider: "youtube", kind: "video", id: vid,
        fetchUrl: "https://www.youtube.com/watch?v=" + vid };
  }
  return null;
}

/** Balanced-brace JSON object starting at the first "{" at/after idx. */
function extractJsonObject(text, idx) {
  const start = text.indexOf("{", idx);
  if (start < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) {
      try { return JSON.parse(text.slice(start, i + 1)); }
      catch { return null; }
    }
  }
  return null;
}

/** Single YouTube video page -> { name, tracks:[one] } looping that
 * video, or { error } with YouTube's own reason (private, removed…). */
export function parseYouTubeVideo(html) {
  const text = String(html || "");
  const at = text.indexOf("ytInitialPlayerResponse");
  const data = at >= 0 ? extractJsonObject(text, at) : null;
  const v = data?.videoDetails;
  if (!v?.videoId || !v.title)
    return { error: "Could not read that video. It may be private or removed." };
  const status = data.playabilityStatus?.status;
  if (status && status !== "OK")
    return { error: "YouTube says this video is not playable: "
      + (data.playabilityStatus?.reason || status) };
  const secs = Number(v.lengthSeconds) || 0;
  if (secs < 3)
    return { error: "That looks like a live stream with no fixed length, "
      + "so it cannot loop as a song." };
  return { name: String(v.title).slice(0, MAX_TEXT), tracks: [{
    title: String(v.title), artist: String(v.author || ""),
    duration_ms: secs * 1000,
    art: "https://i.ytimg.com/vi/" + v.videoId + "/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=" + v.videoId }] };
}

function* walkJson(o) {
  if (o && typeof o === "object") {
    yield o;
    for (const v of Object.values(o)) yield* walkJson(v);
  }
}
function durationTextToMs(t) {
  const parts = String(t || "").trim().split(":").map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((a, n) => a * 60 + n, 0) * 1000;
}

/** YouTube playlist page HTML -> { name, tracks } with real titles,
 * channel (artist), duration badge and thumbnail per video. */
export function parseYouTubePlaylist(html) {
  const m = String(html || "").match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) return null;
  let data; try { data = JSON.parse(m[1]); } catch { return null; }
  let name = "";
  const tracks = []; const seen = new Set();
  for (const node of walkJson(data)) {
    if (!name && node.playlistHeaderRenderer?.title?.simpleText)
      name = node.playlistHeaderRenderer.title.simpleText;
    if (!name && node.pageHeaderRenderer?.pageTitle)
      name = node.pageHeaderRenderer.pageTitle;
    const l = node.lockupViewModel;
    if (!l || l.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO") continue;
    const id = String(l.contentId || "");
    if (!/^[\w-]{6,20}$/.test(id) || seen.has(id)) continue;
    const meta = l.metadata?.lockupMetadataViewModel;
    const title = meta?.title?.content || "";
    let artist = "", duration = 0;
    for (const row of meta?.metadata?.contentMetadataViewModel?.metadataRows || [])
      for (const part of row.metadataParts || [])
        if (part.text?.content && !artist) artist = part.text.content;
    for (const ov of l.contentImage?.thumbnailViewModel?.overlays || [])
      for (const b of ov.thumbnailBottomOverlayViewModel?.badges || []) {
        const d = durationTextToMs(b.thumbnailBadgeViewModel?.text);
        if (d) duration = d;
      }
    if (!title || !duration) continue;
    seen.add(id);
    tracks.push({ title, artist, duration_ms: duration,
      art: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
      url: "https://www.youtube.com/watch?v=" + id });
    if (tracks.length >= MAX_PLAYLIST_TRACKS) break;
  }
  return tracks.length ? { name: String(name).slice(0, MAX_TEXT), tracks } : null;
}

/** Spotify embed page HTML -> { name, tracks } (real title, artists,
 * duration ms, playlist cover). Works without any API key. */
export function parseSpotifyEmbed(html) {
  const m = String(html || "").match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
  if (!m) return null;
  let data; try { data = JSON.parse(m[1]); } catch { return null; }
  let entity = null;
  for (const node of walkJson(data))
    if (Array.isArray(node.trackList) && node.trackList.length) { entity = node; break; }
  if (!entity) {
    // Single-track embed: no trackList, the entity IS the song.
    for (const node of walkJson(data))
      if (node.type === "track" && node.title && Number(node.duration) >= 3000) {
        const id = String(node.uri || "").match(/^spotify:track:([A-Za-z0-9]+)$/)?.[1];
        const imgs = node.visualIdentity?.image || [];
        return { name: String(node.title).slice(0, MAX_TEXT), tracks: [{
          title: String(node.title),
          artist: (node.artists || []).map((a) => a?.name).filter(Boolean)
            .join(", ") || String(node.subtitle || ""),
          duration_ms: Number(node.duration),
          art: node.coverArt?.sources?.[0]?.url
            || imgs[imgs.length - 1]?.url || "",
          url: id ? "https://open.spotify.com/track/" + id : "" }] };
      }
    return null;
  }
  const cover = entity.coverArt?.sources?.[0]?.url
    || entity.visualIdentity?.image?.at(-1)?.url || "";
  const tracks = [];
  for (const t of entity.trackList) {
    const id = String(t.uri || "").match(/^spotify:track:([A-Za-z0-9]+)$/)?.[1];
    if (!t.title || !(Number(t.duration) >= 10000)) continue;
    tracks.push({ title: String(t.title),
      artist: String(t.subtitle || "").replace(/ /g, " "),
      duration_ms: Number(t.duration), art: cover,
      url: id ? "https://open.spotify.com/track/" + id : "" });
    if (tracks.length >= MAX_PLAYLIST_TRACKS) break;
  }
  return tracks.length
    ? { name: String(entity.name || entity.title || "").slice(0, MAX_TEXT), tracks }
    : null;
}

/** Which track is "playing" right now + its real start/end. Shuffle
 * uses a deterministic order per loop round so every heartbeat agrees. */
export function playlistNowPlaying(playlist, nowMs = Date.now()) {
  const p = normalizePlaylist(playlist);
  if (!p.tracks.length) return null;
  const total = p.tracks.reduce((a, t) => a + t.duration_ms, 0);
  const anchor = p.anchor_ms || nowMs;
  let elapsed = (nowMs - anchor) % total;
  if (elapsed < 0) elapsed += total;
  const round = Math.floor((nowMs - anchor) / total);
  let order = p.tracks.map((_, i) => i);
  if (p.shuffle) {
    let seed = (anchor ^ (round * 2654435761)) >>> 0;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  }
  for (const i of order) {
    const t = p.tracks[i];
    if (elapsed < t.duration_ms)
      return { ...t, index: i, count: p.tracks.length,
        started_at: nowMs - elapsed, ends_at: nowMs - elapsed + t.duration_ms };
    elapsed -= t.duration_ms;
  }
  return null;
}

/** Playlist track -> Discord Listening activity, shaped exactly like
 * real Spotify/YouTube presence: song, artist, cover, progress bar. */
export function playlistActivity(track, playlist, applicationId) {
  const isYt = playlist?.provider === "youtube";
  const activity = {
    name: isYt ? "YouTube" : "Spotify",
    type: ACTIVITY_TYPES.listening, platform: "desktop",
    application_id: String(applicationId),
    details: track.title,
    timestamps: { start: String(track.started_at), end: String(track.ends_at) },
  };
  if (track.artist) activity.state = "by " + track.artist;
  if (track.art) activity.assets = { large_image: track.art,
    large_text: (playlist?.name || track.title).slice(0, MAX_TEXT) };
  if (playlist?.show_button !== false && track.url)
    activity.buttons = [{ label: isYt ? "Watch on YouTube" : "Listen on Spotify",
      url: track.url }];
  return activity;
}

/** Status history (private, owner-only): last 20 start/stop/apply events
 * on the user record. Never part of the public share view. */
export const MAX_HISTORY = 20;
export const HISTORY_ACTIONS = ["started", "stopped", "applied"];
export function normalizeStatusHistory(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((h) => h && HISTORY_ACTIONS.includes(h.action)
      && Number.isFinite(Number(h.at)) && Number(h.at) > 0)
    .map((h) => ({ at: Number(h.at), action: h.action,
                   name: String(h.name || "").slice(0, MAX_TEXT) }))
    .slice(0, MAX_HISTORY);
}
export function pushStatusHistory(record, action, nowMs = Date.now()) {
  if (!record || !HISTORY_ACTIONS.includes(action)) return record;
  const name = record.config?.mode === "custom"
    ? String(record.config?.custom_status?.message || "Custom status")
    : String(record.config?.name || "Xyz RPC");
  record.history = [{ at: nowMs, action, name: name.slice(0, MAX_TEXT) },
                    ...normalizeStatusHistory(record.history)]
    .slice(0, MAX_HISTORY);
  return record;
}

/** Developer API tokens look like `xyz_` + 43-char base64url (32 random
 * bytes). Only the SHA-256 hash is ever stored (record + lookup index);
 * the plain token is shown to the owner exactly once at creation. */
export const API_TOKEN_RE = /^xyz_[A-Za-z0-9_-]{32,64}$/;
export function isApiTokenFormat(token) {
  return typeof token === "string" && API_TOKEN_RE.test(token);
}

/** Read-only status JSON for the developer API (`GET /api/v1/status`).
 * Same safe projection as the public share card (real config/echo only,
 * never tokens, settings, schedules or location), minus the opt-in gate:
 * the Bearer token itself is the owner's consent. */
export function devStatusView(record, nowMs = Date.now()) {
  const view = record ? publicShareView({ ...record, share_enabled: true }, nowMs) : null;
  if (!view) return { ok: true, active: !!record?.active, live: false, quiet: false,
                      started_at: 0, profile: { username: "", display_name: "" },
                      activity: null, custom_status: null };
  const a = view.activity;
  return {
    ok: true,
    active: !!record.active,
    live: view.live,
    quiet: view.quiet,
    started_at: view.started_at || 0,
    profile: { username: view.username, display_name: view.display_name },
    activity: a ? { name: a.name, type: a.type, details: a.details,
                    state: a.state, platform: a.platform } : null,
    custom_status: view.custom_status
      ? { message: view.custom_status.message, emoji: view.custom_status.emoji || "" }
      : null,
  };
}

/** Whole days from today (UTC) to a YYYY-MM-DD date; null if invalid.
 * 0 = today, negative = past. Used by the birthday/exam countdown
 * preset math (dashboard mirrors this in local time). */
export function daysUntilDate(isoDate, nowMs = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ""));
  if (!m) return null;
  const target = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(nowMs);
  const today = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  // Reject overflow dates like 2027-02-31 (Date.UTC would roll them over).
  const t = new Date(target);
  if (t.getUTCFullYear() !== +m[1] || t.getUTCMonth() !== +m[2] - 1 || t.getUTCDate() !== +m[3])
    return null;
  return Math.round((target - today) / 86400000);
}

/** Custom share slug: lowercase, 2-32 chars, starts alphanumeric.
 * Reserved words can never be claimed (routes / brand). */
export const RESERVED_SLUGS = new Set(["admin","api","auth","about","privacy","terms","rpc","u","embed","og","logo","health","xyz","xyzrpc","discord","support","help","login","logout","settings","dashboard","home","index","www","zero0","nexusbot","xtranslate"]);
export function validateCustomSlug(input) {
  const slug = String(input || "").trim().toLowerCase();
  if (!slug) return { slug: "" };
  if (!/^[a-z0-9][a-z0-9._-]{1,31}$/.test(slug) || slug.endsWith(".") || slug.endsWith("-"))
    return { error: "Slug must be 2-32 chars: letters, numbers, dot, dash or underscore, starting with a letter or number." };
  if (/^\d+$/.test(slug)) return { error: "Slug cannot be only numbers." };
  if (RESERVED_SLUGS.has(slug)) return { error: "That slug is reserved — pick another." };
  return { slug };
}

/** Public https URL guard shared by webhook + user-supplied fetch URLs
 * (calendar/RSS/backup import): https only, no credentials, no
 * localhost/private hosts (SSRF guard — the worker fetches this). */
export function validatePublicHttpsUrl(input, label = "URL", maxLength = 500) {
  const raw = String(input || "").trim();
  if (!raw) return { url: "" };
  if (raw.length > maxLength) return { error: `${label} URL is too long.` };
  let u;
  try { u = new URL(raw); } catch { return { error: "That is not a valid URL." }; }
  if (u.protocol !== "https:") return { error: `${label} URL must start with https://.` };
  if (u.username || u.password) return { error: `${label} URL cannot contain a username or password.` };
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")
      || host === "0.0.0.0" || host === "::1" || host.startsWith("["))
    return { error: `${label} host must be a public website.` };
  const ip = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(host);
  if (ip) {
    const [a, b] = [+ip[1], +ip[2]];
    if (a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31)
        || (a === 192 && b === 168) || (a === 169 && b === 254))
      return { error: `${label} host must be a public website.` };
  }
  if (!host.includes(".")) return { error: `${label} host must be a public website.` };
  return { url: u.toString() };
}

/** Webhook URL (worker POSTs to this on start/stop). */
export function validateWebhookUrl(input) {
  return validatePublicHttpsUrl(input, "Webhook");
}

/** Webhook body: event + public-safe status only, never tokens/settings. */
export function webhookPayload(event, record, nowMs = Date.now()) {
  return {
    event: String(event || "test"),
    at: new Date(nowMs).toISOString(),
    username: String(record?.profile?.username || ""),
    active: !!record?.active,
    activity: record?.config?.mode === "custom"
      ? String(record?.config?.custom_status?.message || "Custom status").slice(0, MAX_TEXT)
      : String(record?.config?.name || "Xyz RPC").slice(0, MAX_TEXT),
    source: "xyz-rpc",
  };
}

/** AniList GraphQL Page.media -> plain list (real data only). */
export function parseAniListMedia(json) {
  const media = json?.data?.Page?.media;
  if (!Array.isArray(media)) return [];
  return media.filter((m) => m && m.id).slice(0, 8).map((m) => ({
    id: m.id,
    title: String(m.title?.english || m.title?.romaji || "").slice(0, MAX_TEXT),
    cover: /^https:\/\//.test(m.coverImage?.large || "") ? m.coverImage.large : "",
    episodes: Number(m.episodes) || 0,
    format: String(m.format || ""),
    url: /^https:\/\/anilist\.co\//.test(m.siteUrl || "") ? m.siteUrl : "",
  })).filter((m) => m.title);
}

/** GitHub public events -> latest coding activity, or null. */
export function parseGitHubActivity(events) {
  if (!Array.isArray(events)) return null;
  const interesting = { PushEvent: "Pushed code", CreateEvent: "Created", PullRequestEvent: "Pull request", IssuesEvent: "Issue", ReleaseEvent: "Released" };
  for (const e of events) {
    if (!e || !(e.type in interesting)) continue;
    const repo = String(e.repo?.name || "");
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) continue;
    return { repo, action: interesting[e.type],
      at: String(e.created_at || ""),
      url: "https://github.com/" + repo };
  }
  return null;
}

/** README badge markdown pointing at the live OG card + share page. */
export function badgeMarkdown(origin, slug) {
  const base = String(origin || "").replace(/\/$/, "");
  const s = String(slug || "");
  if (!base || !s) return "";
  return `[![My Discord status](${base}/og/${s}.svg)](${base}/u/${s})`;
}

/** Share-page themes (?theme=mint|sky|rose|amber|mono). Pure color
 * presets for the share card, embed and OG image — unknown values fall
 * back to the default lavender, so a hand-typed theme can never break
 * or inject into the page. */
export const SHARE_THEMES = {
  lavender: { accent: "#bba6ff", accentHover: "#cfbfff",
    banner: ["#44376e", "#7b5cd6", "#f888ad"], og: ["#100f20", "#241b4d", "#44376e"] },
  mint: { accent: "#63e4b1", accentHover: "#8ff0c6",
    banner: ["#0d3b2e", "#159a6c", "#63e4b1"], og: ["#071a14", "#0d3b2e", "#14532d"] },
  sky: { accent: "#7cc4ff", accentHover: "#a5d8ff",
    banner: ["#123a5e", "#2b7fd4", "#7cc4ff"], og: ["#081826", "#123a5e", "#1e4d7a"] },
  rose: { accent: "#ff9ec4", accentHover: "#ffb9d4",
    banner: ["#5e1f3a", "#d44d7d", "#ff9ec4"], og: ["#1d0a14", "#5e1f3a", "#7a2b4d"] },
  amber: { accent: "#ffc46b", accentHover: "#ffd79a",
    banner: ["#5e3d0d", "#c47f16", "#ffc46b"], og: ["#1d1305", "#5e3d0d", "#7a5410"] },
  mono: { accent: "#e5e7eb", accentHover: "#ffffff",
    banner: ["#26272e", "#4b4d57", "#9ca3af"], og: ["#0b0d12", "#1a1c24", "#26272e"] },
};
export function normalizeShareTheme(value) {
  const t = String(value || "").trim().toLowerCase();
  return Object.hasOwn(SHARE_THEMES, t) ? t : "lavender";
}
export function shareTheme(value) {
  return SHARE_THEMES[normalizeShareTheme(value)];
}

/** MCP (Model Context Protocol) stateless JSON-RPC handler for
 * POST /mcp. Read-only: one tool, get_status, returning the same safe
 * projection as the developer API. Pure function — the worker does
 * token auth + rate limiting, this only shapes the protocol reply.
 * Returns { status, body } (body null for notifications -> 202). */
export const MCP_PROTOCOL = "2025-03-26";
export function mcpHandle(body, statusView) {
  const id = body && typeof body === "object" && "id" in body ? body.id : undefined;
  const reply = (result) => ({ status: 200,
    body: { jsonrpc: "2.0", id: id ?? null, result } });
  const fail = (code, message) => ({ status: 200,
    body: { jsonrpc: "2.0", id: id ?? null, error: { code, message } } });
  if (!body || typeof body !== "object" || Array.isArray(body)
      || body.jsonrpc !== "2.0" || typeof body.method !== "string")
    return fail(-32600, "Invalid Request");
  if (id === undefined) return { status: 202, body: null }; // notification
  switch (body.method) {
    case "initialize":
      return reply({
        protocolVersion: typeof body.params?.protocolVersion === "string"
          ? body.params.protocolVersion : MCP_PROTOCOL,
        capabilities: { tools: {} },
        serverInfo: { name: "xyz-rpc", version: "2.55.3" },
      });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: [{
        name: "get_status",
        description: "Get the owner's live Discord status from Xyz RPC "
          + "(activity name/type, details, state, platform, live/quiet). Read-only.",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
      }] });
    case "tools/call": {
      if (body.params?.name !== "get_status")
        return fail(-32602, "Unknown tool: " + String(body.params?.name || ""));
      const view = statusView || {};
      return reply({
        content: [{ type: "text", text: JSON.stringify(view) }],
        structuredContent: view,
        isError: false,
      });
    }
    default:
      return fail(-32601, "Method not found: " + body.method);
  }
}

/** Open-Meteo forecast current block -> plain weather, or null. */
export function parseWeatherNow(json) {
  const c = json?.current;
  if (!c || typeof c.temperature_2m !== "number") return null;
  const label = weatherLabel(c.weather_code);
  if (!label) return null;
  return { label, temp_c: Math.round(c.temperature_2m),
    wind_kmh: typeof c.wind_speed_10m === "number" ? Math.round(c.wind_speed_10m) : null,
    is_day: c.is_day === 1 };
}

/** Steam Community public profile XML (?xml=1, no API key) -> plain
 * object. Private profiles return privacyState != 3 and no game. */
export function parseSteamProfileXml(xml) {
  const s = String(xml || "");
  if (!s.includes("<profile>")) return null;
  const tag = (name) => {
    const m = new RegExp("<" + name + ">(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</" + name + ">").exec(s);
    return m ? m[1].trim() : "";
  };
  const gameName = tag("gameName");
  const gameLink = tag("gameLink");
  return {
    name: tag("steamID").slice(0, MAX_TEXT),
    avatar: /^https:\/\//.test(tag("avatarFull")) ? tag("avatarFull") : "",
    online_state: tag("onlineState"),
    state_message: tag("stateMessage").replace(/<[^>]+>/g, "").slice(0, MAX_TEXT),
    privacy: tag("privacyState"),
    in_game: !!gameName,
    game: gameName.slice(0, MAX_TEXT),
    game_url: /^https:\/\/store\.steampowered\.com\//.test(gameLink) ? gameLink : "",
  };
}

/** BigDataCloud reverse-geocode JSON -> place fields, or null. */
export function parseReverseGeo(json) {
  if (!json || typeof json !== "object") return null;
  const city = String(json.city || json.locality || "").trim();
  if (!city) return null;
  return { city: city.slice(0, 80),
    country: String(json.countryName || "").slice(0, 80),
    timezone: "" };
}

/** Avatar frame presets for share/embed cards (?frame=...). CSS only,
 * unknown values fall back to none so a typed value can never inject. */
export const AVATAR_FRAMES = ["none", "ring", "glow", "rainbow", "gold"];
export function normalizeAvatarFrame(value) {
  const f = String(value || "").trim().toLowerCase();
  return AVATAR_FRAMES.includes(f) ? f : "none";
}
export function avatarFrameCss(frame, accent) {
  switch (normalizeAvatarFrame(frame)) {
    case "ring": return `.avatar{box-shadow:0 0 0 3px ${accent}}`;
    case "glow": return `.avatar{box-shadow:0 0 0 3px ${accent},0 0 22px ${accent}}`;
    case "gold": return `.avatar{box-shadow:0 0 0 3px #f5c542,0 0 18px #f5c54288}`;
    case "rainbow": return `.avatar{box-shadow:0 0 0 3px #f888ad,0 0 0 5px #7cc4ff,0 0 18px #bba6ff}`
      + `@media (prefers-reduced-motion:no-preference){.avatar{animation:xyzframe 3s linear infinite}}`
      + `@keyframes xyzframe{0%{box-shadow:0 0 0 3px #f888ad,0 0 0 5px #7cc4ff,0 0 18px #bba6ff}`
      + `50%{box-shadow:0 0 0 3px #63e4b1,0 0 0 5px #ffc46b,0 0 18px #63e4b1}`
      + `100%{box-shadow:0 0 0 3px #f888ad,0 0 0 5px #7cc4ff,0 0 18px #bba6ff}}`;
    default: return "";
  }
}

/** ivr.fi Twitch user JSON (public, no key) -> live stream view, or
 * null when the channel does not exist. Offline channels keep their
 * last title out of `live` fields so nothing fake shows as live. */
export function parseTwitchUser(json) {
  const u = Array.isArray(json) ? json[0] : json;
  if (!u || typeof u !== "object" || !u.login) return null;
  const s = u.stream && typeof u.stream === "object" ? u.stream : null;
  return {
    login: String(u.login).slice(0, 64),
    display_name: String(u.displayName || u.login).slice(0, MAX_TEXT),
    avatar: /^https:\/\//.test(u.logo || "") ? u.logo : "",
    followers: Number.isFinite(u.followers) ? u.followers : null,
    live: !!s,
    title: s ? String(s.title || "").slice(0, MAX_TEXT) : "",
    game: s ? String(s.game?.displayName || "").slice(0, MAX_TEXT) : "",
    viewers: s && Number.isFinite(s.viewersCount) ? s.viewersCount : null,
    started_at: s && s.createdAt ? String(s.createdAt) : "",
    url: "https://twitch.tv/" + String(u.login).toLowerCase(),
  };
}

function xmlText(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "")
    .trim();
}
function xmlTag(block, name) {
  const m = new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">").exec(block);
  return m ? xmlText(m[1]) : "";
}

/** RSS 2.0 / Atom feed XML -> feed title + newest item, or null.
 * Only https links survive (the link becomes a status button). */
export function parseRssFeed(xml) {
  const s = String(xml || "");
  if (!/<(rss|feed|rdf)[\s>]/.test(s)) return null;
  const item = /<item[\s>][\s\S]*?<\/item>/.exec(s)?.[0]
    || /<entry[\s>][\s\S]*?<\/entry>/.exec(s)?.[0] || "";
  const head = item ? s.slice(0, s.indexOf(item)) : s;
  const feedTitle = xmlTag(head, "title").slice(0, MAX_TEXT);
  if (!item) return feedTitle ? { feed_title: feedTitle, title: "", link: "", published: "" } : null;
  let link = xmlTag(item, "link");
  if (!link) link = /<link[^>]*href="([^"]+)"/.exec(item)?.[1] || "";
  return {
    feed_title: feedTitle,
    title: xmlTag(item, "title").slice(0, MAX_TEXT),
    link: /^https:\/\//.test(link) ? link.slice(0, 500) : "",
    published: (xmlTag(item, "pubDate") || xmlTag(item, "published")
      || xmlTag(item, "updated")).slice(0, 64),
  };
}

/** Lichess public user JSON -> real ratings (only modes actually
 * played), best first. Null when the user does not exist. */
export function parseLichessUser(json) {
  if (!json || typeof json !== "object" || !json.username) return null;
  const modes = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid",
    classical: "Classical", ultraBullet: "UltraBullet", chess960: "Chess960" };
  const ratings = Object.entries(modes)
    .map(([key, label]) => ({ mode: label,
      rating: json.perfs?.[key]?.rating, games: json.perfs?.[key]?.games || 0 }))
    .filter((r) => Number.isFinite(r.rating) && r.games > 0)
    .sort((a, b) => b.rating - a.rating);
  return { site: "Lichess", username: String(json.username).slice(0, 64),
    ratings, url: "https://lichess.org/@/" + encodeURIComponent(json.username) };
}

/** Chess.com public stats JSON -> real ratings, best first. */
export function parseChessComStats(json, username) {
  if (!json || typeof json !== "object" || Array.isArray(json)) return null;
  const modes = { chess_bullet: "Bullet", chess_blitz: "Blitz",
    chess_rapid: "Rapid", chess_daily: "Daily" };
  const ratings = Object.entries(modes)
    .map(([key, label]) => {
      const rec = json[key]?.record || {};
      return { mode: label, rating: json[key]?.last?.rating,
        games: (rec.win || 0) + (rec.loss || 0) + (rec.draw || 0) };
    })
    .filter((r) => Number.isFinite(r.rating) && r.games > 0)
    .sort((a, b) => b.rating - a.rating);
  if (!ratings.length) return null;
  const user = String(username || "").slice(0, 64);
  return { site: "Chess.com", username: user, ratings,
    url: "https://www.chess.com/member/" + encodeURIComponent(user) };
}

// --- iCalendar (.ics) current/next event ---------------------------------
// Handles line unfolding, DATE / DATE-TIME (UTC, floating, TZID via
// Intl), and RRULE FREQ=DAILY/WEEKLY/MONTHLY/YEARLY with INTERVAL,
// COUNT, UNTIL and weekly BYDAY — enough for Google/Outlook public
// calendar feeds. Expansion is capped; unknown rules fall back to the
// single DTSTART occurrence instead of inventing times.

function icsUnescape(s) {
  return String(s || "").replace(/\\n/gi, " ").replace(/\\,/g, ",")
    .replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
}

function zonedToUtcMs(y, mo, d, h, mi, sec, timeZone) {
  const guess = Date.UTC(y, mo - 1, d, h, mi, sec);
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hourCycle: "h23" }).formatToParts(new Date(guess));
    const p = Object.fromEntries(parts.map((x) => [x.type, +x.value]));
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return guess - (asUtc - guess);
  } catch { return guess; }
}

function parseIcsDate(value, params) {
  const v = String(value || "").trim();
  let m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (m) return { ms: Date.UTC(+m[1], +m[2] - 1, +m[3]), allDay: true };
  m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/.exec(v);
  if (!m) return null;
  const [, y, mo, d, h, mi, sec, z] = m;
  if (z) return { ms: Date.UTC(+y, +mo - 1, +d, +h, +mi, +sec), allDay: false };
  const tz = /TZID=([^;:]+)/.exec(params || "")?.[1]?.replace(/^"|"$/g, "");
  return { ms: tz ? zonedToUtcMs(+y, +mo, +d, +h, +mi, +sec, tz)
                   : Date.UTC(+y, +mo - 1, +d, +h, +mi, +sec),
           allDay: false };
}

const DAY_MS = 86400000;
function expandOccurrences(startMs, rrule, windowStart, windowEnd) {
  if (!rrule) return [startMs];
  const rule = Object.fromEntries(rrule.split(";").map((kv) => {
    const i = kv.indexOf("="); return [kv.slice(0, i).toUpperCase(), kv.slice(i + 1)];
  }));
  const freq = rule.FREQ;
  if (!["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) return [startMs];
  const interval = Math.max(1, parseInt(rule.INTERVAL, 10) || 1);
  const count = parseInt(rule.COUNT, 10) || Infinity;
  const until = rule.UNTIL ? parseIcsDate(rule.UNTIL, "")?.ms ?? Infinity : Infinity;
  const byday = freq === "WEEKLY" && rule.BYDAY
    ? rule.BYDAY.split(",").map((d) => ["SU","MO","TU","WE","TH","FR","SA"].indexOf(d.trim()))
        .filter((d) => d >= 0)
    : null;
  const out = [];
  const start = new Date(startMs);
  let produced = 0;
  for (let step = 0; step < 600 && produced < count; step++) {
    let bases = [];
    if (freq === "DAILY") bases = [startMs + step * interval * DAY_MS];
    else if (freq === "WEEKLY") {
      const weekStart = startMs - start.getUTCDay() * DAY_MS
        + step * interval * 7 * DAY_MS;
      const days = byday?.length ? byday : [start.getUTCDay()];
      bases = days.map((d) => weekStart + d * DAY_MS).sort((a, b) => a - b);
    } else if (freq === "MONTHLY") {
      bases = [Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + step * interval,
        start.getUTCDate(), start.getUTCHours(), start.getUTCMinutes(), start.getUTCSeconds())];
    } else {
      bases = [Date.UTC(start.getUTCFullYear() + step * interval, start.getUTCMonth(),
        start.getUTCDate(), start.getUTCHours(), start.getUTCMinutes(), start.getUTCSeconds())];
    }
    let pastWindow = true;
    for (const t of bases) {
      if (t < startMs || t > until) continue;
      if (produced >= count) break;
      produced++;
      if (t <= windowEnd) pastWindow = false;
      if (t >= windowStart && t <= windowEnd) out.push(t);
    }
    if (pastWindow && bases[0] > windowEnd) break;
    if (bases[0] > until) break;
  }
  return out.length ? out : [startMs];
}

/** iCalendar text -> { current, next } around nowMs (either may be
 * null). Events are { summary, location, start, end, all_day } with
 * ISO times. Cancelled events are skipped. */
export function parseIcalEvents(text, nowMs = Date.now()) {
  const raw = String(text || "").replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
  if (!raw.includes("BEGIN:VCALENDAR")) return null;
  const windowStart = nowMs - 2 * DAY_MS, windowEnd = nowMs + 31 * DAY_MS;
  const occurrences = [];
  for (const block of raw.split("BEGIN:VEVENT").slice(1)) {
    const body = block.split("END:VEVENT")[0];
    const get = (name) => {
      const m = new RegExp("^" + name + "([^:\\n]*):(.*)$", "m").exec(body);
      return m ? { params: m[1], value: m[2].trim() } : null;
    };
    if (/^STATUS:CANCELLED/m.test(body)) continue;
    const dtstart = get("DTSTART");
    if (!dtstart) continue;
    const start = parseIcsDate(dtstart.value, dtstart.params);
    if (!start) continue;
    const dtend = get("DTEND");
    const end = dtend ? parseIcsDate(dtend.value, dtend.params) : null;
    const duration = end && end.ms > start.ms ? end.ms - start.ms
      : start.allDay ? DAY_MS : 3600000;
    const summary = icsUnescape(get("SUMMARY")?.value || "").slice(0, MAX_TEXT);
    if (!summary) continue;
    const location = icsUnescape(get("LOCATION")?.value || "").slice(0, MAX_TEXT);
    for (const t of expandOccurrences(start.ms, get("RRULE")?.value,
                                       windowStart, windowEnd)) {
      occurrences.push({ summary, location, all_day: start.allDay,
        start: new Date(t).toISOString(),
        end: new Date(t + duration).toISOString(), _s: t, _e: t + duration });
    }
  }
  occurrences.sort((a, b) => a._s - b._s);
  const strip = (e) => e ? { summary: e.summary, location: e.location,
    all_day: e.all_day, start: e.start, end: e.end } : null;
  const current = occurrences.find((e) => e._s <= nowMs && nowMs < e._e) || null;
  const next = occurrences.find((e) => e._s > nowMs) || null;
  return { current: strip(current), next: strip(next) };
}

/** Codeforces public API user.info JSON -> real rating view, or null
 * when the handle does not exist. Unrated users keep rating null —
 * never invent a number. */
export function parseCodeforcesUser(json) {
  const u = json?.status === "OK" ? json.result?.[0] : null;
  if (!u || typeof u !== "object" || !u.handle) return null;
  return {
    handle: String(u.handle).slice(0, 64),
    rating: Number.isFinite(u.rating) ? u.rating : null,
    max_rating: Number.isFinite(u.maxRating) ? u.maxRating : null,
    rank: String(u.rank || "").slice(0, 64),
    max_rank: String(u.maxRank || "").slice(0, 64),
    avatar: /^https:\/\//.test(u.titlePhoto || u.avatar || "")
      ? (u.titlePhoto || u.avatar) : "",
    url: "https://codeforces.com/profile/" + encodeURIComponent(u.handle),
  };
}

/** LeetCode GraphQL matchedUser JSON -> real solved counts by
 * difficulty + global ranking, or null when the user does not exist. */
export function parseLeetCodeUser(json) {
  const u = json?.data?.matchedUser;
  if (!u || typeof u !== "object" || !u.username) return null;
  const byDiff = {};
  for (const row of u.submitStatsGlobal?.acSubmissionNum || [])
    if (Number.isFinite(row?.count)) byDiff[String(row.difficulty)] = row.count;
  if (!Number.isFinite(byDiff.All)) return null;
  return {
    username: String(u.username).slice(0, 64),
    ranking: Number.isFinite(u.profile?.ranking) && u.profile.ranking > 0
      ? u.profile.ranking : null,
    solved: { all: byDiff.All, easy: byDiff.Easy || 0,
      medium: byDiff.Medium || 0, hard: byDiff.Hard || 0 },
    url: "https://leetcode.com/u/" + encodeURIComponent(u.username) + "/",
  };
}

/** Letterboxd diary RSS -> newest real watched film (title, year,
 * member rating, watched date, poster), or null when the feed has
 * no diary entries. */
export function parseLetterboxdFeed(xml) {
  const s = String(xml || "");
  if (!/<rss[\s>]/.test(s) || !s.includes("letterboxd")) return null;
  const item = /<item[\s>][\s\S]*?<\/item>/.exec(s)?.[0] || "";
  if (!item) return null;
  const title = (xmlTag(item, "letterboxd:filmTitle")
    || xmlTag(item, "title").replace(/,\s*\d{4}\s*(-.*)?$/, ""))
    .slice(0, MAX_TEXT);
  if (!title) return null;
  const link = xmlTag(item, "link");
  const rating = parseFloat(xmlTag(item, "letterboxd:memberRating"));
  const poster = /(?:<img|&lt;img)[^>]*?src=(?:"|&quot;)([^"&]+)/
    .exec(item)?.[1] || "";
  return {
    title,
    year: /^\d{4}$/.test(xmlTag(item, "letterboxd:filmYear"))
      ? xmlTag(item, "letterboxd:filmYear") : "",
    rating: Number.isFinite(rating) && rating > 0 && rating <= 5 ? rating : null,
    watched_date: /^\d{4}-\d{2}-\d{2}$/.test(xmlTag(item, "letterboxd:watchedDate"))
      ? xmlTag(item, "letterboxd:watchedDate") : "",
    poster: /^https:\/\//.test(poster) ? poster.slice(0, 500) : "",
    url: /^https:\/\/letterboxd\.com\//.test(link) ? link.slice(0, 500) : "",
  };
}

/** Open Library search JSON -> real book results with cover art. */
export function parseOpenLibraryBooks(json) {
  const docs = Array.isArray(json?.docs) ? json.docs : [];
  return docs.slice(0, 8).map((d) => {
    const key = /^\/works\/OL\d+W$/.test(d?.key || "") ? d.key : "";
    return {
      title: String(d?.title || "").slice(0, MAX_TEXT),
      author: String(d?.author_name?.[0] || "").slice(0, 64),
      year: Number.isFinite(d?.first_publish_year) ? d.first_publish_year : null,
      cover: Number.isFinite(d?.cover_i)
        ? "https://covers.openlibrary.org/b/id/" + d.cover_i + "-M.jpg" : "",
      url: key ? "https://openlibrary.org" + key : "",
    };
  }).filter((b) => b.title);
}

/** Duolingo public profile JSON -> real streak + top course by XP,
 * or null when the username does not exist. */
export function parseDuolingoUser(json) {
  const u = Array.isArray(json?.users) ? json.users[0] : null;
  if (!u || typeof u !== "object" || !u.username) return null;
  const courses = (Array.isArray(u.courses) ? u.courses : [])
    .filter((c) => c?.title && Number.isFinite(c.xp))
    .sort((a, b) => b.xp - a.xp);
  const top = courses[0] || null;
  return {
    username: String(u.username).slice(0, 64),
    streak: Number.isFinite(u.streak) ? u.streak : 0,
    total_xp: Number.isFinite(u.totalXp) ? u.totalXp : 0,
    course: top ? String(top.title).slice(0, 64) : "",
    course_xp: top ? top.xp : 0,
    url: "https://www.duolingo.com/profile/" + encodeURIComponent(u.username),
  };
}

/** Stack Exchange API user JSON -> real reputation + badges, or null. */
export function parseStackOverflowUser(json) {
  const u = Array.isArray(json?.items) ? json.items[0] : null;
  if (!u || typeof u !== "object" || !Number.isFinite(u.reputation)) return null;
  const b = u.badge_counts || {};
  return {
    name: xmlText(String(u.display_name || "")).slice(0, 64),
    reputation: u.reputation,
    badges: { gold: b.gold || 0, silver: b.silver || 0, bronze: b.bronze || 0 },
    avatar: /^https:\/\//.test(u.profile_image || "") ? u.profile_image : "",
    url: /^https:\/\/stackoverflow\.com\/users\/\d+/.test(u.link || "")
      ? u.link.slice(0, 500) : "",
  };
}

/** npm downloads API JSON -> real last-week download count, or null. */
export function parseNpmDownloads(json) {
  if (!json || typeof json !== "object" || !Number.isFinite(json.downloads)
    || !json.package) return null;
  return {
    package: String(json.package).slice(0, 128),
    downloads: json.downloads,
    start: /^\d{4}-\d{2}-\d{2}$/.test(json.start || "") ? json.start : "",
    end: /^\d{4}-\d{2}-\d{2}$/.test(json.end || "") ? json.end : "",
    url: "https://www.npmjs.com/package/" + String(json.package)
      .split("/").map(encodeURIComponent).join("/"),
  };
}

/** Bluesky public author feed JSON -> newest own post (reposts
 * skipped), or null when the handle has no posts. */
export function parseBlueskyFeed(json) {
  const items = Array.isArray(json?.feed) ? json.feed : [];
  const item = items.find((i) => i?.post && !i.reason) || items[0];
  const p = item?.post;
  if (!p || typeof p !== "object" || !p.author?.handle) return null;
  const rkey = String(p.uri || "").split("/").pop() || "";
  return {
    handle: String(p.author.handle).slice(0, 64),
    name: String(p.author.displayName || p.author.handle).slice(0, 64),
    text: String(p.record?.text || "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT),
    likes: Number.isFinite(p.likeCount) ? p.likeCount : 0,
    avatar: /^https:\/\//.test(p.author.avatar || "") ? p.author.avatar : "",
    url: /^[A-Za-z0-9]+$/.test(rkey)
      ? "https://bsky.app/profile/" + encodeURIComponent(p.author.handle)
        + "/post/" + rkey
      : "https://bsky.app/profile/" + encodeURIComponent(p.author.handle),
  };
}

/** DEV (dev.to) public articles JSON -> newest real article, or null. */
export function parseDevToArticles(json) {
  const a = Array.isArray(json) ? json[0] : null;
  if (!a || typeof a !== "object" || !a.title) return null;
  return {
    title: String(a.title).slice(0, MAX_TEXT),
    username: String(a.user?.username || "").slice(0, 64),
    reactions: Number.isFinite(a.public_reactions_count)
      ? a.public_reactions_count : 0,
    comments: Number.isFinite(a.comments_count) ? a.comments_count : 0,
    cover: /^https:\/\//.test(a.cover_image || "") ? a.cover_image : "",
    url: /^https:\/\/dev\.to\//.test(a.url || "") ? a.url.slice(0, 500) : "",
  };
}

/** YouTube channel Atom feed -> channel name + newest real video
 * (title, thumbnail, watch link), or null when there are no videos. */
export function parseYouTubeFeed(xml) {
  const s = String(xml || "");
  if (!s.includes("youtube.com/xml/schemas")) return null;
  const entry = /<entry[\s>][\s\S]*?<\/entry>/.exec(s)?.[0] || "";
  if (!entry) return null;
  const head = s.slice(0, s.indexOf(entry));
  const videoId = xmlTag(entry, "yt:videoId");
  const title = xmlTag(entry, "title").slice(0, MAX_TEXT);
  if (!title || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) return null;
  const thumb = /<media:thumbnail[^>]*url="([^"]+)"/.exec(entry)?.[1] || "";
  return {
    channel: xmlTag(head, "title").slice(0, 64),
    title,
    video_id: videoId,
    published: xmlTag(entry, "published").slice(0, 64),
    thumbnail: /^https:\/\//.test(thumb) ? thumb.slice(0, 500)
      : "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=" + videoId,
  };
}

/** Hacker News user JSON -> real karma + submission count, or null. */
export function parseHackerNewsUser(json) {
  if (!json || typeof json !== "object" || !json.id
    || !Number.isFinite(json.karma)) return null;
  return {
    username: String(json.id).slice(0, 64),
    karma: json.karma,
    submissions: Array.isArray(json.submitted) ? json.submitted.length : 0,
    url: "https://news.ycombinator.com/user?id="
      + encodeURIComponent(json.id),
  };
}

/** PyPI Stats recent-downloads JSON -> real last-week count, or null. */
export function parsePyPiDownloads(json) {
  const d = json?.data;
  if (!d || typeof d !== "object" || !Number.isFinite(d.last_week)
    || !json.package) return null;
  return {
    package: String(json.package).slice(0, 128),
    last_week: d.last_week,
    last_month: Number.isFinite(d.last_month) ? d.last_month : 0,
    url: "https://pypi.org/project/"
      + encodeURIComponent(json.package) + "/",
  };
}

/** crates.io crate JSON -> real total + recent (90-day) downloads. */
export function parseCratesIo(json) {
  const c = json?.crate;
  if (!c || typeof c !== "object" || !c.name
    || !Number.isFinite(c.downloads)) return null;
  return {
    name: String(c.name).slice(0, 64),
    downloads: c.downloads,
    recent_downloads: Number.isFinite(c.recent_downloads)
      ? c.recent_downloads : 0,
    version: String(c.max_version || "").slice(0, 32),
    description: String(c.description || "").slice(0, MAX_TEXT),
    url: "https://crates.io/crates/" + encodeURIComponent(c.name),
  };
}

/** Docker Hub repository JSON -> real pull + star counts, or null. */
export function parseDockerHub(json) {
  if (!json || typeof json !== "object" || !json.name
    || !Number.isFinite(json.pull_count)) return null;
  const ns = String(json.namespace || "library").slice(0, 64);
  const name = String(json.name).slice(0, 64);
  return {
    namespace: ns,
    name,
    pulls: json.pull_count,
    stars: Number.isFinite(json.star_count) ? json.star_count : 0,
    description: String(json.description || "").slice(0, MAX_TEXT),
    url: ns === "library"
      ? "https://hub.docker.com/_/" + encodeURIComponent(name)
      : "https://hub.docker.com/r/" + encodeURIComponent(ns)
        + "/" + encodeURIComponent(name),
  };
}

/** Wikipedia API user JSON -> real edit count + join year, or null
 * when the account does not exist (API marks it "missing"). */
export function parseWikipediaUser(json) {
  const u = Array.isArray(json?.query?.users) ? json.query.users[0] : null;
  if (!u || typeof u !== "object" || u.missing !== undefined
    || !u.name || !Number.isFinite(u.editcount)) return null;
  const year = /^\d{4}/.exec(u.registration || "")?.[0] || "";
  return {
    username: String(u.name).slice(0, 85),
    edits: u.editcount,
    since: year,
    url: "https://en.wikipedia.org/wiki/User:"
      + encodeURIComponent(String(u.name).replace(/ /g, "_")),
  };
}

/** Strip HTML tags + basic entities from public API text fields. */
function stripHtmlText(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, " ").replace(/<\/p>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();
}

/** Mastodon account + statuses JSON -> newest real public post, or
 * null. Replies/reblogs are excluded by the worker query; private
 * (non-public) statuses are skipped here too. */
export function parseMastodonStatus(account, statuses) {
  if (!account || typeof account !== "object" || !account.acct)
    return null;
  const post = (Array.isArray(statuses) ? statuses : [])
    .find((st) => st && st.visibility === "public"
      && stripHtmlText(st.content));
  if (!post) return null;
  return {
    handle: String(account.acct).slice(0, 128),
    name: String(account.display_name || account.username || "")
      .slice(0, 64),
    text: stripHtmlText(post.content).slice(0, MAX_TEXT),
    favourites: Number.isFinite(post.favourites_count)
      ? post.favourites_count : 0,
    reblogs: Number.isFinite(post.reblogs_count)
      ? post.reblogs_count : 0,
    avatar: /^https:\/\//.test(account.avatar || "")
      ? account.avatar : "",
    url: /^https:\/\//.test(post.url || "") ? post.url.slice(0, 500)
      : (/^https:\/\//.test(account.url || "")
        ? account.url.slice(0, 500) : ""),
  };
}

/** Hugging Face user/org overview JSON -> real followers + counts.
 * The user overview has no name field, so the requested name is
 * passed in and used for the profile URL. */
export function parseHuggingFaceOverview(json, name) {
  if (!json || typeof json !== "object" || json.error || !name
    || !Number.isFinite(json.numFollowers)) return null;
  const count = (v) => Number.isFinite(v) ? v : 0;
  return {
    name: String(name).slice(0, 64),
    fullname: String(json.fullname || name).slice(0, 64),
    followers: json.numFollowers,
    models: count(json.numModels),
    datasets: count(json.numDatasets),
    spaces: count(json.numSpaces),
    url: "https://huggingface.co/" + encodeURIComponent(name),
  };
}

/** Firefox AMO add-on JSON -> real daily users + weekly downloads. */
export function parseFirefoxAddon(json) {
  if (!json || typeof json !== "object" || !json.slug
    || !Number.isFinite(json.average_daily_users)) return null;
  const names = (json.name && typeof json.name === "object")
    ? json.name : {};
  const name = names["en-US"] || Object.values(names)[0] || json.slug;
  return {
    slug: String(json.slug).slice(0, 128),
    name: String(name).slice(0, 64),
    daily_users: json.average_daily_users,
    weekly_downloads: Number.isFinite(json.weekly_downloads)
      ? json.weekly_downloads : 0,
    rating: Number.isFinite(json.ratings?.average)
      ? Math.round(json.ratings.average * 10) / 10 : 0,
    url: "https://addons.mozilla.org/firefox/addon/"
      + encodeURIComponent(json.slug) + "/",
  };
}

/** WordPress.org plugin JSON -> real active installs + rating
 * (rating is 0-100 on the API; kept as a percent, not faked stars). */
export function parseWordPressPlugin(json) {
  if (!json || typeof json !== "object" || !json.slug
    || !Number.isFinite(json.active_installs)) return null;
  return {
    slug: String(json.slug).slice(0, 128),
    name: stripHtmlText(json.name || json.slug).slice(0, 64),
    active_installs: json.active_installs,
    rating: Number.isFinite(json.rating) ? json.rating : 0,
    version: String(json.version || "").slice(0, 32),
    url: "https://wordpress.org/plugins/"
      + encodeURIComponent(json.slug) + "/",
  };
}

/** RubyGems gem JSON -> real total + current-version downloads. */
export function parseRubyGems(json) {
  if (!json || typeof json !== "object" || !json.name
    || !Number.isFinite(json.downloads)) return null;
  return {
    name: String(json.name).slice(0, 128),
    downloads: json.downloads,
    version_downloads: Number.isFinite(json.version_downloads)
      ? json.version_downloads : 0,
    version: String(json.version || "").slice(0, 32),
    url: "https://rubygems.org/gems/" + encodeURIComponent(json.name),
  };
}

/** GitLab project JSON -> real star + fork counts. */
export function parseGitLabProject(json) {
  if (!json || typeof json !== "object" || !json.name
    || !Number.isFinite(json.star_count)) return null;
  const path = String(json.path_with_namespace || "").slice(0, 256);
  return {
    name: String(json.name).slice(0, 128),
    path,
    stars: json.star_count,
    forks: Number.isFinite(json.forks_count) ? json.forks_count : 0,
    url: /^https:\/\//.test(json.web_url || "")
      ? String(json.web_url).slice(0, 500)
      : "https://gitlab.com/" + path.split("/")
        .map(encodeURIComponent).join("/"),
  };
}

/** Packagist package JSON -> real total/monthly/daily downloads. */
export function parsePackagist(json) {
  const p = (json && typeof json === "object") ? json.package : null;
  if (!p || typeof p !== "object" || !p.name
    || !Number.isFinite(p.downloads?.total)) return null;
  const count = (v) => Number.isFinite(v) ? v : 0;
  return {
    name: String(p.name).slice(0, 128),
    downloads: p.downloads.total,
    monthly: count(p.downloads.monthly),
    daily: count(p.downloads.daily),
    stars: count(p.github_stars),
    url: "https://packagist.org/packages/" + String(p.name).split("/")
      .map(encodeURIComponent).join("/"),
  };
}

/** NuGet search JSON -> real total downloads. Search can return
 * near matches, so the returned id must match the requested id
 * (case-insensitive) or this is null. */
export function parseNuGet(json, requestedId) {
  const hit = (json && typeof json === "object"
    && Array.isArray(json.data)) ? json.data[0] : null;
  if (!hit || typeof hit !== "object" || !hit.id
    || !Number.isFinite(hit.totalDownloads)) return null;
  if (requestedId && String(hit.id).toLowerCase()
    !== String(requestedId).toLowerCase()) return null;
  return {
    name: String(hit.id).slice(0, 128),
    downloads: hit.totalDownloads,
    version: String(hit.version || "").slice(0, 32),
    url: "https://www.nuget.org/packages/"
      + encodeURIComponent(hit.id),
  };
}

/** Homebrew formula JSON -> real installs in the last 30 days.
 * Only the exact formula name counts; "--HEAD" and other install
 * variants in the same table are ignored. No analytics -> null. */
export function parseHomebrew(json) {
  const table = json?.analytics?.install?.["30d"];
  if (!json || typeof json !== "object" || !json.name
    || !table || typeof table !== "object") return null;
  const name = String(json.name).slice(0, 128);
  return {
    name,
    desc: String(json.desc || "").slice(0, 128),
    installs30d: Number.isFinite(table[json.name])
      ? table[json.name] : 0,
    url: "https://formulae.brew.sh/formula/"
      + encodeURIComponent(name),
  };
}

/** Codeberg user JSON -> real follower + following counts. */
export function parseCodebergUser(json) {
  if (!json || typeof json !== "object" || !json.login
    || !Number.isFinite(json.followers_count)) return null;
  return {
    login: String(json.login).slice(0, 64),
    name: String(json.full_name || json.login).slice(0, 64),
    followers: json.followers_count,
    following: Number.isFinite(json.following_count)
      ? json.following_count : 0,
    url: /^https:\/\//.test(json.html_url || "")
      ? String(json.html_url).slice(0, 500)
      : "https://codeberg.org/" + encodeURIComponent(json.login),
  };
}

/** Discord invite JSON -> real approximate member + online counts.
 * Counts only exist when the lookup asks with_counts=true; without
 * them this is null, never a guessed number. */
export function parseDiscordInvite(json) {
  const g = (json && typeof json === "object") ? json.guild : null;
  if (!g || typeof g !== "object" || !g.name || !json.code
    || !Number.isFinite(json.approximate_member_count)) return null;
  return {
    name: String(g.name).slice(0, 128),
    code: String(json.code).slice(0, 64),
    members: json.approximate_member_count,
    online: Number.isFinite(json.approximate_presence_count)
      ? json.approximate_presence_count : 0,
    url: "https://discord.gg/" + encodeURIComponent(json.code),
  };
}

/** Open VSX extension JSON -> real download count + rating. */
export function parseOpenVsx(json) {
  if (!json || typeof json !== "object" || !json.namespace
    || !json.name || !Number.isFinite(json.downloadCount)) return null;
  return {
    name: String(json.displayName || json.name).slice(0, 128),
    downloads: json.downloadCount,
    version: String(json.version || "").slice(0, 32),
    rating: Number.isFinite(json.averageRating)
      ? Math.round(json.averageRating * 10) / 10 : 0,
    url: "https://open-vsx.org/extension/"
      + encodeURIComponent(json.namespace) + "/"
      + encodeURIComponent(json.name),
  };
}

/** Flathub stats + appstream JSON -> real total installs. The
 * appstream name is optional; installs must be a real number. */
export function parseFlathub(stats, appstream, appId) {
  if (!stats || typeof stats !== "object"
    || !Number.isFinite(stats.installs_total) || !appId) return null;
  const name = (appstream && typeof appstream === "object"
    && appstream.name) ? String(appstream.name).slice(0, 128)
    : String(appId).slice(0, 128);
  const perDay = (stats.installs_per_day
    && typeof stats.installs_per_day === "object")
    ? Object.entries(stats.installs_per_day)
      .filter(([, v]) => Number.isFinite(v))
      .sort((a, b) => a[0] < b[0] ? -1 : 1) : [];
  return {
    name,
    installs: stats.installs_total,
    installs_last_day: perDay.length ? perDay[perDay.length - 1][1] : 0,
    url: "https://flathub.org/apps/" + encodeURIComponent(appId),
  };
}

/** JetBrains Marketplace plugin JSON -> real download count. */
export function parseJetBrainsPlugin(json) {
  if (!json || typeof json !== "object" || !json.name
    || !Number.isFinite(json.downloads)) return null;
  const link = typeof json.link === "string"
    && /^\/plugin\//.test(json.link) ? json.link.slice(0, 256) : null;
  return {
    name: String(json.name).slice(0, 128),
    downloads: json.downloads,
    url: link ? "https://plugins.jetbrains.com" + link
      : "https://plugins.jetbrains.com/plugin/"
        + encodeURIComponent(json.id ?? ""),
  };
}

/** AtCoder rating-history JSON -> current + max real rating.
 * Only rated contests count; no rated contest -> null. */
export function parseAtCoderHistory(json, user) {
  if (!Array.isArray(json) || !user) return null;
  const rated = json.filter((c) => c && typeof c === "object"
    && c.IsRated && Number.isFinite(c.NewRating));
  if (!rated.length) return null;
  return {
    user: String(user).slice(0, 64),
    rating: rated[rated.length - 1].NewRating,
    max_rating: Math.max(...rated.map((c) => c.NewRating)),
    contests: rated.length,
    url: "https://atcoder.jp/users/" + encodeURIComponent(user),
  };
}

/** Modrinth project JSON -> real downloads + followers. */
export function parseModrinthProject(json) {
  if (!json || typeof json !== "object" || !json.title || !json.slug
    || !Number.isFinite(json.downloads)) return null;
  const type = /^[a-z]+$/.test(json.project_type || "")
    ? json.project_type : "mod";
  const icon = typeof json.icon_url === "string"
    && /^https:\/\//.test(json.icon_url)
    ? json.icon_url.slice(0, 512) : null;
  return {
    title: String(json.title).slice(0, 128),
    slug: String(json.slug).slice(0, 128),
    downloads: json.downloads,
    followers: Number.isFinite(json.followers) ? json.followers : 0,
    icon,
    url: "https://modrinth.com/" + type + "/"
      + encodeURIComponent(json.slug),
  };
}

/** mcsrvstat.us JSON -> real online state + player count.
 * Offline server is honest data (online:false), not an error. */
export function parseMinecraftServer(json, address) {
  if (!json || typeof json !== "object"
    || typeof json.online !== "boolean" || !address) return null;
  const players = json.players && typeof json.players === "object"
    ? json.players : {};
  const motd = json.motd && Array.isArray(json.motd.clean)
    ? String(json.motd.clean[0] || "").trim().slice(0, 128) : "";
  return {
    address: String(address).slice(0, 128),
    online: json.online,
    players: Number.isFinite(players.online) ? players.online : 0,
    max: Number.isFinite(players.max) ? players.max : 0,
    version: typeof json.version === "string"
      ? json.version.slice(0, 64) : "",
    motd,
  };
}

/** AUR RPC info JSON -> real votes + popularity. */
export function parseAurPackage(json) {
  const r = json && Array.isArray(json.results) ? json.results[0] : null;
  if (!r || !r.Name || !Number.isFinite(r.NumVotes)) return null;
  return {
    name: String(r.Name).slice(0, 128),
    votes: r.NumVotes,
    popularity: Number.isFinite(r.Popularity)
      ? Math.round(r.Popularity * 100) / 100 : 0,
    version: typeof r.Version === "string"
      ? r.Version.slice(0, 64) : "",
    maintainer: typeof r.Maintainer === "string"
      ? r.Maintainer.slice(0, 64) : "",
    url: "https://aur.archlinux.org/packages/"
      + encodeURIComponent(r.Name),
  };
}

/** Kick channel JSON -> real follower count + live state. */
export function parseKickChannel(json) {
  if (!json || typeof json !== "object" || !json.slug) return null;
  const followers = Number(json.followers_count);
  if (!Number.isFinite(followers)) return null;
  const live = json.livestream && typeof json.livestream === "object"
    ? json.livestream : null;
  return {
    slug: String(json.slug).slice(0, 64),
    username: json.user && typeof json.user.username === "string"
      ? json.user.username.slice(0, 64) : String(json.slug).slice(0, 64),
    followers,
    live: !!live,
    title: live && typeof live.session_title === "string"
      ? live.session_title.slice(0, 128) : "",
    viewers: live && Number.isFinite(live.viewer_count)
      ? live.viewer_count : 0,
    url: "https://kick.com/" + encodeURIComponent(json.slug),
  };
}

/** Mixcloud user JSON -> real followers + show count. */
export function parseMixcloudUser(json) {
  if (!json || typeof json !== "object" || !json.username
    || !Number.isFinite(json.follower_count)) return null;
  return {
    name: typeof json.name === "string"
      ? json.name.slice(0, 128) : String(json.username).slice(0, 64),
    username: String(json.username).slice(0, 64),
    followers: json.follower_count,
    shows: Number.isFinite(json.cloudcast_count)
      ? json.cloudcast_count : 0,
    url: "https://www.mixcloud.com/"
      + encodeURIComponent(json.username) + "/",
  };
}

/** Dailymotion user JSON -> real followers/videos/views. */
export function parseDailymotionUser(json) {
  if (!json || typeof json !== "object" || !json.username
    || !Number.isFinite(json.followers_total)) return null;
  const avatar = typeof json.avatar_240_url === "string"
    && /^https:\/\//.test(json.avatar_240_url)
    ? json.avatar_240_url.slice(0, 512) : null;
  return {
    username: String(json.username).slice(0, 64),
    name: typeof json.screenname === "string" && json.screenname
      ? json.screenname.slice(0, 128)
      : String(json.username).slice(0, 64),
    followers: json.followers_total,
    videos: Number.isFinite(json.videos_total) ? json.videos_total : 0,
    views: Number.isFinite(json.views_total) ? json.views_total : 0,
    avatar,
    url: "https://www.dailymotion.com/"
      + encodeURIComponent(json.username),
  };
}

/** Hex.pm package JSON -> real download counts + latest version. */
export function parseHexPackage(json) {
  const d = json && typeof json === "object" ? json.downloads : null;
  if (!json || typeof json !== "object" || !json.name || !d
    || !Number.isFinite(d.all)) return null;
  const rel = Array.isArray(json.releases) ? json.releases[0] : null;
  return {
    name: String(json.name).slice(0, 128),
    downloads: d.all,
    week: Number.isFinite(d.week) ? d.week : 0,
    version: rel && typeof rel.version === "string"
      ? rel.version.slice(0, 64) : "",
    url: "https://hex.pm/packages/" + encodeURIComponent(json.name),
  };
}

/** pub.dev score JSON -> real likes + 30-day downloads. */
export function parsePubDevScore(json, name) {
  if (!json || typeof json !== "object" || !name
    || !Number.isFinite(json.likeCount)) return null;
  return {
    name: String(name).slice(0, 128),
    likes: json.likeCount,
    downloads30: Number.isFinite(json.downloadCount30Days)
      ? json.downloadCount30Days : 0,
    points: Number.isFinite(json.grantedPoints)
      ? json.grantedPoints : 0,
    maxPoints: Number.isFinite(json.maxPoints) ? json.maxPoints : 0,
    url: "https://pub.dev/packages/" + encodeURIComponent(name),
  };
}

/** Terraform Registry module JSON -> real download count. */
export function parseTerraformModule(json) {
  if (!json || typeof json !== "object" || !json.namespace
    || !json.name || !json.provider
    || !Number.isFinite(json.downloads)) return null;
  return {
    namespace: String(json.namespace).slice(0, 128),
    name: String(json.name).slice(0, 128),
    provider: String(json.provider).slice(0, 64),
    downloads: json.downloads,
    version: typeof json.version === "string"
      ? json.version.slice(0, 64) : "",
    verified: json.verified === true,
    url: "https://registry.terraform.io/modules/"
      + encodeURIComponent(json.namespace) + "/"
      + encodeURIComponent(json.name) + "/"
      + encodeURIComponent(json.provider),
  };
}

/** Hangar project JSON -> real downloads/stars/views. */
export function parseHangarProject(json) {
  const st = json && typeof json === "object" ? json.stats : null;
  const ns = json && typeof json === "object" ? json.namespace : null;
  if (!json || typeof json !== "object" || !json.name || !st
    || !Number.isFinite(st.downloads) || !ns || !ns.owner || !ns.slug)
    return null;
  return {
    name: String(json.name).slice(0, 128),
    downloads: st.downloads,
    stars: Number.isFinite(st.stars) ? st.stars : 0,
    views: Number.isFinite(st.views) ? st.views : 0,
    url: "https://hangar.papermc.io/"
      + encodeURIComponent(ns.owner) + "/"
      + encodeURIComponent(ns.slug),
  };
}

/** Spiget resource JSON -> real SpigotMC downloads/likes/rating. */
export function parseSpigotResource(json, id) {
  if (!json || typeof json !== "object" || !json.name
    || !Number.isFinite(json.downloads)) return null;
  const rating = json.rating && typeof json.rating === "object"
    ? json.rating : {};
  return {
    name: String(json.name).slice(0, 128),
    downloads: json.downloads,
    likes: Number.isFinite(json.likes) ? json.likes : 0,
    rating: Number.isFinite(rating.average) ? rating.average : 0,
    ratingCount: Number.isFinite(rating.count) ? rating.count : 0,
    url: "https://www.spigotmc.org/resources/"
      + encodeURIComponent(String(id)) + "/",
  };
}

/** Audius user JSON -> real followers/tracks. */
export function parseAudiusUser(json) {
  const d = json && typeof json === "object" ? json.data : null;
  if (!d || typeof d !== "object" || !d.handle
    || !Number.isFinite(d.follower_count)) return null;
  const pic = d.profile_picture && typeof d.profile_picture === "object"
    ? d.profile_picture["150x150"] : null;
  return {
    handle: String(d.handle).slice(0, 64),
    name: typeof d.name === "string" && d.name
      ? d.name.slice(0, 128) : String(d.handle).slice(0, 64),
    followers: d.follower_count,
    tracks: Number.isFinite(d.track_count) ? d.track_count : 0,
    verified: d.is_verified === true,
    avatar: typeof pic === "string" && /^https:\/\//.test(pic)
      ? pic.slice(0, 512) : null,
    url: "https://audius.co/" + encodeURIComponent(d.handle),
  };
}

/** iNaturalist user JSON -> real observations/species/identifications. */
export function parseINaturalistUser(json) {
  const u = json && Array.isArray(json.results) ? json.results[0] : null;
  if (!u || typeof u !== "object" || !u.login
    || !Number.isFinite(u.observations_count)) return null;
  return {
    login: String(u.login).slice(0, 64),
    name: typeof u.name === "string" && u.name
      ? u.name.slice(0, 128) : String(u.login).slice(0, 64),
    observations: u.observations_count,
    species: Number.isFinite(u.species_count) ? u.species_count : 0,
    identifications: Number.isFinite(u.identifications_count)
      ? u.identifications_count : 0,
    avatar: typeof u.icon === "string" && /^https:\/\//.test(u.icon)
      ? u.icon.slice(0, 512) : null,
    url: "https://www.inaturalist.org/people/"
      + encodeURIComponent(u.login),
  };
}

/** Open Collective JSON -> real balance (cents) + backers. */
export function parseOpenCollective(json) {
  if (!json || typeof json !== "object" || !json.slug
    || !Number.isFinite(json.balance)
    || !Number.isFinite(json.backersCount)) return null;
  return {
    slug: String(json.slug).slice(0, 128),
    currency: typeof json.currency === "string"
      ? json.currency.slice(0, 8) : "USD",
    balance: json.balance,
    backers: json.backersCount,
    yearlyIncome: Number.isFinite(json.yearlyIncome)
      ? json.yearlyIncome : 0,
    url: "https://opencollective.com/"
      + encodeURIComponent(json.slug),
  };
}

/** Puppet Forge module JSON -> real downloads/followers. */
export function parsePuppetModule(json) {
  if (!json || typeof json !== "object" || !json.slug
    || !Number.isFinite(json.downloads)) return null;
  const rel = json.current_release
    && typeof json.current_release === "object"
    ? json.current_release : null;
  return {
    slug: String(json.slug).slice(0, 128),
    name: typeof json.name === "string" && json.name
      ? json.name.slice(0, 128) : String(json.slug).slice(0, 128),
    downloads: json.downloads,
    followers: Number.isFinite(json.followers_count)
      ? json.followers_count : 0,
    version: rel && typeof rel.version === "string"
      ? rel.version.slice(0, 64) : "",
    url: "https://forge.puppet.com/modules/"
      + String(json.slug).split("-").map(encodeURIComponent).join("/"),
  };
}

/** GitHub user JSON -> real followers/repos. */
export function parseGitHubUser(json) {
  if (!json || typeof json !== "object" || !json.login
    || !Number.isFinite(json.followers)) return null;
  return {
    login: String(json.login).slice(0, 64),
    name: typeof json.name === "string" && json.name
      ? json.name.slice(0, 128) : String(json.login).slice(0, 64),
    followers: json.followers,
    following: Number.isFinite(json.following) ? json.following : 0,
    repos: Number.isFinite(json.public_repos) ? json.public_repos : 0,
    avatar: typeof json.avatar_url === "string"
      && /^https:\/\//.test(json.avatar_url)
      ? json.avatar_url.slice(0, 512) : null,
    url: "https://github.com/" + encodeURIComponent(json.login),
  };
}

/** TETR.IO user JSON -> real XP/games. */
export function parseTetrioUser(json) {
  const d = json && typeof json === "object" ? json.data : null;
  if (!d || typeof d !== "object" || !d.username
    || !Number.isFinite(d.xp)) return null;
  return {
    username: String(d.username).slice(0, 64),
    xp: Math.floor(d.xp),
    gamesPlayed: Number.isFinite(d.gamesplayed) ? d.gamesplayed : 0,
    gamesWon: Number.isFinite(d.gameswon) ? d.gameswon : 0,
    avatar: Number.isFinite(d.avatar_revision) && d._id
      ? "https://tetr.io/user-content/avatars/"
        + encodeURIComponent(String(d._id)) + ".jpg?rv="
        + d.avatar_revision
      : null,
    url: "https://ch.tetr.io/u/" + encodeURIComponent(d.username),
  };
}

/** JSR package JSON -> real score/dependents. */
export function parseJsrPackage(json) {
  if (!json || typeof json !== "object" || !json.scope || !json.name
    || !Number.isFinite(json.dependentCount)) return null;
  return {
    scope: String(json.scope).slice(0, 64),
    name: String(json.name).slice(0, 128),
    score: Number.isFinite(json.score) ? json.score : 0,
    dependents: json.dependentCount,
    versions: Number.isFinite(json.versionCount) ? json.versionCount : 0,
    latestVersion: typeof json.latestVersion === "string"
      ? json.latestVersion.slice(0, 64) : "",
    url: "https://jsr.io/@" + encodeURIComponent(json.scope)
      + "/" + encodeURIComponent(json.name),
  };
}

/** WordPress.org theme JSON -> real active installs/downloads. */
export function parseWordPressTheme(json) {
  if (!json || typeof json !== "object" || !json.slug
    || !Number.isFinite(json.active_installs)) return null;
  return {
    slug: String(json.slug).slice(0, 128),
    name: typeof json.name === "string" && json.name
      ? json.name.slice(0, 128) : String(json.slug).slice(0, 128),
    activeInstalls: json.active_installs,
    downloaded: Number.isFinite(json.downloaded) ? json.downloaded : 0,
    rating: Number.isFinite(json.rating) ? json.rating : 0,
    version: typeof json.version === "string"
      ? json.version.slice(0, 64) : "",
    screenshot: typeof json.screenshot_url === "string"
      && /^https:\/\//.test(json.screenshot_url)
      ? json.screenshot_url.slice(0, 512) : null,
    url: "https://wordpress.org/themes/"
      + encodeURIComponent(json.slug) + "/",
  };
}

/** OGS player search JSON -> real Go rating. */
export function parseOgsPlayer(json) {
  const p = json && Array.isArray(json.results) ? json.results[0] : null;
  const overall = p && p.ratings && typeof p.ratings === "object"
    ? p.ratings.overall : null;
  if (!p || !p.username || !overall
    || !Number.isFinite(overall.rating)) return null;
  return {
    username: String(p.username).slice(0, 64),
    rating: Math.round(overall.rating),
    deviation: Number.isFinite(overall.deviation)
      ? Math.round(overall.deviation) : 0,
    avatar: typeof p.icon === "string" && /^https:\/\//.test(p.icon)
      ? p.icon.slice(0, 512) : null,
    url: "https://online-go.com/player/"
      + encodeURIComponent(String(p.id || "")) + "/"
      + encodeURIComponent(p.username),
  };
}
