// Public pages for Xyz RPC cloud: share cards (/u/<name>), Privacy,
// Terms, About, robots.txt and sitemap.xml. Server-rendered, no JS,
// same dark theme as the dashboard. Everything user-supplied is escaped.
import { mascot } from "./art.js";
import { normalizeShareTheme, shareTheme, normalizeAvatarFrame, avatarFrameCss } from "./lib.js";
import { XTRANSLATE_HTML } from "./xtranslate-site.js";

export const esc = (s) => String(s ?? "")
  .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CSS = `
:root{color-scheme:dark;--bg:#100f20;--panel:#1a192c;--panel-2:#222138;--text:#f7f6ff;
 --muted:#b6b4cb;--line:#ffffff19;--accent:#bba6ff;--accent-hover:#cfbfff;--live:#63e4b1}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(900px 440px at 78% -60px,#ab92ff22,transparent 65%),var(--bg);
 color:var(--text);font:15px/1.6 "Segoe UI Variable","Segoe UI",system-ui,sans-serif;min-height:100dvh;display:flex;flex-direction:column}
a{color:var(--accent)}a:hover{color:var(--accent-hover)}
.topbar{border-bottom:1px solid var(--line)}
.topbar-in{max-width:900px;margin:auto;padding:16px 5%;display:flex;align-items:center;gap:24px}
.logo{display:flex;align-items:center;gap:10px;color:var(--text);font-weight:700;font-size:19px;text-decoration:none;margin-right:auto}
.logo svg{width:34px;height:34px}
.topbar nav{display:flex;gap:20px}.topbar nav a{color:var(--muted);text-decoration:none;font-weight:550}
.topbar nav a:hover{color:var(--text)}
main{flex:1;width:100%;max-width:900px;margin:auto;padding:40px 5% 60px}
h1{font-size:clamp(30px,4.5vw,44px);letter-spacing:-.03em;line-height:1.15;margin:0 0 14px}
h2{font-size:20px;margin:30px 0 8px;letter-spacing:-.02em}
p,li{color:var(--muted)}p{margin:0 0 12px}ul{margin:0 0 12px;padding-left:22px}
.updated{color:var(--muted);font-size:13.5px;margin-bottom:26px}
footer{border-top:1px solid var(--line)}
.footer-in{max-width:900px;margin:auto;padding:18px 5%;display:flex;gap:16px;flex-wrap:wrap;color:var(--muted);font-size:13.5px}
.footer-in a{color:var(--muted);text-decoration:none}.footer-in a:hover{color:var(--text)}
.footer-in .spacer{flex:1}
.cta{display:inline-flex;align-items:center;gap:9px;background:var(--accent);color:#160e30;font-weight:700;
 padding:14px 26px;border-radius:11px;text-decoration:none;font-size:16px}
.cta:hover{background:var(--accent-hover);color:#160e30}
.card{max-width:420px;margin:8px auto 30px;background:#19191f;border:1px solid #ffffff26;border-radius:20px;
 overflow:hidden;box-shadow:0 18px 50px #06051f66;overflow-wrap:anywhere}
.card .banner{height:108px;background:linear-gradient(120deg,#44376e,#7b5cd6 55%,#f888ad);background-size:cover;background-position:center}
.card .body{padding:0 20px 20px}
.avatar-wrap{margin-top:-42px;position:relative;width:88px}
.avatar{width:88px;height:88px;border-radius:50%;background:#44376e;border:6px solid #19191f;object-fit:cover;display:block}
.avatar-fallback{display:grid;place-items:center;font-size:32px;font-weight:700;color:#fff}
.presence{position:absolute;right:4px;bottom:5px;width:20px;height:20px;border-radius:50%;background:#80848e;border:4px solid #19191f}
.presence.on{background:#23a55a}
.displayname{font-size:22px;font-weight:700;margin-top:8px;line-height:1.2}
.username{color:#b5bac1;font-size:14px}
.live-pill{display:inline-flex;align-items:center;gap:7px;margin-top:12px;padding:4px 12px;border-radius:999px;
 font-size:12.5px;font-weight:650;border:1px solid var(--line);color:var(--muted)}
.live-pill.on{color:var(--live);border-color:#63e4b166}
.live-pill .dot{width:8px;height:8px;border-radius:50%;background:#80848e}
.live-pill.on .dot{background:#23a55a}
.custom-line{margin-top:14px;background:#232329;border-radius:10px;padding:9px 12px;font-size:14px}
.act{background:#292930;border-radius:12px;padding:15px;margin-top:16px}
.act-kind{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#b5bac1}
.act-main{display:flex;gap:13px;margin-top:11px;align-items:flex-start}
.act-imgwrap{position:relative;flex:none}
.act-img{width:72px;height:72px;border-radius:10px;object-fit:cover;background:#2b2d31;display:block}
.act-small{position:absolute;right:-5px;bottom:-5px;width:26px;height:26px;border-radius:50%;object-fit:cover;border:3px solid #292930;background:#2b2d31}
.act-name{font-weight:700;font-size:16px;line-height:1.3}
.act-line{color:#dbdee1;font-size:14px;margin-top:2px}
.act-meta{color:#b5bac1;font-size:13px;margin-top:5px}
.act-btns{display:flex;flex-direction:column;gap:6px;margin-top:12px}
.act-btn{display:flex;justify-content:center;background:#ffffff17;color:#f2f3f5;padding:8px 12px;border-radius:8px;
 font-size:13.5px;font-weight:600;text-decoration:none}
.act-btn:hover{background:#ffffff26;color:#fff}
.center{text-align:center}
.share-note{max-width:520px;margin:0 auto 26px;text-align:center}
@media(max-width:560px){.topbar nav a:not(:last-child){display:none}}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:6px}
.skip-link{position:absolute;left:-9999px;top:0;background:var(--accent);color:#160e30;
 font-weight:700;padding:10px 16px;border-radius:0 0 10px 0;z-index:10}
.skip-link:focus{left:0}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;

const FOOTER = `<footer><div class="footer-in"><span>Xyz RPC · Free &amp; open source (GPLv3)</span><span class="spacer"></span>
<a href="/">Xtranslate</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>
<a href="https://github.com/er-sunny-me/xyz-rpc">GitHub ↗</a></div></footer>`;

function page({ title, description, origin, path, image, body, themeCss = "" }) {
  const url = origin + path;
  const img = image || origin + "/logo.svg";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Xyz RPC">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(img)}">
<meta name="theme-color" content="#100f20">
<style>${CSS}${themeCss}</style></head><body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="topbar"><div class="topbar-in">
<a class="logo" href="https://zero0.in/">${mascot}Xyz RPC</a>
<nav><a href="/">Xtranslate</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="https://zero0.in/">Open dashboard</a></nav>
</div></header>
<main id="main" tabindex="-1">${body}</main>
${FOOTER}
</body></html>`;
}

const html = (body, status = 200) => new Response(body, {
  status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
});

const TYPE_LABEL = { playing: "Playing", streaming: "Streaming", listening: "Listening to", watching: "Watching", competing: "Competing in" };

function elapsed(startedAt, nowMs) {
  const min = Math.max(0, Math.floor((nowMs - startedAt) / 60000));
  if (min < 60) return `${min}m elapsed`;
  const h = Math.floor(min / 60);
  return h < 24 ? `${h}h ${min % 60}m elapsed` : `${Math.floor(h / 24)}d ${h % 24}h elapsed`;
}

/** Public share card for one opted-in user (view from lib.publicShareView). */
export function sharePage(view, origin, path, nowMs = Date.now(), theme = "lavender", frame = "none") {
  const a = view.activity;
  const statusLine = a
    ? `${TYPE_LABEL[a.type] || "Playing"} ${a.name}${a.details ? " — " + a.details : ""}`
    : view.custom_status?.message || "Custom Discord status";
  const title = `${view.display_name} on Discord — ${a ? a.name : "Xyz RPC"}`;
  const description = `${statusLine}. Made with Xyz RPC, the free 24/7 Discord Rich Presence tool.`;
  const avatar = view.avatar
    ? `<img class="avatar" src="${esc(view.avatar)}" alt="">`
    : `<div class="avatar avatar-fallback">${esc((view.display_name || "?")[0].toUpperCase())}</div>`;
  const bannerStyle = view.banner ? ` style="background-image:url(${esc(view.banner)})"` : "";
  const party = a?.party ? ` · Party ${a.party.current} of ${a.party.max}` : "";
  const act = a ? `<div class="act">
    <div class="act-kind">${esc(TYPE_LABEL[a.type] || "Playing")}</div>
    <div class="act-main">
      ${a.large_image ? `<div class="act-imgwrap"><img class="act-img" src="${esc(a.large_image)}" alt="${esc(a.large_text)}">${a.small_image ? `<img class="act-small" src="${esc(a.small_image)}" alt="">` : ""}</div>` : ""}
      <div><div class="act-name">${esc(a.name)}</div>
      ${a.details ? `<div class="act-line">${esc(a.details)}</div>` : ""}
      ${a.state ? `<div class="act-line">${esc(a.state)}</div>` : ""}
      <div class="act-meta">${esc(a.platform)}${party}${view.live && view.started_at ? " · " + elapsed(view.started_at, nowMs) : ""}</div></div>
    </div>
    ${a.buttons.length ? `<div class="act-btns">${a.buttons.map((b) =>
      `<a class="act-btn" href="${esc(b.url)}" rel="noopener noreferrer" target="_blank">${esc(b.label)}</a>`).join("")}</div>` : ""}
  </div>` : "";
  const custom = view.custom_status
    ? `<div class="custom-line">${view.custom_status.emoji ? esc(view.custom_status.emoji) + " " : ""}${esc(view.custom_status.message)}</div>` : "";
  const liveLabel = view.live ? "Live on Discord now" : view.quiet ? "Quiet hours — status hidden right now" : "Not live right now";
  const slug = path.replace(/^\/u\//, "");
  const themeName = normalizeShareTheme(theme);
  const t = shareTheme(themeName);
  const themeCss = (themeName === "lavender" ? ""
    : `:root{--accent:${t.accent};--accent-hover:${t.accentHover}}`
      + `.card .banner{background:linear-gradient(120deg,${t.banner[0]},${t.banner[1]} 55%,${t.banner[2]})}`)
    + avatarFrameCss(normalizeAvatarFrame(frame), t.accent);
  return html(page({ themeCss,
    title, description, origin, path,
    // Dynamic OG card (name + activity + live dot); 404s when sharing
    // is off, exactly like this page.
    image: origin + "/og/" + slug + ".svg" + (themeName === "lavender" ? "" : "?theme=" + themeName),
    body: `<div class="card">
      <div class="banner"${bannerStyle}></div>
      <div class="body">
        <div class="avatar-wrap">${avatar}<span class="presence${view.live ? " on" : ""}"></span></div>
        <div class="displayname">${esc(view.display_name)}</div>
        <div class="username">${esc(view.username)}</div>
        <span class="live-pill${view.live ? " on" : ""}"><span class="dot"></span>${liveLabel}</span>
        ${custom}${act}
      </div>
    </div>
    <p class="share-note">This status stays live 24/7 with Xyz RPC — even when ${esc(view.display_name)}'s PC is off. It's free and open source.</p>
    <p class="center"><a class="cta" href="https://zero0.in/">Make your own free status →</a></p>`,
  }));
}

/** Friendly page for unknown / opted-out share links (never leaks which). */
export function shareNotFoundPage(origin, path) {
  return html(page({
    title: "Status not shared — Xyz RPC",
    description: "This share page does not exist or its owner has not turned sharing on. Make your own free 24/7 Discord status with Xyz RPC.",
    origin, path,
    body: `<div class="center">
      <h1>This status isn't shared</h1>
      <p class="share-note">The link may be wrong, or its owner hasn't turned their public share page on. Share pages are off by default — nobody's status is public unless they choose it.</p>
      <p><a class="cta" href="https://zero0.in/">Make your own free status →</a></p>
    </div>`,
  }), 404);
}

const UPDATED = "14 December 2026";

export function privacyPage(origin) {
  return html(page({
    title: "Privacy Policy — Xyz RPC",
    description: "How Xyz RPC handles your Discord login, settings and tokens: OAuth only, encrypted storage, no password ever, delete your data any time.",
    origin, path: "/privacy",
    body: `<h1>Privacy Policy</h1>
<p class="updated">Last updated ${UPDATED}</p>
<p>Xyz RPC is a free, open-source tool that keeps a Discord Rich Presence status live for you. This page explains, in plain words, what this hosted instance stores and what it never does.</p>
<h2>Sign-in is Discord OAuth only</h2>
<p>You sign in through Discord's official OAuth2 flow. We never see, ask for, or store your Discord password, and we never use account ("user") tokens or selfbots. Discord asks you to authorize access to your profile and presence; you can revoke that access any time in Discord's <em>Authorized Apps</em> settings.</p>
<h2>What we store</h2>
<ul>
<li>Your Discord profile basics: user ID, username, display name, avatar and banner references.</li>
<li>Your status settings: activity text, images, buttons, saved profiles, schedules and similar options you set in the dashboard.</li>
<li>If you create a developer API token, only its SHA-256 hash — never the token itself.</li>
<li>Your Discord OAuth tokens, <strong>encrypted</strong> (AES-GCM) before they are stored in Cloudflare KV. They are used only to post and refresh your own status.</li>
</ul>
<p>That is all. No analytics trackers, no advertising cookies, no selling or sharing of data. A single session cookie keeps you signed in to the dashboard.</p>
<h2>Public share pages are opt-in</h2>
<p>Your share page (<code>/u/your-name</code>) is <strong>off by default</strong>. Only if you turn it on in the dashboard does it show your display name, avatar and current status card to anyone with the link. It never shows tokens, settings, schedules or location details. Turn it off and the page stops working immediately.</p>
<h2>Other services involved</h2>
<ul>
<li><strong>Discord</strong> — sign-in and posting your status.</li>
<li><strong>Cloudflare</strong> — hosting and encrypted storage (Workers + KV).</li>
<li><strong>Open-Meteo</strong> — only if you use weather/city placeholders: the coordinates of the city you picked are sent to fetch the forecast. No account data is sent.</li>
<li><strong>Steam / Discord game libraries</strong> — game search queries, to find game names and artwork.</li>
<li><strong>Cloudflare Workers AI</strong> — only if you use the RPC Copilot chat: your Copilot messages are processed by the AI model to draft status changes.</li>
</ul>
<h2>Delete your data</h2>
<p>In the dashboard, open <strong>Backups → Delete my account &amp; data</strong>. That stops your status, deletes your settings, profiles and encrypted tokens from storage, and removes your share page. Revoking the app in Discord's Authorized Apps also ends our access; deleting here removes what we stored.</p>
<h2>Open source</h2>
<p>The full source is public under GPLv3 at <a href="https://github.com/er-sunny-me/xyz-rpc">github.com/er-sunny-me/xyz-rpc</a> — you can read exactly what the code does, or host your own copy.</p>`,
  }));
}

export function termsPage(origin) {
  return html(page({
    title: "Terms of Use — Xyz RPC",
    description: "Simple terms for the free Xyz RPC service: use it for your own Discord status, follow Discord's rules, no guarantees, open source under GPLv3.",
    origin, path: "/terms",
    body: `<h1>Terms of Use</h1>
<p class="updated">Last updated ${UPDATED}</p>
<p>Xyz RPC is a free tool for setting your own Discord Rich Presence status. By using this hosted instance you agree to these simple terms.</p>
<h2>Use it for your own account</h2>
<ul>
<li>Only connect Discord accounts you own, through the official Discord sign-in.</li>
<li>Never paste your Discord password or account token anywhere — Xyz RPC will never ask for them.</li>
<li>Your status content (text, images, links) is your responsibility. It must follow <a href="https://discord.com/terms">Discord's Terms</a> and Community Guidelines.</li>
<li>Don't use the service to impersonate others, spam, or break any law.</li>
</ul>
<h2>Free service, no guarantees</h2>
<p>This instance is provided free, as-is, with no warranty and no uptime guarantee. Discord or Cloudflare changes can break features without notice. We may limit, suspend or remove accounts that abuse the service, and may shut the hosted instance down — your settings can be exported any time from the dashboard, and the code is open source so you can self-host.</p>
<h2>Share pages</h2>
<p>If you turn on your public share page, anyone with the link can see the status card it shows. You can turn it off at any time. Don't share a link you don't want public.</p>
<h2>Open source license</h2>
<p>The Xyz RPC code is licensed under <strong>GPLv3</strong>: use it, change it, share it — but keep your version open source under the same license. See the <a href="https://github.com/er-sunny-me/xyz-rpc">GitHub repository</a>.</p>
<h2>Not affiliated with Discord</h2>
<p>Xyz RPC is an independent project and is not affiliated with or endorsed by Discord Inc.</p>`,
  }));
}

export function aboutPage(origin) {
  return html(page({
    title: "About — Xyz RPC",
    description: "Xyz RPC is a free, open-source 24/7 Discord Rich Presence tool: games, custom status, rotator, schedules, profiles and an AI copilot — PC off, status on.",
    origin, path: "/about",
    body: `<h1>Your status, your world.</h1>
<p>Xyz RPC keeps a custom Discord Rich Presence live for you <strong>24/7 — even when your PC is off</strong>. Show the game you're playing, the code you're writing, or just a mood, with artwork, buttons, party size and a platform badge (Desktop, PlayStation 5, Xbox, Meta Quest and more).</p>
<h2>What it does</h2>
<ul>
<li><strong>100,000+ games &amp; apps</strong> from the Discord and Steam libraries, with real artwork.</li>
<li><strong>Multi status</strong> — a game activity and a custom status bubble at the same time.</li>
<li><strong>Rotator</strong> — cycle through activity lines, in order or shuffled.</li>
<li><strong>Profiles &amp; schedules</strong> — Work by day, Gaming by night, quiet hours while you sleep.</li>
<li><strong>RPC Copilot</strong> — describe the status you want in chat and the AI sets it up.</li>
<li><strong>Share page</strong> — an opt-in public card of your status you can send to friends.</li>
</ul>
<h2>Free and open source</h2>
<p>Xyz RPC is free and open source under GPLv3. Sign in with Discord, pick an activity, press Start — that's it. No password, no user tokens, no selfbot: official Discord OAuth only. Read the code or host your own copy at <a href="https://github.com/er-sunny-me/xyz-rpc">github.com/er-sunny-me/xyz-rpc</a>.</p>
<p><a class="cta" href="https://zero0.in/">Make your own free status →</a></p>`,
  }));
}

export function xtranslatePage(origin) {
  return new Response(XTRANSLATE_HTML, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

export function robotsTxt(origin) {
  return new Response(
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /auth/\n\nSitemap: ${origin}/sitemap.xml\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}

export function sitemapXml(origin) {
  const urls = ["/", "/about", "/privacy", "/terms"];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    + urls.map((u) => `  <url><loc>${origin}${u}</loc></url>`).join("\n")
    + `\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}

/** Iframe-friendly embed card (/embed/<slug>). Same opt-in gate and
 * real data as the share page, compact layout, and the ONLY route that
 * allows framing (frame-ancestors *; no X-Frame-Options DENY). */
export function embedPage(view, origin, slug, nowMs = Date.now(), theme = "lavender", frame = "none") {
  const a = view.activity;
  const avatar = view.avatar
    ? `<img class="avatar" src="${esc(view.avatar)}" alt="">`
    : `<div class="avatar avatar-fallback">${esc((view.display_name || "?")[0].toUpperCase())}</div>`;
  const line = a
    ? `${TYPE_LABEL[a.type] || "Playing"} ${a.name}${a.details ? " — " + a.details : ""}`
    : view.custom_status?.message || "Custom Discord status";
  const liveLabel = view.live ? "Live on Discord now" : "Not live right now";
  const t = shareTheme(theme);
  const body = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(view.display_name)} on Discord — Xyz RPC</title>
<meta name="robots" content="noindex">
<style>
*{box-sizing:border-box}body{margin:0;font:14px/1.45 "Segoe UI Variable","Segoe UI",system-ui,sans-serif;background:transparent}
.card{display:flex;gap:12px;align-items:center;background:#19191f;color:#f2f3f5;border:1px solid ${t.accent}66;
 border-radius:14px;padding:14px 16px;text-decoration:none;overflow-wrap:anywhere}
.avatar-wrap{position:relative;flex:none}
.avatar{width:52px;height:52px;border-radius:50%;background:#44376e;object-fit:cover;display:block}
.avatar-fallback{display:grid;place-items:center;font-size:22px;font-weight:700;color:#fff}
.presence{position:absolute;right:0;bottom:2px;width:14px;height:14px;border-radius:50%;background:#80848e;border:3px solid #19191f}
.presence.on{background:#23a55a}
.name{font-weight:700;font-size:16px;line-height:1.25}
.line{color:#dbdee1;margin-top:2px}
.meta{color:#b5bac1;font-size:12.5px;margin-top:3px}
.meta .dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#80848e;margin-right:5px}
.meta.on{color:#63e4b1}.meta.on .dot{background:#23a55a}
${avatarFrameCss(normalizeAvatarFrame(frame), t.accent)}
</style></head><body>
<a class="card" href="${esc(origin)}/u/${esc(slug)}" target="_blank" rel="noopener" aria-label="${esc(view.display_name)} on Discord: ${esc(line)}">
  <span class="avatar-wrap">${avatar}<span class="presence${view.live ? " on" : ""}"></span></span>
  <span><span class="name">${esc(view.display_name)}</span>
  <div class="line">${esc(line)}</div>
  <div class="meta${view.live ? " on" : ""}"><span class="dot"></span>${liveLabel} · Xyz RPC</div></span>
</a></body></html>`;
  return new Response(body, { headers: {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "public, max-age=60",
    "Content-Security-Policy": "frame-ancestors *",
    "X-Content-Type-Options": "nosniff",
  } });
}

/** Embed 404 (unknown slug or sharing off — never reveals which). Still
 * frameable so an iframe shows this instead of a browser error. */
export function embedNotFoundPage() {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Status not shared — Xyz RPC</title><meta name="robots" content="noindex">
<style>body{margin:0;font:14px/1.5 system-ui,sans-serif;background:transparent}
.card{background:#19191f;color:#b5bac1;border:1px solid #ffffff26;border-radius:14px;padding:16px}
a{color:#bba6ff}</style></head><body><div class="card">This status isn't shared.
<a href="https://zero0.in/" target="_blank" rel="noopener">Make your own free status</a></div></body></html>`,
  { status: 404, headers: { "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "public, max-age=60",
    "Content-Security-Policy": "frame-ancestors *",
    "X-Content-Type-Options": "nosniff" } });
}

/** Dynamic Open Graph image (/og/<slug>.svg, 1200x630): display name,
 * real activity line and a live dot. Text only — no external images,
 * so it renders everywhere and never goes stale-fake. */
export function ogImageSvg(view, theme = "lavender") {
  const t = shareTheme(theme);
  const a = view.activity;
  const line = a
    ? `${TYPE_LABEL[a.type] || "Playing"} ${a.name}${a.details ? " — " + a.details : ""}`
    : view.custom_status?.message || "Custom Discord status";
  const clip = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="${t.og[0]}"/><stop offset="0.6" stop-color="${t.og[1]}"/><stop offset="1" stop-color="${t.og[2]}"/>
</linearGradient></defs>
<rect width="1200" height="630" fill="url(#g)"/>
<circle cx="1050" cy="90" r="260" fill="#ab92ff" opacity="0.14"/>
<text x="80" y="150" font-family="Segoe UI, system-ui, sans-serif" font-size="34" font-weight="700" fill="${t.accent}">Xyz RPC</text>
<text x="80" y="290" font-family="Segoe UI, system-ui, sans-serif" font-size="76" font-weight="700" fill="#f7f6ff">${esc(clip(view.display_name, 28))}</text>
<text x="80" y="370" font-family="Segoe UI, system-ui, sans-serif" font-size="40" fill="#dbdee1">${esc(clip(line, 52))}</text>
<circle cx="96" cy="470" r="13" fill="${view.live ? "#23a55a" : "#80848e"}"/>
<text x="126" y="485" font-family="Segoe UI, system-ui, sans-serif" font-size="34" fill="${view.live ? "#63e4b1" : "#b6b4cb"}">${view.live ? "Live on Discord now" : "Not live right now"}</text>
<text x="80" y="565" font-family="Segoe UI, system-ui, sans-serif" font-size="28" fill="#b6b4cb">Free 24/7 Discord Rich Presence — zero0.in</text>
</svg>`;
}

export function ogImageResponse(view, theme = "lavender") {
  return new Response(ogImageSvg(view, theme), { headers: {
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Cache-Control": "public, max-age=300",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}
