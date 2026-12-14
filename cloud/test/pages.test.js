import test from "node:test";
import assert from "node:assert/strict";
import { publicShareView, shareSlug, normalizeConfig } from "../src/lib.js";
import { sharePage, shareNotFoundPage, embedPage, embedNotFoundPage, ogImageSvg, ogImageResponse, privacyPage, termsPage, aboutPage, xtranslatePage, robotsTxt, sitemapXml } from "../src/pages.js";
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
  assert.match(html, /property="og:image" content="https:\/\/nexusbot\.in\/og\/sunny\.svg"/);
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

test("embed card is frameable, real-data only, escaped", async () => {
  const view = publicShareView(record({ share_enabled: true }));
  const res = embedPage(view, "https://zero0.in", "sunny");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Security-Policy"), "frame-ancestors *");
  assert.equal(res.headers.get("X-Frame-Options"), null);
  const html = await res.text();
  assert.match(html, /ELDEN RING/);
  assert.match(html, /Live on Discord now/);
  assert.match(html, /href="https:\/\/zero0\.in\/u\/sunny"/);
  assert.match(html, /Sunny &lt;b&gt;/);
  assert.ok(!html.includes("SECRET"));
  const off = embedNotFoundPage();
  assert.equal(off.status, 404);
  assert.equal(off.headers.get("Content-Security-Policy"), "frame-ancestors *");
});

test("OG image SVG carries name, activity and live dot, escaped", async () => {
  const view = publicShareView(record({ share_enabled: true }));
  const res = ogImageResponse(view);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("Content-Type"), /image\/svg\+xml/);
  const svg = await res.text();
  assert.match(svg, /width="1200" height="630"/);
  assert.match(svg, /Sunny &lt;b&gt;/);
  assert.match(svg, /Playing ELDEN RING/);
  assert.match(svg, /Live on Discord now/);
  assert.match(svg, /#23a55a/);
  assert.ok(!svg.includes("SECRET"));
  const idle = ogImageSvg({ ...view, live: false });
  assert.match(idle, /Not live right now/);
  assert.match(idle, /#80848e/);
});

test("dashboard ships embed snippet, developer API and countdown date picker", () => {
  assert.match(DASHBOARD_HTML, /id="f_embed_code"/);
  assert.match(DASHBOARD_HTML, /Copy embed code/);
  assert.match(DASHBOARD_HTML, /Developer API/);
  assert.match(DASHBOARD_HTML, /\/api\/v1\/status/);
  assert.match(DASHBOARD_HTML, /shown only once|shown once/);
  assert.match(DASHBOARD_HTML, /id="f_countdown_date"/);
  assert.match(DASHBOARD_HTML, /Birthday/);
  assert.match(DASHBOARD_HTML, /Exam/);
});

test("share themes recolor share, embed and OG; junk theme falls back", async () => {
  const view = publicShareView(record({ share_enabled: true, active: true,
    started_at: Date.now() - 60000 }));
  const mint = await sharePage(view, "https://zero0.in", "/u/sunny",
    Date.now(), "mint").text();
  assert.match(mint, /--accent:#63e4b1/);
  assert.match(mint, /og\/sunny\.svg\?theme=mint/);
  const junk = await sharePage(view, "https://zero0.in", "/u/sunny",
    Date.now(), '"><script>alert(1)</script>').text();
  assert.ok(!junk.includes("<script>alert"));
  assert.ok(!junk.includes("?theme="));
  const embed = await embedPage(view, "https://zero0.in", "sunny",
    Date.now(), "sky").text();
  assert.match(embed, /#7cc4ff66/);
  assert.match(embed, /aria-label="Sunny &lt;b&gt; on Discord/);
  assert.match(ogImageSvg(view, "rose"), /#ff9ec4/);
  assert.match(ogImageSvg(view, "junk"), /#bba6ff/);
});

test("accessibility: skip links, focus rings, live toast, reduced motion", async () => {
  assert.match(DASHBOARD_HTML, /class="skip-link" href="#app"/);
  assert.match(DASHBOARD_HTML, /id="toast" role="status" aria-live="polite"/);
  assert.match(DASHBOARD_HTML, /:focus-visible/);
  assert.match(DASHBOARD_HTML, /prefers-reduced-motion/);
  assert.match(DASHBOARD_HTML, /data-share-theme|SHARE_THEMES/);
  assert.match(DASHBOARD_HTML, /Share card theme/);
  const view = publicShareView(record({ share_enabled: true }));
  const page = await sharePage(view, "https://zero0.in", "/u/sunny").text();
  assert.match(page, /class="skip-link" href="#main"/);
  assert.match(page, /<main id="main" tabindex="-1">/);
  assert.match(page, /:focus-visible/);
});
