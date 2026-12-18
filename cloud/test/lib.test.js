import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateActivity, validateConfig, normalizeConfig,
  pickRotatorEntry, rotatorDurations, shuffleOrder, buildActivity, buildActivities, fillPlaceholders, recordSnapshot, recordChanged,
  isPermanentAuthError, PLATFORMS, weatherLabel, gameInfoFromSteam,
  parseHHMM, parseSpotifyNowPlaying, spotifyActivity, parsePlaylistUrl, parseYouTubePlaylist, parseYouTubeVideo, parseSpotifyEmbed, normalizePlaylist, playlistNowPlaying, playlistActivity, isQuietTime, nextQuietTransition, autostopDeadline,
  dueScheduleEntry, nextScheduleEntry, normalizeButtonLabel, activityEchoError,
  normalizeStatusHistory, pushStatusHistory, publicShareView,
  isApiTokenFormat, devStatusView, daysUntilDate, validateCustomSlug, validateWebhookUrl, webhookPayload, parseAniListMedia, parseGitHubActivity, badgeMarkdown, normalizeShareTheme, shareTheme, mcpHandle, parseWeatherNow, parseSteamProfileXml, parseReverseGeo, normalizeAvatarFrame, avatarFrameCss,
  validatePublicHttpsUrl, parseTwitchUser, parseRssFeed, parseLichessUser,
  parseChessComStats, parseIcalEvents, parseCodeforcesUser,
  parseLeetCodeUser, parseLetterboxdFeed, parseOpenLibraryBooks,
  parseDuolingoUser, parseStackOverflowUser, parseNpmDownloads,
  parseBlueskyFeed, parseDevToArticles, parseYouTubeFeed,
  parseHackerNewsUser, parsePyPiDownloads, parseCratesIo,
  parseDockerHub, parseWikipediaUser, parseMastodonStatus,
  parseHuggingFaceOverview, parseFirefoxAddon,
  parseWordPressPlugin, parseRubyGems, parseGitLabProject,
  parsePackagist, parseNuGet, parseHomebrew, parseCodebergUser,
  parseDiscordInvite, parseOpenVsx, parseFlathub,
  parseJetBrainsPlugin, parseAtCoderHistory, parseModrinthProject,
  parseMinecraftServer, parseAurPackage, parseKickChannel,
  parseMixcloudUser, parseDailymotionUser, parseHexPackage,
  parsePubDevScore, parseTerraformModule, parseHangarProject,
  parseSpigotResource, parseAudiusUser, parseINaturalistUser,
  parseOpenCollective, parsePuppetModule,
  parseGitHubUser, parseTetrioUser, parseJsrPackage,
  parseWordPressTheme, parseOgsPlayer,
} from "../src/lib.js";

const NOW = 1_800_000_000_000;

test("default config is valid", () => {
  assert.deepEqual(validateConfig(normalizeConfig({})), []);
});

test("validation catches bad name, type, buttons, stream url", () => {
  assert.ok(validateActivity({ name: "" }).length);
  assert.ok(validateActivity({ name: "x", type: "dancing" }).length);
  assert.ok(validateActivity({ name: "x", type: "streaming" }).length);
  assert.deepEqual(validateActivity({ name: "x", type: "streaming", stream_url: "https://twitch.tv/a" }), []);
  assert.ok(validateActivity({ name: "x", buttons: [{ label: "a", url: "notaurl" }] }).length);
  assert.ok(validateActivity({ name: "x", buttons: [1,2,3].map(i => ({ label: "b"+i, url: "https://a.b" })) }).length);
  assert.ok(validateActivity({ name: "x".repeat(129) }).length);
});

test("rotator validation", () => {
  assert.ok(validateConfig(normalizeConfig({ rotator: { enabled: true, entries: [] } })).length);
  assert.deepEqual(
    validateConfig(normalizeConfig({ rotator: { enabled: true, interval_seconds: 60, entries: [{ details: "a" }] } })),
    []);
});

test("rotator picks entry by elapsed time and wraps", () => {
  const cfg = normalizeConfig({ details: "base", rotator: { enabled: true, interval_seconds: 60,
    entries: [{ details: "one" }, { details: "two" }, { details: "three" }] } });
  assert.equal(pickRotatorEntry(cfg, NOW, NOW).config.details, "one");
  assert.equal(pickRotatorEntry(cfg, NOW, NOW + 61_000).config.details, "two");
  assert.equal(pickRotatorEntry(cfg, NOW, NOW + 181_000).config.details, "one");
  const off = normalizeConfig({ details: "base" });
  assert.equal(pickRotatorEntry(off, NOW, NOW).index, -1);
});

test("rotator per-entry durations: flash + hold + default in one cycle", () => {
  const cfg = normalizeConfig({ details: "base", rotator: { enabled: true, interval_seconds: 60,
    entries: [{ details: "flash", duration_seconds: 15 },
              { details: "hold", duration_seconds: 300 },
              { details: "default" }] } });
  assert.deepEqual(rotatorDurations(cfg), [15, 300, 60]);
  const at = (sec) => pickRotatorEntry(cfg, NOW, NOW + sec * 1000).config.details;
  assert.equal(at(0), "flash");
  assert.equal(at(14), "flash");
  assert.equal(at(15), "hold");
  assert.equal(at(314), "hold");
  assert.equal(at(315), "default");
  assert.equal(at(375), "flash"); // cycle = 375s, wraps
  // duration_seconds is timing, never an activity/config field
  assert.equal(pickRotatorEntry(cfg, NOW, NOW).config.duration_seconds, undefined);
});

test("rotator duration validation + invalid falls back to interval", () => {
  const bad = normalizeConfig({ rotator: { enabled: true, interval_seconds: 60,
    entries: [{ details: "a", duration_seconds: 5 }] } });
  assert.ok(validateConfig(bad).some((e) => e.includes("duration_seconds")));
  const ok = normalizeConfig({ rotator: { enabled: true, interval_seconds: 60,
    entries: [{ details: "a", duration_seconds: 86400 }] } });
  assert.deepEqual(validateConfig(ok), []);
  // stored junk (pre-validation records) never breaks the heartbeat pick
  assert.deepEqual(rotatorDurations({ rotator: { interval_seconds: 60,
    entries: [{ duration_seconds: "soon" }, { duration_seconds: 999999 }] } }), [60, 86400]);
});

test("buildActivity: required headless fields + buttons + timer", () => {
  const cfg = normalizeConfig({ name: "My Game", details: "In a match", type: "playing",
    buttons: [{ label: "Watch", url: "https://example.com" }] });
  const a = buildActivity(cfg, "123456789", NOW, NOW);
  assert.equal(a.name, "My Game");
  assert.equal(a.type, 0);
  assert.equal(a.platform, "desktop");
  assert.equal(a.application_id, "123456789");
  assert.deepEqual(a.buttons, [{ label: "Watch", url: "https://example.com" }]);
  assert.equal(a.metadata, undefined);
  // Headless timestamps are Unix MILLISECONDS — seconds = start in 1970 = 498689h elapsed (live-verified)
  assert.equal(a.timestamps.start, String(NOW));
});

test("buildActivity: countdown + streaming + assets", () => {
  const cfg = normalizeConfig({ name: "Live", type: "streaming", stream_url: "https://twitch.tv/x",
    countdown_minutes: 50, large_image: "logo", large_text: "hi" });
  const a = buildActivity(cfg, "42", NOW, NOW);
  assert.equal(a.type, 1);
  assert.equal(a.url, "https://twitch.tv/x");
  assert.equal(a.timestamps.start, String(NOW));
  assert.equal(a.timestamps.end, String(NOW + 50 * 60000));
  assert.equal(a.assets.large_image, "logo");
});

test("placeholders fill time/elapsed", () => {
  const out = fillPlaceholders("up {elapsed} on {day}", NOW, NOW - 90 * 60000);
  assert.match(out, /up 1h 30m on /);
});

test("recordChanged: steady heartbeat needs no KV write", () => {
  const record = { profile: { id: "1" }, config: normalizeConfig({}), active: true,
    started_at: NOW, session_token: "tok", last_error: null,
    tokens: { access_token: "a", refresh_token: "r", expires_at: NOW + 1000 } };
  const before = recordSnapshot(record);
  assert.equal(recordChanged(before, structuredClone(record)), false);
  // unrelated extra fields do not count as a change
  assert.equal(recordChanged(before, { ...structuredClone(record), scratch: 1 }), false);
});

test("recordChanged: token rotation, refresh and errors do write", () => {
  const record = { config: normalizeConfig({}), active: true, started_at: NOW,
    session_token: "tok", last_error: null, tokens: { access_token: "a" } };
  const before = recordSnapshot(record);
  assert.ok(recordChanged(before, { ...record, session_token: "tok2" }));
  assert.ok(recordChanged(before, { ...record, tokens: { access_token: "b" } }));
  assert.ok(recordChanged(before, { ...record, last_error: "boom" }));
  assert.ok(recordChanged(before, { ...record, active: false }));
  // clearing a previous error is a change worth persisting once
  const errored = recordSnapshot({ ...record, last_error: "boom" });
  assert.ok(recordChanged(errored, record));
});

test("meaningful snapshot ignores volatile session/echo rotation", () => {
  const record = { config: normalizeConfig({}), active: true, started_at: NOW,
    session_token: "tok", last_echo: { type: 2, name: "Song A",
      timestamps: { start: NOW, end: NOW + 180000 } } };
  const before = recordSnapshot(record, false);
  // fresh session token + moved playlist timestamps: volatile only
  assert.equal(recordSnapshot({ ...record, session_token: "tok2",
    last_echo: { type: 2, name: "Song A",
      timestamps: { start: NOW + 180000, end: NOW + 360000 } } }, false), before);
  // a genuinely different confirmed activity still counts (Home reads it)
  assert.notEqual(recordSnapshot({ ...record,
    last_echo: { type: 2, name: "Song B" } }, false), before);
  // real changes still count
  assert.notEqual(recordSnapshot({ ...record, last_error: "boom" }, false), before);
});

test("isPermanentAuthError: only a dead refresh token stops the retry loop", () => {
  // revoked/expired refresh token: user must log in again, retrying is futile
  assert.equal(isPermanentAuthError({ status: 400, code: "invalid_grant" }), true);
  // transient or server-side problems keep retrying
  assert.equal(isPermanentAuthError({ status: 500, code: "" }), false);
  assert.equal(isPermanentAuthError({ status: 401, code: "invalid_client" }), false);
  assert.equal(isPermanentAuthError(new Error("network down")), false);
  assert.equal(isPermanentAuthError(null), false);
  assert.equal(isPermanentAuthError(undefined), false);
});

test("image fields accept https URLs and asset keys, reject junk", () => {
  const icon = "https://cdn.discordapp.com/app-icons/123/abc.png";
  assert.deepEqual(validateConfig(normalizeConfig({ large_image: icon, large_text: "Minecraft" })), []);
  assert.deepEqual(validateConfig(normalizeConfig({ large_image: "logo", small_image: "https://cdn.simpleicons.org/spotify" })), []);
  assert.ok(validateActivity({ name: "x", large_image: "https://" + "a".repeat(300) }).length);
  assert.ok(validateActivity({ name: "x", large_image: "ftp://example.com/i.png" }).length);
  const a = buildActivity(normalizeConfig({ name: "Minecraft", large_image: icon }), "42", NOW, NOW);
  assert.equal(a.assets.large_image, icon);
});

test("searchGames ranks exact/prefix first, skips iconless, uses aliases", async () => {
  const { searchGames, popularGames } = await import("../src/lib.js");
  const games = [
    { id: "1", name: "Minecraft Dungeons", icon_hash: "a", aliases: [] },
    { id: "2", name: "Minecraft", icon_hash: "b", aliases: ["mc"] },
    { id: "3", name: "No Icon Game", icon_hash: null, aliases: ["minecraft clone"] },
    { id: "4", name: "Block Craft", icon_hash: "c", aliases: ["minecraft-like"] },
    { id: "5", name: "VALORANT", icon_hash: "d", aliases: [] },
  ];
  const hits = searchGames(games, "minecraft");
  assert.deepEqual(hits.map((g) => g.name), ["Minecraft", "Minecraft Dungeons", "Block Craft"]);
  assert.equal(hits[0].icon, "https://cdn.discordapp.com/app-icons/2/b.png");
  assert.deepEqual(searchGames(games, "mc").map((g) => g.name), ["Minecraft"]);
  assert.deepEqual(searchGames(games, "zzz"), []);
  // empty query = curated popular list, only games Discord actually lists
  assert.deepEqual(popularGames(games).map((g) => g.name), ["Minecraft", "VALORANT"]);
  assert.deepEqual(searchGames(games, "").map((g) => g.name), ["Minecraft", "VALORANT"]);
});

test("mergeGameResults dedupes by name, Discord wins, Steam fills", async () => {
  const { mergeGameResults, steamToResult } = await import("../src/lib.js");
  const discord = [{ id: "9", name: "Minecraft", icon: "d.png", source: "discord" }];
  const steam = [
    { id: 1, name: "minecraft", tiny_image: "s.jpg" },
    { id: 2, name: "Hades II", tiny_image: "h.jpg" },
    { name: "No Image" },
  ];
  const merged = mergeGameResults(discord, steam);
  assert.deepEqual(merged.map((g) => [g.name, g.source]),
    [["Minecraft", "discord"], ["Hades II", "steam"]]);
  assert.equal(merged[0].icon, "d.png");
  assert.equal(steamToResult({ name: "x" }), null);
  assert.equal(mergeGameResults(discord, steam, 1).length, 1);
});

test("activityEchoError catches stale name/details, passes on match", async () => {
  const { activityEchoError } = await import("../src/lib.js");
  const sent = { name: "Valorant", details: "Ranked" };
  assert.equal(activityEchoError(sent, { activities: [{ name: "Valorant", details: "Ranked" }] }), null);
  assert.match(activityEchoError(sent, { activities: [{ name: "Minecraft", details: "Ranked" }] }), /Minecraft/);
  assert.match(activityEchoError(sent, { activities: [{ name: "Valorant", details: "old" }] }), /old details/);
  assert.equal(activityEchoError(sent, {}), null);
  assert.equal(activityEchoError({ name: "X" }, { activities: [{ name: "X" }] }), null);
});

test("mergeHeartbeatRecord never reverts a newer dashboard edit", async () => {
  const { mergeHeartbeatRecord, isNewerConfig } = await import("../src/lib.js");
  const stale = { config: { name: "Old", details: "old" }, config_updated_at: 100,
    active: true, started_at: 1, tokens: { access_token: "a2" }, session_token: "s2", last_error: null };
  const latest = { config: { name: "New", details: "new" }, config_updated_at: 200,
    active: true, started_at: 1, tokens: { access_token: "a1" }, session_token: "s1", last_error: null };
  const { record, configWasNewer } = mergeHeartbeatRecord(stale, latest);
  assert.equal(configWasNewer, true);
  assert.equal(record.config.name, "New");          // user's edit survives
  assert.equal(record.tokens.access_token, "a2");   // heartbeat tokens carry over
  assert.equal(record.session_token, "s2");
  assert.equal(isNewerConfig(latest, stale), true);
  assert.equal(isNewerConfig(stale, latest), false);
  // no newer edit -> heartbeat record unchanged
  const same = mergeHeartbeatRecord(stale, { ...latest, config_updated_at: 100 });
  assert.equal(same.configWasNewer, false);
  assert.equal(same.record, stale);
  assert.equal(mergeHeartbeatRecord(stale, null).record, stale);
  // records saved before config_updated_at existed count as oldest
  assert.equal(isNewerConfig({ config_updated_at: 5 }, {}), true);
});

test("activityEchoError also catches stale state", async () => {
  const { activityEchoError } = await import("../src/lib.js");
  const sent = { name: "Valorant", details: "Ranked", state: "Solo" };
  assert.equal(activityEchoError(sent,
    { activities: [{ name: "Valorant", details: "Ranked", state: "Solo" }] }), null);
  assert.match(activityEchoError(sent,
    { activities: [{ name: "Valorant", details: "Ranked", state: "old" }] }), /old state/);
});

test("game info mapping: real genres/themes/developer, empty when unknown", async () => {
  const { gameInfoFromSteam, gameInfoFromDiscord, searchGames } = await import("../src/lib.js");
  // Steam appdetails shape (Dota 2, verified live)
  const steam = gameInfoFromSteam({
    genres: [{ description: "Action" }, { description: "Strategy" }, { description: "Free To Play" }],
    developers: ["Valve"],
    release_date: { date: "Jul 9, 2013" },
    header_image: "https://shared.akamai.steamstatic.com/header.jpg",
  });
  assert.equal(steam.details, "Action, Strategy, Free To Play");
  assert.equal(steam.state, "Valve · 2013");
  assert.match(steam.large_image, /header\.jpg/);
  // Discord detectable shape: themes are real, no developer/year published
  const discord = gameInfoFromDiscord(
    { id: "5", name: "ELDEN RING", icon_hash: "x", themes: ["Action", "Fantasy", "Open world"] });
  assert.equal(discord.details, "Action, Fantasy, Open world");
  assert.equal(discord.state, "");
  assert.equal(discord.large_image, "https://cdn.discordapp.com/app-icons/5/x.png");
  // unknown game = honestly empty, never invented preset text
  assert.deepEqual(gameInfoFromSteam(null), { details: "", state: "", large_image: "" });
  assert.deepEqual(gameInfoFromDiscord(null), { details: "", state: "", large_image: "" });
  assert.equal(gameInfoFromSteam({}).details, "");
  // search results carry id + source for /api/game-info
  const hits = searchGames([{ id: "7", name: "Minecraft", icon_hash: "b", aliases: [] }], "minecraft");
  assert.deepEqual([hits[0].id, hits[0].source], ["7", "discord"]);
});

test("platforms: only Discord-verified values, invalid falls back to desktop", () => {
  assert.deepEqual(Object.keys(PLATFORMS),
    ["desktop", "xbox", "ps5", "ps4", "meta_quest", "android", "ios", "samsung", "embedded"]);
  const xbox = buildActivity(normalizeConfig({ name: "CS2", platform: "xbox" }), "1", NOW, NOW);
  assert.equal(xbox.platform, "xbox");
  assert.equal(normalizeConfig({ platform: "web" }).platform, "desktop");
  assert.ok(validateActivity({ name: "x", platform: "vr" }).length > 0);
});

test("party size travels as activity.party object (headless format)", () => {
  const a = buildActivity(normalizeConfig(
    { name: "CS2", party_current: 35, party_max: 50 }), "1", NOW, NOW);
  assert.deepEqual(a.party, { id: "xyz-rpc-1", current_size: 35, max_size: 50 });
  const off = buildActivity(normalizeConfig({ name: "CS2" }), "1", NOW, NOW);
  assert.equal(off.party, undefined);
  assert.ok(validateActivity({ name: "x", party_current: 60, party_max: 50 }).length > 0);
});

test("custom status mode builds a type-4 activity", () => {
  const cfg = normalizeConfig({ mode: "custom",
    custom_status: { message: "GG {city}", emoji_name: "🔥" },
    place: { city: "Delhi", country: "India", timezone: "Asia/Kolkata" } });
  const a = buildActivity(cfg, "1", NOW, NOW, { city: "Delhi" });
  assert.equal(a.type, 4);
  assert.equal(a.name, "Custom Status");
  assert.equal(a.state, "GG Delhi");
  assert.deepEqual(a.emoji, { name: "🔥" });
  assert.ok(validateConfig(normalizeConfig({ mode: "custom" })).length > 0);
});

test("placeholders: timezone time/date/day/greeting, weather, city", () => {
  // 2026-12-12T12:00:00Z = 17:30 in Asia/Kolkata, a Saturday
  const now = Date.parse("2026-12-12T12:00:00Z");
  const ctx = { timezone: "Asia/Kolkata", city: "Delhi", country: "India",
                weather: "Clear sky", temp: "18°C" };
  assert.equal(fillPlaceholders("{time} {date} {day}", now, now, ctx),
    "17:30 2026-12-12 Saturday");
  assert.equal(fillPlaceholders("{greeting} from {city}, {country} — {weather}, {temp}",
    now, now, ctx), "Good evening from Delhi, India — Clear sky, 18°C");
  // no ctx = UTC + empty weather, never fake
  assert.equal(fillPlaceholders("{time} {weather}", now, now), "12:00");
});

test("placeholders: countdown/countup/age/random/uptime", () => {
  const now = Date.parse("2026-12-12T00:00:00Z");
  assert.equal(fillPlaceholders("{countdown:2026-12-25}", now, now), "13 days left");
  assert.equal(fillPlaceholders("{countup:2026-12-01}", now, now), "11 days");
  assert.equal(fillPlaceholders("{age:2004-04-04}", now, now), "22");
  const r1 = fillPlaceholders("{random:GG,WP,HF}", now, now);
  assert.ok(["GG", "WP", "HF"].includes(r1));
  assert.equal(fillPlaceholders("{random:GG,WP,HF}", now + 30_000, now), r1); // no flicker
  assert.equal(fillPlaceholders("{uptime}", now, now - 90 * 60_000), "1h 30m");
  assert.equal(fillPlaceholders("{session}", now, now - 2 * 86400_000), "2d 0h");
});

test("weatherLabel maps WMO codes, unknown is empty", () => {
  assert.equal(weatherLabel(0), "Clear sky");
  assert.equal(weatherLabel(61), "Rain");
  assert.equal(weatherLabel(95), "Thunderstorm");
  assert.equal(weatherLabel(999), "");
});

test("CS2 details mapping: real Steam genres/developer, no preset text", () => {
  const info = gameInfoFromSteam({
    genres: [{ description: "Action" }, { description: "Free To Play" }],
    developers: ["Valve"], release_date: { date: "21 Aug, 2012" },
  });
  assert.equal(info.details, "Action, Free To Play");
  assert.equal(info.state, "Valve · 2012");
});

test("gameRichExtras extracts website, store_url, developer, multiplayer", async () => {
  const { gameRichExtras } = await import("../src/lib.js");
  const ex = gameRichExtras({
    website: "https://example.com/game",
    developers: ["Studio X"],
    categories: [{ description: "Multi-player" }, { description: "Online PvP" }],
  }, "12345");
  assert.equal(ex.website, "https://example.com/game");
  assert.equal(ex.store_url, "https://store.steampowered.com/app/12345");
  assert.equal(ex.developer, "Studio X");
  assert.equal(ex.is_multiplayer, true);
  assert.equal(gameRichExtras(null, "bad").store_url, "");
});

test("parseRetryAfter extracts seconds from JSON or header", async () => {
  const { parseRetryAfter } = await import("../src/lib.js");
  assert.equal(parseRetryAfter('{"message":"You are being rate limited.","retry_after":5.965,"global":false}'), 5.965);
  assert.equal(parseRetryAfter("not json", "4.5"), 4.5);
  assert.equal(parseRetryAfter("{}", null), null);
  assert.equal(parseRetryAfter('{"retry_after":0}', null), null);
});

test("quiet hours: parse, wrap-midnight window, timezone", () => {
  assert.equal(parseHHMM("23:00"), 23 * 60);
  assert.equal(parseHHMM("7:05"), 7 * 60 + 5);
  for (const bad of ["24:00", "23:60", "11pm", "", null]) assert.equal(parseHHMM(bad), null);
  const cfg = normalizeConfig({ quiet_hours: { enabled: true, start: "23:00", end: "07:00" },
                                place: { timezone: "Asia/Kolkata" } });
  const ist = (h, m = 0) => Date.UTC(2026, 11, 12, h, m) - 5.5 * 3600_000; // IST wall time
  assert.equal(isQuietTime(cfg, ist(22, 59)), false);
  assert.equal(isQuietTime(cfg, ist(23, 0)), true);   // start inclusive
  assert.equal(isQuietTime(cfg, ist(0, 30)), true);   // wrapped past midnight
  assert.equal(isQuietTime(cfg, ist(6, 59)), true);
  assert.equal(isQuietTime(cfg, ist(7, 0)), false);   // end exclusive
  assert.equal(isQuietTime(cfg, ist(12)), false);
  // Same instant, UTC place: 23:30 IST is 18:00 UTC — not quiet.
  const utcCfg = normalizeConfig({ quiet_hours: { enabled: true, start: "23:00", end: "07:00" } });
  assert.equal(isQuietTime(utcCfg, ist(23, 30)), false);
  assert.equal(isQuietTime(normalizeConfig({}), ist(23, 30)), false); // off by default
});

test("quiet hours validation + normalize defaults", () => {
  assert.deepEqual(validateConfig(normalizeConfig(
    { quiet_hours: { enabled: true, start: "23:00", end: "07:00" } })), []);
  assert.ok(validateConfig(normalizeConfig(
    { quiet_hours: { enabled: true, start: "23:00", end: "23:00" } })).length);
  // Junk times normalize to the defaults instead of breaking the record.
  const cfg = normalizeConfig({ quiet_hours: { enabled: true, start: "junk", end: "" } });
  assert.deepEqual(cfg.quiet_hours,
    { enabled: true, start: "23:00", end: "07:00", days: [0, 1, 2, 3, 4, 5, 6] });
  assert.ok(validateActivity({ name: "x", quiet_hours: { enabled: true, start: "25:00", end: "07:00" } }).length);
});

test("quiet hours weekdays: window belongs to the day it starts", async () => {
  const { normalizeQuietDays } = await import("../src/lib.js");
  assert.deepEqual(normalizeQuietDays([5, 1, 5, 3]), [1, 3, 5]);
  assert.deepEqual(normalizeQuietDays(undefined), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(normalizeQuietDays([9, "mon"]), [0, 1, 2, 3, 4, 5, 6]);
  // Weekdays-only (Mon-Fri starts), IST. 2026-12-11 Fri, 12 Sat, 13 Sun, 14 Mon.
  const cfg = normalizeConfig({
    quiet_hours: { enabled: true, start: "23:00", end: "07:00", days: [1, 2, 3, 4, 5] },
    place: { timezone: "Asia/Kolkata" },
  });
  const ist = (day, h, m = 0) => Date.UTC(2026, 11, day, h, m) - 5.5 * 3600_000;
  assert.equal(isQuietTime(cfg, ist(11, 23, 30)), true);  // Friday night
  assert.equal(isQuietTime(cfg, ist(12, 3)), true);       // Friday's window, Sat morning
  assert.equal(isQuietTime(cfg, ist(12, 23, 30)), false); // Saturday night visible
  assert.equal(isQuietTime(cfg, ist(13, 3)), false);      // Sunday morning visible
  assert.equal(isQuietTime(cfg, ist(14, 23, 30)), true);  // Monday night
  // Non-wrapping window uses the same day.
  const lunch = normalizeConfig({
    quiet_hours: { enabled: true, start: "13:00", end: "14:00", days: [6] },
    place: { timezone: "Asia/Kolkata" },
  });
  assert.equal(isQuietTime(lunch, ist(12, 13, 30)), true);  // Saturday
  assert.equal(isQuietTime(lunch, ist(13, 13, 30)), false); // Sunday
  // Validation rejects junk days when enabled.
  for (const days of [[], [7], ["mon"], "weekdays"])
    assert.ok(validateActivity({ name: "x",
      quiet_hours: { enabled: true, start: "23:00", end: "07:00", days } }).length, JSON.stringify(days));
});

test("rotator shuffle: exact orders match local mode vectors", () => {
  // Same vectors as tests/test_v212.py — heartbeat, preview and local
  // mode must deal the identical order for the same (seed, cycle).
  assert.deepEqual(shuffleOrder(5, 0, 0), [4, 2, 3, 0, 1]);
  assert.deepEqual(shuffleOrder(5, 1, 0), [4, 3, 0, 1, 2]);
  assert.deepEqual(shuffleOrder(5, 2, 0), [0, 1, 3, 2, 4]);
  assert.deepEqual(shuffleOrder(5, 0, 1234567890), [0, 2, 1, 4, 3]);
  assert.deepEqual(shuffleOrder(5, 3, 1234567890), [4, 0, 3, 1, 2]);
  assert.deepEqual(shuffleOrder(5, 7, 42), [0, 3, 2, 4, 1]);
  assert.deepEqual(shuffleOrder(1, 5, 3), [0]);
  assert.deepEqual(shuffleOrder(0, 5, 3), []);
});

test("rotator shuffle: each entry once per cycle, never repeats across cycles", () => {
  for (const count of [2, 3, 4, 5, 9, 20]) {
    for (const seed of [0, 1, 999, 1234567890]) {
      let prevLast = null;
      for (let cycle = 0; cycle < 200; cycle++) {
        const order = shuffleOrder(count, cycle, seed);
        assert.deepEqual([...order].sort((a, b) => a - b),
          Array.from({ length: count }, (_, i) => i));
        if (prevLast !== null) assert.notEqual(order[0], prevLast);
        prevLast = order[count - 1];
      }
    }
  }
  // Two entries can only alternate.
  assert.deepEqual([0, 1, 2, 3].map((c) => shuffleOrder(2, c, 7)),
    [[1, 0], [1, 0], [1, 0], [1, 0]]);
});

test("rotator shuffle pick follows order + durations, seed = start time", () => {
  const entries = ["a", "b", "c", "d", "e"].map((details) => ({ details }));
  const cfg = normalizeConfig({ details: "base", rotator: {
    enabled: true, interval_seconds: 60, entries, shuffle: true } });
  assert.equal(cfg.rotator.shuffle, true);
  // NOW/1000 = 1800000000 seed; expected order from shuffleOrder itself,
  // walked at 60s steps through two full cycles.
  const at = (sec) => pickRotatorEntry(cfg, NOW, NOW + sec * 1000).index;
  const cycle0 = shuffleOrder(5, 0, NOW / 1000);
  const cycle1 = shuffleOrder(5, 1, NOW / 1000);
  assert.deepEqual([0, 60, 120, 180, 240].map(at), cycle0);
  assert.deepEqual([300, 360, 420, 480, 540].map(at), cycle1);
  assert.notEqual(cycle1[0], cycle0[4]);
  // Shuffle off = plain order, junk shuffle rejected on save.
  const plain = normalizeConfig({ rotator: { enabled: true, interval_seconds: 60, entries } });
  assert.equal(plain.rotator.shuffle, false);
  assert.equal(pickRotatorEntry(plain, NOW, NOW).index, 0);
  const junk = normalizeConfig({ rotator: { enabled: true, interval_seconds: 60, entries } });
  junk.rotator.shuffle = "yes";
  assert.ok(validateConfig(junk).some((e) => e.includes("shuffle")));
});

test("dashboard inline script is valid JS", async () => {
  const { DASHBOARD_HTML } = await import("../src/dashboard.js");
  const script = DASHBOARD_HTML.match(/<script>([\s\S]*)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(script));
});

test("dashboard rotator rows round-trip entry fields (no silent drop on save)", async () => {
  const { DASHBOARD_HTML } = await import("../src/dashboard.js");
  const grab = (name) =>
    DASHBOARD_HTML.match(new RegExp("function " + name + "\\([\\s\\S]*?\\n\\}"))[0];
  const { rotRowFromEntry, collectRotEntries } = new Function(
    grab("rotRowFromEntry") + "\n" + grab("collectRotEntries") +
    "\nreturn { rotRowFromEntry, collectRotEntries };")();
  const entries = [
    { details: "Coding", state: "In the zone", duration_seconds: 300 },
    // Type/buttons/images from an imported local backup, details absent
    // (inherit) — the old editor dropped these fields, and this whole
    // entry, on the next save.
    { type: "listening", state: "",
      buttons: [{ label: "Site", url: "https://x.dev" }],
      large_image: "https://x.dev/art.png" },
    { type: "watching" },
    { duration_seconds: 600 },
  ];
  assert.deepEqual(collectRotEntries(entries.map(rotRowFromEntry)), entries);
  // A fresh untouched row is dropped; a typed-then-cleared line stays ""
  // (clears the base for that entry); durations clamp like before.
  const rows = [
    { details: null, state: null, type: null, duration: "", extra: {} },
    { details: "", state: null, type: null, duration: "10", extra: {} },
    { details: "  Hi  ", state: null, type: "playing", duration: "999999", extra: {} },
  ];
  assert.deepEqual(collectRotEntries(rows), [
    { details: "" },
    { details: "Hi", type: "playing", duration_seconds: 86400 },
  ]);
});

import { validateProfileName, normalizeProfiles, MAX_PROFILES, mergeHeartbeatRecord } from "../src/lib.js";

test("profile names: required, capped, no control characters", () => {
  assert.ok(validateProfileName(""));
  assert.ok(validateProfileName("   "));
  assert.ok(validateProfileName(null));
  assert.ok(validateProfileName("x".repeat(41)));
  assert.ok(validateProfileName("bad\nname"));
  assert.equal(validateProfileName("Work"), null);
  assert.equal(validateProfileName("  Chill 🎮  "), null);
});

test("normalizeProfiles keeps valid profiles as normalized configs, drops junk, caps count", () => {
  const out = normalizeProfiles({
    Work: { name: "VS Code", details: "Coding" },
    "": { name: "nope" },
    Junk: "not an object",
    AlsoJunk: null,
  });
  assert.deepEqual(Object.keys(out), ["Work"]);
  assert.equal(out.Work.details, "Coding");
  assert.equal(out.Work.rotator.enabled, false); // defaults filled
  assert.deepEqual(normalizeProfiles(null), {});
  assert.deepEqual(normalizeProfiles([1, 2]), {});
  const many = Object.fromEntries(
    Array.from({ length: MAX_PROFILES + 5 }, (_, i) => ["p" + i, { name: "x" }]));
  assert.equal(Object.keys(normalizeProfiles(many)).length, MAX_PROFILES);
});

test("profiles survive heartbeat merge and count as record changes", () => {
  const heartbeat = { config: { name: "old" }, config_updated_at: 100, tokens: { a: 1 } };
  const latest = { config: { name: "old" }, config_updated_at: 200,
                   profiles: { Work: { name: "VS Code" } } };
  const merged = mergeHeartbeatRecord(heartbeat, latest);
  assert.equal(merged.configWasNewer, true);
  assert.deepEqual(merged.record.profiles, { Work: { name: "VS Code" } });
  const before = recordSnapshot({ config: {}, profiles: {} });
  assert.ok(recordChanged(before, { config: {}, profiles: { Work: {} } }));
});

import { makeBackup, parseBackup, BACKUP_FORMAT } from "../src/lib.js";

test("backup round-trips config + profiles", () => {
  const backup = makeBackup(
    { name: "VS Code", details: "Coding {time}",
      rotator: { enabled: true, interval_seconds: 60, shuffle: true,
                 entries: [{ details: "a", duration_seconds: 300 }] } },
    { Work: { name: "VS Code" }, Chill: { name: "Spotify", type: "listening" } },
    "2026-12-13T00:00:00.000Z");
  assert.equal(backup.format, BACKUP_FORMAT);
  assert.equal(backup.exported_at, "2026-12-13T00:00:00.000Z");
  const out = parseBackup(JSON.parse(JSON.stringify(backup)));
  assert.equal(out.errors, undefined);
  assert.equal(out.config.details, "Coding {time}");
  assert.equal(out.config.rotator.entries[0].duration_seconds, 300);
  assert.deepEqual(Object.keys(out.profiles), ["Work", "Chill"]);
});

test("backup never carries unknown keys (no token smuggling)", () => {
  const backup = makeBackup(
    { name: "x", access_token: "SECRET", session_token: "SECRET",
      buttons: [{ label: "a", url: "https://example.com", token: "SECRET" }],
      rotator: { enabled: true, entries: [{ details: "a", evil: "SECRET" }] } },
    { Work: { name: "y", refresh_token: "SECRET" } });
  assert.ok(!JSON.stringify(backup).includes("SECRET"));
  // Import drops them too, even from a hand-crafted file.
  const out = parseBackup({ format: BACKUP_FORMAT, version: 1,
    config: { name: "x", access_token: "SECRET" }, profiles: {} });
  assert.ok(!JSON.stringify(out).includes("SECRET"));
});

test("parseBackup refuses junk all-or-nothing", () => {
  assert.ok(parseBackup(null).errors);
  assert.ok(parseBackup([1]).errors);
  assert.ok(parseBackup({ format: "other", version: 1, config: {} }).errors);
  assert.ok(parseBackup({ format: BACKUP_FORMAT, version: 99, config: {} }).errors);
  assert.ok(parseBackup({ format: BACKUP_FORMAT, version: 1 }).errors);
  // One bad profile refuses the whole file, named in the error.
  const bad = parseBackup({ format: BACKUP_FORMAT, version: 1,
    config: { name: "ok" },
    profiles: { Good: { name: "g" }, Bad: { name: "" } } });
  assert.ok(bad.errors.some((e) => e.includes('profile "Bad"')));
  assert.equal(bad.config, undefined);
  // Over-cap profile list is refused, not silently trimmed.
  const many = Object.fromEntries(
    Array.from({ length: MAX_PROFILES + 1 }, (_, i) => ["p" + i, { name: "x" }]));
  assert.ok(parseBackup({ format: BACKUP_FORMAT, version: 1,
    config: { name: "ok" }, profiles: many }).errors);
});

test("normalizeConfig drops unknown keys everywhere", () => {
  const cfg = normalizeConfig({ name: "x", junk: 1,
    custom_status: { message: "hi", junk: 2 },
    quiet_hours: { enabled: false, junk: 3 },
    place: { city: "Delhi", junk: 4 } });
  assert.equal(cfg.junk, undefined);
  assert.equal(cfg.custom_status.junk, undefined);
  assert.equal(cfg.quiet_hours.junk, undefined);
  assert.equal(cfg.place.junk, undefined);
  assert.equal(cfg.place.city, "Delhi");
});

test("profile schedule: due entry, weekdays, timezone", () => {
  const cfg = normalizeConfig({
    profile_schedule: [
      { time: "09:00", profile: "Work", days: [1, 2, 3, 4, 5] },
      { time: "18:00", profile: "Chill" },
    ],
    place: { timezone: "Asia/Kolkata" },
  });
  // Dec 2026 IST: 11=Fri, 12=Sat, 13=Sun, 14=Mon.
  const ist = (d, h, m = 0) => Date.UTC(2026, 11, d, h, m) - 5.5 * 3600_000;
  assert.equal(dueScheduleEntry(cfg, ist(14, 8, 59)).profile, "Chill");
  assert.deepEqual(dueScheduleEntry(cfg, ist(14, 9, 0)),
    { key: "2026-12-14 09:00 Work", profile: "Work" });
  assert.equal(dueScheduleEntry(cfg, ist(14, 17, 59)).profile, "Work");
  assert.equal(dueScheduleEntry(cfg, ist(14, 18, 0)).profile, "Chill");
  // Saturday 10:00: no Work today, last boundary Friday 18:00.
  assert.deepEqual(dueScheduleEntry(cfg, ist(12, 10, 0)),
    { key: "2026-12-11 18:00 Chill", profile: "Chill" });
  assert.equal(dueScheduleEntry(normalizeConfig({}), ist(14, 10)), null);
  // Tie at the same time: last listed wins (same as local mode).
  const tie = normalizeConfig({ profile_schedule: [
    { time: "09:00", profile: "First" }, { time: "09:00", profile: "Second" }] });
  assert.equal(dueScheduleEntry(tie, Date.UTC(2026, 11, 14, 10)).profile, "Second");
});

test("profile schedule: validation refuses junk, profiles never carry it", () => {
  assert.deepEqual(validateConfig(normalizeConfig(
    { profile_schedule: [{ time: "09:00", profile: "Work", days: [1, 2] }] })), []);
  for (const bad of [[{ time: "9am", profile: "Work" }],
                     [{ time: "09:00", profile: "" }],
                     [{ time: "09:00", profile: "Work", days: [] }],
                     [{ time: "09:00", profile: "Work", days: [7] }],
                     Array.from({ length: 21 },
                       () => ({ time: "09:00", profile: "Work" }))])
    assert.ok(validateConfig(normalizeConfig({ profile_schedule: bad })).length,
      JSON.stringify(bad));
  // Unknown keys inside an entry are dropped, never stored.
  const cfg = normalizeConfig({ profile_schedule: [
    { time: "09:00", profile: "Work", token: "junk" }] });
  assert.deepEqual(cfg.profile_schedule, [{ time: "09:00", profile: "Work" }]);
  // A profile snapshot never carries the schedule; backup keeps it
  // only on the main config.
  const backup = makeBackup(cfg, { Work: cfg });
  assert.deepEqual(backup.config.profile_schedule,
    [{ time: "09:00", profile: "Work" }]);
  assert.deepEqual(backup.profiles.Work.profile_schedule, []);
  const parsed = parseBackup(backup);
  assert.equal(parsed.errors, undefined);
  assert.deepEqual(parsed.config.profile_schedule,
    [{ time: "09:00", profile: "Work" }]);
  assert.deepEqual(parsed.profiles.Work.profile_schedule, []);
  // A junk schedule in a backup refuses the whole import.
  const junk = parseBackup({ format: BACKUP_FORMAT, version: 1,
    config: { name: "ok", profile_schedule: [{ time: "9am", profile: "W" }] },
    profiles: {} });
  assert.ok(junk.errors.some((e) => e.includes("profile schedule")));
});

import { renameProfile, deleteProfile } from "../src/lib.js";

test("renameProfile: map, schedule refs and fired key follow", () => {
  const profiles = {
    Work: normalizeConfig({ name: "Work", details: "Working" }),
    Chill: normalizeConfig({ name: "Chill", details: "Chilling" }),
  };
  const cfg = normalizeConfig({ profile_schedule: [
    { time: "09:00", profile: "Work", days: [1, 2, 3, 4, 5] },
    { time: "13:00", profile: "Work" },
    { time: "18:00", profile: "Chill" },
  ] });
  const r = renameProfile(profiles, cfg, "2026-12-14 09:00 Work", "Work", "Job");
  assert.equal(r.error, undefined);
  assert.deepEqual(Object.keys(r.profiles).sort(), ["Chill", "Job"]);
  assert.equal(r.profiles.Job.details, "Working");
  assert.equal(r.schedule_refs, 2);
  assert.deepEqual(r.config.profile_schedule.map((e) => e.profile),
    ["Job", "Job", "Chill"]);
  // Fired boundary stays fired under the new name (manual switch sticks).
  assert.equal(r.schedule_fired, "2026-12-14 09:00 Job");
  // Inputs untouched.
  assert.ok("Work" in profiles);
  assert.equal(cfg.profile_schedule[0].profile, "Work");
});

test("renameProfile: refuses missing, existing, same and invalid names", () => {
  const profiles = { Work: normalizeConfig({}), Chill: normalizeConfig({}) };
  const cfg = normalizeConfig({});
  assert.match(renameProfile(profiles, cfg, null, "Ghost", "Job").error,
    /no such profile/);
  assert.match(renameProfile(profiles, cfg, null, "Work", "Chill").error,
    /already exists/);
  assert.match(renameProfile(profiles, cfg, null, "Work", "Work").error,
    /already named/);
  assert.ok(renameProfile(profiles, cfg, null, "Work", "").error);
  assert.ok(renameProfile(profiles, cfg, null, "Work", "x".repeat(41)).error);
  // Case-only rename is a real rename in cloud mode (keys are exact).
  const r = renameProfile(profiles, cfg, "2026-12-14 09:00 Work", "Work", "work");
  assert.deepEqual(Object.keys(r.profiles).sort(), ["Chill", "work"]);
  assert.equal(r.schedule_fired, "2026-12-14 09:00 work");
  // A fired key for a different profile is left alone.
  const r2 = renameProfile(profiles, cfg, "2026-12-14 18:00 Chill", "Work", "Job");
  assert.equal(r2.schedule_fired, "2026-12-14 18:00 Chill");
  assert.equal(r2.schedule_refs, 0);
});

test("deleteProfile: switches removed, no jump to previous boundary", () => {
  const profiles = {
    Work: normalizeConfig({ name: "Work", details: "Working" }),
    Chill: normalizeConfig({ name: "Chill", details: "Chilling" }),
  };
  const cfg = normalizeConfig({
    place: { timezone: "UTC" },
    profile_schedule: [
      { time: "09:00", profile: "Work", days: [1, 2, 3, 4, 5] },
      { time: "13:00", profile: "Work" },
      { time: "18:00", profile: "Chill" },
    ],
  });
  // Monday 2026-12-14 10:00 UTC: the 09:00 Work boundary already fired.
  const now = Date.UTC(2026, 11, 14, 10, 0);
  const r = deleteProfile(profiles, cfg, "2026-12-14 09:00 Work", "Work", now);
  assert.equal(r.error, undefined);
  assert.deepEqual(Object.keys(r.profiles), ["Chill"]);
  assert.equal(r.schedule_removed, 2);
  assert.deepEqual(r.config.profile_schedule.map((e) => e.profile), ["Chill"]);
  // Current boundary of the remaining schedule counts as fired, so the
  // status does not jump to yesterday's Chill boundary on delete...
  assert.equal(r.schedule_fired, "2026-12-13 18:00 Chill");
  assert.equal(dueScheduleEntry(r.config, now).key, r.schedule_fired);
  // ...and the next boundary (today 18:00) is a fresh key that fires.
  assert.equal(dueScheduleEntry(r.config, Date.UTC(2026, 11, 14, 18, 0)).key,
    "2026-12-14 18:00 Chill");
  // Inputs untouched.
  assert.ok("Work" in profiles);
  assert.equal(cfg.profile_schedule.length, 3);
});

test("deleteProfile: refuses missing, unreferenced keeps fired key", () => {
  const profiles = { Work: normalizeConfig({}), Chill: normalizeConfig({}) };
  const cfg = normalizeConfig({ profile_schedule: [
    { time: "18:00", profile: "Chill" },
  ] });
  const now = Date.UTC(2026, 11, 14, 10, 0);
  assert.match(deleteProfile(profiles, cfg, null, "Ghost", now).error,
    /no such profile/);
  const r = deleteProfile(profiles, cfg, "2026-12-13 18:00 Chill", "Work", now);
  assert.equal(r.schedule_removed, 0);
  assert.equal(r.schedule_fired, "2026-12-13 18:00 Chill");
  assert.deepEqual(r.config.profile_schedule.map((e) => e.profile), ["Chill"]);
  // Deleting the only scheduled profile empties the schedule.
  const r2 = deleteProfile(profiles, cfg, "2026-12-13 18:00 Chill", "Chill", now);
  assert.equal(r2.schedule_removed, 1);
  assert.deepEqual(r2.config.profile_schedule, []);
  assert.equal(r2.schedule_fired, null);
});

test("profile schedule: next entry preview, timezone, label", () => {
  const cfg = normalizeConfig({
    profile_schedule: [
      { time: "09:00", profile: "Work", days: [1, 2, 3, 4, 5] },
      { time: "18:00", profile: "Chill" },
    ],
    place: { timezone: "Asia/Kolkata" },
  });
  // Dec 2026 IST: 11=Fri, 12=Sat, 13=Sun, 14=Mon, 15=Tue.
  const ist = (d, h, m = 0) => Date.UTC(2026, 11, d, h, m) - 5.5 * 3600_000;
  assert.deepEqual(nextScheduleEntry(cfg, ist(14, 8, 59)),
    { profile: "Work", time: "09:00", days_ahead: 0, weekday: 1,
      label: "Work at 09:00 today (in 1m)" });
  // Boundary in the current minute is already due, not next.
  assert.equal(nextScheduleEntry(cfg, ist(14, 9, 0)).profile, "Chill");
  assert.equal(nextScheduleEntry(cfg, ist(14, 14, 48)).label,
    "Chill at 18:00 today (in 3h 12m)");
  assert.equal(nextScheduleEntry(cfg, ist(14, 18, 1)).label,
    "Work at 09:00 tomorrow (in 14h 59m)");
  // Saturday: Work is weekdays-only, so Chill tonight wins; after it,
  // Sunday Chill again (Work waits for Monday).
  assert.equal(nextScheduleEntry(cfg, ist(12, 10, 0)).label,
    "Chill at 18:00 today (in 8h 0m)");
  assert.equal(nextScheduleEntry(cfg, ist(12, 18, 1)).label,
    "Chill at 18:00 tomorrow (in 23h 59m)");
  assert.equal(nextScheduleEntry(normalizeConfig({}), ist(14, 10)), null);
});

test("profile schedule: next entry tie + weekday lookahead", () => {
  // Tie at the same time: last listed wins (same as dueScheduleEntry).
  const tie = normalizeConfig({ profile_schedule: [
    { time: "09:00", profile: "First" }, { time: "09:00", profile: "Second" }] });
  assert.equal(nextScheduleEntry(tie, Date.UTC(2026, 11, 14, 8)).profile,
    "Second");
  // Weekdays-only from Friday evening resolves to Monday, named by day.
  const weekdays = normalizeConfig({ profile_schedule: [
    { time: "09:00", profile: "Work", days: [1, 2, 3, 4, 5] }] });
  assert.deepEqual(nextScheduleEntry(weekdays, Date.UTC(2026, 11, 11, 10)),
    { profile: "Work", time: "09:00", days_ahead: 3, weekday: 1,
      label: "Work at 09:00 Monday (in 2d 23h)" });
});

import { duplicateProfile } from "../src/lib.js";

test("duplicateProfile: copy matches, original stays, deep copy", () => {
  const profiles = {
    Work: normalizeConfig({ name: "Work", details: "Working",
      rotator: { enabled: true, interval_seconds: 30,
        entries: [{ details: "A" }, { details: "B" }] } }),
    Chill: normalizeConfig({ name: "Chill", details: "Chilling" }),
  };
  const r = duplicateProfile(profiles, "Work", "Work2");
  assert.equal(r.error, undefined);
  assert.deepEqual(Object.keys(r.profiles).sort(),
    ["Chill", "Work", "Work2"]);
  assert.deepEqual(r.profiles.Work2, r.profiles.Work);
  // Editing the copy never edits the original (nested fields too).
  r.profiles.Work2.details = "Tweaked";
  r.profiles.Work2.rotator.entries[0].details = "Z";
  assert.equal(r.profiles.Work.details, "Working");
  assert.equal(r.profiles.Work.rotator.entries[0].details, "A");
  // Inputs untouched.
  assert.deepEqual(Object.keys(profiles).sort(), ["Chill", "Work"]);
});

test("duplicateProfile: refuses missing, existing, same, invalid, full", () => {
  const profiles = { Work: normalizeConfig({}),
                     Chill: normalizeConfig({}) };
  assert.match(duplicateProfile(profiles, "Ghost", "Work2").error,
    /no such profile/);
  assert.match(duplicateProfile(profiles, "Work", "Chill").error,
    /already exists/);
  assert.match(duplicateProfile(profiles, "Work", "Work").error,
    /already named/);
  assert.ok(duplicateProfile(profiles, "Work", "").error);
  assert.ok(duplicateProfile(profiles, "Work", "x".repeat(41)).error);
  const full = {};
  for (let i = 0; i < MAX_PROFILES; i++)
    full["P" + i] = normalizeConfig({});
  assert.match(duplicateProfile(full, "P0", "OneMore").error,
    /profile limit reached/);
  // Case-only duplicate is a distinct profile in cloud mode.
  const r = duplicateProfile(profiles, "Work", "work");
  assert.deepEqual(Object.keys(r.profiles).sort(),
    ["Chill", "Work", "work"]);
});

test("nextQuietTransition: hides/returns preview, timezone, weekdays", () => {
  // IST wall time; Dec 2026: 11 Fri, 12 Sat, 13 Sun, 14 Mon, 15 Tue.
  const ist = (day, h, m = 0) => Date.UTC(2026, 11, day, h, m) - 5.5 * 3600_000;
  const cfg = normalizeConfig({
    quiet_hours: { enabled: true, start: "23:00", end: "07:00" },
    place: { timezone: "Asia/Kolkata" },
  });
  // Same wall clock, same label as local mode (tests/test_v224.py).
  assert.equal(nextQuietTransition(cfg, ist(14, 17, 50)).label,
    "status hides at 23:00 today (in 5h 10m)");
  assert.equal(nextQuietTransition(cfg, ist(14, 23, 30)).label,
    "status returns at 07:00 tomorrow (in 7h 30m)");
  // After midnight, yesterday's window returns today.
  const afterMidnight = nextQuietTransition(cfg, ist(15, 3));
  assert.equal(afterMidnight.hides, false);
  assert.equal(afterMidnight.time, "07:00");
  assert.equal(afterMidnight.days_ahead, 0);
  // Boundaries in the current minute have already landed, not "next".
  assert.equal(nextQuietTransition(cfg, ist(14, 23)).hides, false);
  assert.equal(nextQuietTransition(cfg, ist(15, 7)).hides, true);
  // Weekdays-only: Friday's window returns Saturday, next hide Monday.
  const weekdays = normalizeConfig({
    quiet_hours: { enabled: true, start: "23:00", end: "07:00", days: [1, 2, 3, 4, 5] },
    place: { timezone: "Asia/Kolkata" },
  });
  assert.equal(nextQuietTransition(weekdays, ist(12, 3)).label,
    "status returns at 07:00 today (in 4h 0m)");
  assert.equal(nextQuietTransition(weekdays, ist(12, 12)).label,
    "status hides at 23:00 Monday (in 2d 11h)");
  assert.equal(nextQuietTransition(weekdays, ist(13, 23, 30)).time, "23:00");
  // Same-day window.
  const lunch = normalizeConfig({
    quiet_hours: { enabled: true, start: "13:00", end: "14:00" },
    place: { timezone: "Asia/Kolkata" },
  });
  assert.equal(nextQuietTransition(lunch, ist(14, 13, 30)).label,
    "status returns at 14:00 today (in 30m)");
  // Off / invalid = no preview.
  assert.equal(nextQuietTransition(normalizeConfig({}), ist(14, 12)), null);
  assert.equal(nextQuietTransition(
    { quiet_hours: { enabled: true, start: "23:00", end: "23:00" } },
    ist(14, 12)), null);
});

test("autostopDeadline: preview, timezone, overdue, off", () => {
  const ist = (day, h, m = 0) => Date.UTC(2026, 11, day, h, m) - 5.5 * 3600_000;
  const cfg = normalizeConfig({
    autostop_minutes: 150, place: { timezone: "Asia/Kolkata" },
  });
  // Started Mon 12:00 IST, stops 14:30; at 13:25 the label matches
  // local mode exactly (tests/test_v225.py).
  const next = autostopDeadline(cfg, ist(14, 12), ist(14, 13, 25));
  assert.equal(next.at, ist(14, 14, 30));
  assert.equal(next.in_seconds, 65 * 60);
  assert.equal(next.overdue, false);
  assert.equal(next.time, "14:30");
  assert.equal(next.days_ahead, 0);
  assert.equal(next.label, "status stops at 14:30 today (in 1h 5m)");
  // Tomorrow, weekday, and beyond-a-week date labels.
  assert.equal(autostopDeadline(
    normalizeConfig({ autostop_minutes: 450,
                      place: { timezone: "Asia/Kolkata" } }),
    ist(14, 23, 30), ist(14, 23, 30)).label,
    "status stops at 07:00 tomorrow (in 7h 30m)");
  assert.equal(autostopDeadline(
    normalizeConfig({ autostop_minutes: 5 * 1440 + 21 * 60,
                      place: { timezone: "Asia/Kolkata" } }),
    ist(14, 12), ist(14, 12)).label,
    "status stops at 09:00 Sunday (in 5d 21h)");
  assert.equal(autostopDeadline(
    normalizeConfig({ autostop_minutes: 7 * 1440,
                      place: { timezone: "Asia/Kolkata" } }),
    ist(14, 12), ist(14, 12)).label,
    "status stops at 12:00 on 2026-12-21 (in 7d 0h)");
  // Lowered mid-session below the elapsed time: overdue, no negatives
  // in the label; exactly at the deadline counts as passed too.
  const overdue = autostopDeadline(
    normalizeConfig({ autostop_minutes: 30,
                      place: { timezone: "Asia/Kolkata" } }),
    ist(14, 12), ist(14, 13));
  assert.equal(overdue.overdue, true);
  assert.equal(overdue.in_seconds, -30 * 60);
  assert.equal(overdue.label,
    "AutoStop time has passed — status stops on the next check");
  assert.equal(autostopDeadline(cfg, ist(14, 12), ist(14, 14, 30)).overdue,
    true);
  // Off / invalid / never started = no preview.
  assert.equal(autostopDeadline(normalizeConfig({}), ist(14, 12), ist(14, 12)), null);
  assert.equal(autostopDeadline(cfg, 0, ist(14, 12)), null);
  assert.equal(autostopDeadline(
    { autostop_minutes: 43201 }, ist(14, 12), ist(14, 12)), null);
});

test("placeholder typo validation mirrors local mode", () => {
  const ok = (details) =>
    assert.deepEqual(validateActivity({ name: "x", details }), [], details);
  const bad = (details, part) => {
    const errs = validateActivity({ name: "x", details });
    assert.ok(errs.some((e) => e.includes(part)), `${details} -> ${errs}`);
  };
  // Valid set + unrelated braces stay literal.
  for (const t of ["{time} {date} {day} {greeting}", "{elapsed} {uptime} {session}",
                   "{weather} {temp} in {city}, {country}", "{countdown:2027-01-01}",
                   "{countup:2026-01-01}", "{age:2004-04-04}", "{random:a,b,c}",
                   "{hello} world", "writing {code}", "{song}"]) ok(t);
  bad("{tim}", "did you mean {time}");
  bad("{greet}", "did you mean {greeting}");
  bad("{elapsed_time}", "did you mean {elapsed}");
  bad("{Time}", "will not expand");
  bad("{ time }", "will not expand");
  bad("{random :a,b}", "will not expand");
  bad("{time:HH:mm}", "takes no argument");
  bad("{countdown}", "needs a date");
  bad("{random}", "needs options");
  // 2027-02-30: Date.parse used to roll this over to March 2 silently.
  bad("{countdown:2027-02-30}", "not a real date");
  bad("{countdown: 2027-01-01}", "not a real date");
  bad("{random:}", "no options");
  // name and custom-status message are filled too; large_text is not
  // (sent as-is in cloud mode), so its braces stay literal.
  assert.ok(validateActivity({ name: "{tim}" }).length);
  assert.ok(validateActivity({ name: "x", mode: "custom",
    custom_status: { message: "{tim}" } }).length);
  assert.deepEqual(validateActivity({ name: "x", large_text: "{tim}" }), []);
  // Rotator entry typo is named.
  const errs = validateConfig(normalizeConfig({ rotator: { enabled: true,
    interval_seconds: 60, entries: [{ details: "ok" }, { state: "{tim}" }] } }));
  assert.ok(errs.some((e) => e.includes("rotator entry 2")), errs.join("; "));
});

test("both mode builds RPC + custom activities for two sessions", () => {
  const cfg = normalizeConfig({ mode: "both", name: "ELDEN RING",
    details: "Boss fight", platform: "ps5",
    custom_status: { message: "GG {city}", emoji_name: "🔥" },
    place: { city: "Delhi", country: "India", timezone: "Asia/Kolkata" } });
  assert.equal(cfg.mode, "both");
  assert.deepEqual(validateConfig(cfg), []);
  const acts = buildActivities(cfg, "1", NOW, NOW, { city: "Delhi" });
  assert.deepEqual(acts.map((a) => a.kind), ["rpc", "custom"]);
  assert.equal(acts[0].activity.name, "ELDEN RING");
  assert.equal(acts[0].activity.type, 0);
  assert.equal(acts[0].activity.timestamps.start, String(NOW)); // ms
  assert.equal(acts[1].activity.type, 4);
  assert.equal(acts[1].activity.state, "GG Delhi");
  // Single modes still yield exactly one activity.
  assert.deepEqual(buildActivities(normalizeConfig({}), "1", NOW, NOW)
    .map((a) => a.kind), ["rpc"]);
  assert.deepEqual(buildActivities(normalizeConfig({ mode: "custom",
    custom_status: { message: "hi" } }), "1", NOW, NOW)
    .map((a) => a.kind), ["custom"]);
  // Both with an empty custom status is fine — game only, no empty
  // custom session, and it never blocks a game/Copilot change.
  const emptyBoth = normalizeConfig({ mode: "both", name: "Game" });
  assert.deepEqual(validateConfig(emptyBoth), []);
  assert.deepEqual(buildActivities(emptyBoth, "1", NOW, NOW)
    .map((a) => a.kind), ["rpc"]);
  // Pure custom mode still needs a message or emoji, with a clear hint.
  const customErrs = validateConfig(normalizeConfig({ mode: "custom" }));
  assert.ok(customErrs.some((e) => e.includes("Custom Status mode needs")),
    customErrs.join("; "));
  // An emoji ID alone counts as a custom status.
  assert.deepEqual(validateConfig(normalizeConfig({ mode: "custom",
    custom_status: { emoji_id: "1234567890" } })), []);
  assert.ok(validateActivity({ name: "x", mode: "multi" }).length > 0);
});

test("both mode: rotator cycles RPC side, custom status stays fixed", () => {
  const cfg = normalizeConfig({ mode: "both", name: "Game",
    custom_status: { message: "fixed" },
    rotator: { enabled: true, interval_seconds: 60, entries: [
      { details: "one", mode: "custom",
        custom_status: { message: "entry tries to replace" } },
      { details: "two" } ] } });
  const first = pickRotatorEntry(cfg, NOW, NOW).config;
  assert.equal(first.mode, "both");
  assert.equal(first.details, "one");
  assert.equal(first.custom_status.message, "fixed");
  const second = pickRotatorEntry(cfg, NOW, NOW + 61000).config;
  assert.equal(second.details, "two");
  assert.equal(second.custom_status.message, "fixed");
});

test("both mode survives backup round-trip; snapshot/merge keep custom token", () => {
  const cfg = { mode: "both", name: "Game",
                custom_status: { message: "hi" } };
  const parsed = parseBackup(makeBackup(cfg, { P: cfg }));
  assert.equal(parsed.errors, undefined);
  assert.equal(parsed.config.mode, "both");
  assert.equal(parsed.profiles.P.mode, "both");
  const before = recordSnapshot({ session_token: "a" });
  assert.ok(recordChanged(before,
    { session_token: "a", session_token_custom: "b" }));
  const merged = mergeHeartbeatRecord(
    { config_updated_at: 1, tokens: {}, session_token: "a",
      session_token_custom: "b" },
    { config_updated_at: 2, config: {} });
  assert.equal(merged.configWasNewer, true);
  assert.equal(merged.record.session_token_custom, "b");
});

test("button labels normalize to proper names everywhere", () => {
  assert.equal(normalizeButtonLabel("yt", "https://www.youtube.com/@xyzzz-ai"), "YouTube");
  assert.equal(normalizeButtonLabel("github", "https://github.com/er-sunny-me"), "GitHub");
  assert.equal(normalizeButtonLabel("discord"), "Discord");
  assert.equal(normalizeButtonLabel("twitter"), "X");
  assert.equal(normalizeButtonLabel("x"), "X");
  assert.equal(normalizeButtonLabel("insta"), "Instagram");
  assert.equal(normalizeButtonLabel("twitch"), "Twitch");
  assert.equal(normalizeButtonLabel("site"), "Website");
  // Generic/short label: infer from URL domain.
  assert.equal(normalizeButtonLabel("link", "https://youtu.be/abc"), "YouTube");
  assert.equal(normalizeButtonLabel("", "https://www.twitch.tv/x"), "Twitch");
  // Custom proper labels stay untouched.
  assert.equal(normalizeButtonLabel("My Channel", "https://youtube.com/@x"), "My Channel");
  assert.equal(normalizeButtonLabel("View GitHub", "https://github.com"), "View GitHub");
  // Old emoji-prefixed labels self-heal to plain proper names.
  assert.equal(normalizeButtonLabel("▶️ YouTube", "https://youtube.com/@x"), "YouTube");
  assert.equal(normalizeButtonLabel("🐙 GitHub"), "GitHub");
  assert.equal(normalizeButtonLabel("▶️ ▶️ YouTube"), "YouTube");
  for (const n of ["yt","github","discord","x","insta","twitch","site","steam","spotify","telegram","linkedin"])
    assert.ok(normalizeButtonLabel(n).length <= 32, n);
  // Old saved config self-heals through normalizeConfig (dashboard save,
  // profiles, heartbeat) and buildActivity (presence apply).
  const cfg = normalizeConfig({ buttons: [
    { label: "yt", url: "https://www.youtube.com/@xyzzz-ai" },
    { label: "github", url: "https://github.com/er-sunny-me" }] });
  assert.deepEqual(cfg.buttons.map((b) => b.label), ["YouTube", "GitHub"]);
  const raw = { ...normalizeConfig({}), buttons: [
    { label: "yt", url: "https://www.youtube.com/@xyzzz-ai" }] };
  assert.equal(buildActivity(raw, "123", NOW, NOW).buttons[0].label, "YouTube");
  // Echo check catches Discord keeping old labels.
  const sent = { name: "Xyz RPC", details: "", state: "",
    buttons: [{ label: "YouTube", url: "https://youtube.com" }] };
  assert.match(activityEchoError(sent, { activities: [
    { name: "Xyz RPC", buttons: ["yt"] }] }), /old button labels/);
  assert.equal(activityEchoError(sent, { activities: [
    { name: "Xyz RPC", buttons: ["YouTube"] }] }), null);
});

test("spotify: now playing parses, paused/ad/episode do not", () => {
  const now = 1_700_000_000_000;
  const track = parseSpotifyNowPlaying({ is_playing: true, progress_ms: 30000,
    item: { id: "x", type: "track", name: "Song", duration_ms: 180000,
      artists: [{ name: "A" }, { name: "B" }],
      album: { name: "Album", images: [{ url: "https://i.scdn.co/x.jpg" }] },
      external_urls: { spotify: "https://open.spotify.com/track/x" } } }, now);
  assert.equal(track.title, "Song");
  assert.equal(track.artists, "A, B");
  assert.equal(track.started_at, now - 30000);
  assert.equal(track.ends_at, now - 30000 + 180000);
  assert.equal(parseSpotifyNowPlaying({ is_playing: false, item: { type: "track" } }, now), null);
  assert.equal(parseSpotifyNowPlaying({ is_playing: true, item: { type: "episode" } }, now), null);
  assert.equal(parseSpotifyNowPlaying(null, now), null);
  const act = spotifyActivity(track, "123", true);
  assert.equal(act.type, 2); assert.equal(act.name, "Spotify");
  assert.equal(act.details, "Song"); assert.equal(act.state, "by A, B");
  assert.equal(act.assets.large_image, "https://i.scdn.co/x.jpg");
  assert.deepEqual(act.buttons, [{ label: "Listen on Spotify", url: "https://open.spotify.com/track/x" }]);
  assert.equal(spotifyActivity(track, "123", false).buttons, undefined);
});

test("spotify: config normalizes + validates fallback", () => {
  assert.deepEqual(normalizeConfig({}).spotify, { enabled: false, fallback: "keep", show_button: true });
  assert.deepEqual(normalizeConfig({ spotify: { enabled: 1, fallback: "hide", show_button: false } }).spotify,
    { enabled: true, fallback: "hide", show_button: false });
  assert.equal(normalizeConfig({ spotify: { fallback: "bogus" } }).spotify.fallback, "keep");
  assert.ok(validateConfig(normalizeConfig({ spotify: { fallback: "hide" } })).length === 0);
});

test("status history keeps last 20 real events and rejects junk", () => {
  const record = { config: normalizeConfig({ name: "Minecraft" }), history: "junk" };
  pushStatusHistory(record, "started", 1000);
  pushStatusHistory(record, "bogus", 2000);
  pushStatusHistory(record, "applied", 3000);
  assert.deepEqual(record.history, [
    { at: 3000, action: "applied", name: "Minecraft" },
    { at: 1000, action: "started", name: "Minecraft" },
  ]);
  for (let i = 0; i < 30; i++) pushStatusHistory(record, "stopped", 4000 + i);
  assert.equal(record.history.length, 20);
  assert.equal(record.history[0].at, 4029);
  assert.deepEqual(normalizeStatusHistory([{ at: "x", action: "started" },
    { at: 5, action: "nope" }, null]), []);
});

test("status history never leaks into the public share view", () => {
  const record = { share_enabled: true, active: true, started_at: NOW,
    profile: { id: "123", username: "someone", global_name: "Someone" },
    config: normalizeConfig({ name: "Minecraft" }),
    history: [{ at: NOW, action: "started", name: "Secret Game" }] };
  const view = publicShareView(record, NOW);
  assert.ok(view);
  assert.equal("history" in view, false);
  assert.equal(JSON.stringify(view).includes("Secret Game"), false);
});

test("API token format and dev status view never leak secrets", () => {
  assert.equal(isApiTokenFormat("xyz_" + "a".repeat(43)), true);
  assert.equal(isApiTokenFormat("xyz_short"), false);
  assert.equal(isApiTokenFormat("Bearer xyz_" + "a".repeat(43)), false);
  assert.equal(isApiTokenFormat(""), false);
  assert.equal(isApiTokenFormat(null), false);
  const record = { share_enabled: false, active: true, started_at: NOW,
    profile: { id: "42", username: "sunny", global_name: "Sunny" },
    config: normalizeConfig({ name: "ELDEN RING", details: "Boss fight", type: "playing" }),
    tokens: { access_token: "SECRET-TOKEN", refresh_token: "SECRET-REFRESH" },
    api_token: { hash: "SECRET-HASH", created_at: NOW } };
  const view = devStatusView(record, NOW);
  assert.equal(view.active, true);
  assert.equal(view.live, true);
  assert.equal(view.profile.username, "sunny");
  assert.equal(view.activity.name, "ELDEN RING");
  assert.equal(view.activity.type, "playing");
  const json = JSON.stringify(view);
  for (const secret of ["SECRET-TOKEN", "SECRET-REFRESH", "SECRET-HASH"])
    assert.ok(!json.includes(secret), `leaked ${secret}`);
  assert.equal(devStatusView(null).active, false);
  assert.equal(devStatusView({ active: false }).activity, null);
});

test("daysUntilDate computes real whole days and rejects bad dates", () => {
  const dec14 = Date.UTC(2026, 11, 14, 23, 50);
  assert.equal(daysUntilDate("2026-12-14", dec14), 0);
  assert.equal(daysUntilDate("2026-12-25", dec14), 11);
  assert.equal(daysUntilDate("2027-04-04", dec14), 111);
  assert.equal(daysUntilDate("2026-12-13", dec14), -1);
  assert.equal(daysUntilDate("2027-02-31", dec14), null);
  assert.equal(daysUntilDate("04/04/2027", dec14), null);
  assert.equal(daysUntilDate("", dec14), null);
});

test("custom slug validation + reserved words", () => {
  assert.deepEqual(validateCustomSlug(" X-Cool "), { slug: "x-cool" });
  assert.deepEqual(validateCustomSlug(""), { slug: "" });
  assert.ok(validateCustomSlug("admin").error);
  assert.ok(validateCustomSlug("12345").error);
  assert.ok(validateCustomSlug("-bad").error);
  assert.ok(validateCustomSlug("a").error);
});
test("webhook URL validation blocks SSRF hosts", () => {
  assert.ok(validateWebhookUrl("https://discord.com/api/webhooks/1/x").url);
  assert.ok(validateWebhookUrl("http://example.com").error);
  assert.ok(validateWebhookUrl("https://127.0.0.1/hook").error);
  assert.ok(validateWebhookUrl("https://192.168.1.1/hook").error);
  assert.ok(validateWebhookUrl("https://user:pass@example.com").error);
  assert.deepEqual(validateWebhookUrl(""), { url: "" });
  const body = webhookPayload("started", { profile: { username: "x" }, active: true, config: { name: "Game" } }, 0);
  assert.equal(body.event, "started"); assert.equal(body.activity, "Game");
  assert.ok(!JSON.stringify(body).includes("token"));
});
test("AniList + GitHub parsers use real fields only", () => {
  const a = parseAniListMedia({ data: { Page: { media: [
    { id: 1, title: { english: "Frieren" }, coverImage: { large: "https://cdn.example/x.jpg" }, episodes: 28, format: "TV", siteUrl: "https://anilist.co/anime/1" },
    { id: 2, title: {}, coverImage: { large: "http://bad" } }] } } });
  assert.equal(a.length, 1); assert.equal(a[0].title, "Frieren"); assert.equal(a[0].episodes, 28);
  const g = parseGitHubActivity([{ type: "WatchEvent", repo: { name: "a/b" } },
    { type: "PushEvent", repo: { name: "er-sunny-me/xyz-rpc" }, created_at: "2026-12-15T00:00:00Z" }]);
  assert.equal(g.repo, "er-sunny-me/xyz-rpc"); assert.equal(g.action, "Pushed code");
  assert.equal(parseGitHubActivity([]), null);
  assert.equal(badgeMarkdown("https://zero0.in/", "x"), "[![My Discord status](https://zero0.in/og/x.svg)](https://zero0.in/u/x)");
});

test("share themes: known names pass, anything else falls back", () => {
  assert.equal(normalizeShareTheme("mint"), "mint");
  assert.equal(normalizeShareTheme(" MINT "), "mint");
  assert.equal(normalizeShareTheme("rainbow"), "lavender");
  assert.equal(normalizeShareTheme('"><script>'), "lavender");
  assert.equal(normalizeShareTheme(null), "lavender");
  assert.match(shareTheme("sky").accent, /^#[0-9a-f]{6}$/);
  assert.equal(shareTheme("nope").accent, shareTheme("lavender").accent);
});

test("mcpHandle: initialize, tools/list, tools/call, errors, notification", () => {
  const view = { ok: true, live: true, activity: { name: "Minecraft" } };
  const init = mcpHandle({ jsonrpc: "2.0", id: 1, method: "initialize",
    params: { protocolVersion: "2025-03-26" } }, view);
  assert.equal(init.status, 200);
  assert.equal(init.body.result.serverInfo.name, "xyz-rpc");
  assert.equal(init.body.result.protocolVersion, "2025-03-26");
  const list = mcpHandle({ jsonrpc: "2.0", id: 2, method: "tools/list" }, view);
  assert.equal(list.body.result.tools[0].name, "get_status");
  const call = mcpHandle({ jsonrpc: "2.0", id: 3, method: "tools/call",
    params: { name: "get_status", arguments: {} } }, view);
  assert.equal(call.body.result.structuredContent.activity.name, "Minecraft");
  assert.match(call.body.result.content[0].text, /Minecraft/);
  assert.equal(mcpHandle({ jsonrpc: "2.0", id: 4, method: "tools/call",
    params: { name: "delete_all" } }, view).body.error.code, -32602);
  assert.equal(mcpHandle({ jsonrpc: "2.0", id: 5, method: "nope" }, view)
    .body.error.code, -32601);
  assert.equal(mcpHandle({ nope: true }, view).body.error.code, -32600);
  assert.deepEqual(mcpHandle({ jsonrpc: "2.0",
    method: "notifications/initialized" }, view), { status: 202, body: null });
  assert.deepEqual(mcpHandle({ jsonrpc: "2.0", id: 6, method: "ping" }, view)
    .body.result, {});
});

test("parseWeatherNow shapes real Open-Meteo current data", () => {
  assert.deepEqual(parseWeatherNow({ current: { temperature_2m: 31.6,
    weather_code: 1, wind_speed_10m: 12.4, is_day: 1 } }),
    { label: "Partly cloudy", temp_c: 32, wind_kmh: 12, is_day: true });
  assert.equal(parseWeatherNow({ current: { weather_code: 1 } }), null);
  assert.equal(parseWeatherNow(null), null);
});

test("parseSteamProfileXml reads in-game public profile, rejects junk", () => {
  const xml = `<profile><steamID><![CDATA[Tester]]></steamID>
    <onlineState>in-game</onlineState><stateMessage><![CDATA[In-Game<br/>Counter-Strike 2]]></stateMessage>
    <privacyState>public</privacyState>
    <avatarFull><![CDATA[https://avatars.steamstatic.com/x_full.jpg]]></avatarFull>
    <inGameInfo><gameName><![CDATA[Counter-Strike 2]]></gameName>
    <gameLink><![CDATA[https://store.steampowered.com/app/730]]></gameLink></inGameInfo></profile>`;
  const r = parseSteamProfileXml(xml);
  assert.equal(r.in_game, true);
  assert.equal(r.game, "Counter-Strike 2");
  assert.equal(r.game_url, "https://store.steampowered.com/app/730");
  assert.equal(parseSteamProfileXml("<html>nope</html>"), null);
  const priv = parseSteamProfileXml("<profile><steamID>X</steamID><privacyState>private</privacyState></profile>");
  assert.equal(priv.in_game, false);
});

test("parseReverseGeo + avatar frames", () => {
  assert.deepEqual(parseReverseGeo({ city: "Delhi", countryName: "India" }),
    { city: "Delhi", country: "India", timezone: "" });
  assert.equal(parseReverseGeo({}), null);
  assert.equal(normalizeAvatarFrame("RAINBOW"), "rainbow");
  assert.equal(normalizeAvatarFrame("evil{}"), "none");
  assert.match(avatarFrameCss("glow", "#63e4b1"), /box-shadow/);
  assert.equal(avatarFrameCss("none", "#fff"), "");
});

test("parseTwitchUser live vs offline, validatePublicHttpsUrl guard", () => {
  const live = parseTwitchUser([{ login: "shroud", displayName: "shroud",
    logo: "https://static-cdn.jtvnw.net/x.png", followers: 11282268,
    stream: { title: "Ranked grind", viewersCount: 3544,
      createdAt: "2026-12-14T18:33:31Z", game: { displayName: "Path of Exile 2" } } }]);
  assert.equal(live.live, true);
  assert.equal(live.game, "Path of Exile 2");
  assert.equal(live.viewers, 3544);
  assert.equal(live.url, "https://twitch.tv/shroud");
  const off = parseTwitchUser([{ login: "shroud", stream: null }]);
  assert.equal(off.live, false);
  assert.equal(off.title, "");
  assert.equal(parseTwitchUser([]), null);
  assert.ok(validatePublicHttpsUrl("https://example.com/feed.xml", "Feed").url);
  assert.ok(validatePublicHttpsUrl("https://10.0.0.5/x", "Feed").error);
  assert.ok(validatePublicHttpsUrl("http://example.com/x", "Calendar").error);
  assert.match(validateWebhookUrl("http://example.com").error, /Webhook URL/);
});

test("parseRssFeed RSS + Atom, https-only link", () => {
  const rss = `<?xml version="1.0"?><rss version="2.0"><channel>
    <title>Example Blog</title><link>https://example.com</link>
    <item><title>New &amp; shiny post</title>
    <link>https://example.com/post-1</link>
    <pubDate>Mon, 15 Dec 2026 00:00:00 GMT</pubDate></item>
    <item><title>Older</title><link>https://example.com/post-0</link></item>
    </channel></rss>`;
  const feed = parseRssFeed(rss);
  assert.equal(feed.feed_title, "Example Blog");
  assert.equal(feed.title, "New & shiny post");
  assert.equal(feed.link, "https://example.com/post-1");
  const atom = `<feed xmlns="http://www.w3.org/2005/Atom"><title>Atom Blog</title>
    <entry><title>Entry one</title><link href="https://example.com/e1"/>
    <published>2026-12-15T00:00:00Z</published></entry></feed>`;
  assert.equal(parseRssFeed(atom).link, "https://example.com/e1");
  assert.equal(parseRssFeed("<html>nope</html>"), null);
});

test("chess parsers keep only played modes, best first", () => {
  const li = parseLichessUser({ username: "DrNykterstein", perfs: {
    bullet: { rating: 3263, games: 9585 }, blitz: { rating: 3196, games: 614 },
    rapid: { rating: 2500, games: 0 } } });
  assert.deepEqual(li.ratings.map((r) => r.mode), ["Bullet", "Blitz"]);
  assert.equal(li.url, "https://lichess.org/@/DrNykterstein");
  const cc = parseChessComStats({
    chess_blitz: { last: { rating: 2900 }, record: { win: 10, loss: 5, draw: 1 } },
    chess_rapid: { last: { rating: 2800 }, record: { win: 0, loss: 0, draw: 0 } } },
    "hikaru");
  assert.deepEqual(cc.ratings.map((r) => r.mode), ["Blitz"]);
  assert.equal(parseChessComStats({}, "nobody"), null);
  assert.equal(parseLichessUser(null), null);
});

test("parseIcalEvents current/next, TZID, weekly RRULE, cancelled", () => {
  const now = Date.UTC(2026, 11, 15, 5, 0, 0); // 10:30 IST
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0",
    "BEGIN:VEVENT", "SUMMARY:Deep work\\, focus", "LOCATION:Home",
    "DTSTART;TZID=Asia/Kolkata:20261215T100000",
    "DTEND;TZID=Asia/Kolkata:20261215T120000", "END:VEVENT",
    "BEGIN:VEVENT", "SUMMARY:Cancelled thing", "STATUS:CANCELLED",
    "DTSTART:20261215T060000Z", "DTEND:20261215T070000Z", "END:VEVENT",
    "BEGIN:VEVENT", "SUMMARY:Gym", "DTSTART:20261208T130000Z",
    "DTEND:20261208T140000Z", "RRULE:FREQ=WEEKLY;BYDAY=TU", "END:VEVENT",
    "END:VCALENDAR"].join("\r\n");
  const events = parseIcalEvents(ics, now);
  assert.equal(events.current.summary, "Deep work, focus");
  assert.equal(events.current.start, "2026-12-15T04:30:00.000Z");
  assert.equal(events.next.summary, "Gym");
  assert.equal(events.next.start, "2026-12-15T13:00:00.000Z");
  assert.equal(parseIcalEvents("not a calendar", now), null);
  const empty = parseIcalEvents("BEGIN:VCALENDAR\r\nEND:VCALENDAR", now);
  assert.deepEqual(empty, { current: null, next: null });
});

test("parseCodeforcesUser rated, unrated, not found", () => {
  const cf = parseCodeforcesUser({ status: "OK", result: [{
    handle: "tourist", rating: 3408, maxRating: 4009,
    rank: "legendary grandmaster", maxRank: "tourist",
    titlePhoto: "https://userpic.codeforces.org/422/title/x.jpg" }] });
  assert.equal(cf.rating, 3408);
  assert.equal(cf.max_rating, 4009);
  assert.equal(cf.url, "https://codeforces.com/profile/tourist");
  const unrated = parseCodeforcesUser({ status: "OK",
    result: [{ handle: "newbie1" }] });
  assert.equal(unrated.rating, null);
  assert.equal(parseCodeforcesUser({ status: "FAILED" }), null);
  assert.equal(parseCodeforcesUser(null), null);
});

test("parseLeetCodeUser solved counts + ranking, not found", () => {
  const lc = parseLeetCodeUser({ data: { matchedUser: {
    username: "lee215", profile: { ranking: 95867 },
    submitStatsGlobal: { acSubmissionNum: [
      { difficulty: "All", count: 719 }, { difficulty: "Easy", count: 129 },
      { difficulty: "Medium", count: 432 }, { difficulty: "Hard", count: 158 }] } } } });
  assert.deepEqual(lc.solved, { all: 719, easy: 129, medium: 432, hard: 158 });
  assert.equal(lc.ranking, 95867);
  assert.equal(lc.url, "https://leetcode.com/u/lee215/");
  assert.equal(parseLeetCodeUser({ data: { matchedUser: null } }), null);
  assert.equal(parseLeetCodeUser(null), null);
});

test("parseLetterboxdFeed newest film, rating, poster, empty", () => {
  const xml = `<?xml version='1.0'?><rss version="2.0" `
    + `xmlns:letterboxd="https://letterboxd.com"><channel>`
    + `<title>Letterboxd - someone</title><item>`
    + `<title>Dune: Part Two, 2024 - ★★★★½</title>`
    + `<link>https://letterboxd.com/someone/film/dune-part-two/</link>`
    + `<letterboxd:watchedDate>2026-12-09</letterboxd:watchedDate>`
    + `<letterboxd:filmTitle>Dune: Part Two</letterboxd:filmTitle>`
    + `<letterboxd:filmYear>2024</letterboxd:filmYear>`
    + `<letterboxd:memberRating>4.5</letterboxd:memberRating>`
    + `<description>&lt;p&gt;&lt;img src="https://a.ltrbxd.com/poster.jpg"/&gt;&lt;/p&gt;</description>`
    + `</item></channel></rss>`;
  const film = parseLetterboxdFeed(xml);
  assert.equal(film.title, "Dune: Part Two");
  assert.equal(film.year, "2024");
  assert.equal(film.rating, 4.5);
  assert.equal(film.watched_date, "2026-12-09");
  assert.equal(film.poster, "https://a.ltrbxd.com/poster.jpg");
  assert.equal(parseLetterboxdFeed("<rss><channel></channel></rss>"), null);
  assert.equal(parseLetterboxdFeed("<html>nope</html>"), null);
});

test("parseOpenLibraryBooks cover, author, bad key dropped", () => {
  const books = parseOpenLibraryBooks({ docs: [
    { title: "Atomic Habits", author_name: ["James Clear"], cover_i: 12539702,
      first_publish_year: 2016, key: "/works/OL17930368W" },
    { title: "No Cover", key: "https://evil.example/x" },
    { author_name: ["Ghost"] }] });
  assert.equal(books.length, 2);
  assert.equal(books[0].cover,
    "https://covers.openlibrary.org/b/id/12539702-M.jpg");
  assert.equal(books[0].url, "https://openlibrary.org/works/OL17930368W");
  assert.equal(books[1].url, "");
  assert.deepEqual(parseOpenLibraryBooks(null), []);
});

test("parseDuolingoUser streak + top course, not found", () => {
  const duo = parseDuolingoUser({ users: [{ username: "learner",
    streak: 42, totalXp: 5000, courses: [
      { title: "Spanish", xp: 1200 }, { title: "Japanese", xp: 3800 }] }] });
  assert.equal(duo.streak, 42);
  assert.equal(duo.course, "Japanese");
  assert.equal(duo.course_xp, 3800);
  assert.equal(duo.url, "https://www.duolingo.com/profile/learner");
  assert.equal(parseDuolingoUser({ users: [] }), null);
  assert.equal(parseDuolingoUser(null), null);
});

test("parseStackOverflowUser reputation + badges, not found", () => {
  const so = parseStackOverflowUser({ items: [{ display_name: "Jon Skeet",
    reputation: 1450000, badge_counts: { gold: 895, silver: 9327, bronze: 9366 },
    link: "https://stackoverflow.com/users/22656/jon-skeet",
    profile_image: "https://i.sstatic.net/x.jpg" }] });
  assert.equal(so.reputation, 1450000);
  assert.equal(so.badges.gold, 895);
  assert.equal(parseStackOverflowUser({ items: [] }), null);
  assert.equal(parseStackOverflowUser(null), null);
});

test("parseNpmDownloads real count + scoped url, not found", () => {
  const n = parseNpmDownloads({ downloads: 12345, package: "@scope/pkg",
    start: "2026-12-07", end: "2026-12-13" });
  assert.equal(n.downloads, 12345);
  assert.equal(n.url, "https://www.npmjs.com/package/%40scope/pkg");
  assert.equal(parseNpmDownloads({ error: "not found" }), null);
});

test("parseBlueskyFeed skips reposts, builds post url", () => {
  const b = parseBlueskyFeed({ feed: [
    { reason: { $type: "app.bsky.feed.defs#reasonRepost" },
      post: { uri: "at://did:plc:x/app.bsky.feed.post/aaa",
        author: { handle: "other.bsky.social" }, record: { text: "repost" } } },
    { post: { uri: "at://did:plc:y/app.bsky.feed.post/3labc",
        author: { handle: "me.bsky.social", displayName: "Me",
          avatar: "https://cdn.bsky.app/a.jpg" },
        record: { text: "hello   world" }, likeCount: 7 } },
  ] });
  assert.equal(b.handle, "me.bsky.social");
  assert.equal(b.text, "hello world");
  assert.equal(b.url, "https://bsky.app/profile/me.bsky.social/post/3labc");
  assert.equal(parseBlueskyFeed({ feed: [] }), null);
});

test("parseDevToArticles newest article, empty -> null", () => {
  const a = parseDevToArticles([{ title: "Hello DEV",
    url: "https://dev.to/me/hello-dev", public_reactions_count: 61,
    comments_count: 18, cover_image: "https://media2.dev.to/c.png",
    user: { username: "me" } }]);
  assert.equal(a.reactions, 61);
  assert.equal(a.username, "me");
  assert.equal(parseDevToArticles([]), null);
});

test("parseYouTubeFeed channel + newest video, junk -> null", () => {
  const xml = `<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">`
    + `<title>My Channel</title><entry><yt:videoId>abcDEF123_-</yt:videoId>`
    + `<title>New Video &amp; More</title><published>2026-12-14T00:00:00+00:00</published>`
    + `<media:group><media:thumbnail url="https://i.ytimg.com/vi/abcDEF123_-/hqdefault.jpg"/></media:group></entry></feed>`;
  const v = parseYouTubeFeed(xml);
  assert.equal(v.channel, "My Channel");
  assert.equal(v.title, "New Video & More");
  assert.equal(v.url, "https://www.youtube.com/watch?v=abcDEF123_-");
  assert.equal(parseYouTubeFeed("<feed></feed>"), null);
});

test("parseHackerNewsUser karma + submissions, not found", () => {
  const h = parseHackerNewsUser({ id: "pg", karma: 157316,
    submitted: [1, 2, 3] });
  assert.equal(h.karma, 157316);
  assert.equal(h.submissions, 3);
  assert.equal(h.url, "https://news.ycombinator.com/user?id=pg");
  assert.equal(parseHackerNewsUser(null), null);
});

test("parsePyPiDownloads last week + url, junk -> null", () => {
  const p = parsePyPiDownloads({ package: "requests",
    data: { last_day: 10, last_week: 70, last_month: 300 } });
  assert.equal(p.last_week, 70);
  assert.equal(p.url, "https://pypi.org/project/requests/");
  assert.equal(parsePyPiDownloads({ package: "x" }), null);
});

test("parseCratesIo downloads + version, junk -> null", () => {
  const c = parseCratesIo({ crate: { name: "serde", downloads: 1000,
    recent_downloads: 400, max_version: "1.0.230",
    description: "A framework" } });
  assert.equal(c.downloads, 1000);
  assert.equal(c.recent_downloads, 400);
  assert.equal(c.url, "https://crates.io/crates/serde");
  assert.equal(parseCratesIo({}), null);
});

test("parseDockerHub pulls + official url, junk -> null", () => {
  const d = parseDockerHub({ namespace: "library", name: "nginx",
    pull_count: 123456, star_count: 21448 });
  assert.equal(d.pulls, 123456);
  assert.equal(d.url, "https://hub.docker.com/_/nginx");
  const u = parseDockerHub({ namespace: "me", name: "app",
    pull_count: 5, star_count: 1 });
  assert.equal(u.url, "https://hub.docker.com/r/me/app");
  assert.equal(parseDockerHub({ name: "x" }), null);
});

test("parseWikipediaUser edits + since, missing -> null", () => {
  const w = parseWikipediaUser({ query: { users: [{ name: "Jimbo Wales",
    editcount: 15168, registration: "2001-03-27T20:47:31Z" }] } });
  assert.equal(w.edits, 15168);
  assert.equal(w.since, "2001");
  assert.equal(w.url, "https://en.wikipedia.org/wiki/User:Jimbo_Wales");
  assert.equal(parseWikipediaUser({ query: { users: [
    { name: "Nobody", missing: "" }] } }), null);
});

test("parseMastodonStatus strips html, skips private, junk -> null", () => {
  const account = { acct: "you@mastodon.social", display_name: "You",
    avatar: "https://cdn.example/a.png",
    url: "https://mastodon.social/@you" };
  const m = parseMastodonStatus(account, [
    { visibility: "private", content: "<p>secret</p>" },
    { visibility: "public", content: "<p>Hello &amp; welcome</p>",
      favourites_count: 7, reblogs_count: 2,
      url: "https://mastodon.social/@you/123" },
  ]);
  assert.equal(m.text, "Hello & welcome");
  assert.equal(m.favourites, 7);
  assert.equal(m.url, "https://mastodon.social/@you/123");
  assert.equal(parseMastodonStatus(account, []), null);
  assert.equal(parseMastodonStatus(null, []), null);
});

test("parseHuggingFaceOverview counts + url, error -> null", () => {
  const h = parseHuggingFaceOverview({ fullname: "Google",
    numFollowers: 78932, numModels: 1140, numDatasets: 78,
    numSpaces: 26 }, "google");
  assert.equal(h.followers, 78932);
  assert.equal(h.models, 1140);
  assert.equal(h.url, "https://huggingface.co/google");
  assert.equal(parseHuggingFaceOverview(
    { error: "This user does not exist" }, "nope"), null);
});

test("parseFirefoxAddon daily users + rating, junk -> null", () => {
  const f = parseFirefoxAddon({ slug: "ublock-origin",
    name: { "en-US": "uBlock Origin" },
    average_daily_users: 11807063, weekly_downloads: 233099,
    ratings: { average: 4.8021 } });
  assert.equal(f.name, "uBlock Origin");
  assert.equal(f.daily_users, 11807063);
  assert.equal(f.rating, 4.8);
  assert.equal(f.url,
    "https://addons.mozilla.org/firefox/addon/ublock-origin/");
  assert.equal(parseFirefoxAddon({ slug: "x" }), null);
});

test("parseWordPressPlugin installs + rating, junk -> null", () => {
  const w = parseWordPressPlugin({ slug: "akismet",
    name: "Akismet Anti-spam", active_installs: 5000000,
    rating: 94, version: "5.7.2" });
  assert.equal(w.active_installs, 5000000);
  assert.equal(w.rating, 94);
  assert.equal(w.url, "https://wordpress.org/plugins/akismet/");
  assert.equal(parseWordPressPlugin({ error: "Plugin not found." }),
    null);
});

test("parseRubyGems downloads + version, junk -> null", () => {
  const g = parseRubyGems({ name: "rails", downloads: 832091590,
    version_downloads: 9124642, version: "8.1.4.1" });
  assert.equal(g.downloads, 832091590);
  assert.equal(g.url, "https://rubygems.org/gems/rails");
  assert.equal(parseRubyGems({ name: "x" }), null);
});

test("parseGitLabProject stars + forks, junk -> null", () => {
  const g = parseGitLabProject({ name: "GitLab",
    path_with_namespace: "gitlab-org/gitlab", star_count: 7200,
    forks_count: 3100, web_url: "https://gitlab.com/gitlab-org/gitlab" });
  assert.equal(g.stars, 7200);
  assert.equal(g.forks, 3100);
  assert.equal(g.url, "https://gitlab.com/gitlab-org/gitlab");
  assert.equal(parseGitLabProject({ name: "x" }), null);
  assert.equal(parseGitLabProject(null), null);
});

test("parsePackagist downloads + stars, junk -> null", () => {
  const p = parsePackagist({ package: { name: "laravel/framework",
    downloads: { total: 400000000, monthly: 9000000, daily: 300000 },
    github_stars: 32000 } });
  assert.equal(p.downloads, 400000000);
  assert.equal(p.monthly, 9000000);
  assert.equal(p.stars, 32000);
  assert.equal(p.url,
    "https://packagist.org/packages/laravel/framework");
  assert.equal(parsePackagist({ status: "error" }), null);
  assert.equal(parsePackagist({ package: { name: "a/b" } }), null);
});

test("parseNuGet downloads, id mismatch -> null", () => {
  const json = { data: [{ id: "Newtonsoft.Json",
    totalDownloads: 5000000000, version: "13.0.3" }] };
  const n = parseNuGet(json, "newtonsoft.json");
  assert.equal(n.downloads, 5000000000);
  assert.equal(n.url,
    "https://www.nuget.org/packages/Newtonsoft.Json");
  assert.equal(parseNuGet(json, "Newtonsoft"), null);
  assert.equal(parseNuGet({ data: [] }, "x"), null);
  assert.equal(parseNuGet(null, "x"), null);
});

test("parseHomebrew exact-name 30d installs only, junk -> null", () => {
  const h = parseHomebrew({ name: "wget",
    desc: "Internet file retriever",
    analytics: { install: { "30d": { wget: 123456,
      "wget --HEAD": 789, "wget --build-from-source": 12 } } } });
  assert.equal(h.installs30d, 123456);
  assert.equal(h.url, "https://formulae.brew.sh/formula/wget");
  const zero = parseHomebrew({ name: "wget",
    analytics: { install: { "30d": { "wget --HEAD": 5 } } } });
  assert.equal(zero.installs30d, 0);
  assert.equal(parseHomebrew({ name: "wget" }), null);
  assert.equal(parseHomebrew(null), null);
});

test("parseCodebergUser followers + following, junk -> null", () => {
  const c = parseCodebergUser({ login: "forgejo",
    full_name: "Forgejo", followers_count: 1200,
    following_count: 3, html_url: "https://codeberg.org/forgejo" });
  assert.equal(c.followers, 1200);
  assert.equal(c.following, 3);
  assert.equal(c.url, "https://codeberg.org/forgejo");
  assert.equal(parseCodebergUser({ login: "x" }), null);
  assert.equal(parseCodebergUser(null), null);
});

test("parseDiscordInvite members + online, no counts -> null", () => {
  const d = parseDiscordInvite({ code: "discord-developers",
    approximate_member_count: 314501,
    approximate_presence_count: 68739,
    guild: { name: "Discord Developers" } });
  assert.equal(d.members, 314501);
  assert.equal(d.online, 68739);
  assert.equal(d.url, "https://discord.gg/discord-developers");
  assert.equal(parseDiscordInvite({ code: "x",
    guild: { name: "y" } }), null);
  assert.equal(parseDiscordInvite(null), null);
});

test("parseOpenVsx downloads + rating, junk -> null", () => {
  const o = parseOpenVsx({ namespace: "eamodio", name: "gitlens",
    displayName: "GitLens", version: "2026.12.1",
    downloadCount: 20165185, averageRating: 2.9047 });
  assert.equal(o.downloads, 20165185);
  assert.equal(o.rating, 2.9);
  assert.equal(o.url, "https://open-vsx.org/extension/eamodio/gitlens");
  assert.equal(parseOpenVsx({ namespace: "a", name: "b" }), null);
  assert.equal(parseOpenVsx(null), null);
});

test("parseFlathub installs + last day, junk -> null", () => {
  const f = parseFlathub({ installs_total: 12820561,
      installs_per_day: { "2026-12-13": 7000, "2026-12-14": 7500 } },
    { name: "Firefox" }, "org.mozilla.firefox");
  assert.equal(f.name, "Firefox");
  assert.equal(f.installs, 12820561);
  assert.equal(f.installs_last_day, 7500);
  assert.equal(f.url, "https://flathub.org/apps/org.mozilla.firefox");
  const bare = parseFlathub({ installs_total: 5 }, null, "org.x.Y");
  assert.equal(bare.name, "org.x.Y");
  assert.equal(bare.installs_last_day, 0);
  assert.equal(parseFlathub({}, null, "org.x.Y"), null);
  assert.equal(parseFlathub(null, null, "org.x.Y"), null);
});

test("parseJetBrainsPlugin downloads, junk -> null", () => {
  const j = parseJetBrainsPlugin({ id: 164, name: "IdeaVim",
    downloads: 22761670, link: "/plugin/164-ideavim" });
  assert.equal(j.downloads, 22761670);
  assert.equal(j.url,
    "https://plugins.jetbrains.com/plugin/164-ideavim");
  assert.equal(parseJetBrainsPlugin({ name: "x" }), null);
  assert.equal(parseJetBrainsPlugin(null), null);
});

test("parseAtCoderHistory rated only, unrated -> null", () => {
  const a = parseAtCoderHistory([
    { IsRated: true, NewRating: 2720 },
    { IsRated: false, NewRating: 9999 },
    { IsRated: true, NewRating: 2851 },
  ], "tourist");
  assert.equal(a.rating, 2851);
  assert.equal(a.max_rating, 2851);
  assert.equal(a.contests, 2);
  assert.equal(a.url, "https://atcoder.jp/users/tourist");
  assert.equal(parseAtCoderHistory([], "nobody"), null);
  assert.equal(parseAtCoderHistory(null, "nobody"), null);
});

test("parseModrinthProject real downloads, bad -> null", () => {
  const m = parseModrinthProject({ title: "Sodium", slug: "sodium",
    project_type: "mod", downloads: 264817475, followers: 43704,
    icon_url: "https://cdn.modrinth.com/x.webp" });
  assert.equal(m.downloads, 264817475);
  assert.equal(m.url, "https://modrinth.com/mod/sodium");
  assert.equal(parseModrinthProject({ title: "x" }), null);
  assert.equal(parseModrinthProject(null), null);
});

test("parseMinecraftServer online + honest offline", () => {
  const m = parseMinecraftServer({ online: true,
    players: { online: 21602, max: 200000 }, version: "1.21",
    motd: { clean: [" Hypixel Network "] } }, "mc.hypixel.net");
  assert.equal(m.players, 21602);
  assert.equal(m.motd, "Hypixel Network");
  const off = parseMinecraftServer({ online: false }, "play.example.com");
  assert.equal(off.online, false);
  assert.equal(off.players, 0);
  assert.equal(parseMinecraftServer({}, "x"), null);
  assert.equal(parseMinecraftServer(null, "x"), null);
});

test("parseAurPackage votes/popularity, empty -> null", () => {
  const a = parseAurPackage({ resultcount: 1, results: [{ Name: "yay",
    NumVotes: 2652, Popularity: 9.564828, Version: "12.5.0-1",
    Maintainer: "jguer" }] });
  assert.equal(a.votes, 2652);
  assert.equal(a.popularity, 9.56);
  assert.equal(a.url, "https://aur.archlinux.org/packages/yay");
  assert.equal(parseAurPackage({ resultcount: 0, results: [] }), null);
  assert.equal(parseAurPackage(null), null);
});

test("parseKickChannel followers string + live state", () => {
  const k = parseKickChannel({ slug: "xqc", followers_count: "1995920",
    user: { username: "xQc" }, livestream: null });
  assert.equal(k.followers, 1995920);
  assert.equal(k.live, false);
  const live = parseKickChannel({ slug: "xqc", followers_count: "10",
    user: { username: "xQc" },
    livestream: { session_title: "Ranked", viewer_count: 42000 } });
  assert.equal(live.live, true);
  assert.equal(live.viewers, 42000);
  assert.equal(parseKickChannel({ slug: "x" }), null);
  assert.equal(parseKickChannel(null), null);
});

test("parseMixcloudUser followers/shows, bad -> null", () => {
  const m = parseMixcloudUser({ name: "Spartacus",
    username: "spartacus", follower_count: 774, cloudcast_count: 5 });
  assert.equal(m.followers, 774);
  assert.equal(m.url, "https://www.mixcloud.com/spartacus/");
  assert.equal(parseMixcloudUser({ username: "x" }), null);
  assert.equal(parseMixcloudUser(null), null);
});

test("parseDailymotionUser real counts, bad -> null", () => {
  const m = parseDailymotionUser({ username: "dailymotion",
    screenname: "Dailymotion", followers_total: 12356,
    videos_total: 145, views_total: 22004799,
    avatar_240_url: "https://s2.dmcdn.net/x" });
  assert.equal(m.followers, 12356);
  assert.equal(m.url, "https://www.dailymotion.com/dailymotion");
  assert.equal(parseDailymotionUser({ username: "x" }), null);
  assert.equal(parseDailymotionUser(null), null);
});

test("parseHexPackage downloads/week/version, bad -> null", () => {
  const h = parseHexPackage({ name: "phoenix",
    downloads: { all: 163178021, week: 740179 },
    releases: [{ version: "1.8.19" }] });
  assert.equal(h.downloads, 163178021);
  assert.equal(h.version, "1.8.19");
  assert.equal(h.url, "https://hex.pm/packages/phoenix");
  assert.equal(parseHexPackage({ name: "x" }), null);
  assert.equal(parseHexPackage(null), null);
});

test("parsePubDevScore likes/downloads, bad -> null", () => {
  const p = parsePubDevScore({ likeCount: 8484,
    downloadCount30Days: 16694299, grantedPoints: 160,
    maxPoints: 160 }, "http");
  assert.equal(p.likes, 8484);
  assert.equal(p.url, "https://pub.dev/packages/http");
  assert.equal(parsePubDevScore({}, "http"), null);
  assert.equal(parsePubDevScore(null, "http"), null);
});

test("parseTerraformModule downloads, bad -> null", () => {
  const t = parseTerraformModule({ namespace: "terraform-aws-modules",
    name: "vpc", provider: "aws", downloads: 242906215,
    version: "6.9.0", verified: false });
  assert.equal(t.downloads, 242906215);
  assert.equal(t.url,
    "https://registry.terraform.io/modules/terraform-aws-modules/vpc/aws");
  assert.equal(parseTerraformModule({ name: "x" }), null);
  assert.equal(parseTerraformModule(null), null);
});

test("parseHangarProject downloads/stars, bad -> null", () => {
  const h = parseHangarProject({ name: "ViaVersion",
    namespace: { owner: "ViaVersion", slug: "ViaVersion" },
    stats: { downloads: 545069, stars: 479, views: 1256863 } });
  assert.equal(h.downloads, 545069);
  assert.equal(h.url, "https://hangar.papermc.io/ViaVersion/ViaVersion");
  assert.equal(parseHangarProject({ name: "x" }), null);
  assert.equal(parseHangarProject(null), null);
});

test("parseSpigotResource downloads/rating, bad -> null", () => {
  const s = parseSpigotResource({ name: "SkinsRestorer",
    downloads: 18874454, likes: 37,
    rating: { count: 1031, average: 4.3 } }, "2124");
  assert.equal(s.downloads, 18874454);
  assert.equal(s.rating, 4.3);
  assert.equal(s.url, "https://www.spigotmc.org/resources/2124/");
  assert.equal(parseSpigotResource({ name: "x" }, "1"), null);
  assert.equal(parseSpigotResource(null, "1"), null);
});

test("parseAudiusUser followers/tracks, bad -> null", () => {
  const a = parseAudiusUser({ data: { handle: "Skrillex",
    name: "Skrillex", follower_count: 393019, track_count: 1,
    is_verified: true,
    profile_picture: { "150x150": "https://example.com/a.jpg" } } });
  assert.equal(a.followers, 393019);
  assert.equal(a.url, "https://audius.co/Skrillex");
  assert.equal(parseAudiusUser({ data: { handle: "x" } }), null);
  assert.equal(parseAudiusUser(null), null);
});

test("parseINaturalistUser observations/species, bad -> null", () => {
  const n = parseINaturalistUser({ results: [{ login: "kueda",
    name: "Ken-ichi Ueda", observations_count: 56436,
    species_count: 11721, identifications_count: 122248 }] });
  assert.equal(n.observations, 56436);
  assert.equal(n.url, "https://www.inaturalist.org/people/kueda");
  assert.equal(parseINaturalistUser({ results: [] }), null);
  assert.equal(parseINaturalistUser(null), null);
});

test("parseOpenCollective balance/backers, bad -> null", () => {
  const o = parseOpenCollective({ slug: "webpack", currency: "USD",
    balance: 8954097, backersCount: 3188, yearlyIncome: 16533190 });
  assert.equal(o.backers, 3188);
  assert.equal(o.url, "https://opencollective.com/webpack");
  assert.equal(parseOpenCollective({ slug: "x" }), null);
  assert.equal(parseOpenCollective(null), null);
});

test("parsePuppetModule downloads/followers, bad -> null", () => {
  const p = parsePuppetModule({ slug: "puppetlabs-stdlib",
    name: "stdlib", downloads: 120718277, followers_count: 19,
    current_release: { version: "9.7.0" } });
  assert.equal(p.downloads, 120718277);
  assert.equal(p.url,
    "https://forge.puppet.com/modules/puppetlabs/stdlib");
  assert.equal(parsePuppetModule({ slug: "x" }), null);
  assert.equal(parsePuppetModule(null), null);
});

test("parseGitHubUser followers/repos, bad -> null", () => {
  const g = parseGitHubUser({ login: "er-sunny-me", name: null,
    followers: 4, following: 1, public_repos: 15,
    avatar_url: "https://avatars.githubusercontent.com/u/1?v=4" });
  assert.equal(g.followers, 4);
  assert.equal(g.repos, 15);
  assert.equal(g.url, "https://github.com/er-sunny-me");
  assert.equal(parseGitHubUser({ login: "x" }), null);
  assert.equal(parseGitHubUser(null), null);
});

test("parseTetrioUser xp/games, bad -> null", () => {
  const t = parseTetrioUser({ success: true, data: {
    _id: "abc", username: "osk", xp: 1525202.49,
    gamesplayed: 1936, gameswon: 240, avatar_revision: 123 } });
  assert.equal(t.xp, 1525202);
  assert.equal(t.gamesWon, 240);
  assert.equal(t.url, "https://ch.tetr.io/u/osk");
  assert.equal(parseTetrioUser({ data: { username: "x" } }), null);
  assert.equal(parseTetrioUser(null), null);
});

test("parseJsrPackage score/dependents, bad -> null", () => {
  const j = parseJsrPackage({ scope: "std", name: "path", score: 92,
    dependentCount: 1234, versionCount: 50, latestVersion: "1.0.0" });
  assert.equal(j.dependents, 1234);
  assert.equal(j.url, "https://jsr.io/@std/path");
  assert.equal(parseJsrPackage({ scope: "std", name: "x" }), null);
  assert.equal(parseJsrPackage(null), null);
});

test("parseWordPressTheme installs, bad -> null", () => {
  const t = parseWordPressTheme({ slug: "astra", name: "Astra",
    active_installs: 1000000, downloaded: 28240343, rating: 98,
    version: "4.14.4",
    screenshot_url: "https://example.com/s.png" });
  assert.equal(t.activeInstalls, 1000000);
  assert.equal(t.url, "https://wordpress.org/themes/astra/");
  assert.equal(parseWordPressTheme({ slug: "x" }), null);
  assert.equal(parseWordPressTheme(null), null);
});

test("parseOgsPlayer rating, bad -> null", () => {
  const o = parseOgsPlayer({ results: [{ id: 1, username: "anoek",
    icon: "https://example.com/i.png",
    ratings: { overall: { rating: 1191.35, deviation: 62.88 } } }] });
  assert.equal(o.rating, 1191);
  assert.equal(o.deviation, 63);
  assert.equal(o.url, "https://online-go.com/player/1/anoek");
  assert.equal(parseOgsPlayer({ results: [] }), null);
  assert.equal(parseOgsPlayer(null), null);
});

test("playlist import: url parsing youtube + spotify", () => {
  assert.equal(parsePlaylistUrl("https://www.youtube.com/playlist?list=PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI").provider, "youtube");
  assert.equal(parsePlaylistUrl("https://music.youtube.com/watch?v=abc&list=PL1234567890ab").provider, "youtube");
  assert.equal(parsePlaylistUrl("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=x").provider, "spotify");
  assert.equal(parsePlaylistUrl("spotify:playlist:37i9dQZF1DXcBWIGoYBM5M").id, "37i9dQZF1DXcBWIGoYBM5M");
  assert.equal(parsePlaylistUrl("https://example.com/playlist"), null);
  assert.equal(parsePlaylistUrl(""), null);
  // single video / song shapes users actually paste
  const vid = parsePlaylistUrl("https://youtu.be/NsJsGpVfT5Q?si=VJqQpzNSx1RcaED0");
  assert.equal(vid.kind, "video"); assert.equal(vid.id, "NsJsGpVfT5Q");
  assert.equal(parsePlaylistUrl("https://www.youtube.com/watch?v=NsJsGpVfT5Q").kind, "video");
  assert.equal(parsePlaylistUrl("https://www.youtube.com/shorts/abc123XYZ_-").id, "abc123XYZ_-");
  assert.equal(parsePlaylistUrl("https://music.youtube.com/watch?v=NsJsGpVfT5Q").kind, "video");
  // watch + real list -> whole playlist; Mix list -> the video itself
  assert.equal(parsePlaylistUrl(
    "https://www.youtube.com/watch?v=NsJsGpVfT5Q&list=PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI").kind, "playlist");
  assert.equal(parsePlaylistUrl(
    "https://www.youtube.com/watch?v=NsJsGpVfT5Q&list=RDNsJsGpVfT5Q").kind, "video");
  assert.equal(parsePlaylistUrl("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=x").kind, "track");
  assert.equal(parsePlaylistUrl("https://open.spotify.com/intl-hi/album/4aawyAB9vmqN3uQ7FjRGTy").kind, "album");
  assert.equal(parsePlaylistUrl("spotify:track:4uLU6hMCjMI75M1A2tKUQC").kind, "track");
});

test("playlist import: single youtube video loops itself, errors are clear", () => {
  const data = { playabilityStatus: { status: "OK" }, videoDetails: {
    videoId: "NsJsGpVfT5Q", title: "Chatpati playlist", author: "VibeForge",
    lengthSeconds: "1348" } };
  const html = "<script>var ytInitialPlayerResponse = "
    + JSON.stringify(data) + ";var x=1;</script>";
  const got = parseYouTubeVideo(html);
  assert.equal(got.tracks.length, 1);
  assert.equal(got.tracks[0].duration_ms, 1348000);
  assert.equal(got.tracks[0].artist, "VibeForge");
  const bad = parseYouTubeVideo("<script>var ytInitialPlayerResponse = "
    + JSON.stringify({ playabilityStatus: { status: "LOGIN_REQUIRED",
      reason: "This is a private video" },
      videoDetails: { videoId: "x", title: "t", lengthSeconds: "10" } })
    + ";</script>");
  assert.match(bad.error, /private video/);
  assert.ok(parseYouTubeVideo("<html></html>").error);
});

test("playlist import: spotify single track + album embed", () => {
  const track = { props: { pageProps: { state: { data: { entity: {
    type: "track", title: "Never Gonna Give You Up", duration: 213560,
    uri: "spotify:track:4uLU6hMCjMI75M1A2tKUQC",
    artists: [{ name: "Rick Astley" }],
    visualIdentity: { image: [{ url: "https://i.scdn.co/image/big" }] },
  } } } } } };
  const got = parseSpotifyEmbed('<script id="__NEXT_DATA__">'
    + JSON.stringify(track) + "</script>");
  assert.equal(got.tracks.length, 1);
  assert.equal(got.tracks[0].artist, "Rick Astley");
  assert.equal(got.tracks[0].duration_ms, 213560);
  assert.equal(got.tracks[0].art, "https://i.scdn.co/image/big");
});

test("playlist import: youtube page -> real tracks", () => {
  const data = { contents: [{ lockupViewModel: {
    contentType: "LOCKUP_CONTENT_TYPE_VIDEO", contentId: "fOT0BUpITw8",
    contentImage: { thumbnailViewModel: { overlays: [{ thumbnailBottomOverlayViewModel:
      { badges: [{ thumbnailBadgeViewModel: { text: "3:55" } }] } }] } },
    metadata: { lockupMetadataViewModel: { title: { content: "Song One" },
      metadata: { contentMetadataViewModel: { metadataRows: [
        { metadataParts: [{ text: { content: "Artist A" } }] }] } } } },
  }}]};
  const html = "<script>var ytInitialData = " + JSON.stringify(data) + ";</script>";
  const got = parseYouTubePlaylist(html);
  assert.equal(got.tracks.length, 1);
  assert.equal(got.tracks[0].title, "Song One");
  assert.equal(got.tracks[0].artist, "Artist A");
  assert.equal(got.tracks[0].duration_ms, 235000);
  assert.match(got.tracks[0].art, /i\.ytimg\.com\/vi\/fOT0BUpITw8/);
  assert.equal(parseYouTubePlaylist("<html></html>"), null);
});

test("playlist import: spotify embed -> real tracks", () => {
  const data = { props: { pageProps: { state: { data: { entity: {
    name: "Top Hits", coverArt: { sources: [{ url: "https://i.scdn.co/image/x" }] },
    trackList: [{ uri: "spotify:track:0KZi2EIPlUGzm75Mcp9MGo", title: "VOGUE",
      subtitle: "Don Toliver", duration: 187906 }] } } } } } };
  const html = '<script id="__NEXT_DATA__" type="application/json">'
    + JSON.stringify(data) + "</script>";
  const got = parseSpotifyEmbed(html);
  assert.equal(got.name, "Top Hits");
  assert.equal(got.tracks[0].duration_ms, 187906);
  assert.equal(got.tracks[0].url, "https://open.spotify.com/track/0KZi2EIPlUGzm75Mcp9MGo");
  assert.equal(parseSpotifyEmbed("nope"), null);
});

test("playlist playback: one by one on real durations, loops, progress", () => {
  const p = { enabled: true, provider: "youtube", name: "Mix", anchor_ms: 1000000,
    tracks: [
      { title: "A", artist: "X", duration_ms: 180000, art: "https://i.ytimg.com/vi/a/hqdefault.jpg", url: "https://www.youtube.com/watch?v=a" },
      { title: "B", artist: "Y", duration_ms: 240000, url: "https://www.youtube.com/watch?v=b" },
    ] };
  let now = playlistNowPlaying(p, 1000000 + 60000);
  assert.equal(now.title, "A");
  assert.equal(now.started_at, 1000000);
  assert.equal(now.ends_at, 1180000);
  now = playlistNowPlaying(p, 1000000 + 180000 + 30000);
  assert.equal(now.title, "B");
  assert.equal(now.started_at, 1180000);
  // loops back to A after the whole playlist
  now = playlistNowPlaying(p, 1000000 + 420000 + 5000);
  assert.equal(now.title, "A");
  const act = playlistActivity(now, normalizePlaylist(p), "123");
  assert.equal(act.name, "YouTube");
  assert.equal(act.type, 2);
  assert.equal(act.details, "A");
  assert.equal(act.state, "by X");
  assert.equal(act.buttons[0].label, "Watch on YouTube");
  assert.ok(Number(act.timestamps.end) > Number(act.timestamps.start));
  // config round-trip keeps tracks, drops junk
  const cfg = normalizeConfig({ playlist: { ...p, tracks: [...p.tracks, { title: "", duration_ms: 5 }] } });
  assert.equal(cfg.playlist.tracks.length, 2);
  assert.equal(cfg.playlist.enabled, true);
});
