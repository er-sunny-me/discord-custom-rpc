import test from "node:test";
import assert from "node:assert/strict";
import { publicShareView, shareSlug, normalizeConfig } from "../src/lib.js";
import { sharePage, shareNotFoundPage, privacyPage, termsPage, aboutPage, xtranslatePage, robotsTxt, sitemapXml } from "../src/pages.js";
import { DASHBOARD_HTML } from "../src/dashboard.js";

const record = (over = {}) => ({
  profile: { id: "42", username: "sunny", global_name: "Sunny <b>", avatar: "abc", banner: null },
  config: normalizeConfig({ name: "ELDEN RING", details: "Boss fight", state: "Solo",
    platform: "ps5", large_image: "https://example.com/art.png",
    party_current: 2, party_max: 4, mode: "both",
    custom_status: { message: "Chilling", emoji_name: "🔥" },
    place: { city: "Secretville", country: "X", timezone: "UTC", latitude: 1.23, longitude: 4.56 } }),
  active: true, quiet: false, started_at: Date.now() - 3600_000,
  tokens: { access_token: "SECRET-TOKEN", refresh_token: "SECRET-REFRESH" },
  session_token: "SECRET-SESSION",
  profiles: { Work: normalizeConfig({ name: "Work" }) },
  ...over,
});

test("share view is null until the user opts in (default OFF)", () => {
  assert.equal(publicShareView(record()), null);
  assert.equal(publicShareView(record({ share_enabled: false })), null);
  assert.ok(publicShareView(record({ share_enabled: true })));
});

test("share view carries the card and never secrets or private settings", () => {
  const view = publicShareView(record({ share_enabled: true }));
  assert.equal(view.activity.name, "ELDEN RING");
  assert.equal(view.activity.platform, "PlayStation 5");
  assert.deepEqual(view.activity.party, { current: 2, max: 4 });
  assert.equal(view.custom_status.message, "Chilling");
  assert.equal(view.live, true);
  const json = JSON.stringify(view);
  for (const secret of ["SECRET-TOKEN", "SECRET-REFRESH", "SECRET-SESSION", "Secretville", "1.23", "Work"])
    assert.ok(!json.includes(secret), `leaked ${secret}`);
});

test("share slug accepts Discord usernames only", () => {
  assert.equal(shareSlug("Sunny.K"), "sunny.k");
  assert.equal(shareSlug("a b"), "");
  assert.equal(shareSlug("../etc"), "");
  assert.equal(shareSlug(""), "");
});

test("share page renders card, OG tags and CTA, escaping user text", async () => {
  const view = publicShareView(record({ share_enabled: true }));
  const res = sharePage(view, "https://nexusbot.in", "/u/sunny");
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /ELDEN RING/);
  assert.match(html, /PlayStation 5 · Party 2 of 4/);
  assert.match(html, /property="og:image" content="https:\/\/example\.com\/art\.png"/);
  assert.match(html, /Make your own free status/);
  assert.match(html, /Sunny &lt;b&gt;/);
  assert.ok(!html.includes("SECRET"));
});

test("opted-out share page is a friendly 404 with CTA", async () => {
  const res = shareNotFoundPage("https://nexusbot.in", "/u/nobody");
  assert.equal(res.status, 404);
  assert.match(await res.text(), /isn't shared/);
});

test("privacy, terms and about pages are honest and linked", async () => {
  const privacy = await privacyPage("https://nexusbot.in").text();
  assert.match(privacy, /OAuth/);
  assert.match(privacy, /encrypted/);
  assert.match(privacy, /Delete my account/);
  assert.match(privacy, /off by default/);
  const terms = await termsPage("https://nexusbot.in").text();
  assert.match(terms, /GPLv3/);
  assert.match(terms, /not affiliated with or endorsed by Discord/);
  const about = await aboutPage("https://nexusbot.in").text();
  assert.match(about, /24\/7/);
  for (const html of [privacy, terms, about]) {
    assert.match(html, /href="\/privacy"/);
    assert.match(html, /href="\/terms"/);
    assert.match(html, /href="\/about"/);
  }
});

test("robots and sitemap point at the public pages", async () => {
  const robots = await robotsTxt("https://nexusbot.in").text();
  assert.match(robots, /Sitemap: https:\/\/nexusbot\.in\/sitemap\.xml/);
  assert.match(robots, /Disallow: \/api\//);
  const sitemap = await sitemapXml("https://nexusbot.in").text();
  for (const path of ["/about", "/privacy", "/terms"])
    assert.ok(sitemap.includes(`<loc>https://nexusbot.in${path}</loc>`));
});

test("dashboard has share toggle, copy link, delete and footer links", () => {
  assert.match(DASHBOARD_HTML, /id="chk_share"/);
  assert.match(DASHBOARD_HTML, /copyShareLink/);
  assert.match(DASHBOARD_HTML, /Delete my account/);
  assert.match(DASHBOARD_HTML, /href="\/privacy"/);
  assert.match(DASHBOARD_HTML, /GPLv3/);
  assert.ok(!DASHBOARD_HTML.includes("Open source under MIT"));
});

test("xtranslate page is the real website on nexusbot", async () => {
  const page = await xtranslatePage("https://nexusbot.in").text();
  assert.match(page, /<title>Xtranslate — Real-time voice translator for Windows<\/title>/);
  assert.match(page, /Gemini Live/);
  assert.match(page, /github\.com\/er-sunny-me\/x-live-Translator/);
  assert.match(page, /rel="canonical" href="https:\/\/nexusbot\.in\/"/);
  assert.match(page, /property="og:url" content="https:\/\/nexusbot\.in\/"/);
  assert.match(page, /Microsoft Store certification/); assert.match(page, /https:\/\/zero0\.in\//);
  assert.match(DASHBOARD_HTML, /href="https:\/\/nexusbot\.in\/">Xtranslate<\/a>/);
});

test("RPC landing premium sections present", async () => {
  const { landing } = await import("../src/home.js");
  for (const t of ["AI Copilot","Live in under a minute","Free. Actually free.","Share page"]) assert.ok(landing.includes(t), t);
});
