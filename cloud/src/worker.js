// Xyz RPC — Cloud mode (Cloudflare Worker, free tier).
// Official Discord OAuth2 only. No user tokens, no selfbot, ever.
//
// Flow: Login with Discord (OAuth2) -> edit activity in dashboard -> Start.
// A cron trigger (every two minutes) re-posts the headless session so the status
// stays alive 24/7 while your PC is off. Stop deletes the headless session.
//
// Secrets (wrangler secret put): DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET,
// SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET (optional, Spotify live status),
// SESSION_SECRET. Optional var: DISCORD_SCOPES (default below).
// KV binding: RPC_KV.

import { normalizeConfig, validateConfig, activityIdentityKey, pickRotatorEntry, buildActivities, recordSnapshot, recordChanged, isPermanentAuthError, searchGames, mergeGameResults, activityEchoError, mergeHeartbeatRecord, isNewerConfig, gameInfoFromSteam, gameInfoFromDiscord, gameRichExtras, weatherLabel, parseRetryAfter, isQuietTime, nextQuietTransition, autostopDeadline, dueScheduleEntry, nextScheduleEntry, validateProfileName, normalizeProfiles, MAX_PROFILES, renameProfile, duplicateProfile, deleteProfile, makeBackup, parseBackup, publicShareView, shareSlug, isApiTokenFormat, devStatusView, parseSpotifyNowPlaying, spotifyActivity, parsePlaylistUrl, parseYouTubePlaylist, parseYouTubeVideo, parseSpotifyEmbed, normalizePlaylist, playlistNowPlaying, playlistActivity, normalizeStatusHistory, pushStatusHistory, validateCustomSlug, validateWebhookUrl, webhookPayload, parseAniListMedia, parseGitHubActivity, normalizeShareTheme, mcpHandle, parseWeatherNow, parseSteamProfileXml, parseReverseGeo, normalizeAvatarFrame, validatePublicHttpsUrl, parseTwitchUser, parseRssFeed, parseLichessUser, parseChessComStats, parseIcalEvents, parseCodeforcesUser, parseLeetCodeUser, parseLetterboxdFeed, parseOpenLibraryBooks, parseDuolingoUser, parseStackOverflowUser, parseNpmDownloads, parseBlueskyFeed, parseDevToArticles, parseYouTubeFeed, parseHackerNewsUser, parsePyPiDownloads, parseCratesIo, parseDockerHub, parseWikipediaUser, parseMastodonStatus, parseHuggingFaceOverview, parseFirefoxAddon, parseWordPressPlugin, parseRubyGems, parseGitLabProject, parsePackagist, parseNuGet, parseHomebrew, parseCodebergUser, parseDiscordInvite, parseOpenVsx, parseFlathub, parseJetBrainsPlugin, parseAtCoderHistory, parseModrinthProject, parseMinecraftServer, parseAurPackage, parseKickChannel, parseMixcloudUser, parseDailymotionUser, parseHexPackage, parsePubDevScore, parseTerraformModule, parseHangarProject, parseSpigotResource, parseAudiusUser, parseINaturalistUser, parseOpenCollective, parsePuppetModule, parseGitHubUser, parseTetrioUser, parseJsrPackage, parseWordPressTheme, parseOgsPlayer } from "./lib.js";
import { DASHBOARD_HTML } from "./dashboard.js";
import { sharePage, shareNotFoundPage, embedPage, embedNotFoundPage, ogImageResponse, privacyPage, termsPage, aboutPage, xtranslatePage, robotsTxt, sitemapXml } from "./pages.js";
import { LOGO_SVG } from "./art.js";
import { logoGifBytes } from "./art-gif.js";
import { base64, copilot, limitedBytes } from "./copilot.js";
export { CopilotQuota } from "./quota.js";

const DISCORD_API = "https://discord.com/api/v10";
// activities.write is no longer available to new apps (Discord docs, 2026).
// The Social SDK umbrella scope is the current route to headless sessions;
// it also grants relationships/gateway scopes this app never uses.
const DEFAULT_SCOPES = "openid sdk.social_layer_presence";

// ---------- crypto helpers ----------
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64url = (buf) => base64(new Uint8Array(buf)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const unb64url = (s) => Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));

async function aesKey(secret) {
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encryptJSON(secret, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(secret), enc.encode(JSON.stringify(obj)));
  return b64url(iv) + "." + b64url(ct);
}
async function decryptJSON(secret, stored) {
  const [iv, ct] = stored.split(".");
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64url(iv) }, await aesKey(secret), unb64url(ct));
  return JSON.parse(dec.decode(pt));
}
async function sign(secret, value) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
}

// ---------- storage ----------
async function loadUser(env, id) {
  const raw = await env.RPC_KV.get("user:" + id);
  return raw ? decryptJSON(env.SESSION_SECRET, raw) : null;
}
// Separate membership keys prevent simultaneous starts from replacing
// each other's IDs. An inactive record is always skipped by the heartbeat.
async function saveUser(env, id, record, prevActive) {
  const kv = env.RPC_KV;
  const changed = prevActive !== !!record.active;
  record.last_saved_at = Date.now();
  const encrypted = await encryptJSON(env.SESSION_SECRET, record);
  if (changed && record.active) await kv.put("active:" + id, "1");
  try {
    await kv.put("user:" + id, encrypted);
  } catch (e) {
    // One retry for a transient KV hiccup; a daily-limit rejection
    // still surfaces and the fetch catch-all turns it into a clear 503.
    await new Promise((r) => setTimeout(r, 600));
    await kv.put("user:" + id, encrypted);
  }
  if (changed && !record.active) await kv.delete("active:" + id);
}

async function activeUserIds(kv) {
  // Existing deployments may still have active users in the old index.
  // Keep it read-only so a rollout doesn't interrupt their sessions.
  const ids = new Set(JSON.parse(await kv.get("active") || "[]"));
  let cursor;
  do {
    const page = await kv.list({ prefix: "active:", cursor });
    for (const key of page.keys) ids.add(key.name.slice("active:".length));
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return ids;
}

// ---------- discord api ----------
async function discordToken(env, params) {
  const res = await fetch(DISCORD_API + "/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET, ...params }),
  });
  if (!res.ok) {
    let detail = "";
    try { const j = await res.json(); detail = j.error || ""; } catch {}
    const err = new Error("Discord token request failed (" + res.status + (detail ? " " + detail : "") + ")");
    err.status = res.status;
    err.code = detail; // e.g. "invalid_grant" = refresh token dead, see lib.js
    throw err;
  }
  return res.json();
}
async function ensureFreshToken(env, id, record) {
  if (Date.now() < record.tokens.expires_at - 60_000) return record;
  const t = await discordToken(env, { grant_type: "refresh_token", refresh_token: record.tokens.refresh_token });
  record.tokens = {
    access_token: t.access_token,
    refresh_token: t.refresh_token || record.tokens.refresh_token, // rotation
    expires_at: Date.now() + t.expires_in * 1000,
  };
  return record; // caller persists; token change shows up in recordSnapshot
}
// Live weather for {weather}/{temp} placeholders, Open-Meteo (free, no
// key). Cached 30 min per place in isolate memory; any failure returns
// empty strings so placeholders blank out instead of showing fake data.
const weatherCache = new Map();
async function placeholderCtx(config) {
  const p = config.place || {};
  const ctx = { timezone: p.timezone || "", city: p.city || "", country: p.country || "",
                weather: "", temp: "" };
  const text = [config.details, config.state, config.custom_status?.message,
                ...(config.rotator?.entries || []).flatMap((e) => [e.details, e.state])]
    .join(" ");
  if (!/\{(weather|temp)\}/.test(text)) return ctx;
  if (p.latitude === null || p.latitude === undefined
      || p.longitude === null || p.longitude === undefined) return ctx;
  const key = p.latitude + "," + p.longitude;
  const hit = weatherCache.get(key);
  if (hit && Date.now() - hit.at < 30 * 60_000) return { ...ctx, ...hit.data };
  try {
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + p.latitude
      + "&longitude=" + p.longitude + "&current=temperature_2m,weather_code");
    if (!r.ok) return ctx;
    const j = await r.json();
    const data = {
      weather: weatherLabel(j.current?.weather_code),
      temp: Number.isFinite(j.current?.temperature_2m)
        ? Math.round(j.current.temperature_2m) + "°C" : "",
    };
    weatherCache.set(key, { at: Date.now(), data });
    return { ...ctx, ...data };
  } catch { return ctx; }
}

// Multi status ("both" mode): the RPC activity and the type-4 custom
// status each get their own headless session, because one session
// carries exactly one activity. Tokens/echoes are stored per kind;
// the RPC kind keeps the original field names so old records work.
const SESSION_KEYS = {
  rpc: ["session_token", "last_echo"],
  custom: ["session_token_custom", "last_echo_custom"],
};
const hasSession = (record) =>
  !!(record.session_token || record.session_token_custom);
const echoedOf = (record) => record.last_echo || record.last_echo_custom || null;

async function postOneSession(env, record, kind, activity) {
  const [tokenKey, echoKey] = SESSION_KEYS[kind];
  const body = { activities: [activity] };
  if (record[tokenKey]) body.token = record[tokenKey];
  const doPost = () => fetch(DISCORD_API + "/users/@me/headless-sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + record.tokens.access_token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  let res;
  try { res = await doPost(); }
  catch { // network blip: one retry before giving up
    await new Promise((r) => setTimeout(r, 800));
    res = await doPost();
  }
  // Discord 5xx is transient (X saw a bare "500" in the dashboard):
  // retry once after a short wait instead of surfacing it.
  if (res.status >= 500) {
    await res.text().catch(() => "");
    await new Promise((r) => setTimeout(r, 1200));
    res = await doPost();
  }
  if (res.status === 429) {
    const text = await res.text();
    const retrySec = parseRetryAfter(text, res.headers.get("Retry-After"));
    if (retrySec && retrySec <= 8) {
      await new Promise((r) => setTimeout(r, Math.ceil(retrySec * 1000) + 250));
      res = await doPost();
    } else {
      const waitSec = retrySec ? Math.ceil(retrySec) : 6;
      const err = new Error(`Discord rate limit — please wait ${waitSec}s and try again.`);
      err.status = 429;
      err.retryAfter = retrySec || waitSec;
      throw err;
    }
  }
  if (!res.ok) {
    const text = await res.text();
    if (res.status === 429) {
      const retrySec = parseRetryAfter(text, res.headers.get("Retry-After")) || 6;
      const err = new Error(`Discord rate limit — please wait ${Math.ceil(retrySec)}s and try again.`);
      err.status = 429;
      err.retryAfter = retrySec;
      throw err;
    }
    const err = new Error("headless session failed (" + res.status + "): " + text.slice(0, 200));
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  if (data.token) record[tokenKey] = data.token;
  record[echoKey] = data?.activities?.[0] || null;
  // Verify the echo: a reused session token can leave the OLD name/details
  // on the profile even though Discord answered 200.
  const echoError = activityEchoError(activity, data);
  if (echoError)
    throw new Error(kind === "custom" ? "Custom status: " + echoError : echoError);
}


// ---------- Spotify live status (optional) ----------
// Needs SPOTIFY_CLIENT_ID/SECRET secrets + redirect URI
// <origin>/auth/spotify/callback registered in the Spotify app.
// Tokens live on the encrypted user record, never sent to the browser.
const spotifyConfigured = (env) => !!(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET);
async function spotifyToken(env, params) {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded",
      Authorization: "Basic " + btoa(env.SPOTIFY_CLIENT_ID + ":" + env.SPOTIFY_CLIENT_SECRET) },
    body: new URLSearchParams(params),
  });
  if (!res.ok) { const e = new Error("Spotify token request failed (" + res.status + ")"); e.status = res.status; throw e; }
  return res.json();
}
async function spotifyNowPlaying(env, record) {
  const sp = record.spotify;
  if (!sp?.access_token || !spotifyConfigured(env)) return null;
  if (Date.now() >= sp.expires_at - 60_000) {
    if (!sp.refresh_token) return null;
    const t = await spotifyToken(env, { grant_type: "refresh_token", refresh_token: sp.refresh_token });
    record.spotify = { ...sp, access_token: t.access_token,
      refresh_token: t.refresh_token || sp.refresh_token,
      expires_at: Date.now() + t.expires_in * 1000 };
  }
  const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
    headers: { Authorization: "Bearer " + record.spotify.access_token } });
  if (res.status === 204 || !res.ok) return null;
  return parseSpotifyNowPlaying(await res.json().catch(() => null), Date.now());
}

async function postHeadlessSession(env, record) {
  const now = Date.now();
  const { config } = pickRotatorEntry(record.config, record.started_at, now);
  const ctx = await placeholderCtx(config);
  ctx.partyId = record.profile?.id;
  let wanted = buildActivities(config, env.DISCORD_CLIENT_ID,
                                 record.started_at, now, ctx);
  // Imported playlist: plays track by track on the clock with real
  // durations + progress bar. Spotify-live below still wins when a
  // song is actually playing on the user's Spotify.
  if (config.playlist?.enabled && config.playlist.tracks?.length) {
    const track = playlistNowPlaying(config.playlist, now);
    if (track) wanted = wanted.map((w) => w.kind === "rpc"
      ? { kind: "rpc", activity: playlistActivity(track, config.playlist, env.DISCORD_CLIENT_ID) }
      : w);
  }
  // Spotify live: a playing track replaces the RPC activity (custom
  // status in "both" mode stays). Nothing playing + fallback "hide"
  // clears the RPC session; "keep" leaves the saved status up.
  if (config.spotify?.enabled && record.spotify?.access_token) {
    const track = await spotifyNowPlaying(env, record).catch(() => null);
    if (track) wanted = wanted.map((w) => w.kind === "rpc"
      ? { kind: "rpc", activity: spotifyActivity(track, env.DISCORD_CLIENT_ID, config.spotify.show_button) }
      : w);
    else if (config.spotify.fallback === "hide")
      wanted = wanted.filter((w) => w.kind !== "rpc");
    if (!wanted.length && config.spotify.fallback === "hide") {
      for (const kind of Object.keys(SESSION_KEYS))
        if (record[SESSION_KEYS[kind][0]]) await deleteOneSession(record, kind);
      return;
    }
  }
  // A kind the config no longer wants (mode switched away from "both",
  // or an old custom-only session sitting in the RPC token field) must
  // not linger on the profile next to the new status.
  for (const kind of Object.keys(SESSION_KEYS))
    if (!wanted.some((w) => w.kind === kind) && record[SESSION_KEYS[kind][0]])
      await deleteOneSession(record, kind);
  // Sequential: if Discord refuses the second session, the first is
  // already live and its token is on the record for the caller to save;
  // the error names what failed instead of claiming both stuck.
  for (const { kind, activity } of wanted)
    await postOneSession(env, record, kind, activity);
}
const LOGIN_EXPIRED = "Discord login expired or was revoked — log in again, then press Start.";

// Post the status, refreshing the access token first if needed. A 401
// before the token's expiry means the authorization was revoked: force one
// refresh, which either recovers or throws invalid_grant (permanent).
// forceReplace: delete the old headless session and create a fresh one.
// Reusing the session token does not reliably apply a changed name/details
// (Discord keeps showing the old activity), so every user-initiated apply
// (Save while live, Start, game-card click) forces a fresh session. The
// cron heartbeat keeps the cheap token-update path.
async function applyStatus(env, id, record, forceReplace = false) {
  record = await ensureFreshToken(env, id, record);
  try {
    if (forceReplace) await deleteHeadlessSession(record);
    await postHeadlessSession(env, record);
  } catch (e) {
    if (e.status !== 401) throw e;
    record.tokens.expires_at = 0;
    record = await ensureFreshToken(env, id, record);
    if (forceReplace) await deleteHeadlessSession(record);
    await postHeadlessSession(env, record);
  }
  return record;
}

async function deleteOneSession(record, kind) {
  const [tokenKey, echoKey] = SESSION_KEYS[kind];
  if (!record[tokenKey]) return;
  const doDelete = () => fetch(DISCORD_API + "/users/@me/headless-sessions/delete", {
    method: "POST",
    headers: { Authorization: "Bearer " + record.tokens.access_token, "Content-Type": "application/json" },
    body: JSON.stringify({ token: record[tokenKey] }),
  });
  let res = await doDelete();
  if (res.status >= 500) { // transient Discord 5xx: one retry
    await res.text().catch(() => "");
    await new Promise((r) => setTimeout(r, 1200));
    res = await doDelete();
  }
  if (!res.ok && res.status !== 404) {
    const error = new Error("Discord could not clear the activity (" + res.status + "). Please retry.");
    error.status = res.status;
    if (res.status === 429)
      error.retryAfter = parseRetryAfter(await res.text(), res.headers.get("Retry-After")) || 6;
    throw error;
  }
  record[tokenKey] = null;
  record[echoKey] = null;
}

// Delete every session the record holds (RPC + custom). Both deletes are
// attempted even when one fails, so Stop/quiet/AutoStop never leave the
// custom status behind because the RPC delete hiccuped; the first error
// is rethrown for the caller to report and retry.
async function deleteHeadlessSession(record) {
  let firstError = null;
  for (const kind of Object.keys(SESSION_KEYS)) {
    try { await deleteOneSession(record, kind); }
    catch (e) { firstError ??= e; }
  }
  if (firstError) throw firstError;
}

// Profile schedule: when a boundary has passed since the last fired
// one, swap record.config to that profile (the schedule itself is
// preserved — it is global automation, not part of the snapshot).
// Returns true when the record changed and must be saved. A missing
// profile is reported once per boundary; the current status stays.
// Caller decides how the new config reaches Discord (applyIfActive,
// the heartbeat's quiet/apply flow, or /api/start).
function applyDueSchedule(record) {
  const due = dueScheduleEntry(record.config, Date.now());
  if (!due || due.key === record.schedule_fired) return false;
  record.schedule_fired = due.key; // fire once, even on failure
  const profiles = normalizeProfiles(record.profiles);
  if (!(due.profile in profiles)) {
    record.last_error = `Profile schedule: profile "${due.profile}" `
      + "not found — save it or fix the schedule.";
    return true;
  }
  record.config = { ...profiles[due.profile],
                    profile_schedule: record.config.profile_schedule || [] };
  record.profiles = profiles;
  record.last_error = null;
  return true;
}

// After record.config changes (profile apply, backup import): push it to
// Discord when live, or arm it hidden inside quiet hours. Caller saves.
async function applyIfActive(env, id, record) {
  let applied = false;
  let retryAfter = null;
  if (record.active) {
    try {
      if (isQuietTime(record.config, Date.now())) {
        if (hasSession(record)) {
          await ensureFreshToken(env, id, record);
          await deleteHeadlessSession(record);
        }
        record.quiet = true;
      } else {
        record = await applyStatus(env, id, record, true);
        record.quiet = false;
        applied = true;
      }
      record.last_error = null;
    } catch (e) {
      if (isPermanentAuthError(e)) { record.active = false; record.last_error = LOGIN_EXPIRED; }
      else record.last_error = e.message;
      if (e.status === 429 && e.retryAfter) retryAfter = e.retryAfter;
    }
  }
  return { record, applied, retryAfter };
}

async function startPresence(env, id, record) {
  const prevActive = !!record.active;
  record.active = true;
  record.started_at = Date.now();
  record.config_updated_at = record.started_at;
  record.last_error = null;
  applyDueSchedule(record);
  const scheduleError = record.last_error;
  const { applied, retryAfter } = await applyIfActive(env, id, record);
  if (!applied && record.last_error) {
    // Keep a session we already had (or Discord just created) controllable.
    record.active = record.active && hasSession(record);
    await saveUser(env, id, record, prevActive);
    return json({ error: record.last_error, retry_after: retryAfter },
                retryAfter ? 429 : record.last_error === LOGIN_EXPIRED ? 401 : 502);
  }
  record.last_error = scheduleError;
  pushStatusHistory(record, "started");
  await saveUser(env, id, record, prevActive);
  await fireWebhook(record, "started");
  return json({ ok: true, active: true, quiet: !!record.quiet,
    config: record.config, config_version: record.config_updated_at,
    started_at: record.started_at, last_error: record.last_error,
    echoed: echoedOf(record), echoed_custom: record.last_echo_custom || null,
    autostop_next: autostopDeadline(record.config, record.started_at, Date.now()) });
}

// A new visible status while live restarts the elapsed timer at
// 00:00. Call BEFORE applyIfActive so Discord timestamps start now.
function maybeResetTimer(record, prevConfig) {
  if (record.active
      && activityIdentityKey(prevConfig) !== activityIdentityKey(record.config))
    record.started_at = Date.now();
}

// The model never calls this endpoint. The authenticated editor submits
// a proposed change, previews it, then commits against the same revision.
async function commitCopilot(request,env,id,record){
  let body;
  try{body=JSON.parse(new TextDecoder().decode(await limitedBytes(request,262144)))}
  catch{return json({error:"Invalid edit. Use JSON up to 256 KiB."},400)}
  const actions=["start","update","stop","save_profile","apply_profile","delete_profile","reset","undo"];
  if(!actions.includes(body?.action))return json({error:"Unknown edit."},400);
  const {action,profile,profiles=[]}=body;
  const revision=record.config_updated_at||0;
  if(body.version!==revision)return json({error:"Settings changed. Refresh and generate a new preview."},409);
  const previous=makeBackup(record.config,record.profiles);
  const wasActive=!!record.active;
  let next=makeBackup(record.config,record.profiles);
  let active=action==="start"||wasActive&&action!=="stop";
  const names=[];
  const profileOnly=action==="save_profile"||action==="delete_profile";
  if(action==="undo"){
    next=body.previous?.backup;
    active=body.previous?.active===true;
  }else if(action==="reset"){
    next.config=normalizeConfig({});
    active=false;
  }else if(action==="apply_profile"||action==="delete_profile"){
    if(!Object.hasOwn(next.profiles,profile))return json({error:"Profile not found."},404);
    if(action==="delete_profile"){
      const result=deleteProfile(next.profiles,next.config,record.schedule_fired,profile,Date.now());
      if(result.error)return json({error:result.error},400);
      next.config=result.config;
      next.profiles=result.profiles;
      record.schedule_fired=result.schedule_fired;
    }else next.config={...next.profiles[profile],profile_schedule:record.config.profile_schedule||[]};
  }else if(action!=="stop"){
    if(!Array.isArray(profiles)||profiles.length>6)return json({error:"Up to six profiles per edit."},400);
    if(!profileOnly)next.config=body.config;
    const additions=profileOnly?[{name:profile,config:body.config}]:profiles;
    for(const entry of additions){
      const error=validateProfileName(entry?.name);
      if(error||Object.hasOwn(Object.prototype,entry.name.trim()))return json({error:error||"Choose another name."},400);
      const name=entry.name.trim();
      if(names.includes(name))return json({error:"Duplicate profile name."},400);
      names.push(name);
      next.profiles[name]=entry.config;
    }
  }
  const parsed=parseBackup(next);
  if(parsed.errors)return json({errors:parsed.errors},400);
  record.config=parsed.config;
  record.profiles=parsed.profiles;
  const scheduleChanged=JSON.stringify(record.config.profile_schedule)!==JSON.stringify(previous.config.profile_schedule);
  if(scheduleChanged&&["start","update"].includes(action)){
    const missing=record.config.profile_schedule.find(e=>!Object.hasOwn(record.profiles,e.profile));
    if(missing)return json({error:"Missing scheduled profile: "+missing.profile},400);
    record.schedule_fired=null;
    if(active)applyDueSchedule(record);
  }else if(["apply_profile","undo","reset","start"].includes(action)){
    record.schedule_fired=dueScheduleEntry(record.config,Date.now())?.key??null;
  }
  const summary={active,config:record.config,profiles:Object.keys(record.profiles),names,
    overwrite:names.filter(n=>Object.hasOwn(previous.profiles,n))};
  if(body.preview===true)return json({...summary,profileConfigs:names.map(n=>record.profiles[n])});
  if(body.confirmed!==true)return json({error:"Confirm the preview first."},400);
  record.config_updated_at=Math.max(Date.now(),revision+1);
  if(!profileOnly){
    if(!active){
      try{
        if(hasSession(record)){
          await ensureFreshToken(env,id,record);
          await deleteHeadlessSession(record);
        }
      }catch(e){
        const original=await loadUser(env,id);
        if(original&&(original.config_updated_at||0)===revision){
          original.tokens=record.tokens;
          await saveUser(env,id,original,wasActive);
        }
        return json({error:"Discord could not clear the session. Retry Stop."},502);
      }
      record.active=false;
      record.quiet=false;
      record.last_error=null;
    }else{
      record.active=true;
      if(!wasActive)record.started_at=Date.now();
      else maybeResetTimer(record,previous.config);
      await applyIfActive(env,id,record);
      if(record.last_error&&!wasActive&&!hasSession(record))record.active=false;
    }
  }
  await saveUser(env,id,record,wasActive);
  return json({...summary,active:!!record.active,quiet:!!record.quiet,started_at:record.started_at,
    echoed:echoedOf(record),echoed_custom:record.last_echo_custom||null,last_error:record.last_error||null,config_version:record.config_updated_at,
    autostop_next:record.active?autostopDeadline(record.config,record.started_at,Date.now()):null,
    previous:{backup:previous,active:wasActive}});
}

// ---------- http helpers ----------
const SEC_HEADERS = { "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY", "Permissions-Policy": "camera=(), microphone=(), geolocation=()" };
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

async function sessionUserId(env, request) {
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(/rpc_session=([^;]+)/);
  if (!m) return null;
  let cookieValue;
  try { cookieValue = decodeURIComponent(m[1]); } catch { return null; }
  const [id, sig] = cookieValue.split(".");
  if (!id || !sig) return null;
  return (await sign(env.SESSION_SECRET, id)) === sig ? id : null;
}

// basic per-user rate limit (in-memory; resets when the isolate recycles)
const hits = new Map();
function rateLimited(id, limit = 60) {
  const now = Date.now();
  const arr = (hits.get(id) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(id, arr);
  return arr.length > limit;
}

async function sha256hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Developer API / MCP token auth: Bearer <redacted>, hash-only storage,
// index and record must agree (revoke/regenerate delete both sides).
// Returns the owner record, or null when the token is missing/invalid.
async function apiTokenRecord(env, request) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!isApiTokenFormat(token)) return null;
  const hash = await sha256hex(token);
  const ownerId = await env.RPC_KV.get("apitoken:" + hash);
  if (!ownerId) return null;
  const record = await loadUser(env, ownerId).catch(() => null);
  if (!record || record.api_token?.hash !== hash) return null;
  return { ownerId, record };
}

// Resolve a public slug (username or numeric id) to its share view, or
// null when unknown / opted out. Shared by /u/, /embed/ and /og/ so all
// three enforce the same opt-in gate and username ownership check.
async function resolveShareView(env, slug) {
  const ownerId = /^\d{5,}$/.test(slug) ? slug : await env.RPC_KV.get("share:" + slug);
  const record = ownerId ? await loadUser(env, ownerId).catch(() => null) : null;
  const view = record ? publicShareView(record) : null;
  if (!view) return null;
  if (!/^\d{5,}$/.test(slug) && shareSlug(view.username) !== slug
      && record.custom_slug !== slug) return null;
  return view;
}

// Best-effort webhook POST on start/stop (owner-set https URL, validated
// public host). Never blocks or fails the status change itself.
async function fireWebhook(record, event) {
  const url = record?.webhook_url;
  if (!url || validateWebhookUrl(url).error) return false;
  try {
    const r = await fetch(url, { method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Xyz-RPC-Webhook" },
      body: JSON.stringify(webhookPayload(event, record)),
      signal: AbortSignal.timeout(5000) });
    return r.ok;
  } catch { return false; }
}

async function fetchHandler(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (/^\/art\/[a-f0-9-]{36}$/.test(path) && request.method==="GET") {
      const image=await env.RPC_KV.get("art:"+path.slice(5),"arrayBuffer");
      if(!image)return json({error:"Image unavailable"},404);
      return new Response(image,{headers:{"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff",
        "Content-Security-Policy":"default-src 'none'; sandbox","Cache-Control":"public, max-age=300"}});
    }

    // Domain split (14 Dec 2026): nexusbot.in = Xtranslate, zero0.in = Xyz RPC.
    const host = url.hostname;
    const isNexus = host === "nexusbot.in" || host === "www.nexusbot.in";
    const isZero0 = host === "zero0.in" || host === "www.zero0.in";
    if (isNexus && (path === "/rpc" || path.startsWith("/rpc/")))
      return Response.redirect("https://zero0.in/", 301);
    if (isNexus && (path === "/auth/login" || path === "/auth/logout" || path === "/auth/callback"))
      return Response.redirect("https://zero0.in" + (path === "/auth/callback" ? "/auth/login" : path), 301);
    if (isNexus && /^\/u\//.test(path))
      return Response.redirect("https://zero0.in" + path, 301);
    if (isZero0 && (path === "/" || path === "/rpc" || path.startsWith("/rpc/"))) {
      if (path !== "/") return Response.redirect(url.origin + "/", 301);
      return new Response(DASHBOARD_HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS } });
    }
    if (path === "/manifest.webmanifest" && request.method === "GET")
      return new Response(JSON.stringify({
        name: "Xyz RPC", short_name: "Xyz RPC",
        description: "Free 24/7 Discord Rich Presence, even when your PC is off.",
        start_url: "/", scope: "/", display: "standalone",
        background_color: "#0b0d12", theme_color: "#0b0d12",
        icons: [
          { src: "/logo.gif", sizes: "256x256", type: "image/gif", purpose: "any" },
          { src: "/logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        ],
      }), { headers: { "Content-Type": "application/manifest+json",
        "Cache-Control": "public, max-age=86400" } });
    if (path === "/sw.js" && request.method === "GET")
      return new Response(
        "self.addEventListener('install',e=>self.skipWaiting());"
        + "self.addEventListener('activate',e=>e.waitUntil(clients.claim()));"
        + "self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request))});",
        { headers: { "Content-Type": "text/javascript",
          "Cache-Control": "no-cache", "Service-Worker-Allowed": "/" } });
    if (path === "/api/health" && request.method === "GET")
      return json({ ok: true, service: "xyz-rpc", spotify: spotifyConfigured(env), time: new Date().toISOString() });
    if (path === "/") return xtranslatePage(url.origin);
    if (path === "/rpc") return new Response(DASHBOARD_HTML, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...SEC_HEADERS } });

    if (request.method === "GET") {
      if (path === "/privacy") return privacyPage(url.origin);
      if (path === "/terms") return termsPage(url.origin);
      if (path === "/about") return aboutPage(url.origin);
      if (path === "/xtranslate") return Response.redirect(url.origin + "/", 301);
      if (path === "/robots.txt") return robotsTxt(url.origin);
      if (path === "/sitemap.xml") return sitemapXml(url.origin);
      // Public share card. Opt-in only (default OFF): unknown names and
      // opted-out users get the same friendly 404, so the route never
      // reveals who has an account here.
      const shareMatch = /^\/u\/([A-Za-z0-9._-]{2,32})$/.exec(path);
      if (shareMatch) {
        const slug = shareMatch[1].toLowerCase();
        const view = await resolveShareView(env, slug);
        if (!view) return shareNotFoundPage(url.origin, path);
        return sharePage(view, url.origin, "/u/" + slug, Date.now(), normalizeShareTheme(url.searchParams.get("theme")), normalizeAvatarFrame(url.searchParams.get("frame")));
      }
      // Embed widget: same opt-in card, iframe-friendly (frame-ancestors
      // * on this route only). Unknown/opted-out slugs get a frameable 404.
      const embedMatch = /^\/embed\/([A-Za-z0-9._-]{2,32})$/.exec(path);
      if (embedMatch) {
        const slug = embedMatch[1].toLowerCase();
        const view = await resolveShareView(env, slug);
        if (!view) return embedNotFoundPage();
        return embedPage(view, url.origin, slug, Date.now(), normalizeShareTheme(url.searchParams.get("theme")), normalizeAvatarFrame(url.searchParams.get("frame")));
      }
      // Dynamic OG image for the share page; sharing off = 404.
      const ogMatch = /^\/og\/([A-Za-z0-9._-]{2,32})\.svg$/.exec(path);
      if (ogMatch) {
        const view = await resolveShareView(env, ogMatch[1].toLowerCase());
        if (!view) return json({ error: "not found" }, 404);
        return ogImageResponse(view, normalizeShareTheme(url.searchParams.get("theme")));
      }
    }

    if (path === "/logo.gif" && request.method === "GET")
      return new Response(logoGifBytes(), { headers: { "Content-Type": "image/gif",
        "Cache-Control": "public, max-age=86400" } });

    if ((path === "/logo.svg" || path === "/favicon.svg") && request.method === "GET")
      return new Response(LOGO_SVG, { headers: { "Content-Type": "image/svg+xml",
        "Cache-Control": "public, max-age=86400" } });

    if (path === "/auth/login") {
      const state = b64url(crypto.getRandomValues(new Uint8Array(16)));
      const params = new URLSearchParams({
        client_id: env.DISCORD_CLIENT_ID,
        redirect_uri: url.origin + "/auth/callback",
        response_type: "code",
        scope: env.DISCORD_SCOPES || DEFAULT_SCOPES,
        state,
      });
      return new Response(null, {
        status: 302,
        headers: {
          Location: "https://discord.com/oauth2/authorize?" + params,
          "Set-Cookie": `rpc_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
        },
      });
    }

    if (path === "/auth/callback") {
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      const cookieState = (request.headers.get("Cookie") || "").match(/rpc_state=([^;]+)/)?.[1];
      const oauthError = url.searchParams.get("error");
      if (oauthError) return Response.redirect(url.origin + (isZero0 ? "/?login_error=" : "/rpc?login_error=") + encodeURIComponent(oauthError), 302);
      if (!code || !state || state !== cookieState) return Response.redirect(url.origin + "/?login_error=state_mismatch", 302);
      let t;
      try {
        t = await discordToken(env, {
          grant_type: "authorization_code", code, redirect_uri: url.origin + "/auth/callback",
        });
      } catch (e) {
        return Response.redirect(url.origin + (isZero0 ? "/?login_error=" : "/rpc?login_error=") + encodeURIComponent(String(e.message || "token_exchange_failed")), 302);
      }
      const meRes = await fetch(DISCORD_API + "/users/@me", {
        headers: { Authorization: "Bearer " + t.access_token },
      });
      if (!meRes.ok) return json({ error: "could not fetch Discord user" }, 502);
      const me = await meRes.json();
      const existing = await loadUser(env, me.id);
      const record = existing || { config: normalizeConfig({}), active: false, started_at: 0, session_token: null };
      const oldSlug = shareSlug(existing?.profile?.username);
      record.profile = { id: me.id, username: me.username, avatar: me.avatar,
        global_name: me.global_name || null, banner: me.banner || null,
        accent_color: me.accent_color ?? null };
      record.tokens = {
        access_token: t.access_token, refresh_token: t.refresh_token,
        expires_at: Date.now() + t.expires_in * 1000,
      };
      await saveUser(env, me.id, record, !!record.active);
      // Keep the public share index pointing at the current username.
      if (record.share_enabled) {
        const slug = shareSlug(me.username);
        if (oldSlug && oldSlug !== slug
            && (await env.RPC_KV.get("share:" + oldSlug)) === me.id)
          await env.RPC_KV.delete("share:" + oldSlug);
        if (slug) await env.RPC_KV.put("share:" + slug, me.id);
        if (record.custom_slug) await env.RPC_KV.put("share:" + record.custom_slug, me.id);
      }
      const cookie = me.id + "." + (await sign(env.SESSION_SECRET, me.id));
      return new Response(null, {
        status: 302,
        headers: {
          Location: isZero0 ? "/" : "/rpc",
          "Set-Cookie": `rpc_session=${encodeURIComponent(cookie)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`,
        },
      });
    }


    if (path === "/auth/spotify") {
      const id = await sessionUserId(env, request);
      if (!id) return Response.redirect(url.origin + "/auth/login", 302);
      if (!spotifyConfigured(env))
        return Response.redirect(url.origin + "/?spotify_error=not_configured#dashboard/spotify", 302);
      const state = b64url(crypto.getRandomValues(new Uint8Array(16)));
      const params = new URLSearchParams({ client_id: env.SPOTIFY_CLIENT_ID,
        response_type: "code", redirect_uri: url.origin + "/auth/spotify/callback",
        scope: "user-read-currently-playing user-read-playback-state", state });
      return new Response(null, { status: 302, headers: {
        Location: "https://accounts.spotify.com/authorize?" + params,
        "Set-Cookie": `spotify_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600` } });
    }

    if (path === "/auth/spotify/callback") {
      const back = (q) => Response.redirect(url.origin + "/?" + q + "#dashboard/spotify", 302);
      const id = await sessionUserId(env, request);
      if (!id) return Response.redirect(url.origin + "/auth/login", 302);
      const state = url.searchParams.get("state");
      const cookieState = (request.headers.get("Cookie") || "").match(/spotify_state=([^;]+)/)?.[1];
      if (url.searchParams.get("error") || !url.searchParams.get("code") || state !== cookieState)
        return back("spotify_error=denied");
      try {
        const t = await spotifyToken(env, { grant_type: "authorization_code",
          code: url.searchParams.get("code"),
          redirect_uri: url.origin + "/auth/spotify/callback" });
        const record = await loadUser(env, id);
        if (!record) return back("spotify_error=session");
        record.spotify = { access_token: t.access_token, refresh_token: t.refresh_token,
          expires_at: Date.now() + t.expires_in * 1000, connected_at: Date.now() };
        record.config = normalizeConfig({ ...record.config,
          spotify: { ...record.config?.spotify, enabled: true } });
        record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
        await saveUser(env, id, record, !!record.active);
        if (record.active) { const r = await applyIfActive(env, id, record); await saveUser(env, id, r.record, true); }
        return back("spotify=connected");
      } catch { return back("spotify_error=exchange_failed"); }
    }

    if (path === "/auth/logout") {
      return new Response(null, {
        status: 302,
        headers: { Location: isZero0 ? "/" : "/rpc", "Set-Cookie": "rpc_session=; Path=/; HttpOnly; Secure; Max-Age=0" },
      });
    }

    // Developer API: read-only own status via Bearer token (generated in
    // the dashboard; only its SHA-256 hash is stored). No session cookie,
    // no secrets in the response, per-user rate limit, CORS-open for GET.
    if (path === "/api/v1/status") {
      const cors = { "Access-Control-Allow-Origin": "*",
                     "Access-Control-Allow-Methods": "GET, OPTIONS",
                     "Access-Control-Allow-Headers": "Authorization" };
      if (request.method === "OPTIONS")
        return new Response(null, { status: 204, headers: cors });
      if (request.method !== "GET")
        return new Response(JSON.stringify({ error: "method not allowed" }),
          { status: 405, headers: { "Content-Type": "application/json", ...cors } });
      const deny = () => new Response(JSON.stringify({ error: "invalid or missing API token" }),
        { status: 401, headers: { "Content-Type": "application/json",
          "Cache-Control": "no-store", ...cors } });
      const authed = await apiTokenRecord(env, request);
      if (!authed) return deny();
      if (rateLimited("api:" + authed.ownerId)) return json({ error: "slow down" }, 429);
      const record = authed.record;
      return new Response(JSON.stringify(devStatusView(record)),
        { headers: { "Content-Type": "application/json",
                     "Cache-Control": "no-store", ...cors } });
    }

    // MCP server for AI agents: stateless JSON-RPC over POST, same
    // developer token, read-only get_status tool. No SSE stream, so
    // GET is a plain 405 (clients fall back to POST-only mode).
    if (path === "/mcp") {
      const cors = { "Access-Control-Allow-Origin": "*",
                     "Access-Control-Allow-Methods": "POST, OPTIONS",
                     "Access-Control-Allow-Headers": "Authorization, Content-Type, Mcp-Session-Id, MCP-Protocol-Version" };
      if (request.method === "OPTIONS")
        return new Response(null, { status: 204, headers: cors });
      if (request.method !== "POST")
        return new Response(JSON.stringify({ error: "method not allowed" }),
          { status: 405, headers: { "Content-Type": "application/json", ...cors } });
      const authed = await apiTokenRecord(env, request);
      if (!authed)
        return new Response(JSON.stringify({ error: "invalid or missing API token" }),
          { status: 401, headers: { "Content-Type": "application/json",
            "Cache-Control": "no-store", ...cors } });
      if (rateLimited("api:" + authed.ownerId)) return json({ error: "slow down" }, 429);
      let body = null;
      try { body = await request.json(); } catch { /* handled below */ }
      const out = mcpHandle(body, devStatusView(authed.record));
      if (out.body === null)
        return new Response(null, { status: out.status, headers: cors });
      return new Response(JSON.stringify(out.body),
        { status: out.status, headers: { "Content-Type": "application/json",
          "Cache-Control": "no-store", ...cors } });
    }

    if (path.startsWith("/api/")) {
      const id = await sessionUserId(env, request);
      if (!id) return json({ error: "login required" }, 401);
      // A second browser tab can change the login while an editor is open.
      const editorId = request.headers.get("X-RPC-Account");
      if (editorId && editorId !== id)
        return json({ error: "Discord account changed. Reload before editing." }, 409);
      if (rateLimited(id)) return json({ error: "slow down" }, 429);
      let record = await loadUser(env, id);
      if (!record) return json({ error: "session expired, login again" }, 401);
      if(path.startsWith("/api/copilot/")&&path!=="/api/copilot/commit"){
        return copilot(request,env,id,record,path);
      }
      if(path==="/api/copilot/commit"&&request.method==="POST")
        return commitCopilot(request,env,id,record);

      if (path === "/api/games" && request.method === "GET") {
        // Two libraries merged: Discord's detectable games (25,000+, square
        // icons, edge-cached for a day) + Steam store search (Steam's
        // 100,000+ catalog, edge-cached per query for an hour). Together
        // the searchable library covers 100,000+ games; nothing is stored.
        const q = (url.searchParams.get("q") || "").trim();
        const discordP = fetch(DISCORD_API + "/applications/detectable", {
          cf: { cacheTtl: 86400, cacheEverything: true },
        }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        const steamP = q
          ? fetch("https://store.steampowered.com/api/storesearch/?term=" +
                  encodeURIComponent(q) + "&l=english&cc=US",
                  { cf: { cacheTtl: 3600, cacheEverything: true } })
              .then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null);
        const [games, steam] = await Promise.all([discordP, steamP]);
        if (!Array.isArray(games) && !steam?.items?.length)
          return json({ error: "game library unavailable, try again" }, 502);
        const discordHits = Array.isArray(games) ? searchGames(games, q) : [];
        return json({ games: mergeGameResults(discordHits, steam?.items || []) });
      }

      if (path === "/api/game-info" && request.method === "GET") {
        // Real per-game details/state — genres/themes + developer/year.
        // No metadata anywhere = empty strings, never invented text.
        const source = url.searchParams.get("source") || "";
        const gid = (url.searchParams.get("id") || "").trim();
        const gname = (url.searchParams.get("name") || "").trim();
        const steamInfo = async (appid) => {
          const r = await fetch("https://store.steampowered.com/api/appdetails?appids=" +
            encodeURIComponent(appid) + "&l=english",
            { cf: { cacheTtl: 86400, cacheEverything: true } }).catch(() => null);
          if (!r?.ok) return null;
          const j = await r.json().catch(() => null);
          const entry = j?.[appid];
          if (!entry?.success) return null;
          return { ...gameInfoFromSteam(entry.data), ...gameRichExtras(entry.data, appid) };
        };
        if (source === "steam" && /^\d+$/.test(gid)) {
          const info = await steamInfo(gid);
          return json(info || { details: "", state: "", large_image: "", website: "", store_url: "https://store.steampowered.com/app/" + gid, developer: "", is_multiplayer: false });
        }
        if (source === "discord" && gid) {
          const games = await fetch(DISCORD_API + "/applications/detectable", {
            cf: { cacheTtl: 86400, cacheEverything: true },
          }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
          const game = Array.isArray(games) ? games.find((g) => String(g.id) === gid) : null;
          const info = { ...gameInfoFromDiscord(game), website: "", store_url: "", developer: "", is_multiplayer: false };
          // Enrich state (developer · year), store_url, website & multiplayer from Steam.
          const lookup = gname || game?.name || "";
          const norm = (s) => String(s || "").toLowerCase().replace(/[™®©:–—-]/g, " ").replace(/\s+/g, " ").trim();
          if (lookup) {
            const s = await fetch("https://store.steampowered.com/api/storesearch/?term=" +
              encodeURIComponent(lookup) + "&l=english&cc=US",
              { cf: { cacheTtl: 3600, cacheEverything: true } })
              .then((r) => (r.ok ? r.json() : null)).catch(() => null);
            const target = norm(lookup);
            const hit = (s?.items || []).find((i) => norm(i.name) === target)
              || (s?.items || []).find((i) => norm(i.name).startsWith(target));
            if (hit?.id) {
              const si = await steamInfo(String(hit.id));
              if (si) {
                if (!info.details) info.details = si.details;
                info.state = si.state;
                info.website = si.website;
                info.store_url = si.store_url;
                info.developer = si.developer;
                info.is_multiplayer = si.is_multiplayer;
              }
            }
          }
          return json(info);
        }
        return json({ error: "source and id required" }, 400);
      }

      if (path === "/api/anilist" && request.method === "GET") {
        const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
        if (q.length < 2) return json({ results: [] });
        const r = await fetch("https://graphql.anilist.co", { method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ query: "query($s:String){Page(perPage:8){media(search:$s,type:ANIME,sort:SEARCH_MATCH){id title{english romaji} coverImage{large} episodes format siteUrl}}}",
            variables: { s: q } }),
          cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "AniList search unavailable" }, 502);
        return json({ results: parseAniListMedia(await r.json().catch(() => null)) });
      }

      if (path === "/api/github" && request.method === "GET") {
        const user = (url.searchParams.get("user") || "").trim();
        if (!/^[A-Za-z0-9-]{1,39}$/.test(user))
          return json({ error: "Enter a valid GitHub username." }, 400);
        const r = await fetch("https://api.github.com/users/" + user + "/events/public?per_page=20",
          { headers: { "Accept": "application/vnd.github+json", "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 600, cacheEverything: true } }).catch(() => null);
        if (r?.status === 404) return json({ error: "GitHub user not found." }, 404);
        if (!r?.ok) return json({ error: "GitHub lookup unavailable right now." }, 502);
        const activity = parseGitHubActivity(await r.json().catch(() => null));
        if (!activity) return json({ error: "No recent public coding activity for that user." }, 404);
        return json({ user, activity });
      }

if (path === "/api/weather" && request.method === "GET") {
        // Real current weather for a city (Open-Meteo geocode + forecast,
        // free, no key) — powers the Weather status card.
        const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
        if (q.length < 2) return json({ error: "Type a city name first." }, 400);
        const g = await fetch("https://geocoding-api.open-meteo.com/v1/search?name="
          + encodeURIComponent(q) + "&count=1&language=en&format=json",
          { cf: { cacheTtl: 86400, cacheEverything: true } }).catch(() => null);
        const place = (await g?.json().catch(() => null))?.results?.[0];
        if (!place) return json({ error: "City not found." }, 404);
        const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude
          + "&longitude=" + place.longitude
          + "&current=temperature_2m,weather_code,wind_speed_10m,is_day",
          { cf: { cacheTtl: 900, cacheEverything: true } }).catch(() => null);
        const weather = parseWeatherNow(await r?.json().catch(() => null));
        if (!weather) return json({ error: "Weather unavailable right now." }, 502);
        return json({ city: place.name, country: place.country || "",
          timezone: place.timezone || "", latitude: place.latitude,
          longitude: place.longitude, weather });
      }

      if (path === "/api/steam" && request.method === "GET") {
        // Steam now-playing from the public profile XML (no API key).
        // Accepts a vanity name, a 17-digit SteamID64, or a profile URL.
        let who = (url.searchParams.get("profile") || "").trim();
        const urlMatch = /steamcommunity\.com\/(id|profiles)\/([A-Za-z0-9_-]+)/.exec(who);
        if (urlMatch) who = urlMatch[2];
        if (!/^[A-Za-z0-9_-]{2,64}$/.test(who))
          return json({ error: "Enter a Steam vanity name, SteamID64 or profile URL." }, 400);
        const kind = /^\d{17}$/.test(who) ? "profiles" : "id";
        const r = await fetch("https://steamcommunity.com/" + kind + "/" + who + "/?xml=1",
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 120, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Steam lookup unavailable right now." }, 502);
        const profile = parseSteamProfileXml(await r.text().catch(() => ""));
        if (!profile) return json({ error: "Steam profile not found." }, 404);
        return json({ profile });
      }

      if (path === "/api/reverse" && request.method === "GET") {
        // Opt-in browser geolocation -> city (BigDataCloud free reverse
        // geocode, no key). Coordinates are used once, never stored.
        const lat = Number(url.searchParams.get("lat"));
        const lon = Number(url.searchParams.get("lon"));
        if (!Number.isFinite(lat) || !Number.isFinite(lon)
            || Math.abs(lat) > 90 || Math.abs(lon) > 180)
          return json({ error: "Valid coordinates required." }, 400);
        const r = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude="
          + lat + "&longitude=" + lon + "&localityLanguage=en",
          { cf: { cacheTtl: 86400, cacheEverything: true } }).catch(() => null);
        const place = parseReverseGeo(await r?.json().catch(() => null));
        if (!place) return json({ error: "Could not work out your city." }, 502);
        return json({ ...place, latitude: lat, longitude: lon });
      }

      if (path === "/api/twitch" && request.method === "GET") {
        // Twitch live status via ivr.fi public API (no key needed).
        let channel = (url.searchParams.get("channel") || "").trim();
        const urlMatch = /twitch\.tv\/([A-Za-z0-9_]+)/.exec(channel);
        if (urlMatch) channel = urlMatch[1];
        if (!/^[A-Za-z0-9_]{3,25}$/.test(channel))
          return json({ error: "Enter a Twitch channel name or URL." }, 400);
        const r = await fetch("https://api.ivr.fi/v2/twitch/user?login="
          + encodeURIComponent(channel.toLowerCase()),
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 60, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Twitch lookup unavailable right now." }, 502);
        const twitch = parseTwitchUser(await r.json().catch(() => null));
        if (!twitch) return json({ error: "Twitch channel not found." }, 404);
        return json({ twitch });
      }

      if (path === "/api/calendar" && request.method === "GET") {
        // Public iCalendar (.ics) URL -> current/next real event.
        const check = validatePublicHttpsUrl(url.searchParams.get("url"), "Calendar", 1000);
        if (check.error || !check.url)
          return json({ error: check.error || "Paste your public calendar (.ics) URL." }, 400);
        const r = await fetch(check.url,
          { headers: { "User-Agent": "Xyz-RPC" }, redirect: "follow",
            cf: { cacheTtl: 300, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Could not fetch that calendar URL." }, 502);
        const text = (await r.text().catch(() => "")).slice(0, 1048576);
        const events = parseIcalEvents(text, Date.now());
        if (!events) return json({ error: "That URL is not an iCalendar (.ics) feed." }, 400);
        return json({ events });
      }

      if (path === "/api/rss" && request.method === "GET") {
        // RSS/Atom feed URL -> newest real item for the status.
        const check = validatePublicHttpsUrl(url.searchParams.get("url"), "Feed", 1000);
        if (check.error || !check.url)
          return json({ error: check.error || "Paste an RSS or Atom feed URL." }, 400);
        const r = await fetch(check.url,
          { headers: { "User-Agent": "Xyz-RPC" }, redirect: "follow",
            cf: { cacheTtl: 600, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Could not fetch that feed URL." }, 502);
        const feed = parseRssFeed((await r.text().catch(() => "")).slice(0, 1048576));
        if (!feed || !feed.title)
          return json({ error: "No items found in that feed." }, 404);
        return json({ feed });
      }

      if (path === "/api/chess" && request.method === "GET") {
        // Real Lichess / Chess.com ratings from their public APIs.
        const site = (url.searchParams.get("site") || "lichess").trim().toLowerCase();
        const user = (url.searchParams.get("user") || "").trim();
        if (!/^[A-Za-z0-9_-]{2,32}$/.test(user))
          return json({ error: "Enter a valid chess username." }, 400);
        if (site === "lichess") {
          const r = await fetch("https://lichess.org/api/user/" + encodeURIComponent(user),
            { headers: { "User-Agent": "Xyz-RPC" },
              cf: { cacheTtl: 600, cacheEverything: true } }).catch(() => null);
          if (r?.status === 404) return json({ error: "Lichess user not found." }, 404);
          if (!r?.ok) return json({ error: "Lichess lookup unavailable right now." }, 502);
          const chess = parseLichessUser(await r.json().catch(() => null));
          if (!chess || !chess.ratings.length)
            return json({ error: "No rated games for that Lichess user yet." }, 404);
          return json({ chess });
        }
        if (site === "chesscom") {
          const r = await fetch("https://api.chess.com/pub/player/"
            + encodeURIComponent(user.toLowerCase()) + "/stats",
            { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
              cf: { cacheTtl: 600, cacheEverything: true } }).catch(() => null);
          if (r?.status === 404) return json({ error: "Chess.com user not found." }, 404);
          if (!r?.ok) return json({ error: "Chess.com lookup unavailable right now." }, 502);
          const chess = parseChessComStats(await r.json().catch(() => null), user);
          if (!chess) return json({ error: "No rated games for that Chess.com user yet." }, 404);
          return json({ chess });
        }
        return json({ error: "Site must be lichess or chesscom." }, 400);
      }

      if (path === "/api/codeforces" && request.method === "GET") {
        // Real Codeforces rating/rank from the public API (no key).
        const handle = (url.searchParams.get("handle") || "").trim();
        if (!/^[A-Za-z0-9_.-]{3,24}$/.test(handle))
          return json({ error: "Enter a valid Codeforces handle." }, 400);
        const r = await fetch("https://codeforces.com/api/user.info?handles="
          + encodeURIComponent(handle),
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 600, cacheEverything: true } }).catch(() => null);
        if (!r) return json({ error: "Codeforces lookup unavailable right now." }, 502);
        const cf = parseCodeforcesUser(await r.json().catch(() => null));
        if (!cf) return json({ error: "Codeforces handle not found." }, 404);
        return json({ codeforces: cf });
      }

      if (path === "/api/leetcode" && request.method === "GET") {
        // Real LeetCode solved counts from the public GraphQL profile.
        const user = (url.searchParams.get("user") || "").trim();
        if (!/^[A-Za-z0-9_-]{1,30}$/.test(user))
          return json({ error: "Enter a valid LeetCode username." }, 400);
        const r = await fetch("https://leetcode.com/graphql", { method: "POST",
          headers: { "Content-Type": "application/json",
            "Referer": "https://leetcode.com", "User-Agent": "Xyz-RPC" },
          body: JSON.stringify({
            query: "query($u:String!){matchedUser(username:$u){username profile{ranking} submitStatsGlobal{acSubmissionNum{difficulty count}}}}",
            variables: { u: user } }),
          cf: { cacheTtl: 600, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "LeetCode lookup unavailable right now." }, 502);
        const leetcode = parseLeetCodeUser(await r.json().catch(() => null));
        if (!leetcode) return json({ error: "LeetCode user not found." }, 404);
        return json({ leetcode });
      }

      if (path === "/api/letterboxd" && request.method === "GET") {
        // Newest real watched film from the public Letterboxd diary RSS.
        const user = (url.searchParams.get("user") || "").trim();
        if (!/^[A-Za-z0-9_]{2,30}$/.test(user))
          return json({ error: "Enter a valid Letterboxd username." }, 400);
        const r = await fetch("https://letterboxd.com/"
          + encodeURIComponent(user.toLowerCase()) + "/rss/",
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 900, cacheEverything: true } }).catch(() => null);
        if (r?.status === 404) return json({ error: "Letterboxd user not found." }, 404);
        if (!r?.ok) return json({ error: "Letterboxd lookup unavailable right now." }, 502);
        const film = parseLetterboxdFeed((await r.text().catch(() => "")).slice(0, 1048576));
        if (!film) return json({ error: "No watched films in that Letterboxd diary yet." }, 404);
        return json({ film });
      }

      if (path === "/api/books" && request.method === "GET") {
        // Open Library book search (free, no key) with real cover art.
        const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
        if (q.length < 2) return json({ results: [] });
        const r = await fetch("https://openlibrary.org/search.json?title="
          + encodeURIComponent(q)
          + "&limit=8&fields=title,author_name,cover_i,first_publish_year,key",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Book search unavailable right now." }, 502);
        return json({ results: parseOpenLibraryBooks(await r.json().catch(() => null)) });
      }

      if (path === "/api/duolingo" && request.method === "GET") {
        // Real Duolingo streak + top course from the public profile.
        const user = (url.searchParams.get("user") || "").trim();
        if (!/^[A-Za-z0-9_.-]{2,30}$/.test(user))
          return json({ error: "Enter a valid Duolingo username." }, 400);
        const r = await fetch("https://www.duolingo.com/2017-06-30/users?username="
          + encodeURIComponent(user),
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 900, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Duolingo lookup unavailable right now." }, 502);
        const duolingo = parseDuolingoUser(await r.json().catch(() => null));
        if (!duolingo) return json({ error: "Duolingo user not found." }, 404);
        return json({ duolingo });
      }

      if (path === "/api/stackoverflow" && request.method === "GET") {
        // Real Stack Overflow reputation + badges (public API, no key).
        // Accepts a numeric user id or a profile URL.
        const raw = (url.searchParams.get("id") || "").trim();
        const id = (/^\d{1,12}$/.test(raw) ? raw
          : /stackoverflow\.com\/users\/(\d{1,12})/.exec(raw)?.[1]) || "";
        if (!id)
          return json({ error: "Enter your Stack Overflow user id or profile URL." }, 400);
        const r = await fetch("https://api.stackexchange.com/2.3/users/" + id
          + "?site=stackoverflow",
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 900, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Stack Overflow lookup unavailable right now." }, 502);
        const stackoverflow = parseStackOverflowUser(await r.json().catch(() => null));
        if (!stackoverflow) return json({ error: "Stack Overflow user not found." }, 404);
        return json({ stackoverflow });
      }

      if (path === "/api/npm" && request.method === "GET") {
        // Real last-week download count for an npm package (no key).
        const pkg = (url.searchParams.get("package") || "").trim().toLowerCase();
        if (!/^(@[a-z0-9][a-z0-9-._~]*\/)?[a-z0-9][a-z0-9-._~]*$/.test(pkg)
          || pkg.length > 128)
          return json({ error: "Enter a valid npm package name." }, 400);
        const r = await fetch("https://api.npmjs.org/downloads/point/last-week/"
          + pkg.split("/").map(encodeURIComponent).join("/"),
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
        if (r?.status === 404) return json({ error: "npm package not found." }, 404);
        if (!r?.ok) return json({ error: "npm lookup unavailable right now." }, 502);
        const npm = parseNpmDownloads(await r.json().catch(() => null));
        if (!npm) return json({ error: "npm package not found." }, 404);
        return json({ npm });
      }

      if (path === "/api/bluesky" && request.method === "GET") {
        // Newest real Bluesky post from the public AppView (no key).
        const handle = (url.searchParams.get("handle") || "").trim()
          .replace(/^@/, "").toLowerCase();
        if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(handle) || handle.length > 64)
          return json({ error: "Enter a valid Bluesky handle (e.g. name.bsky.social)." }, 400);
        const r = await fetch("https://public.api.bsky.app/xrpc/"
          + "app.bsky.feed.getAuthorFeed?actor=" + encodeURIComponent(handle)
          + "&limit=5&filter=posts_no_replies",
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 300, cacheEverything: true } }).catch(() => null);
        if (r?.status === 400) return json({ error: "Bluesky handle not found." }, 404);
        if (!r?.ok) return json({ error: "Bluesky lookup unavailable right now." }, 502);
        const bluesky = parseBlueskyFeed(await r.json().catch(() => null));
        if (!bluesky) return json({ error: "No posts on that Bluesky account yet." }, 404);
        return json({ bluesky });
      }

      if (path === "/api/devto" && request.method === "GET") {
        // Newest real DEV article for a username (public API, no key).
        const user = (url.searchParams.get("user") || "").trim().toLowerCase();
        if (!/^[a-z0-9_]{1,30}$/.test(user))
          return json({ error: "Enter a valid DEV username." }, 400);
        const r = await fetch("https://dev.to/api/articles?username="
          + encodeURIComponent(user) + "&per_page=1",
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 900, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "DEV lookup unavailable right now." }, 502);
        const article = parseDevToArticles(await r.json().catch(() => null));
        if (!article) return json({ error: "No DEV articles for that username yet." }, 404);
        return json({ article });
      }

      if (path === "/api/youtube" && request.method === "GET") {
        // Newest real video from a channel RSS feed. Accepts the
        // channel id (UC...) or a channel URL containing it.
        const raw = (url.searchParams.get("channel") || "").trim();
        const channelId = /UC[A-Za-z0-9_-]{22}/.exec(raw)?.[0] || "";
        if (!channelId)
          return json({ error: "Enter your YouTube channel id (starts with UC) or channel URL." }, 400);
        const r = await fetch("https://www.youtube.com/feeds/videos.xml?channel_id="
          + channelId,
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 900, cacheEverything: true } }).catch(() => null);
        if (r?.status === 404) return json({ error: "YouTube channel not found." }, 404);
        if (!r?.ok) return json({ error: "YouTube lookup unavailable right now." }, 502);
        const video = parseYouTubeFeed((await r.text().catch(() => "")).slice(0, 1048576));
        if (!video) return json({ error: "No videos on that channel yet." }, 404);
        return json({ video });
      }


      if (path === "/api/hackernews" && request.method === "GET") {
        // Real Hacker News karma + submissions (public Firebase API).
        const user = (url.searchParams.get("user") || "").trim();
        if (!/^[A-Za-z0-9_.-]{2,32}$/.test(user))
          return json({ error: "Enter a valid Hacker News username." }, 400);
        const r = await fetch("https://hacker-news.firebaseio.com/v0/user/"
          + encodeURIComponent(user) + ".json",
          { headers: { "User-Agent": "Xyz-RPC" },
            cf: { cacheTtl: 900, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Hacker News lookup unavailable right now." }, 502);
        const hackernews = parseHackerNewsUser(await r.json().catch(() => null));
        if (!hackernews) return json({ error: "Hacker News user not found." }, 404);
        return json({ hackernews });
      }

      if (path === "/api/pypi" && request.method === "GET") {
        // Real last-week PyPI download count via PyPI Stats (no key).
        const pkg = (url.searchParams.get("package") || "").trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9._-]*$/.test(pkg) || pkg.length > 128)
          return json({ error: "Enter a valid PyPI package name." }, 400);
        const r = await fetch("https://pypistats.org/api/packages/"
          + encodeURIComponent(pkg) + "/recent",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
        if (r?.status === 404) return json({ error: "PyPI package not found." }, 404);
        if (!r?.ok) return json({ error: "PyPI lookup unavailable right now." }, 502);
        const pypi = parsePyPiDownloads(await r.json().catch(() => null));
        if (!pypi) return json({ error: "PyPI package not found." }, 404);
        return json({ pypi });
      }

      if (path === "/api/crates" && request.method === "GET") {
        // Real crates.io total + recent download counts (no key;
        // crates.io asks for a descriptive User-Agent).
        const crate = (url.searchParams.get("crate") || "").trim();
        if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(crate) || crate.length > 64)
          return json({ error: "Enter a valid crates.io crate name." }, 400);
        const r = await fetch("https://crates.io/api/v1/crates/"
          + encodeURIComponent(crate),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
        if (r?.status === 404) return json({ error: "Crate not found on crates.io." }, 404);
        if (!r?.ok) return json({ error: "crates.io lookup unavailable right now." }, 502);
        const crates = parseCratesIo(await r.json().catch(() => null));
        if (!crates) return json({ error: "Crate not found on crates.io." }, 404);
        return json({ crates });
      }

      if (path === "/api/docker" && request.method === "GET") {
        // Real Docker Hub pull + star counts (public API, no key).
        // Accepts "name", "namespace/name" or a hub.docker.com URL.
        const raw = (url.searchParams.get("image") || "").trim().toLowerCase()
          .replace(/^https?:\/\/hub\.docker\.com\/(?:r\/|_\/)?/, "")
          .replace(/\/+$/, "");
        const parts = raw.split("/");
        const [ns, name] = parts.length === 1 ? ["library", parts[0]]
          : parts.length === 2 ? parts : ["", ""];
        const seg = /^[a-z0-9][a-z0-9._-]*$/;
        if (!seg.test(ns) || !seg.test(name) || raw.length > 128)
          return json({ error: "Enter a Docker Hub image (e.g. nginx or user/app)." }, 400);
        const r = await fetch("https://hub.docker.com/v2/repositories/"
          + encodeURIComponent(ns) + "/" + encodeURIComponent(name) + "/",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
        if (r?.status === 404) return json({ error: "Docker Hub image not found." }, 404);
        if (!r?.ok) return json({ error: "Docker Hub lookup unavailable right now." }, 502);
        const docker = parseDockerHub(await r.json().catch(() => null));
        if (!docker) return json({ error: "Docker Hub image not found." }, 404);
        return json({ docker });
      }

      if (path === "/api/wikipedia" && request.method === "GET") {
        // Real Wikipedia edit count + join year (public API, no key).
        const user = (url.searchParams.get("user") || "").trim()
          .replace(/^user:/i, "").replace(/_/g, " ");
        if (!user || user.length > 85 || /[\[\]{}|<>#\/@]/.test(user))
          return json({ error: "Enter a valid Wikipedia username." }, 400);
        const r = await fetch("https://en.wikipedia.org/w/api.php?action=query"
          + "&list=users&usprop=editcount|registration&format=json&ususers="
          + encodeURIComponent(user),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "Wikipedia lookup unavailable right now." }, 502);
        const wikipedia = parseWikipediaUser(await r.json().catch(() => null));
        if (!wikipedia) return json({ error: "Wikipedia user not found." }, 404);
        return json({ wikipedia });
      }


      if (path === "/api/mastodon" && request.method === "GET") {
        // Newest real public Mastodon post. Handle: @user@instance.tld
        // (instance is user-supplied, so it goes through the same
        // public-https SSRF guard as webhook/backup URLs).
        const handle = (url.searchParams.get("handle") || "").trim()
          .replace(/^@/, "");
        const m = /^([A-Za-z0-9_.-]{1,64})@([A-Za-z0-9.-]{3,253})$/
          .exec(handle);
        if (!m || validatePublicHttpsUrl("https://" + m[2]).error)
          return json({ error: "Enter your Mastodon handle (e.g. @you@mastodon.social)." }, 400);
        const [, user, instance] = m;
        const head = { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
          cf: { cacheTtl: 300, cacheEverything: true } };
        const lr = await fetch("https://" + instance
          + "/api/v1/accounts/lookup?acct=" + encodeURIComponent(user),
          head).catch(() => null);
        if (lr?.status === 404)
          return json({ error: "Mastodon account not found on that instance." }, 404);
        if (!lr?.ok)
          return json({ error: "Mastodon lookup unavailable right now." }, 502);
        const account = await lr.json().catch(() => null);
        if (!account?.id)
          return json({ error: "Mastodon account not found on that instance." }, 404);
        const sr = await fetch("https://" + instance + "/api/v1/accounts/"
          + encodeURIComponent(account.id)
          + "/statuses?limit=5&exclude_replies=true&exclude_reblogs=true",
          head).catch(() => null);
        if (!sr?.ok)
          return json({ error: "Mastodon lookup unavailable right now." }, 502);
        const mastodon = parseMastodonStatus(account,
          await sr.json().catch(() => null));
        if (!mastodon)
          return json({ error: "No public posts found on that Mastodon account." }, 404);
        return json({ mastodon });
      }

      if (path === "/api/huggingface" && request.method === "GET") {
        // Real Hugging Face followers + model/space counts (public
        // API, no key). Works for a user or an organization name.
        const name = (url.searchParams.get("name") || "").trim()
          .replace(/^https?:\/\/huggingface\.co\//, "").replace(/\/+$/, "");
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(name))
          return json({ error: "Enter a Hugging Face username or organization." }, 400);
        const head = { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
          cf: { cacheTtl: 3600, cacheEverything: true } };
        let r = await fetch("https://huggingface.co/api/users/"
          + encodeURIComponent(name) + "/overview", head)
          .catch(() => null);
        if (r?.status === 404 || r?.status === 400)
          r = await fetch("https://huggingface.co/api/organizations/"
            + encodeURIComponent(name) + "/overview", head)
            .catch(() => null);
        if (r?.status === 404 || r?.status === 400)
          return json({ error: "Hugging Face user or organization not found." }, 404);
        if (!r?.ok)
          return json({ error: "Hugging Face lookup unavailable right now." }, 502);
        const huggingface = parseHuggingFaceOverview(
          await r.json().catch(() => null), name);
        if (!huggingface)
          return json({ error: "Hugging Face user or organization not found." }, 404);
        return json({ huggingface });
      }

      if (path === "/api/firefox" && request.method === "GET") {
        // Real Firefox add-on daily users + weekly downloads (AMO
        // public API, no key). Accepts a slug or an AMO URL.
        const slug = (url.searchParams.get("addon") || "").trim()
          .replace(/^https?:\/\/addons\.mozilla\.org\/(?:[a-z-]+\/)?firefox\/addon\//i, "")
          .replace(/\/+$/, "").toLowerCase();
        if (!/^[a-z0-9][a-z0-9._-]{0,127}$/.test(slug))
          return json({ error: "Enter a Firefox add-on slug or AMO URL." }, 400);
        const r = await fetch(
          "https://addons.mozilla.org/api/v5/addons/addon/"
          + encodeURIComponent(slug) + "/",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Firefox add-on not found." }, 404);
        if (!r?.ok)
          return json({ error: "Firefox add-on lookup unavailable right now." }, 502);
        const firefox = parseFirefoxAddon(
          await r.json().catch(() => null));
        if (!firefox)
          return json({ error: "Firefox add-on not found." }, 404);
        return json({ firefox });
      }

      if (path === "/api/wordpress" && request.method === "GET") {
        // Real WordPress plugin active installs + rating
        // (WordPress.org public API, no key). Slug or plugin URL.
        const slug = (url.searchParams.get("plugin") || "").trim()
          .replace(/^https?:\/\/wordpress\.org\/plugins\//i, "")
          .replace(/\/+$/, "").toLowerCase();
        if (!/^[a-z0-9][a-z0-9._-]{0,127}$/.test(slug))
          return json({ error: "Enter a WordPress plugin slug or URL." }, 400);
        const r = await fetch("https://api.wordpress.org/plugins/info/1.2/"
          + "?action=plugin_information&request%5Bslug%5D="
          + encodeURIComponent(slug),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (!r?.ok)
          return json({ error: "WordPress plugin lookup unavailable right now." }, 502);
        const wordpress = parseWordPressPlugin(
          await r.json().catch(() => null));
        if (!wordpress)
          return json({ error: "WordPress plugin not found." }, 404);
        return json({ wordpress });
      }

      if (path === "/api/rubygems" && request.method === "GET") {
        // Real RubyGems total + current-version download counts
        // (public API, no key).
        const gem = (url.searchParams.get("gem") || "").trim()
          .replace(/^https?:\/\/rubygems\.org\/gems\//i, "")
          .replace(/\/+$/, "");
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(gem))
          return json({ error: "Enter a RubyGems gem name." }, 400);
        const r = await fetch("https://rubygems.org/api/v1/gems/"
          + encodeURIComponent(gem) + ".json",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Gem not found on RubyGems." }, 404);
        if (!r?.ok)
          return json({ error: "RubyGems lookup unavailable right now." }, 502);
        const rubygems = parseRubyGems(await r.json().catch(() => null));
        if (!rubygems)
          return json({ error: "Gem not found on RubyGems." }, 404);
        return json({ rubygems });
      }

      if (path === "/api/gitlab" && request.method === "GET") {
        // Real GitLab project star + fork counts (public API, no
        // key). Accepts group/project (nested subgroups too) or a
        // gitlab.com URL.
        const project = (url.searchParams.get("project") || "").trim()
          .replace(/^https?:\/\/gitlab\.com\//i, "")
          .replace(/\/-\/.*$/, "").replace(/\/+$/, "")
          .replace(/\.git$/i, "");
        if (project.length > 256 || !/^[A-Za-z0-9][A-Za-z0-9._-]*(\/[A-Za-z0-9][A-Za-z0-9._-]*)+$/.test(project))
          return json({ error: "Enter a GitLab project (e.g. group/project) or URL." }, 400);
        const r = await fetch("https://gitlab.com/api/v4/projects/"
          + encodeURIComponent(project),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "GitLab project not found." }, 404);
        if (!r?.ok)
          return json({ error: "GitLab lookup unavailable right now." }, 502);
        const gitlab = parseGitLabProject(
          await r.json().catch(() => null));
        if (!gitlab)
          return json({ error: "GitLab project not found." }, 404);
        return json({ gitlab });
      }

      if (path === "/api/packagist" && request.method === "GET") {
        // Real Packagist total + monthly download counts (public
        // API, no key). Accepts vendor/package or a packagist.org
        // URL.
        const pkg = (url.searchParams.get("package") || "").trim()
          .replace(/^https?:\/\/packagist\.org\/packages\//i, "")
          .replace(/\/+$/, "").toLowerCase();
        if (!/^[a-z0-9][a-z0-9._-]{0,63}\/[a-z0-9][a-z0-9._-]{0,63}$/.test(pkg))
          return json({ error: "Enter a Packagist package (e.g. vendor/package) or URL." }, 400);
        const r = await fetch("https://packagist.org/packages/"
          + pkg.split("/").map(encodeURIComponent).join("/") + ".json",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Package not found on Packagist." }, 404);
        if (!r?.ok)
          return json({ error: "Packagist lookup unavailable right now." }, 502);
        const packagist = parsePackagist(
          await r.json().catch(() => null));
        if (!packagist)
          return json({ error: "Package not found on Packagist." }, 404);
        return json({ packagist });
      }

      if (path === "/api/nuget" && request.method === "GET") {
        // Real NuGet total download count (public search API, no
        // key). Accepts a package id or a nuget.org URL. Search can
        // return near matches, so the parser verifies the id.
        const pkg = (url.searchParams.get("package") || "").trim()
          .replace(/^https?:\/\/(?:www\.)?nuget\.org\/packages\//i, "")
          .replace(/\/.*$/, "");
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(pkg))
          return json({ error: "Enter a NuGet package id or URL." }, 400);
        const r = await fetch(
          "https://azuresearch-usnc.nuget.org/query?q=packageid:"
          + encodeURIComponent(pkg) + "&take=1",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (!r?.ok)
          return json({ error: "NuGet lookup unavailable right now." }, 502);
        const nuget = parseNuGet(await r.json().catch(() => null), pkg);
        if (!nuget)
          return json({ error: "Package not found on NuGet." }, 404);
        return json({ nuget });
      }

      if (path === "/api/homebrew" && request.method === "GET") {
        // Real Homebrew installs in the last 30 days (public API,
        // no key). Accepts a formula name or a formulae.brew.sh URL.
        const formula = (url.searchParams.get("formula") || "").trim()
          .replace(/^https?:\/\/formulae\.brew\.sh\/formula\//i, "")
          .replace(/\/+$/, "").toLowerCase();
        if (!/^[a-z0-9][a-z0-9@+._-]{0,127}$/.test(formula))
          return json({ error: "Enter a Homebrew formula name or URL." }, 400);
        const r = await fetch("https://formulae.brew.sh/api/formula/"
          + encodeURIComponent(formula) + ".json",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Formula not found on Homebrew." }, 404);
        if (!r?.ok)
          return json({ error: "Homebrew lookup unavailable right now." }, 502);
        const homebrew = parseHomebrew(
          await r.json().catch(() => null));
        if (!homebrew)
          return json({ error: "Formula not found on Homebrew." }, 404);
        return json({ homebrew });
      }

      if (path === "/api/codeberg" && request.method === "GET") {
        // Real Codeberg follower + following counts (public API,
        // no key). Accepts a username or a codeberg.org URL.
        const user = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/\/codeberg\.org\//i, "")
          .replace(/\/+$/, "");
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(user))
          return json({ error: "Enter a Codeberg username or URL." }, 400);
        const r = await fetch("https://codeberg.org/api/v1/users/"
          + encodeURIComponent(user),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Codeberg user not found." }, 404);
        if (!r?.ok)
          return json({ error: "Codeberg lookup unavailable right now." }, 502);
        const codeberg = parseCodebergUser(
          await r.json().catch(() => null));
        if (!codeberg)
          return json({ error: "Codeberg user not found." }, 404);
        return json({ codeberg });
      }

      if (path === "/api/discord-invite" && request.method === "GET") {
        // Real Discord server member + online counts from a public
        // invite (official API, no key). Accepts an invite code,
        // a discord.gg link or a discord.com/invite link.
        const code = (url.searchParams.get("invite") || "").trim()
          .replace(/^https?:\/\/(?:www\.)?discord(?:\.gg|\.com\/invite)\//i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9-]{2,64}$/.test(code))
          return json({ error: "Enter a Discord invite link or code." }, 400);
        const r = await fetch("https://discord.com/api/v10/invites/"
          + encodeURIComponent(code) + "?with_counts=true",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 900, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Discord invite not found or expired." }, 404);
        if (!r?.ok)
          return json({ error: "Discord lookup unavailable right now." }, 502);
        const discord = parseDiscordInvite(
          await r.json().catch(() => null));
        if (!discord)
          return json({ error: "Discord invite not found or expired." }, 404);
        return json({ discord });
      }

      if (path === "/api/openvsx" && request.method === "GET") {
        // Real Open VSX extension download count (public API, no
        // key). Accepts namespace/name or an open-vsx.org URL.
        const ext = (url.searchParams.get("extension") || "").trim()
          .replace(/^https?:\/\/open-vsx\.org\/extension\//i, "")
          .replace(/\/+$/, "");
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}\/[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(ext))
          return json({ error: "Enter an Open VSX extension (e.g. namespace/name) or URL." }, 400);
        const r = await fetch("https://open-vsx.org/api/"
          + ext.split("/").map(encodeURIComponent).join("/"),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Extension not found on Open VSX." }, 404);
        if (!r?.ok)
          return json({ error: "Open VSX lookup unavailable right now." }, 502);
        const openvsx = parseOpenVsx(await r.json().catch(() => null));
        if (!openvsx)
          return json({ error: "Extension not found on Open VSX." }, 404);
        return json({ openvsx });
      }

      if (path === "/api/flathub" && request.method === "GET") {
        // Real Flathub total install count (public API, no key).
        // Accepts an app id or a flathub.org URL. The appstream
        // name lookup is best-effort; installs decide success.
        const app = (url.searchParams.get("app") || "").trim()
          .replace(/^https?:\/\/flathub\.org\/(?:apps\/|app\/)?/i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{2,127}$/.test(app)
          || !app.includes("."))
          return json({ error: "Enter a Flathub app id (e.g. org.mozilla.firefox) or URL." }, 400);
        const opts = { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
          cf: { cacheTtl: 3600, cacheEverything: true } };
        const [r, meta] = await Promise.all([
          fetch("https://flathub.org/api/v2/stats/"
            + encodeURIComponent(app), opts).catch(() => null),
          fetch("https://flathub.org/api/v2/appstream/"
            + encodeURIComponent(app), opts).catch(() => null),
        ]);
        if (r?.status === 404)
          return json({ error: "App not found on Flathub." }, 404);
        if (!r?.ok)
          return json({ error: "Flathub lookup unavailable right now." }, 502);
        const flathub = parseFlathub(await r.json().catch(() => null),
          meta?.ok ? await meta.json().catch(() => null) : null, app);
        if (!flathub)
          return json({ error: "App not found on Flathub." }, 404);
        return json({ flathub });
      }

      if (path === "/api/jetbrains" && request.method === "GET") {
        // Real JetBrains Marketplace plugin download count (public
        // API, no key). Accepts a plugin id or a
        // plugins.jetbrains.com/plugin/<id>-<name> URL.
        const raw = (url.searchParams.get("plugin") || "").trim();
        const m = raw.match(/(?:plugins\.jetbrains\.com\/plugin\/)?(\d{1,10})(?:[-/?#].*)?$/);
        if (!m)
          return json({ error: "Enter a JetBrains plugin id or URL." }, 400);
        const r = await fetch("https://plugins.jetbrains.com/api/plugins/"
          + m[1],
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Plugin not found on JetBrains Marketplace." }, 404);
        if (!r?.ok)
          return json({ error: "JetBrains lookup unavailable right now." }, 502);
        const jetbrains = parseJetBrainsPlugin(
          await r.json().catch(() => null));
        if (!jetbrains)
          return json({ error: "Plugin not found on JetBrains Marketplace." }, 404);
        return json({ jetbrains });
      }

      if (path === "/api/atcoder" && request.method === "GET") {
        // Real AtCoder rating from the public rating history (no
        // key). Accepts a username or an atcoder.jp/users URL.
        const user = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/\/atcoder\.jp\/users\//i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9_]{1,64}$/.test(user))
          return json({ error: "Enter an AtCoder username or URL." }, 400);
        const r = await fetch("https://atcoder.jp/users/"
          + encodeURIComponent(user) + "/history/json",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (!r?.ok)
          return json({ error: "AtCoder lookup unavailable right now." }, 502);
        const atcoder = parseAtCoderHistory(
          await r.json().catch(() => null), user);
        if (!atcoder)
          return json({ error: "No rated AtCoder contests found for that user." }, 404);
        return json({ atcoder });
      }

      if (path === "/api/modrinth" && request.method === "GET") {
        // Real Modrinth downloads/followers (public API, no key).
        // Accepts a project slug or a modrinth.com URL.
        const project = (url.searchParams.get("project") || "").trim()
          .replace(/^https?:\/\/modrinth\.com\/[a-z]+\//i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9_-]{1,128}$/.test(project))
          return json({ error: "Enter a Modrinth project slug or URL." }, 400);
        const r = await fetch("https://api.modrinth.com/v2/project/"
          + encodeURIComponent(project),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Project not found on Modrinth." }, 404);
        if (!r?.ok)
          return json({ error: "Modrinth lookup unavailable right now." }, 502);
        const modrinth = parseModrinthProject(
          await r.json().catch(() => null));
        if (!modrinth)
          return json({ error: "Project not found on Modrinth." }, 404);
        return json({ modrinth });
      }

      if (path === "/api/minecraft" && request.method === "GET") {
        // Real Minecraft server state + player count (mcsrvstat.us,
        // no key). Accepts a server address, optional :port.
        const server = (url.searchParams.get("server") || "").trim()
          .toLowerCase();
        if (!/^[a-z0-9][a-z0-9.-]{0,127}(:\d{1,5})?$/.test(server)
          || server.includes(".."))
          return json({ error: "Enter a Minecraft server address." }, 400);
        const r = await fetch("https://api.mcsrvstat.us/3/"
          + encodeURIComponent(server),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 120, cacheEverything: true } })
          .catch(() => null);
        if (!r?.ok)
          return json({ error: "Minecraft lookup unavailable right now." }, 502);
        const minecraft = parseMinecraftServer(
          await r.json().catch(() => null), server);
        if (!minecraft)
          return json({ error: "Minecraft lookup unavailable right now." }, 502);
        return json({ minecraft });
      }

      if (path === "/api/aur" && request.method === "GET") {
        // Real AUR votes/popularity (public RPC, no key). Accepts a
        // package name or an aur.archlinux.org URL.
        const pkg = (url.searchParams.get("package") || "").trim()
          .replace(/^https?:\/\/aur\.archlinux\.org\/packages\//i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9@._+-]{1,128}$/.test(pkg))
          return json({ error: "Enter an AUR package name or URL." }, 400);
        const r = await fetch("https://aur.archlinux.org/rpc/v5/info/"
          + encodeURIComponent(pkg),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (!r?.ok)
          return json({ error: "AUR lookup unavailable right now." }, 502);
        const aur = parseAurPackage(await r.json().catch(() => null));
        if (!aur)
          return json({ error: "Package not found on the AUR." }, 404);
        return json({ aur });
      }

      if (path === "/api/kick" && request.method === "GET") {
        // Real Kick follower count + live state (public API, no key).
        // Accepts a channel slug or a kick.com URL.
        const channel = (url.searchParams.get("channel") || "").trim()
          .replace(/^https?:\/(\/)?(www\.)?kick\.com\//i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(channel))
          return json({ error: "Enter a Kick channel name or URL." }, 400);
        const r = await fetch("https://kick.com/api/v2/channels/"
          + encodeURIComponent(channel),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 300, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Channel not found on Kick." }, 404);
        if (!r?.ok)
          return json({ error: "Kick lookup unavailable right now." }, 502);
        const kick = parseKickChannel(await r.json().catch(() => null));
        if (!kick)
          return json({ error: "Channel not found on Kick." }, 404);
        return json({ kick });
      }

      if (path === "/api/mixcloud" && request.method === "GET") {
        // Real Mixcloud followers/shows (public API, no key).
        // Accepts a username or a mixcloud.com URL.
        const user = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/(\/)?(www\.)?mixcloud\.com\//i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(user))
          return json({ error: "Enter a Mixcloud username or URL." }, 400);
        const r = await fetch("https://api.mixcloud.com/"
          + encodeURIComponent(user) + "/",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "User not found on Mixcloud." }, 404);
        if (!r?.ok)
          return json({ error: "Mixcloud lookup unavailable right now." }, 502);
        const mixcloud = parseMixcloudUser(
          await r.json().catch(() => null));
        if (!mixcloud)
          return json({ error: "User not found on Mixcloud." }, 404);
        return json({ mixcloud });
      }


      if (path === "/api/dailymotion" && request.method === "GET") {
        // Real Dailymotion followers/videos/views (public API, no key).
        // Accepts a username or a dailymotion.com URL.
        const user = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/\/(www\.)?dailymotion\.com\//i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(user))
          return json({ error: "Enter a Dailymotion username or URL." }, 400);
        const r = await fetch("https://api.dailymotion.com/user/"
          + encodeURIComponent(user)
          + "?fields=username,screenname,followers_total,videos_total,"
          + "views_total,avatar_240_url",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "User not found on Dailymotion." }, 404);
        if (!r?.ok)
          return json({ error: "Dailymotion lookup unavailable right now." }, 502);
        const dailymotion = parseDailymotionUser(
          await r.json().catch(() => null));
        if (!dailymotion)
          return json({ error: "User not found on Dailymotion." }, 404);
        return json({ dailymotion });
      }

      if (path === "/api/hex" && request.method === "GET") {
        // Real Hex.pm download counts (public API, no key). Accepts a
        // package name or a hex.pm URL.
        const pkg = (url.searchParams.get("package") || "").trim()
          .replace(/^https?:\/\/hex\.pm\/packages\//i, "")
          .replace(/[/?#].*$/, "").toLowerCase();
        if (!/^[a-z0-9_]{1,64}$/.test(pkg))
          return json({ error: "Enter a Hex.pm package name or URL." }, 400);
        const r = await fetch("https://hex.pm/api/packages/"
          + encodeURIComponent(pkg),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Package not found on Hex.pm." }, 404);
        if (!r?.ok)
          return json({ error: "Hex.pm lookup unavailable right now." }, 502);
        const hex = parseHexPackage(await r.json().catch(() => null));
        if (!hex)
          return json({ error: "Package not found on Hex.pm." }, 404);
        return json({ hex });
      }

      if (path === "/api/pubdev" && request.method === "GET") {
        // Real pub.dev likes + 30-day downloads (public API, no key).
        // Accepts a package name or a pub.dev URL.
        const pkg = (url.searchParams.get("package") || "").trim()
          .replace(/^https?:\/\/pub\.dev\/packages\//i, "")
          .replace(/[/?#].*$/, "").toLowerCase();
        if (!/^[a-z0-9_]{1,64}$/.test(pkg))
          return json({ error: "Enter a pub.dev package name or URL." }, 400);
        const r = await fetch("https://pub.dev/api/packages/"
          + encodeURIComponent(pkg) + "/score",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Package not found on pub.dev." }, 404);
        if (!r?.ok)
          return json({ error: "pub.dev lookup unavailable right now." }, 502);
        const pubdev = parsePubDevScore(
          await r.json().catch(() => null), pkg);
        if (!pubdev)
          return json({ error: "Package not found on pub.dev." }, 404);
        return json({ pubdev });
      }

      if (path === "/api/terraform" && request.method === "GET") {
        // Real Terraform Registry module downloads (public API, no
        // key). Accepts namespace/name/provider or a registry URL.
        const parts = (url.searchParams.get("module") || "").trim()
          .replace(/^https?:\/\/registry\.terraform\.io\/modules\//i, "")
          .replace(/[?#].*$/, "").split("/").filter(Boolean).slice(0, 3);
        if (parts.length !== 3
          || !parts.every(p => /^[A-Za-z0-9_-]{1,128}$/.test(p)))
          return json({ error: "Enter a module as namespace/name/provider or a registry URL." }, 400);
        const r = await fetch(
          "https://registry.terraform.io/v1/modules/"
          + parts.map(encodeURIComponent).join("/"),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Module not found on the Terraform Registry." }, 404);
        if (!r?.ok)
          return json({ error: "Terraform Registry lookup unavailable right now." }, 502);
        const terraform = parseTerraformModule(
          await r.json().catch(() => null));
        if (!terraform)
          return json({ error: "Module not found on the Terraform Registry." }, 404);
        return json({ terraform });
      }

      if (path === "/api/hangar" && request.method === "GET") {
        // Real Hangar (PaperMC) downloads/stars (public API, no key).
        // Accepts a project slug, owner/slug, or a hangar URL.
        const parts = (url.searchParams.get("project") || "").trim()
          .replace(/^https?:\/\/hangar\.papermc\.io\//i, "")
          .replace(/[?#].*$/, "").split("/").filter(Boolean).slice(0, 2);
        if (!parts.length || parts.length > 2
          || !parts.every(p => /^[A-Za-z0-9_-]{1,128}$/.test(p)))
          return json({ error: "Enter a Hangar project slug or URL." }, 400);
        const r = await fetch("https://hangar.papermc.io/api/v1/projects/"
          + parts.map(encodeURIComponent).join("/"),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Project not found on Hangar." }, 404);
        if (!r?.ok)
          return json({ error: "Hangar lookup unavailable right now." }, 502);
        const hangar = parseHangarProject(
          await r.json().catch(() => null));
        if (!hangar)
          return json({ error: "Project not found on Hangar." }, 404);
        return json({ hangar });
      }

      if (path === "/api/spigot" && request.method === "GET") {
        // Real SpigotMC resource downloads (Spiget public API, no
        // key). Accepts a resource id or a spigotmc.org URL.
        const raw = (url.searchParams.get("resource") || "").trim();
        const m = raw.match(/(?:^|\.)(\d{1,10})(?:\/|$)/)
          || raw.match(/^(\d{1,10})$/);
        if (!m)
          return json({ error: "Enter a SpigotMC resource id or URL." }, 400);
        const r = await fetch("https://api.spiget.org/v2/resources/" + m[1],
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Resource not found on SpigotMC." }, 404);
        if (!r?.ok)
          return json({ error: "SpigotMC lookup unavailable right now." }, 502);
        const spigot = parseSpigotResource(
          await r.json().catch(() => null), m[1]);
        if (!spigot)
          return json({ error: "Resource not found on SpigotMC." }, 404);
        return json({ spigot });
      }

      if (path === "/api/audius" && request.method === "GET") {
        // Real Audius followers/tracks (public API, no key).
        // Accepts a handle or an audius.co URL.
        const handle = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/\/(www\.)?audius\.co\//i, "")
          .replace(/[/?#].*$/, "").replace(/^@/, "");
        if (!/^[A-Za-z0-9_.-]{1,64}$/.test(handle))
          return json({ error: "Enter an Audius handle or URL." }, 400);
        const r = await fetch("https://api.audius.co/v1/users/handle/"
          + encodeURIComponent(handle),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "User not found on Audius." }, 404);
        if (!r?.ok)
          return json({ error: "Audius lookup unavailable right now." }, 502);
        const audius = parseAudiusUser(await r.json().catch(() => null));
        if (!audius)
          return json({ error: "User not found on Audius." }, 404);
        return json({ audius });
      }

      if (path === "/api/inaturalist" && request.method === "GET") {
        // Real iNaturalist observations/species (public API, no key).
        // Accepts a login or an inaturalist.org/people URL.
        const login = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/\/(www\.)?inaturalist\.org\/people\//i, "")
          .replace(/[/?#].*$/, "").toLowerCase();
        if (!/^[a-z0-9_-]{1,64}$/.test(login))
          return json({ error: "Enter an iNaturalist login or URL." }, 400);
        const r = await fetch("https://api.inaturalist.org/v1/users/"
          + encodeURIComponent(login),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "User not found on iNaturalist." }, 404);
        if (!r?.ok)
          return json({ error: "iNaturalist lookup unavailable right now." }, 502);
        const inaturalist = parseINaturalistUser(
          await r.json().catch(() => null));
        if (!inaturalist)
          return json({ error: "User not found on iNaturalist." }, 404);
        return json({ inaturalist });
      }

      if (path === "/api/opencollective" && request.method === "GET") {
        // Real Open Collective balance/backers (public JSON, no key).
        // Accepts a collective slug or an opencollective.com URL.
        const slug = (url.searchParams.get("collective") || "").trim()
          .replace(/^https?:\/\/opencollective\.com\//i, "")
          .replace(/[/?#].*$/, "").toLowerCase();
        if (!/^[a-z0-9_-]{1,128}$/.test(slug))
          return json({ error: "Enter an Open Collective slug or URL." }, 400);
        const r = await fetch("https://opencollective.com/"
          + encodeURIComponent(slug) + ".json",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Collective not found on Open Collective." }, 404);
        if (!r?.ok)
          return json({ error: "Open Collective lookup unavailable right now." }, 502);
        const opencollective = parseOpenCollective(
          await r.json().catch(() => null));
        if (!opencollective)
          return json({ error: "Collective not found on Open Collective." }, 404);
        return json({ opencollective });
      }

      if (path === "/api/puppet" && request.method === "GET") {
        // Real Puppet Forge module downloads (public API, no key).
        // Accepts owner-module, owner/module, or a forge URL.
        const slug = (url.searchParams.get("module") || "").trim()
          .replace(/^https?:\/\/forge\.puppet\.com\/modules\//i, "")
          .replace(/[?#].*$/, "").replace(/\/+$/, "")
          .split("/").filter(Boolean).join("-").toLowerCase();
        if (!/^[a-z0-9_]+-[a-z0-9_]+$/.test(slug))
          return json({ error: "Enter a Puppet module as owner-module or a Forge URL." }, 400);
        const r = await fetch("https://forgeapi.puppet.com/v3/modules/"
          + encodeURIComponent(slug),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Module not found on Puppet Forge." }, 404);
        if (!r?.ok)
          return json({ error: "Puppet Forge lookup unavailable right now." }, 502);
        const puppet = parsePuppetModule(
          await r.json().catch(() => null));
        if (!puppet)
          return json({ error: "Module not found on Puppet Forge." }, 404);
        return json({ puppet });
      }


      if (path === "/api/github-user" && request.method === "GET") {
        // Real GitHub followers/repos (public API, no key).
        // Accepts a username or a github.com URL.
        const user = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
          .replace(/[/?#].*$/, "").replace(/^@/, "");
        if (!/^[A-Za-z0-9-]{1,39}$/.test(user))
          return json({ error: "Enter a GitHub username or URL." }, 400);
        const r = await fetch("https://api.github.com/users/"
          + encodeURIComponent(user),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)",
              Accept: "application/vnd.github+json" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "User not found on GitHub." }, 404);
        if (!r?.ok)
          return json({ error: "GitHub lookup unavailable right now." }, 502);
        const github = parseGitHubUser(await r.json().catch(() => null));
        if (!github)
          return json({ error: "User not found on GitHub." }, 404);
        return json({ github });
      }

      if (path === "/api/tetrio" && request.method === "GET") {
        // Real TETR.IO XP/games (public API, no key).
        // Accepts a username or a ch.tetr.io URL.
        const user = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/\/ch\.tetr\.io\/u\//i, "")
          .replace(/[/?#].*$/, "").toLowerCase();
        if (!/^[a-z0-9_-]{1,64}$/.test(user))
          return json({ error: "Enter a TETR.IO username or URL." }, 400);
        const r = await fetch("https://ch.tetr.io/api/users/"
          + encodeURIComponent(user),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "User not found on TETR.IO." }, 404);
        if (!r?.ok)
          return json({ error: "TETR.IO lookup unavailable right now." }, 502);
        const tetrio = parseTetrioUser(await r.json().catch(() => null));
        if (!tetrio)
          return json({ error: "User not found on TETR.IO." }, 404);
        return json({ tetrio });
      }

      if (path === "/api/jsr" && request.method === "GET") {
        // Real JSR package score/dependents (public API, no key).
        // Accepts @scope/name or a jsr.io URL.
        const pkg = (url.searchParams.get("package") || "").trim()
          .replace(/^https?:\/\/jsr\.io\//i, "")
          .replace(/[?#].*$/, "").replace(/\/+$/, "");
        const m = pkg.match(/^@([a-z0-9_-]+)\/([a-z0-9_-]+)$/i);
        if (!m)
          return json({ error: "Enter a JSR package as @scope/name or a jsr.io URL." }, 400);
        const r = await fetch("https://api.jsr.io/scopes/"
          + encodeURIComponent(m[1].toLowerCase()) + "/packages/"
          + encodeURIComponent(m[2].toLowerCase()),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (r?.status === 404)
          return json({ error: "Package not found on JSR." }, 404);
        if (!r?.ok)
          return json({ error: "JSR lookup unavailable right now." }, 502);
        const jsr = parseJsrPackage(await r.json().catch(() => null));
        if (!jsr)
          return json({ error: "Package not found on JSR." }, 404);
        return json({ jsr });
      }

      if (path === "/api/wp-theme" && request.method === "GET") {
        // Real WordPress.org theme installs (public API, no key).
        // Accepts a theme slug or a wordpress.org/themes URL.
        const slug = (url.searchParams.get("theme") || "").trim()
          .replace(/^https?:\/\/wordpress\.org\/themes\//i, "")
          .replace(/[/?#].*$/, "").toLowerCase();
        if (!/^[a-z0-9_-]{1,128}$/.test(slug))
          return json({ error: "Enter a WordPress theme slug or URL." }, 400);
        const r = await fetch("https://api.wordpress.org/themes/info/1.2/"
          + "?action=theme_information&request%5Bslug%5D="
          + encodeURIComponent(slug)
          + "&request%5Bfields%5D%5Bactive_installs%5D=1"
          + "&request%5Bfields%5D%5Bdownloaded%5D=1",
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (!r?.ok)
          return json({ error: "WordPress lookup unavailable right now." }, 502);
        const theme = parseWordPressTheme(
          await r.json().catch(() => null));
        if (!theme)
          return json({ error: "Theme not found on WordPress.org." }, 404);
        return json({ theme });
      }

      if (path === "/api/ogs" && request.method === "GET") {
        // Real Online Go Server rating (public API, no key).
        // Accepts a username or an online-go.com URL.
        const user = (url.searchParams.get("user") || "").trim()
          .replace(/^https?:\/\/(www\.)?online-go\.com\/player\/\d+\//i, "")
          .replace(/[/?#].*$/, "");
        if (!/^[A-Za-z0-9_.-]{1,64}$/.test(user))
          return json({ error: "Enter an OGS username or profile URL." }, 400);
        const r = await fetch("https://online-go.com/api/v1/players?username="
          + encodeURIComponent(user),
          { headers: { "User-Agent": "Xyz-RPC (https://zero0.in)" },
            cf: { cacheTtl: 3600, cacheEverything: true } })
          .catch(() => null);
        if (!r?.ok)
          return json({ error: "OGS lookup unavailable right now." }, 502);
        const ogs = parseOgsPlayer(await r.json().catch(() => null));
        if (!ogs)
          return json({ error: "Player not found on OGS." }, 404);
        return json({ ogs });
      }

      if (path === "/api/city" && request.method === "GET") {
        // City search for the Config section (Open-Meteo geocoding, free,
        // no key). Returns timezone + coordinates with each result.
        const q = (url.searchParams.get("q") || "").trim();
        if (q.length < 2) return json({ cities: [] });
        const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?name="
          + encodeURIComponent(q) + "&count=6&language=en&format=json",
          { cf: { cacheTtl: 86400, cacheEverything: true } }).catch(() => null);
        if (!r?.ok) return json({ error: "city search unavailable" }, 502);
        const j = await r.json().catch(() => null);
        return json({ cities: (j?.results || []).map((c) => ({
          city: c.name, country: c.country || "", admin1: c.admin1 || "",
          timezone: c.timezone || "", latitude: c.latitude, longitude: c.longitude,
        })) });
      }

      if (path === "/api/me" && request.method === "GET")
        return json({ profile: record.profile, config: record.config, active: record.active,
                      config_version: record.config_updated_at || 0,
                      started_at: record.started_at, last_error: record.last_error || null,
                      quiet: !!record.active && !!record.quiet,
                      quiet_next: nextQuietTransition(record.config, Date.now()),
                      autostop_next: record.active
                        ? autostopDeadline(record.config, record.started_at, Date.now())
                        : null,
                      next_scheduled_switch: nextScheduleEntry(record.config, Date.now()),
                      profiles: Object.keys(normalizeProfiles(record.profiles)),
                      api_token: { exists: !!record.api_token?.hash,
                        created_at: record.api_token?.created_at || null },
                      share_enabled: !!record.share_enabled,
                      share_slug: record.custom_slug || "",
                      webhook_url: record.webhook_url || "",
                      share_path: record.custom_slug
                        ? "/u/" + record.custom_slug
                        : shareSlug(record.profile?.username)
                        ? "/u/" + shareSlug(record.profile.username) : "/u/" + id,
                      is_owner: !!env.OWNER_DISCORD_ID
                        && id === String(env.OWNER_DISCORD_ID),
                      spotify: { configured: spotifyConfigured(env),
                        connected: !!record.spotify?.access_token,
                        connected_at: record.spotify?.connected_at || null },
                      history: normalizeStatusHistory(record.history),
                      echoed: echoedOf(record), echoed_custom: record.last_echo_custom || null });

      if (path === "/api/admin/stats" && request.method === "GET") {
        if (!env.OWNER_DISCORD_ID || id !== String(env.OWNER_DISCORD_ID))
          return json({ error: "not found" }, 404);
        const countKeys = async (prefix) => {
          let n = 0, cursor;
          do {
            const page = await env.RPC_KV.list({ prefix, cursor });
            n += page.keys.length;
            cursor = page.list_complete ? null : page.cursor;
          } while (cursor);
          return n;
        };
        const [users, active, sharePages] = await Promise.all([
          countKeys("user:"), countKeys("active:"), countKeys("share:")]);
        return json({ users, active, share_pages: sharePages,
          spotify_configured: spotifyConfigured(env),
          time: new Date().toISOString() });
      }

      const starting = path === "/api/start" && request.method === "POST";
      // Start may carry the draft so that validation and activation use
      // one snapshot and a single user write. Bodyless clients still work.
      if ((path === "/api/config" && request.method === "PUT") || (starting && request.body)) {
        const input = await request.json().catch(() => null);
        if (!input || typeof input !== "object" || Array.isArray(input))
          return json({ error: "Expected a configuration object." }, 400);
        const cfg = normalizeConfig(input);
        const errors = validateConfig(cfg);
        if (errors.length) return json({ errors }, 400);
        if (JSON.stringify(cfg.profile_schedule)
            !== JSON.stringify(record.config?.profile_schedule || []))
          record.schedule_fired = null; // edited: catch up at next heartbeat
        const prevConfig = record.config;
        record.config = cfg;
        record.config_updated_at = Date.now();
        const prevActive = !!record.active;
        if (starting) return startPresence(env, id, record);
        maybeResetTimer(record, prevConfig);
        const { applied, retryAfter } = await applyIfActive(env, id, record);
        // Last-write-wins: if a newer save landed while we applied, keep it.
        const latestPut = await loadUser(env, id).catch(() => null);
        if (latestPut && isNewerConfig(latestPut, record)) {
          const merged = mergeHeartbeatRecord(record, latestPut).record;
          await saveUser(env, id, merged, prevActive);
          return json({ ok: true, config: merged.config, config_version: merged.config_updated_at, applied, active: !!merged.active, quiet: !!merged.quiet, started_at: merged.started_at,
                        autostop_next: merged.active
                          ? autostopDeadline(merged.config, merged.started_at, Date.now())
                          : null,
                        retry_after: retryAfter, last_error: merged.last_error || null,
                        echoed: echoedOf(merged), echoed_custom: merged.last_echo_custom || null });
        }
        if (applied) pushStatusHistory(record, "applied");
        await saveUser(env, id, record, prevActive);
        return json({ ok: true, config: cfg, config_version: record.config_updated_at, applied, active: !!record.active, quiet: !!record.quiet, started_at: record.started_at,
                      autostop_next: record.active
                        ? autostopDeadline(cfg, record.started_at, Date.now())
                        : null,
                      retry_after: retryAfter, last_error: record.last_error || null,
                      echoed: echoedOf(record), echoed_custom: record.last_echo_custom || null });
      }

      let body;
      if (request.method === "POST" && (path === "/api/profiles" || path.startsWith("/api/profiles/"))) {
        body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body))
          return json({ error: "Expected a profile object." }, 400);
      }

      // Saved profiles: named config snapshots, one-click switching.
      // Saving/deleting bumps config_updated_at too — it is the record's
      // last-write-wins clock, so a concurrent heartbeat merge can never
      // write back a stale record that wipes the profiles.
      if (path === "/api/profiles" && request.method === "POST") {
        const name = typeof body.name === "string" ? body.name.trim() : "";
        const nameError = validateProfileName(name);
        if (nameError) return json({ error: nameError }, 400);
        const cfg = normalizeConfig(body.config || record.config || {});
        const errors = validateConfig(cfg);
        if (errors.length) return json({ errors }, 400);
        const profiles = normalizeProfiles(record.profiles);
        if (!(name in profiles) && Object.keys(profiles).length >= MAX_PROFILES)
          return json({ error: `profile limit reached (${MAX_PROFILES}) — delete one first` }, 400);
        cfg.profile_schedule = []; // schedule lives in the main config only
        profiles[name] = cfg;
        record.profiles = profiles;
        record.config_updated_at = Date.now();
        await saveUser(env, id, record, !!record.active);
        return json({ ok: true, config_version: record.config_updated_at, profiles: Object.keys(profiles) });
      }

      if (path === "/api/profiles/delete" && request.method === "POST") {
        const result = deleteProfile(record.profiles, record.config,
                                     record.schedule_fired,
                                     body.name, Date.now());
        if (result.error) return json({ error: result.error }, 404);
        // Its scheduled switches go with it, so the clock never
        // switches to a profile that no longer exists; the current
        // status sticks until the next boundary. Live status untouched.
        record.profiles = result.profiles;
        record.config = result.config;
        record.schedule_fired = result.schedule_fired;
        record.config_updated_at = Date.now();
        await saveUser(env, id, record, !!record.active);
        return json({ ok: true, config_version: record.config_updated_at, config: record.config,
                      schedule_removed: result.schedule_removed,
                      profiles: Object.keys(result.profiles) });
      }

      if (path === "/api/profiles/rename" && request.method === "POST") {
        const result = renameProfile(record.profiles, record.config,
                                     record.schedule_fired,
                                     body.name, body.new_name);
        if (result.error)
          return json({ error: result.error },
                      result.error === "no such profile" ? 404 : 400);
        // Schedule references + fired boundary follow the rename, so
        // the clock keeps switching to the same setup under its new
        // name and a manual switch keeps sticking. Live status is
        // untouched — only names changed.
        record.profiles = result.profiles;
        record.config = result.config;
        record.schedule_fired = result.schedule_fired;
        record.config_updated_at = Date.now();
        await saveUser(env, id, record, !!record.active);
        return json({ ok: true, config_version: record.config_updated_at, name: String(body.new_name).trim(),
                      old_name: String(body.name).trim(),
                      schedule_refs: result.schedule_refs,
                      config: record.config,
                      profiles: Object.keys(result.profiles) });
      }

      if (path === "/api/profiles/duplicate" && request.method === "POST") {
        const result = duplicateProfile(record.profiles,
                                        body.name, body.new_name);
        if (result.error)
          return json({ error: result.error },
                      result.error === "no such profile" ? 404 : 400);
        // A copy is a new setup, not a moved one: live status and
        // profile schedule stay exactly as they are, and scheduled
        // switches keep pointing at the original.
        record.profiles = result.profiles;
        record.config_updated_at = Date.now();
        await saveUser(env, id, record, !!record.active);
        return json({ ok: true, config_version: record.config_updated_at, name: String(body.new_name).trim(),
                      source_name: String(body.name).trim(),
                      profiles: Object.keys(result.profiles) });
      }

      if (path === "/api/profiles/apply" && request.method === "POST") {
        const name = typeof body.name === "string" ? body.name.trim() : "";
        const profiles = normalizeProfiles(record.profiles);
        if (!(name in profiles)) return json({ error: "no such profile" }, 404);
        record.profiles = profiles;
        const prevProfileConfig = record.config;
        // Manual switch must not delete the schedule; it fires again
        // at the next boundary, and until then this choice sticks.
        record.config = { ...profiles[name],
          profile_schedule: record.config?.profile_schedule || [] };
        maybeResetTimer(record, prevProfileConfig);
        // A manual switch can land after the boundary but before cron.
        // Consume that boundary using the newly selected profile's timezone.
        record.schedule_fired = dueScheduleEntry(record.config, Date.now())?.key ?? null;
        record.config_updated_at = Date.now();
        const prevActive = !!record.active;
        const { record: appliedRecord, applied, retryAfter } =
          await applyIfActive(env, id, record);
        record = appliedRecord;
        await saveUser(env, id, record, prevActive);
        return json({ ok: true, config: record.config, config_version: record.config_updated_at, applied,
                      active: !!record.active, quiet: !!record.quiet, retry_after: retryAfter,
                      started_at: record.started_at,
                      profiles: Object.keys(profiles),
                      last_error: record.last_error || null,
                      echoed: echoedOf(record), echoed_custom: record.last_echo_custom || null });
      }

      // Backup: download the whole setup (config + profiles) as one JSON
      // file, or import one back. Import replaces config and profiles
      // (all-or-nothing, validated in parseBackup) and applies live when
      // the status is on, respecting quiet hours like a profile switch.
      if (path === "/api/backup" && request.method === "GET") {
        const backup = makeBackup(record.config, record.profiles);
        return new Response(JSON.stringify(backup, null, 2), {
          headers: {
            "Content-Type": "application/json",
            "Content-Disposition":
              'attachment; filename="xyz-rpc-backup.json"',
          },
        });
      }

      if ((path === "/api/backup/import" || path === "/api/backup/import-url")
          && request.method === "POST") {
        // import-url: fetch a hosted backup JSON (SSRF-guarded, same
        // 256 KB cap + parseBackup validation as a file import).
        let text;
        if (path === "/api/backup/import-url") {
          const input = await request.json().catch(() => null);
          const check = validatePublicHttpsUrl(input?.url, "Backup", 1000);
          if (check.error || !check.url)
            return json({ error: check.error || "Paste the https URL of your backup JSON." }, 400);
          const r = await fetch(check.url,
            { headers: { "User-Agent": "Xyz-RPC" }, redirect: "follow" }).catch(() => null);
          if (!r?.ok) return json({ error: "Could not fetch that backup URL." }, 502);
          text = await r.text().catch(() => "");
        } else {
          text = await request.text().catch(() => "");
        }
        if (text.length > 262144)
          return json({ error: "backup file too large (max 256 KB)" }, 413);
        let parsed;
        try { parsed = JSON.parse(text); }
        catch { return json({ error: "backup file is not valid JSON" }, 400); }
        const result = parseBackup(parsed);
        if (result.errors) return json({ errors: result.errors }, 400);
        const prevBackupConfig = record.config;
        record.config = result.config;
        maybeResetTimer(record, prevBackupConfig);
        record.profiles = result.profiles;
        record.schedule_fired = null; // imported schedule catches up
        record.config_updated_at = Date.now();
        const prevActive = !!record.active;
        const { record: appliedRecord, applied, retryAfter } =
          await applyIfActive(env, id, record);
        record = appliedRecord;
        await saveUser(env, id, record, prevActive);
        return json({ ok: true, config: record.config, config_version: record.config_updated_at, applied,
                      active: !!record.active, quiet: !!record.quiet, retry_after: retryAfter,
                      profiles: Object.keys(result.profiles),
                      last_error: record.last_error || null,
                      echoed: echoedOf(record), echoed_custom: record.last_echo_custom || null });
      }

      if (starting) return startPresence(env, id, record);

      // Public share page opt-in (default OFF). Turning it on publishes
      // /u/<username> (status card only — see publicShareView); turning
      // it off removes the index entry so the page 404s immediately.
      if (path === "/api/share" && request.method === "POST") {
        const input = await request.json().catch(() => null);
        if (!input || (typeof input.enabled !== "boolean" && typeof input.slug !== "string"))
          return json({ error: "Expected { enabled: true|false } or { slug }." }, 400);
        const userSlug = shareSlug(record.profile?.username);
        const oldCustom = record.custom_slug || "";
        if (typeof input.slug === "string") {
          const v = validateCustomSlug(input.slug);
          if (v.error) return json({ error: v.error }, 400);
          if (v.slug && v.slug !== userSlug) {
            const owner = await env.RPC_KV.get("share:" + v.slug);
            if (owner && owner !== id)
              return json({ error: "That slug is already taken — pick another." }, 409);
          }
          record.custom_slug = v.slug;
        }
        if (typeof input.enabled === "boolean") record.share_enabled = input.enabled;
        record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
        await saveUser(env, id, record, !!record.active);
        const slugs = [...new Set([userSlug, record.custom_slug].filter(Boolean))];
        if (oldCustom && oldCustom !== record.custom_slug
            && (await env.RPC_KV.get("share:" + oldCustom)) === id)
          await env.RPC_KV.delete("share:" + oldCustom);
        for (const s of slugs) {
          if (record.share_enabled) await env.RPC_KV.put("share:" + s, id);
          else if ((await env.RPC_KV.get("share:" + s)) === id)
            await env.RPC_KV.delete("share:" + s);
        }
        const main = record.custom_slug || userSlug;
        return json({ ok: true, share_enabled: !!record.share_enabled,
                      share_slug: record.custom_slug || "",
                      share_path: main ? "/u/" + main : "/u/" + id,
                      config_version: record.config_updated_at });
      }

      // Webhook: save/clear the owner's https URL, or send a test ping.
      if (path === "/api/webhook" && request.method === "POST") {
        const input = await request.json().catch(() => null);
        const v = validateWebhookUrl(input?.url);
        if (v.error) return json({ error: v.error }, 400);
        record.webhook_url = v.url;
        record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
        await saveUser(env, id, record, !!record.active);
        return json({ ok: true, webhook_url: record.webhook_url,
                      config_version: record.config_updated_at });
      }
      if (path === "/api/webhook/test" && request.method === "POST") {
        if (!record.webhook_url)
          return json({ error: "Save a webhook URL first." }, 400);
        const ok = await fireWebhook(record, "test");
        return json({ ok, error: ok ? undefined : "Webhook did not accept the test ping." },
                    ok ? 200 : 502);
      }

      // Developer API token: generate (plain shown once, hash stored in
      // the user record + hash->id lookup index) or revoke. Regenerating
      // invalidates the previous token immediately.
      if (path === "/api/token" && request.method === "POST") {
        const token = "xyz_" + b64url(crypto.getRandomValues(new Uint8Array(32)));
        const hash = await sha256hex(token);
        const oldHash = record.api_token?.hash;
        record.api_token = { hash, created_at: Date.now() };
        record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
        await saveUser(env, id, record, !!record.active);
        if (oldHash && oldHash !== hash) await env.RPC_KV.delete("apitoken:" + oldHash);
        await env.RPC_KV.put("apitoken:" + hash, id);
        return json({ ok: true, token, created_at: record.api_token.created_at,
                      config_version: record.config_updated_at });
      }
      if (path === "/api/token" && request.method === "DELETE") {
        const oldHash = record.api_token?.hash;
        record.api_token = null;
        record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
        await saveUser(env, id, record, !!record.active);
        if (oldHash) await env.RPC_KV.delete("apitoken:" + oldHash);
        return json({ ok: true, api_token: { exists: false, created_at: null },
                      config_version: record.config_updated_at });
      }

      // Delete-my-data: stop the status (best effort), then erase the
      // record, active marker and share index. Requires typed confirm.
      if (path === "/api/account/delete" && request.method === "POST") {
        const input = await request.json().catch(() => null);
        if (input?.confirm !== "DELETE")
          return json({ error: 'Type DELETE to confirm account deletion.' }, 400);
        try {
          if (hasSession(record)) {
            await ensureFreshToken(env, id, record).catch(() => {});
            await deleteHeadlessSession(record);
          }
        } catch { /* data deletion proceeds even if Discord is unreachable */ }
        for (const slug of [shareSlug(record.profile?.username), record.custom_slug]) {
          if (slug && (await env.RPC_KV.get("share:" + slug).catch(() => null)) === id)
            await env.RPC_KV.delete("share:" + slug);
        }
        if (record.api_token?.hash)
          await env.RPC_KV.delete("apitoken:" + record.api_token.hash);
        await env.RPC_KV.delete("active:" + id);
        await env.RPC_KV.delete("user:" + id);
        return new Response(JSON.stringify({ ok: true, deleted: true }), {
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store",
                     "Set-Cookie": "rpc_session=; Path=/; HttpOnly; Secure; Max-Age=0" },
        });
      }

      if (path === "/api/playlist/import" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const parsed = parsePlaylistUrl(body.url);
        if (!parsed)
          return json({ error: "That link is not recognized. Paste a YouTube "
            + "or Spotify playlist, album, song or video link." }, 400);
        let html = "";
        try {
          const res = await fetch(parsed.fetchUrl, { headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9" } });
          if (!res.ok) throw new Error("fetch " + res.status);
          html = await res.text();
        } catch (e) {
          return json({ error: "Could not load that link ("
            + (e?.message || "network error") + "). Check it opens in your "
            + "browser, make sure it is public, and try again." }, 502);
        }
        const got = parsed.provider === "spotify"
          ? parseSpotifyEmbed(html)
          : parsed.kind === "video"
            ? parseYouTubeVideo(html) : parseYouTubePlaylist(html);
        if (got?.error) return json({ error: got.error }, 422);
        if (!got?.tracks?.length)
          return json({ error: "No songs found at that link. It may be "
            + "private, empty, or region-locked — open it in your browser "
            + "to check, then try again." }, 422);
        const playlist = normalizePlaylist({ enabled: true,
          provider: parsed.provider, url: String(body.url).trim(),
          name: got.name, anchor_ms: Date.now(), shuffle: !!body.shuffle,
          show_button: true, tracks: got.tracks });
        record.config = normalizeConfig({ ...record.config, playlist });
        record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
        const prevActive = !!record.active;
        const { record: r2 } = await applyIfActive(env, id, record);
        await saveUser(env, id, r2, prevActive);
        return json({ ok: true, playlist, config_version: record.config_updated_at });
      }

      if (path === "/api/spotify/disconnect" && request.method === "POST") {
        record.spotify = null;
        record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
        const prevActive = !!record.active;
        const { record: r2 } = await applyIfActive(env, id, record);
        await saveUser(env, id, r2, prevActive);
        return json({ ok: true, spotify: { configured: spotifyConfigured(env), connected: false },
                      config_version: record.config_updated_at });
      }

      if (path === "/api/stop" && request.method === "POST") {
        const prevActive = !!record.active;
        try {
          if (hasSession(record)) {
            await ensureFreshToken(env, id, record);
            await deleteHeadlessSession(record);
          }
        } catch (e) {
          // Keep the session handle and any refreshed credentials for retry.
          record.last_error = isPermanentAuthError(e) ? LOGIN_EXPIRED : e.message;
          await saveUser(env, id, record, prevActive);
          return json({ error: record.last_error }, e.status === 429 ? 429 : 502);
        }
        record.config_updated_at = Date.now();
        record.active = false;
        record.quiet = false;
        record.last_error = null;
        if (prevActive) pushStatusHistory(record, "stopped");
        await saveUser(env, id, record, prevActive);
        if (prevActive) await fireWebhook(record, "stopped");
        return json({ ok: true, active: false, config_version: record.config_updated_at });
      }

      return json({ error: "not found" }, 404);
    }

    return json({ error: "not found" }, 404);
}

export default {
  // Never surface a bare Cloudflare 500 page: the dashboard showed
  // just "500" with no reason. Always answer JSON with a clear error.
  async fetch(request, env) {
    try { return await fetchHandler(request, env); }
    catch (e) {
      // Log the real cause (path + message) so a 500 is diagnosable
      // from Workers Logs instead of a mystery toast.
      console.error("fetch 500", new URL(request.url).pathname,
        e?.message || String(e));
      // KV daily free-tier write cap: name it plainly instead of a
      // bare 500. The status already on Discord keeps running.
      if (/KV (PUT|DELETE) failed|429|Too Many Requests/i.test(e?.message || ""))
        return json({ error: "Storage limit hit for today — your live "
          + "status keeps running, and saving works again after the "
          + "daily reset (UTC midnight)." }, 503);
      return json({ error: "Server error (500) — please try again in a moment. "
        + "Your saved status is safe." }, 500);
    }
  },

  // Cron heartbeat: keep every active user's headless session alive,
  // advance rotators, refresh tokens before they expire.
  async scheduled(event, env, ctx) {
    const active = await activeUserIds(env.RPC_KV);
    for (const id of active) {
      let record = null;
      let before = null;
      let beforeMeaningful = null;
      try {
        record = await loadUser(env, id);
        if (!record?.active) continue;
        before = recordSnapshot(record);
        // AutoStop: presence older than the configured limit stops itself.
        const autostop = Number(record.config?.autostop_minutes) || 0;
        if (autostop > 0 && record.started_at
            && Date.now() - record.started_at >= autostop * 60_000) {
          const latestStop = await loadUser(env, id).catch(() => null);
          if (!isNewerConfig(latestStop, record)) {
            record = await ensureFreshToken(env, id, record).catch(() => record);
            await deleteHeadlessSession(record);
            record.active = false;
            record.quiet = false;
            record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
            record.last_error = "AutoStop: presence stopped after " + autostop + " minutes.";
            await saveUser(env, id, record, true);
            continue;
          }
          record = latestStop; // user just edited; honour the newer config
          if (!record.active) continue;
        }
        before = recordSnapshot(record);
        beforeMeaningful = recordSnapshot(record, false);
        // Self-heal old saved configs (e.g. button labels "yt"/"github")
        // on heartbeat — no user action needed; recordChanged persists.
        record.config = normalizeConfig(record.config);
        if (record.profiles) record.profiles = normalizeProfiles(record.profiles);
        // Profile schedule: switch first, so the new profile's own
        // quiet hours govern whether it shows or stays hidden.
        const scheduleChanged = applyDueSchedule(record);
        // Quiet hours: hide the presence inside the window, keep the
        // record active so it returns by itself when the window ends.
        if (isQuietTime(record.config, Date.now())) {
          const latestQuiet = await loadUser(env, id).catch(() => null);
          if (!isNewerConfig(latestQuiet, record)) {
            if (hasSession(record) || !record.quiet || scheduleChanged) {
              record = await ensureFreshToken(env, id, record).catch(() => record);
              await deleteHeadlessSession(record);
              record.quiet = true;
              // Keep a just-fired schedule error visible; otherwise clear.
              if (!scheduleChanged) record.last_error = null;
              if (scheduleChanged) record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
              await saveUser(env, id, record, true);
            }
            continue; // already hidden: no Discord call, no KV write
          }
          record = latestQuiet; // user just edited; honour the newer config
          if (!record.active) continue;
          if (isQuietTime(record.config, Date.now())) continue;
        }
        const scheduleError = scheduleChanged && record.last_error?.startsWith("Profile schedule:")
          ? record.last_error : null;
        if (scheduleChanged && !scheduleError) record.started_at = Date.now();
        record = await applyStatus(env, id, record, scheduleChanged && !scheduleError);
        record.quiet = false;
        record.last_error = scheduleError;
        // Race guard: a dashboard save may have landed while cron ran
        // (or KV gave cron the pre-edit record). Never write the stale
        // config back — merge tokens/session into the newest record and
        // re-apply so Discord shows the newest text.
        const latest = await loadUser(env, id).catch(() => null);
        const merged = mergeHeartbeatRecord(record, latest);
        if (merged.configWasNewer) {
          record = merged.record;
          if (record.active && !isQuietTime(record.config, Date.now())) {
            record = await applyStatus(env, id, record, true);
            record.quiet = false;
            record.last_error = null;
          } else {
            await deleteHeadlessSession(record);
            record.quiet = !!record.active;
          }
          await saveUser(env, id, record, true);
        } else if (recordSnapshot(record, false) !== beforeMeaningful
            || (recordChanged(before, record)
              && Date.now() - (record.last_saved_at || 0) >= 30 * 60_000)) {
          // Meaningful changes persist at once. Volatile-only changes
          // (session-token rotation, moving playlist echo) persist at
          // most every 30 minutes — writing them every 2-minute
          // heartbeat burned 720 KV writes/day per user and blew the
          // free-tier daily write cap, after which every dashboard
          // save failed with a 500.
          if (scheduleChanged) record.config_updated_at = Math.max(Date.now(), (record.config_updated_at || 0) + 1);
          await saveUser(env, id, record, true);
        }
      } catch (e) {
        if (record && before !== null) {
          if (isPermanentAuthError(e)) {
            // Login is dead (app removed / refresh token revoked): stop
            // retrying every 2 minutes forever. Deactivate and tell the
            // user to log in again; saveUser drops them from the index.
            record.active = false;
            record.last_error = LOGIN_EXPIRED;
          } else {
            record.last_error = e.message;
          }
          // Same race guard on the error path: never clobber a newer
          // config/active with this stale record.
          const latestErr = await loadUser(env, id).catch(() => null);
          const mergedErr = mergeHeartbeatRecord(record, latestErr);
          const toSave = mergedErr.configWasNewer
            ? { ...mergedErr.record, last_error: record.last_error,
                active: isPermanentAuthError(e) ? false : mergedErr.record.active }
            : record;
          if (mergedErr.configWasNewer || recordChanged(before, toSave))
            await saveUser(env, id, toSave, true).catch(() => {});
        }
      }
    }
  },
};
