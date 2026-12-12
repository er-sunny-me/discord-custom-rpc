import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateActivity, validateConfig, normalizeConfig,
  pickRotatorEntry, buildActivity, fillPlaceholders, recordSnapshot, recordChanged,
  isPermanentAuthError,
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

test("buildActivity: required headless fields + buttons + timer", () => {
  const cfg = normalizeConfig({ name: "My Game", details: "In a match", type: "playing",
    buttons: [{ label: "Watch", url: "https://example.com" }] });
  const a = buildActivity(cfg, "123456789", NOW, NOW);
  assert.equal(a.name, "My Game");
  assert.equal(a.type, 0);
  assert.equal(a.platform, "desktop");
  assert.equal(a.application_id, "123456789");
  assert.deepEqual(a.buttons, ["Watch"]);
  assert.deepEqual(a.metadata.button_urls, ["https://example.com"]);
  assert.equal(a.timestamps.start, String(NOW));
});

test("buildActivity: countdown + streaming + assets", () => {
  const cfg = normalizeConfig({ name: "Live", type: "streaming", stream_url: "https://twitch.tv/x",
    countdown_minutes: 50, large_image: "logo", large_text: "hi" });
  const a = buildActivity(cfg, "42", NOW, NOW);
  assert.equal(a.type, 1);
  assert.equal(a.url, "https://twitch.tv/x");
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
