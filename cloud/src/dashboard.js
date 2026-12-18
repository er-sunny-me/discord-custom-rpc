import {theme} from "./theme.js";
import {assistantHTML,assistantCSS} from "./copilot-view.js";
import {assistantScript} from "./copilot-client.js";
import {header, landing} from "./home.js";
import {icons} from "./art.js";
export const DASHBOARD_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Xyz RPC — 24/7 Discord Rich Presence</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0b0d12">
<link rel="apple-touch-icon" href="/logo.gif">
<meta property="og:title" content="Xyz RPC — 24/7 Discord Rich Presence">
<meta property="og:description" content="Your status, your world. Free 24/7 Discord Rich Presence, even when your PC is off.">
<meta property="og:image" content="/logo.svg">
<style>
:root{
  --bg:#0b0d12; --bg-glow:rgba(88,101,242,.12); --panel:#13161f; --panel-2:#191d28; --panel-3:#1f2432;
  --line:rgba(255,255,255,.08); --line-strong:rgba(255,255,255,.15);
  --text:#f3f4f6; --muted:#9ca3af; --faint:#6b7280;
  --accent:#5865f2; --accent-hover:#4752c4; --accent-soft:rgba(88,101,242,.16);
  --live:#23a55a; --live-text:#57c785; --live-soft:rgba(35,165,90,.14);
  --warn:#f0b232; --warn-soft:rgba(240,178,50,.12);
  --danger:#ed4245; --danger-soft:rgba(237,66,69,.14);
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:radial-gradient(950px 460px at 78% -60px,var(--bg-glow),transparent 65%),var(--bg);
  color:var(--text);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  font-size:14.5px;line-height:1.5;-webkit-font-smoothing:antialiased}
a{color:#93a1ff;text-decoration:none} a:hover{text-decoration:underline}
::selection{background:rgba(88,101,242,.4)}

/* ---------- header ---------- */
.topbar{position:sticky;top:0;z-index:30;background:rgba(11,13,18,.86);backdrop-filter:blur(12px);
  border-bottom:1px solid var(--line)}
.topbar-in{max-width:1160px;margin:0 auto;padding:10px 20px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:10px;color:var(--text);font-weight:700;font-size:15.5px;letter-spacing:-.02em;cursor:pointer}
.logo:hover{text-decoration:none}
.top-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.user-pill{display:inline-flex;align-items:center;gap:8px;padding:4px 10px 4px 5px;border-radius:999px;
  background:var(--panel);border:1px solid var(--line);font-size:13px;color:var(--text)}
.user-pill img,.user-pill .u-init{width:24px;height:24px;border-radius:50%;object-fit:cover;
  background:var(--accent);display:grid;place-items:center;font-weight:700;font-size:11px;color:#fff}
.user-pill a{color:var(--muted);font-size:12px;margin-left:4px;padding-left:8px;border-left:1px solid var(--line)}

/* ---------- status pill ---------- */
.pill{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:999px;font-size:12.5px;
  font-weight:600;border:1px solid var(--line);background:var(--panel);color:var(--muted)}
.pill .dot{width:8px;height:8px;border-radius:50%;background:var(--faint)}
.pill.on{color:var(--live-text);border-color:rgba(35,165,90,.42);background:var(--live-soft)}
.pill.on .dot{background:var(--live);box-shadow:0 0 0 3px rgba(35,165,90,.25)}
/* ---------- mode & tabs ---------- */
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:14px}
.seg{display:inline-flex;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:3px;gap:3px}
.seg button{background:transparent;border:0;color:var(--muted);padding:6px 13px;border-radius:7px;
  font-size:13px;font-weight:600;cursor:pointer;transition:all .15s}
.seg button:hover{color:var(--text)}
.seg button.active{background:var(--panel-3);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,.35)}

/* ---------- cards & chips ---------- */
.subcard{background:var(--panel-2);border:1px solid var(--line);border-radius:12px;padding:15px;margin-bottom:14px}
.subcard-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap}
.subcard-title{font-size:13.5px;font-weight:650;color:var(--text);letter-spacing:-.01em}
.subcard-hint{font-size:12px;color:var(--faint)}
.chips{display:flex;gap:7px;flex-wrap:wrap}
.chip{background:var(--panel-3);border:1px solid var(--line);color:var(--text);border-radius:999px;
  padding:5px 11px;font:inherit;font-size:12.5px;font-weight:550;cursor:pointer;display:inline-flex;align-items:center;gap:6px;
  transition:border-color .15s,background .15s,transform .08s}
.chip:hover{border-color:var(--line-strong);background:#252b3b}
.chip:active{transform:translateY(1px)}
.chip img{width:15px;height:15px;border-radius:3px;object-fit:contain}
.chip.accent{background:var(--accent-soft);border-color:rgba(88,101,242,.38);color:#c7ceff}
.chip.accent:hover{background:rgba(88,101,242,.24)}
.chip .live-val{color:var(--live-text);font-weight:600;font-size:11.5px;padding-left:4px;border-left:1px solid var(--line)}

/* ---------- live bar ---------- */
.rt-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  background:rgba(35,165,90,.07);border:1px solid rgba(35,165,90,.22);border-radius:11px;padding:9px 12px;margin-bottom:14px;font-size:12.5px}
.rt-vals{display:flex;gap:12px;flex-wrap:wrap;align-items:center;color:var(--muted)}
.rt-vals b{color:var(--text);font-weight:600}
.switch-lbl{display:inline-flex;align-items:center;gap:7px;cursor:pointer;font-size:12.5px;font-weight:600;color:var(--text);margin:0}
.switch-lbl input{width:auto;margin:0;accent-color:var(--live)}

/* ---------- game library ---------- */
.search-wrap{position:relative}
.search-wrap input{padding-left:34px}
.search-ico{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--faint);pointer-events:none}
.lib-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(94px,1fr));gap:8px;margin-top:10px;
  max-height:220px;overflow-y:auto;padding-right:2px}
.lib-grid::-webkit-scrollbar{width:6px}
.lib-grid::-webkit-scrollbar-thumb{background:rgba(255,255,255,.12);border-radius:999px}
.lib-card{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:9px 6px 8px;
  display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;color:var(--text);
  font:inherit;text-align:center;transition:border-color .15s,background .15s,transform .1s}
.lib-card:hover{border-color:rgba(88,101,242,.5);background:var(--panel-3);transform:translateY(-1px)}
.lib-card.picked{border-color:var(--accent);background:var(--accent-soft)}
.lib-card img{width:38px;height:38px;border-radius:9px;object-fit:cover;background:#0f1118}
.lib-card span{font-size:11.5px;font-weight:550;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lib-src{font-size:10px;font-weight:600;color:var(--faint);background:var(--panel-2);border:1px solid var(--line);
  border-radius:999px;padding:0 6px;line-height:1.6}
.lib-status{color:var(--faint);font-size:12.5px;margin-top:8px}
html[data-accent="mint"]{--accent:#1f9d74;--accent-hover:#25b987;--accent-soft:rgba(31,157,116,.16);--bg-glow:rgba(31,157,116,.12)}
html[data-accent="lavender"]{--accent:#8b6fe8;--accent-hover:#9d84f0;--accent-soft:rgba(139,111,232,.16);--bg-glow:rgba(139,111,232,.12)}
html[data-accent="sky"]{--accent:#2b7fd4;--accent-hover:#3f93e8;--accent-soft:rgba(43,127,212,.16);--bg-glow:rgba(43,127,212,.12)}
html[data-accent="rose"]{--accent:#d44d7d;--accent-hover:#e46392;--accent-soft:rgba(212,77,125,.16);--bg-glow:rgba(212,77,125,.12)}
html[data-accent="amber"]{--accent:#c47f16;--accent-hover:#dd9426;--accent-soft:rgba(196,127,22,.16);--bg-glow:rgba(196,127,22,.12)}
.accent-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.accent-swatch{display:inline-flex;align-items:center;gap:7px;background:var(--panel-3);border:1px solid var(--line);
  color:var(--text);border-radius:999px;padding:6px 12px 6px 7px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
.accent-swatch i{width:16px;height:16px;border-radius:50%;flex:none}
.accent-swatch[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft)}
.lib-wrap{position:relative;display:flex}
.lib-wrap .lib-card{flex:1}
.fav-btn{position:absolute;top:4px;right:4px;width:26px;height:26px;border-radius:8px;border:1px solid transparent;
  background:transparent;color:var(--faint);cursor:pointer;font-size:15px;line-height:1;padding:0;z-index:1}
.fav-btn:hover{color:var(--warn);background:var(--panel-2)}
.fav-btn[aria-pressed="true"]{color:var(--warn)}
.hist-list{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:7px}
.hist-list li{display:flex;gap:10px;flex-wrap:wrap;align-items:baseline;font-size:13px;color:var(--muted)}
.hist-list b{color:var(--text);font-weight:600}
.hist-list time{color:var(--faint);font-size:12px;font-variant-numeric:tabular-nums}
.lib-status:empty{display:none}

/* ---------- form fields ---------- */
.field{margin-top:12px}
.field:first-child{margin-top:0}
.field-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:560px){.field-row{grid-template-columns:1fr}}
label{display:flex;justify-content:space-between;align-items:baseline;font-size:12.5px;font-weight:600;
  color:var(--muted);margin-bottom:5px}
.count{font-size:11.5px;color:var(--faint);font-variant-numeric:tabular-nums;font-weight:500}
.count.over{color:var(--danger);font-weight:700}
.input-wrap{position:relative;display:flex;align-items:center;gap:8px}
input,select,textarea{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:9px;
  color:var(--text);padding:9px 12px;font:inherit;font-size:14px;transition:border-color .15s,box-shadow .15s}
input::placeholder,textarea::placeholder{color:#525866}
input:hover,select:hover,textarea:hover{border-color:var(--line-strong)}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px rgba(88,101,242,.22)}
select{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.6' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 12px center;padding-right:32px}
.clear-btn{position:absolute;right:8px;background:transparent;border:0;color:var(--faint);width:24px;height:24px;
  border-radius:6px;cursor:pointer;display:grid;place-items:center;font-size:15px;padding:0}
.clear-btn:hover{background:var(--panel-3);color:var(--text)}
.has-clear input{padding-right:34px}
.img-thumb{width:38px;height:38px;border-radius:8px;object-fit:cover;background:var(--bg);border:1px solid var(--line);flex:none}

.type-pills{display:flex;gap:6px;flex-wrap:wrap}
.type-pill{background:var(--bg);border:1px solid var(--line);color:var(--muted);border-radius:8px;
  padding:6px 12px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s}
.type-pill:hover{border-color:var(--line-strong);color:var(--text)}
.type-pill.active{background:var(--accent);border-color:var(--accent);color:#fff}

.banner-note{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:10px 12px;border-radius:10px;font-size:13px;margin-bottom:14px;border:1px solid}
.banner-warn{background:var(--warn-soft);border-color:rgba(240,178,50,.35);color:#f7d07a}
.banner-info{background:var(--accent-soft);border-color:rgba(88,101,242,.35);color:#c7ceff}
.suggest-bar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:10px;
  padding:9px 11px;border-radius:9px;background:var(--panel);border:1px dashed var(--line-strong);font-size:12.5px}
.suggest-bar .s-lbl{color:var(--muted);font-weight:600}

.rot-list{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.rot-item{display:grid;grid-template-columns:1fr 1fr 132px 92px auto;gap:8px;align-items:center;
  background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:9px}
@media(max-width:560px){.rot-item{grid-template-columns:1fr}}
.rot-item input,.rot-item select{background:var(--panel)}
.icon-btn{background:var(--panel-2);border:1px solid var(--line);color:var(--muted);border-radius:8px;
  padding:8px 10px;cursor:pointer;font-size:13px;font-weight:600}
.icon-btn:hover{color:var(--danger);border-color:rgba(237,66,69,.45);background:var(--danger-soft)}

button.btn{font:inherit;font-weight:600;font-size:13.5px;border-radius:9px;padding:9px 16px;cursor:pointer;
  border:1px solid transparent;display:inline-flex;align-items:center;gap:7px;transition:all .15s}
button.btn.lg{padding:11px 20px;font-size:14.5px}
button.primary{background:var(--accent);color:#fff}
button.primary:hover{background:var(--accent-hover)}
button.live-btn{background:var(--live);color:#fff}
button.live-btn:hover{filter:brightness(1.08)}
button.ghost{background:var(--panel-2);border-color:var(--line);color:var(--text)}
button.ghost:hover{border-color:var(--line-strong);background:var(--panel-3)}
button.stop{background:var(--danger-soft);border-color:rgba(237,66,69,.4);color:#ff8a8c}
button.stop:hover{background:rgba(237,66,69,.22);border-color:var(--danger)}
button.sm{padding:6px 11px;font-size:12.5px;border-radius:8px}
button:disabled{opacity:.5;cursor:default}

.err{color:#ff8a8c;background:var(--danger-soft);border:1px solid rgba(237,66,69,.35);border-radius:9px;
  padding:10px 12px;white-space:pre-wrap;margin-top:14px;font-size:13px}
.err:empty{display:none}
.hint-box{color:var(--muted);font-size:12.5px;margin-top:10px;line-height:1.55}
.hint-box code{background:var(--bg);border:1px solid var(--line);border-radius:5px;padding:1px 6px;
  font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#c7ceff}

/* ---------- preview: Discord profile popout ---------- */
.preview-col{position:sticky;top:76px}
@media(max-width:940px){.preview-col{position:static}}
.preview-head{display:flex;align-items:center;justify-content:space-between;margin:0 2px 10px}
.preview-label{font-size:12px;font-weight:650;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.popout{background:#111214;border-radius:14px;overflow:hidden;box-shadow:0 18px 44px rgba(0,0,0,.6);
  border:1px solid rgba(255,255,255,.07);font-family:"gg sans","Noto Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.popout .banner{height:68px;background:#5865f2;background-size:cover;background-position:center}
.popout .body{padding:0 16px 16px}
.popout .avatar-wrap{margin-top:-42px;position:relative;width:82px}
.avatar{width:82px;height:82px;border-radius:50%;background:var(--accent);border:6px solid #111214;
  display:grid;place-items:center;font-weight:700;font-size:28px;color:#fff;overflow:hidden}
.avatar img{width:100%;height:100%;object-fit:cover}
.presence{position:absolute;right:3px;bottom:4px;width:20px;height:20px;border-radius:50%;
  background:#80848e;border:4px solid #111214}
.presence.on{background:#23a55a}
.popout .displayname{font-size:19px;font-weight:700;color:#f2f3f5;margin-top:8px;line-height:1.2}
.popout .username{color:#b5bac1;font-size:13.5px;margin-top:2px}
.popout .custom-line{color:#dbdee1;font-size:13.5px;margin-top:10px;display:flex;align-items:center;gap:6px;
  background:#1a1b1e;border:1px solid rgba(255,255,255,.05);padding:7px 10px;border-radius:8px}
.popout .custom-line:empty{display:none}
.popout .custom-line img{width:18px;height:18px}
.popout .sec-lbl{font-size:12px;font-weight:700;color:#b5bac1;margin:14px 0 8px}
.act{background:#1b1d22;border:1px solid rgba(255,255,255,.05);border-radius:10px;padding:12px}
.act-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.act .kind2{font-size:12px;font-weight:700;color:#f2f3f5;display:flex;align-items:center;gap:6px}
.act .kind2 svg{flex:none;color:#b5bac1}
.act .dots{color:#949ba4;font-weight:700;letter-spacing:1px;font-size:13px}
.act .act-main{display:flex;gap:12px;align-items:flex-start;margin-top:10px}
.act .act-imgwrap{position:relative;flex:none;width:66px;height:66px}
.act .act-img{width:66px;height:66px;border-radius:9px;object-fit:cover;background:#2b2d31;display:block}
.act .act-key{width:66px;height:66px;border-radius:9px;background:#2b2d31;border:1px solid rgba(255,255,255,.08);
  display:grid;place-items:center;font-size:11px;color:#b5bac1;padding:4px;text-align:center;word-break:break-word}
.act .act-small{position:absolute;right:-5px;bottom:-5px;width:24px;height:24px;border-radius:50%;
  object-fit:cover;border:3px solid #1b1d22;background:#2b2d31}
.act .act-text{min-width:0;flex:1}
.act .name{font-weight:700;color:#f2f3f5;font-size:15px;line-height:1.25;word-break:break-word}
.act .line{color:#dbdee1;font-size:13.5px;line-height:1.35;margin-top:2px;word-break:break-word}
.act .line:empty{display:none}
.act .time{color:#57c785;font-size:13px;font-weight:600;line-height:1.35;margin-top:4px;
  display:flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums}
.act .time:empty{display:none}
.act .stream-url{color:#00a8fc;font-size:12.5px;margin-top:3px;word-break:break-all}
.act .stream-url:empty{display:none}
.act .pv-btns{display:flex;flex-direction:column;gap:6px;margin-top:10px}
.act .pv-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;background:rgba(255,255,255,.09);
  color:#f2f3f5;border:1px solid rgba(255,255,255,.04);padding:7px 12px;font-size:13px;font-weight:600;border-radius:8px;
  text-decoration:none;cursor:pointer;transition:background .15s}
.act .pv-btn:hover{background:rgba(255,255,255,.15);text-decoration:none}
.act .rot-note{color:#949ba4;font-size:11.5px;margin-top:9px;padding-top:7px;border-top:1px solid rgba(255,255,255,.06)}
.act .rot-note:empty{display:none}
.pv-summary{margin-top:12px;background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:11px 13px;font-size:12px;color:var(--muted)}
.pv-summary summary{cursor:pointer;font-weight:600;color:var(--text);user-select:none}
.pv-summary pre{margin:8px 0 0;white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,Consolas,monospace;font-size:11.5px;color:#b5bac1}

.loading{color:var(--muted);padding:16px 4px}
footer{border-top:1px solid var(--line);margin-top:20px}
.footer-in{max-width:1160px;margin:0 auto;padding:18px 20px;display:flex;gap:14px;flex-wrap:wrap;
  color:var(--faint);font-size:13px;align-items:center}
.footer-in .spacer{flex:1}
#toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,16px);z-index:50;
  background:var(--panel-2);border:1px solid var(--line-strong);color:var(--text);border-radius:10px;
  padding:10px 18px;font-size:13.5px;font-weight:600;box-shadow:0 14px 36px rgba(0,0,0,.55);
  opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;max-width:min(92vw,480px);text-align:center}
#toast.show{opacity:1;transform:translate(-50%,0)}
#toast.ok{border-color:rgba(35,165,90,.6)}
.skip-link{position:absolute;left:-9999px;top:0;background:var(--accent);color:#fff;
 font-weight:700;padding:10px 16px;border-radius:0 0 10px 0;z-index:60}
.skip-link:focus{left:0}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important;animation:none!important}}
#toast.bad{border-color:rgba(237,66,69,.6)}
.hidden{display:none!important}
${theme}
${assistantCSS}
</style></head><body>
<a class="skip-link" href="#app">Skip to dashboard</a>
${header}
<div class="wrap"><main id="app" tabindex="-1"><p class="loading">Loading Xyz RPC…</p></main></div>
<footer><div class="footer-in">Xyz RPC · Free &amp; open source (GPLv3)<span class="spacer"></span>
<a href="https://nexusbot.in/">Xtranslate</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>
<a href="https://github.com/er-sunny-me/xyz-rpc">GitHub ↗</a><span>Ctrl+S save · Ctrl+Enter start/stop · Alt+1–9 tabs</span></div></footer>

<dialog id="question" aria-labelledby="dialogTitle">
  <form method="dialog">
    <h2 id="dialogTitle"></h2>
    <input aria-label="Profile name" id="answer" maxlength="40">
    <div class="dialog-actions">
      <button class="btn ghost" value="cancel" formnovalidate>Cancel</button>
      <button id="accept" class="btn primary" value="ok"></button>
    </div>
  </form>
</dialog>
<div id="toast" role="status" aria-live="polite" aria-atomic="true"></div>

<script>
const $=s=>document.querySelector(s);
let me=null, cfg=null, toastTimer=null, place=null, animatedEmojiId="";
let view="home", activeTab="activity", dirty=false, lastFocusId="f_details";
let rotRows=[], schedRows=[], gameSuggest=null, lastAuto={details:"",state:"",small_image:"",small_text:""}, lastAutoBtns="[]", lastAutoParty="0/0";
let autoApply=false, autoTimer=null;
let saving=false, saveQueued=false, retryTimer=null;

const TYPES={playing:"Playing",listening:"Listening to",watching:"Watching",streaming:"Streaming",competing:"Competing in"};
const PLATFORMS={desktop:"Desktop",ps5:"PlayStation 5",ps4:"PlayStation 4",xbox:"Xbox",meta_quest:"Meta Quest (VR)",android:"Android (Mobile)",ios:"iOS (Mobile)",samsung:"Samsung",embedded:"Console (Embedded)"};
const PLATFORM_LINE={xbox:"Xbox",ps5:"PlayStation",ps4:"PlayStation",meta_quest:"Meta Quest",embedded:"Console"};

const APPS=[
  ["VS Code","code.visualstudio.com","playing","Writing code","Download VS Code","https://code.visualstudio.com"],
  ["Cursor","cursor.com","playing","Building with AI","Try Cursor","https://cursor.com"],
  ["Spotify","open.spotify.com","listening","Listening to music","Listen on Spotify","https://open.spotify.com"],
  ["YouTube","youtube.com","watching","Watching videos","Watch on YouTube","https://youtube.com"],
  ["Twitch","twitch.tv","watching","Watching streams","Watch on Twitch","https://twitch.tv"],
  ["Netflix","netflix.com","watching","Watching a show","Watch on Netflix","https://netflix.com"],
  ["GitHub","github.com","playing","Working on a repo","View GitHub","https://github.com"],
  ["Figma","figma.com","playing","Designing UI","Open Figma","https://figma.com"],
  ["Blender","blender.org","playing","3D modeling","Get Blender","https://blender.org"],
  ["Unity","unity.com","playing","Game dev","Unity Engine","https://unity.com"],
  ["Unreal Engine","unrealengine.com","playing","Game dev","Unreal Engine","https://unrealengine.com"],
  ["OBS Studio","obsproject.com","streaming","Live","OBS Studio","https://obsproject.com"],
  ["Notion","notion.so","playing","Taking notes","Open Notion","https://notion.so"],
  ["Steam","store.steampowered.com","playing","Browsing library","Steam Store","https://store.steampowered.com"]
];

const PRESETS={
  Coding:{name:"Visual Studio Code",type:"playing",details:"Building a project",state:"In the zone",large_image:"https://www.google.com/s2/favicons?domain=code.visualstudio.com&sz=128",large_text:"Visual Studio Code",small_image:"https://www.google.com/s2/favicons?domain=github.com&sz=128",small_text:"GitHub",buttons:[{label:"View GitHub",url:"https://github.com"}]},
  Gaming:{name:"Minecraft",type:"playing",details:"Playing Survival",state:"Overworld",large_image:"https://www.google.com/s2/favicons?domain=minecraft.net&sz=128",large_text:"Minecraft",small_image:"https://www.google.com/s2/favicons?domain=minecraft.net&sz=128",small_text:"Mojang Studios",buttons:[{label:"Minecraft.net",url:"https://www.minecraft.net"}]},
  Music:{name:"Spotify",type:"listening",details:"Listening to music",state:"On repeat",large_image:"https://www.google.com/s2/favicons?domain=open.spotify.com&sz=128",large_text:"Spotify",small_image:"https://www.google.com/s2/favicons?domain=open.spotify.com&sz=128",small_text:"Streaming",buttons:[{label:"Listen on Spotify",url:"https://open.spotify.com"}]},
  Studying:{name:"Studying",type:"playing",details:"Deep focus session",state:"No distractions",large_image:"https://www.google.com/s2/favicons?domain=notion.so&sz=128",large_text:"Focus Mode",small_image:"https://www.google.com/s2/favicons?domain=google.com&sz=128",small_text:"Focused",buttons:[{label:"Study Notes",url:"https://notion.so"}]},
  Streaming:{name:"Live Stream",type:"streaming",details:"Live now",state:"Come hang out",large_image:"https://www.google.com/s2/favicons?domain=twitch.tv&sz=128",large_text:"Live",small_image:"https://www.google.com/s2/favicons?domain=twitch.tv&sz=128",small_text:"Twitch",buttons:[{label:"Watch Stream",url:"https://twitch.tv"}]}
};

// Realistic in-game Rich Presence lines + badge + party + buttons for popular titles;
// every other game (100,000+ Discord/Steam catalog) is also enriched via /api/game-info.
const GAME_PRESENCE=[
  {k:"grand theft auto vi",d:"Exploring Vice City",s:"Leonida",si:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",st:"Rockstar Games",p:[0,0],b:[{label:"Grand Theft Auto VI",url:"https://www.rockstargames.com/VI"},{label:"Rockstar Games",url:"https://www.rockstargames.com"}]},
  {k:"gta vi",d:"Exploring Vice City",s:"Leonida",si:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",st:"Rockstar Games",p:[0,0],b:[{label:"Grand Theft Auto VI",url:"https://www.rockstargames.com/VI"},{label:"Rockstar Games",url:"https://www.rockstargames.com"}]},
  {k:"gta 6",d:"Exploring Vice City",s:"Leonida",si:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",st:"Rockstar Games",p:[0,0],b:[{label:"Grand Theft Auto VI",url:"https://www.rockstargames.com/VI"},{label:"Rockstar Games",url:"https://www.rockstargames.com"}]},
  {k:"grand theft auto v",d:"GTA Online · Free Mode",s:"Los Santos",si:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",st:"GTA Online",p:[1,30],b:[{label:"GTA Online",url:"https://www.rockstargames.com/gta-online"},{label:"Rockstar Games",url:"https://www.rockstargames.com/gta-v"}]},
  {k:"gta v",d:"GTA Online · Free Mode",s:"Los Santos",si:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",st:"GTA Online",p:[1,30],b:[{label:"GTA Online",url:"https://www.rockstargames.com/gta-online"},{label:"Rockstar Games",url:"https://www.rockstargames.com/gta-v"}]},
  {k:"elden ring",d:"Exploring the Lands Between",s:"Shadow of the Erdtree",si:"https://www.google.com/s2/favicons?domain=bandainamcoent.com&sz=128",st:"FromSoftware",p:[0,0],b:[{label:"ELDEN RING",url:"https://en.bandainamcoent.eu/elden-ring/elden-ring"},{label:"Fextralife Wiki",url:"https://eldenring.wiki.fextralife.com"}]},
  {k:"minecraft",d:"Playing Survival",s:"Overworld",si:"https://www.google.com/s2/favicons?domain=minecraft.net&sz=128",st:"Mojang Studios",p:[1,8],b:[{label:"Minecraft.net",url:"https://www.minecraft.net"}]},
  {k:"valorant",d:"Competitive · Ascent",s:"In a Match",si:"https://www.google.com/s2/favicons?domain=playvalorant.com&sz=128",st:"Riot Games",p:[1,5],b:[{label:"Play VALORANT",url:"https://playvalorant.com"},{label:"Tracker.gg",url:"https://tracker.gg/valorant"}]},
  {k:"fortnite",d:"Battle Royale · Zero Build",s:"In Lobby",si:"https://www.google.com/s2/favicons?domain=fortnite.com&sz=128",st:"Epic Games",p:[1,4],b:[{label:"Play Fortnite",url:"https://www.fortnite.com"}]},
  {k:"roblox",d:"Playing an Experience",s:"In Game",si:"https://www.google.com/s2/favicons?domain=roblox.com&sz=128",st:"Roblox",p:[1,12],b:[{label:"Play on Roblox",url:"https://www.roblox.com"}]},
  {k:"pubg",d:"Squad · Erangel",s:"In Match",si:"https://www.google.com/s2/favicons?domain=pubg.com&sz=128",st:"KRAFTON",p:[1,4],b:[{label:"PUBG.com",url:"https://pubg.com"}]},
  {k:"overwatch",d:"Competitive · Role Queue",s:"In Game",si:"https://www.google.com/s2/favicons?domain=overwatch.blizzard.com&sz=128",st:"Blizzard",p:[1,5],b:[{label:"Play Overwatch",url:"https://overwatch.blizzard.com"}]},
  {k:"league of legends",d:"Summoner's Rift · Ranked",s:"In Game",si:"https://www.google.com/s2/favicons?domain=leagueoflegends.com&sz=128",st:"Riot Games",p:[1,5],b:[{label:"Play League",url:"https://www.leagueoflegends.com"}]},
  {k:"counter-strike 2",d:"Competitive · Mirage",s:"In a Match",si:"https://www.google.com/s2/favicons?domain=counter-strike.net&sz=128",st:"Valve",p:[1,5],b:[{label:"Counter-Strike 2",url:"https://www.counter-strike.net"}]},
  {k:"apex legends",d:"Trios · World's Edge",s:"In Lobby",si:"https://www.google.com/s2/favicons?domain=ea.com&sz=128",st:"Respawn",p:[1,3],b:[{label:"Play Apex Legends",url:"https://www.ea.com/games/apex-legends"}]},
  {k:"rocket league",d:"Competitive 2v2",s:"DFH Stadium",si:"https://www.google.com/s2/favicons?domain=rocketleague.com&sz=128",st:"Psyonix",p:[1,2],b:[{label:"Rocket League",url:"https://www.rocketleague.com"}]},
  {k:"ea sports fc",d:"Ultimate Team · Rivals",s:"In Match",si:"https://www.google.com/s2/favicons?domain=ea.com&sz=128",st:"EA SPORTS",p:[1,2],b:[{label:"EA SPORTS FC",url:"https://www.ea.com/games/ea-sports-fc"}]},
  {k:"fifa",d:"Ultimate Team · Rivals",s:"In Match",si:"https://www.google.com/s2/favicons?domain=ea.com&sz=128",st:"EA SPORTS",p:[1,2],b:[{label:"EA SPORTS FC",url:"https://www.ea.com/games/ea-sports-fc"}]},
  {k:"call of duty",d:"Multiplayer · Team Deathmatch",s:"In a Match",si:"https://www.google.com/s2/favicons?domain=callofduty.com&sz=128",st:"Activision",p:[1,6],b:[{label:"Call of Duty",url:"https://www.callofduty.com"}]},
  {k:"among us",d:"The Skeld",s:"In Lobby",si:"https://www.google.com/s2/favicons?domain=innersloth.com&sz=128",st:"Innersloth",p:[1,10],b:[{label:"Among Us",url:"https://www.innersloth.com/games/among-us"}]},
  {k:"genshin impact",d:"Exploring Teyvat",s:"Adventure Rank 60",si:"https://www.google.com/s2/favicons?domain=hoyoverse.com&sz=128",st:"HoYoverse",p:[1,4],b:[{label:"Genshin Impact",url:"https://genshin.hoyoverse.com"}]},
  {k:"honkai",d:"Astral Express",s:"Trailblaze Mission",si:"https://www.google.com/s2/favicons?domain=hoyoverse.com&sz=128",st:"HoYoverse",p:[0,0],b:[{label:"Honkai: Star Rail",url:"https://hsr.hoyoverse.com"}]},
  {k:"wuthering waves",d:"Exploring Solaris-3",s:"Resonator Squad",si:"https://www.google.com/s2/favicons?domain=kurogames.com&sz=128",st:"Kuro Games",p:[1,3],b:[{label:"Wuthering Waves",url:"https://wutheringwaves.kurogames.com"}]},
  {k:"red dead redemption 2",d:"Red Dead Online",s:"New Hanover",si:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",st:"Rockstar Games",p:[1,4],b:[{label:"Red Dead Online",url:"https://www.rockstargames.com/reddeadonline"}]},
  {k:"cyberpunk 2077",d:"Night City · Watson",s:"Free Roam",si:"https://www.google.com/s2/favicons?domain=cyberpunk.net&sz=128",st:"CD PROJEKT RED",p:[0,0],b:[{label:"Cyberpunk 2077",url:"https://www.cyberpunk.net"}]},
  {k:"black myth",d:"Chapter 2 · Yellow Wind Ridge",s:"Story Mode",si:"https://www.google.com/s2/favicons?domain=heishenhua.com&sz=128",st:"Game Science",p:[0,0],b:[{label:"Black Myth: Wukong",url:"https://www.heishenhua.com"}]},
  {k:"marvel rivals",d:"Quick Match · Tokyo 2099",s:"In a Match",si:"https://www.google.com/s2/favicons?domain=marvelrivals.com&sz=128",st:"NetEase Games",p:[1,6],b:[{label:"Marvel Rivals",url:"https://www.marvelrivals.com"}]},
  {k:"helldivers 2",d:"Galactic War · Super Earth",s:"Deploying Squad",si:"https://www.google.com/s2/favicons?domain=playstation.com&sz=128",st:"Arrowhead",p:[1,4],b:[{label:"Helldivers 2",url:"https://www.playstation.com/games/helldivers-2"}]},
  {k:"palworld",d:"Palpagos Islands",s:"Base Building",si:"https://www.google.com/s2/favicons?domain=pocketpair.jp&sz=128",st:"Pocketpair",p:[1,4],b:[{label:"Palworld",url:"https://www.pocketpair.jp/palworld"}]},
  {k:"baldur's gate 3",d:"Forgotten Realms · Act II",s:"Party Adventure",si:"https://www.google.com/s2/favicons?domain=larian.com&sz=128",st:"Larian Studios",p:[1,4],b:[{label:"Baldur's Gate 3",url:"https://baldursgate3.game"}]},
  {k:"rainbow six",d:"Ranked · Oregon",s:"In a Match",si:"https://www.google.com/s2/favicons?domain=ubisoft.com&sz=128",st:"Ubisoft",p:[1,5],b:[{label:"Rainbow Six Siege",url:"https://www.ubisoft.com/game/rainbow-six/siege"}]},
  {k:"dead by daylight",d:"Survivor · MacMillan Estate",s:"In a Trial",si:"https://www.google.com/s2/favicons?domain=deadbydaylight.com&sz=128",st:"Behaviour",p:[1,4],b:[{label:"Dead by Daylight",url:"https://deadbydaylight.com"}]},
  {k:"rust",d:"Official Server · Monthly",s:"Roaming",si:"https://www.google.com/s2/favicons?domain=facepunch.com&sz=128",st:"Facepunch",p:[1,8],b:[{label:"Play Rust",url:"https://rust.facepunch.com"}]},
  {k:"warframe",d:"Origin System · Steel Path",s:"In Mission",si:"https://www.google.com/s2/favicons?domain=warframe.com&sz=128",st:"Digital Extremes",p:[1,4],b:[{label:"Warframe",url:"https://www.warframe.com"}]},
  {k:"path of exile",d:"Mapping · Endgame Atlas",s:"In Map",si:"https://www.google.com/s2/favicons?domain=pathofexile.com&sz=128",st:"Grinding Gear Games",p:[1,6],b:[{label:"Path of Exile",url:"https://www.pathofexile.com"}]},
  {k:"terraria",d:"Master Mode · Hardmode",s:"Exploring Caverns",si:"https://www.google.com/s2/favicons?domain=terraria.org&sz=128",st:"Re-Logic",p:[1,4],b:[{label:"Terraria",url:"https://terraria.org"}]},
  {k:"stardew valley",d:"Pelican Town · Year 2",s:"Farming",si:"https://www.google.com/s2/favicons?domain=stardewvalley.net&sz=128",st:"ConcernedApe",p:[1,4],b:[{label:"Stardew Valley",url:"https://www.stardewvalley.net"}]},
  {k:"hollow knight",d:"Hallownest · Dirtmouth",s:"Exploring",si:"https://www.google.com/s2/favicons?domain=teamcherry.com.au&sz=128",st:"Team Cherry",p:[0,0],b:[{label:"Hollow Knight",url:"https://www.hollowknight.com"}]},
  {k:"free fire",d:"Battle Royale · Bermuda",s:"In Match",si:"https://www.google.com/s2/favicons?domain=garena.com&sz=128",st:"Garena",p:[1,4],b:[{label:"Free Fire",url:"https://ff.garena.com"}]},
  {k:"bgmi",d:"Classic · Erangel",s:"In Match",si:"https://www.google.com/s2/favicons?domain=battlegroundsmobileindia.com&sz=128",st:"KRAFTON",p:[1,4],b:[{label:"BGMI",url:"https://www.battlegroundsmobileindia.com"}]},
  {k:"dota 2",d:"All Pick · Ranked",s:"In a Match",si:"https://www.google.com/s2/favicons?domain=dota2.com&sz=128",st:"Valve",p:[1,5],b:[{label:"Dota 2",url:"https://www.dota2.com"}]},
  {k:"forza",d:"Horizon Festival",s:"Free Roam",si:"https://www.google.com/s2/favicons?domain=forza.net&sz=128",st:"Xbox Game Studios",p:[1,6],b:[{label:"Forza",url:"https://forza.net"}]},
  {k:"spider-man",d:"New York City",s:"Free Roam",si:"https://www.google.com/s2/favicons?domain=playstation.com&sz=128",st:"Insomniac Games",p:[0,0],b:[{label:"PlayStation",url:"https://www.playstation.com"}]},
  {k:"god of war",d:"Exploring the Nine Realms",s:"Story Mode",si:"https://www.google.com/s2/favicons?domain=playstation.com&sz=128",st:"Santa Monica Studio",p:[0,0],b:[{label:"PlayStation",url:"https://www.playstation.com"}]},
  {k:"witcher",d:"The Continent · Velen",s:"On a Contract",si:"https://www.google.com/s2/favicons?domain=thewitcher.com&sz=128",st:"CD PROJEKT RED",p:[0,0],b:[{label:"The Witcher",url:"https://www.thewitcher.com"}]},
  {k:"halo",d:"Multiplayer · Arena",s:"In Match",si:"https://www.google.com/s2/favicons?domain=halowaypoint.com&sz=128",st:"Halo Studios",p:[1,4],b:[{label:"Halo Waypoint",url:"https://www.halowaypoint.com"}]},
  {k:"destiny",d:"Orbit · Vanguard Ops",s:"Fireteam",si:"https://www.google.com/s2/favicons?domain=bungie.net&sz=128",st:"Bungie",p:[1,3],b:[{label:"Bungie.net",url:"https://www.bungie.net"}]},
  {k:"resident evil",d:"Survival Horror",s:"Story Mode",si:"https://www.google.com/s2/favicons?domain=residentevil.com&sz=128",st:"Capcom",p:[0,0],b:[{label:"Resident Evil",url:"https://www.residentevil.com"}]},
  {k:"assassin's creed",d:"Open World Adventure",s:"Story Mode",si:"https://www.google.com/s2/favicons?domain=ubisoft.com&sz=128",st:"Ubisoft",p:[0,0],b:[{label:"Assassin's Creed",url:"https://www.ubisoft.com"}]},
  {k:"gran turismo",d:"Sport Mode · Daily Race",s:"On Track",si:"https://www.google.com/s2/favicons?domain=gran-turismo.com&sz=128",st:"Polyphony Digital",p:[1,16],b:[{label:"Gran Turismo",url:"https://www.gran-turismo.com"}]},
  {k:"tekken 8",d:"Ranked Match",s:"In Arena",si:"https://www.google.com/s2/favicons?domain=bandainamcoent.com&sz=128",st:"Bandai Namco",p:[1,2],b:[{label:"TEKKEN 8",url:"https://www.bandainamcoent.com"}]},
  {k:"mortal kombat",d:"Kombat League",s:"Versus",si:"https://www.google.com/s2/favicons?domain=mortalkombat.com&sz=128",st:"NetherRealm",p:[1,2],b:[{label:"Mortal Kombat",url:"https://www.mortalkombat.com"}]}
];
const KNOWN_AUTO_URLS=new Set([
  ...GAME_PRESENCE.flatMap(g=>g.b.map(x=>x.url)),
  ...APPS.map(a=>a[5]),
  ...Object.values(PRESETS).flatMap(p=>(p.buttons||[]).map(x=>x.url))
]);
function siteFavicon(url){
  try{ return "https://www.google.com/s2/favicons?domain="+encodeURIComponent(new URL(url).hostname)+"&sz=128"; }
  catch(e){ return ""; }
}
function matchGamePresence(name,source,id,icon){
  const n=String(name||"").toLowerCase().trim();
  for(const g of GAME_PRESENCE){
    const escK=g.k.replace(/[.*+?^()|[\\]\\\\]/g,"\\\\$&").replace("$","\\\\$").replace("{","\\\\{").replace("}","\\\\}");
    const re=new RegExp("(^|[^a-z0-9])"+escK+"([^a-z0-9]|$)");
    if(re.test(n))return {details:g.d,state:g.s,small_image:g.si,small_text:g.st,party:g.p,buttons:g.b};
  }
  const steamIcon="https://www.google.com/s2/favicons?domain=store.steampowered.com&sz=128";
  if(source==="steam"&&id){
    return {
      details:"Playing "+name,state:"On Steam",
      small_image:steamIcon,small_text:"Steam",party:[0,0],
      buttons:[{label:"View on Steam",url:"https://store.steampowered.com/app/"+encodeURIComponent(id)}]
    };
  }
  return {
    details:"Playing "+name,state:"Active Session",
    small_image:icon||steamIcon,small_text:name,party:[0,0],
    buttons:[{label:name.slice(0,32),url:"https://store.steampowered.com/search/?term="+encodeURIComponent(name)}]
  };
}

const icons=${JSON.stringify(icons)};
let powering=false;
const PLACEHOLDERS=[
  ["{time}","Time"],["{date}","Date"],["{day}","Day"],["{greeting}","Greeting"],
  ["{weather}","Weather"],["{temp}","Temp"],["{city}","City"],
  ["{elapsed}","Elapsed"],["{countdown:2027-01-01}","Countdown"],["{random:GG,WP,HF}","Random"]
];

const PLATFORM_ICON={
  desktop:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  xbox:'<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 4.2c-.7-.6-1.6-.9-2.5-.7-1.6.4-3.1 1.7-4.4 3.3C10.7 7.2 9.2 5.9 7.6 5.5c-.9-.2-1.8.1-2.5.7C6.4 8.6 8.9 11 12 13.4c3.1-2.4 5.6-4.8 6.9-7.2ZM12 15.2c-2.6 2-4.7 4.4-5.7 6.6A10 10 0 0 0 17.7 21.8C16.7 19.6 14.6 17.2 12 15.2Z" transform="scale(.92) translate(1 1)"/></svg>',
  ps5:'<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M9.5 4.2v15.6l3.4 1.1V8.4c0-1.1.4-1.6 1.1-1.3.7.2.9.9.9 2v4.6c2.2 1.1 3.9 0 3.9-2.9 0-3-1.1-4.3-4.2-5.4L9.5 4.2Zm-1.2 11L3 17.1c-.9.3-1.5.9-1.5 1.5 0 .8 1 1.4 2.4 1.4 1.1 0 2.3-.3 3.4-.7l1-.4v-2.1l-1 .4c-.8.3-1.8.4-2.4.2-.5-.1-.6-.4 0-.7l3.4-1.2v-2.3Zm7.5 1.6-1.3.5v2l1.4-.5c1.5-.5 3.2-.6 4.1-.2.5.2.5.5-.1.8l-5.4 2v2l7-2.6c1-.4 1.6-1 1.6-1.6 0-.9-1.2-1.6-3-1.7-1.5-.1-3.1.2-4.3.6Z"/></svg>',
  meta_quest:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="10" rx="5"/><path d="M8 12h.01M16 12h.01"/></svg>',
  android:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>',
  embedded:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.7l.9 4.6A3 3 0 0 0 6 17.7c.8 0 1.6-.4 2.1-1L9.5 15h5l1.4 1.7c.5.6 1.3 1 2.1 1a3 3 0 0 0 3-2.4l.9-4.6A4.7 4.7 0 0 0 17.3 5Z"/></svg>'
};
PLATFORM_ICON.ps4=PLATFORM_ICON.ps5; PLATFORM_ICON.ios=PLATFORM_ICON.android; PLATFORM_ICON.samsung=PLATFORM_ICON.android;

async function api(path,opts){
  if(me && opts?.method && opts.method!=="GET"){
    opts={...opts,headers:{...opts.headers,"X-RPC-Account":me.profile.id}};
  }
  let r=await fetch(path,opts);
  // Reads are safe to retry once on a transient server error.
  if(r.status>=500&&(!opts?.method||opts.method==="GET")){
    await new Promise(res=>setTimeout(res,900));
    r=await fetch(path,opts);
  }
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(d.error||(d.errors||[]).join("\\n")||("Server error ("+r.status+") — please try again in a moment.")),{status:r.status});
  return d;
}
function esc(s){return String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function toast(text,ok){
  const t=$("#toast"); t.textContent=text; t.className="show "+(ok?"ok":"bad");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>{t.className=""},3200);
}
function markDirty(v){
  dirty=v;
  const b=$("#btn_save");
  if(!b)return;
  if(me?.active) b.textContent=dirty?"Save & Apply *":"Save & Apply";
  else b.textContent=dirty?"Save changes *":"Save changes";
  b.className="btn sm "+(dirty?"primary":"ghost");
}

function updateTopBar(){
  const studio=view==="dashboard";
  document.body.classList.toggle("studio",studio);
  $("#top_guest").classList.toggle("hidden",!!me);
  $("#nav_dash").classList.toggle("hidden",studio||!me);
  $("#top_actions").classList.toggle("hidden",!studio);
  $("#mobileNav").classList.toggle("hidden",!studio);
  $("#top_status").classList.toggle("hidden",!studio);
  if(!studio)return;
  const live=me.active&&!me.quiet&&!me.last_error;
  const label=me.active?(me.last_error?"Sync issue":me.quiet?"Quiet hours":"Live"):"Stopped";
  $("#top_status").className="pill"+(live?" on":"");
  $("#top_status_txt").textContent=label;
  if($("#pv_dot")){
    $("#pv_dot").classList.toggle("on",live);
    $("#pv_live_lbl").textContent=me.active?label:"Draft";
    $("#pv_live_lbl").parentNode.classList.toggle("on",live);
    $("#quietNotice").classList.toggle("hidden",!me.quiet);
  }
  const p=me.profile;
  const pwr=$("#btn_power");
    pwr.textContent=me.active?"Stop":"Start 24/7";
    pwr.className="btn sm "+(me.active?"stop":"live-btn");
    const av=p.avatar?'<img src="https://cdn.discordapp.com/avatars/'+p.id+'/'+p.avatar+'.png?size=64" alt="">'
      :'<span class="u-init">'+esc(p.username[0].toUpperCase())+'</span>';
    $("#top_user").innerHTML=av+'<span>'+esc(p.global_name||p.username)+'</span><a href="/auth/logout">Log out</a>';
    markDirty(dirty);

}
function ask(title,action,initial){
  const dialog=$("#question"),input=$("#answer");
  $("#dialogTitle").textContent=title;
  $("#accept").textContent=action;
  input.hidden=initial===undefined;
  input.required=!input.hidden;
  input.value=initial||"";
  dialog.returnValue="";
  dialog.showModal();
  if(!input.hidden){input.select();input.focus()}
  return new Promise(resolve=>{
    dialog.onclose=()=>resolve(dialog.returnValue==="ok"?(input.hidden?true:input.value):null);
  });
}
async function openHome(){
  if(view==="dashboard"&&(powering||saving))return;
  if(dirty&&!await ask("Discard unsaved changes and return home?","Discard"))return;
  clearTimeout(autoTimer);clearTimeout(retryTimer);clearTimeout(cityTimer);clearTimeout(gameTimer);
  aiCancel();
  if(cfg)loadDraft(cfg);
  view="home";history.replaceState(null,"","#home");renderHome();refreshHome();window.scrollTo(0,0);
}
function openDashboard(){if(!me)return;view="dashboard";renderDashboard();window.scrollTo(0,0)}
function loadDraft(config){
  cfg=config;
  animatedEmojiId=cfg.custom_status?.animated?cfg.custom_status.emoji_id:"";
  place=cfg.place||null;
  if(!place?.timezone)place={...place,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"};
  rotRows=(cfg.rotator?.entries||[]).map(rotRowFromEntry);
  schedRows=schedFromCfg(cfg);
  dirty=false;
}
async function boot(){
  let err=new URLSearchParams(location.search).get("login_error");
  try{me=await api("/api/me")}catch(e){if(e.message!=="login required")err=e.message}
  if(me)loadDraft(me.config);
  if(me&&!["#home","#faq","#features","#homeProfile"].includes(location.hash)){
    activeTab=location.hash.split("/")[1]||"activity";openDashboard();
  }else{
    renderHome(err);
    if(["#features","#faq","#homeProfile"].includes(location.hash))$(location.hash).scrollIntoView();
  }
}
function renderHome(err){
  document.title="Xyz RPC · Discord Rich Presence";
  updateTopBar();
  $("#app").innerHTML=(err?'<div class="err">Could not connect to Discord. '+esc(err)+'</div>':"")+${JSON.stringify(landing)};
  if(me){$("#login").textContent="Open dashboard →";$("#login").href="#dashboard";$("#login").onclick=e=>{e.preventDefault();openDashboard()}}
  if(me)renderHomeProfile();
}

// Show only the authenticated account and activity confirmed by Discord.
// The editor may contain unsaved changes, so never read its form here.
function renderHomeProfile(){
  const p=me.profile;
  const name=p.global_name||p.username;
  const activity=me.active&&!me.quiet&&!me.last_error?me.echoed:null;
  const state=me.last_error?"Sync issue":!me.active?"Stopped":me.quiet?"Quiet hours":activity?"Live":"Started";
  const box=$("#homeProfile");
  const avatar=p.avatar?'<img alt="" src="'+discordImage(p,"avatars",p.avatar,128)+'">':esc(Array.from(name)[0]?.toUpperCase());
  box.innerHTML='<div class="popout"><div class="banner"></div><div class="body">'
    +'<span class="pill'+(activity?" on":"")+'"><span class="dot"></span>'+state+'</span>'
    +'<div class="avatar-wrap"><div class="avatar">'+avatar+'</div></div>'
    +'<div class="displayname">'+esc(name)+'</div><div class="username">@'+esc(p.username)+'</div>'
    +'<div class="act" id="homeActivity"></div></div></div>';
  const banner=box.querySelector(".banner");
  if(p.banner){
    banner.classList.add("accountBanner");
    banner.style.backgroundImage="url("+discordImage(p,"banners",p.banner,1024)+")";
  }else if(p.accent_color!=null){
    banner.style.background="#"+Number(p.accent_color).toString(16).padStart(6,"0");
  }
  const card=$("#homeActivity");
  if(!activity){
    card.textContent=me.last_error||(!me.active?"Cloud presence is off. Start it from your dashboard.":
      me.quiet?"Your activity is hidden during quiet hours.":"Waiting for activity details from Discord.");
    return;
  }
  const type=["Playing","Streaming","Listening to","Watching","Custom status","Competing in"][activity.type]||"Activity";
  const size=activity.party?.size;
  const party=Array.isArray(size)?" ("+size.join(" of ")+")":
    (activity.party?.max_size>0?" ("+(activity.party.current_size||0)+" of "+activity.party.max_size+")":"");
  const custom=Number(activity.type)===4;
  const emoji=custom&&activity.emoji?.name?activity.emoji.name+" ":"";
  card.innerHTML='<div class="act-top"><strong>'+type+'</strong></div>'
    +'<div class="act-main"><div class="act-text">'
    +'<div class="name">'+esc(custom?emoji+(activity.state||""):activity.name)+'</div>'
    +'<div class="line">'+esc(activity.details)+'</div>'
    +'<div class="line">'+(custom?"":esc(activity.state)+esc(party))+'</div>'
    +'<div id="homeTime" class="time"></div></div></div>';
  const art=activity.assets?.large_image;
  if(typeof art==="string"&&art.startsWith("https://")){
    const img=new Image();
    img.className="act-img";img.alt="";img.onerror=()=>img.remove();img.src=art;
    card.querySelector(".act-main").prepend(img);
  }
  tickHomeTime();
}
function discordImage(p,kind,hash,size){
  const ext=hash.startsWith("a_")?"gif":"png";
  return "https://cdn.discordapp.com/"+kind+"/"+encodeURIComponent(p.id)+"/"+encodeURIComponent(hash)+"."+ext+"?size="+size;
}
function tickHomeTime(){
  const target=$("#homeTime"), times=me?.echoed?.timestamps;
  if(!target||!times)return;
  const end=Number(times.end),start=Number(times.start);
  if(end)target.textContent=fmtClock(Math.max(0,end-Date.now())/1000)+" left";
  else if(start)target.textContent=fmtClock(Math.max(0,Date.now()-start)/1000);
}
let homeRequest=0;
async function refreshHome(){
  if(view!=="home"||!me||document.hidden)return;
  const seq=++homeRequest;
  try{
    const fresh=await api("/api/me");
    if(seq!==homeRequest||view!=="home")return;
    if(fresh.profile.id===me.profile.id&&fresh.config_version<me.config_version)return;
    me=fresh;
    loadDraft(fresh.config);
    renderHomeProfile();
  }catch(e){
    if(seq!==homeRequest||view!=="home")return;
    if(e.status===401){me=null;cfg=null;renderHome();return}
    $("#homeActivity").textContent="Could not refresh your activity. Retrying shortly.";
    $("#homeProfile .pill").className="pill";
    $("#homeProfile .pill").textContent="Unavailable";
  }
}
document.addEventListener("visibilitychange",refreshHome);
const sections={
  activity:["Activity","Choose how your activity appears on Discord.","Presence"],
  copilot:["RPC Copilot","Chat with Cloudflare AI to manage your presence."],
  games:["Game library","Select a game, app or preset to fill in your activity."],
  media:["Images","Add artwork and a corner badge to your Rich Presence."],
  links:["Buttons & party","Add up to two links and show how many people are playing."],
  rotator:["Timer & rotator","Set a timer or cycle through different activity lines.","Automation"],
  schedule:["Schedule","Switch profiles and hide your presence at set times."],
  spotify:["Spotify","Show the song playing right now as your Discord status."],
  profiles:["Profiles","Save different setups and switch between them.","Workspace"],
  place:["Location","Set the timezone for schedules and local weather."],
  backup:["Backups","Move your saved setup between devices or restore a copy."]
};
function navigation(){
  return Object.entries(sections).map(([key,[title,,group]])=>
    (group?'<div class="group">'+group+'</div>':'')+
    '<button class="tab" data-tab="'+key+'" onclick="switchTab(this.dataset.tab)">'+icons[key]+title+'</button>').join("");
}
function toggleMenu(force){
  const nav=$("#sections");
  if(!nav)return;
  const open=nav.classList.toggle("open",force??!nav.classList.contains("open"));
  $("#mobileNav").setAttribute("aria-expanded",open);
}
document.addEventListener("click",e=>{if(!e.target.closest("#mobileNav,#sections"))toggleMenu(false)});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){toggleMenu(false);return}
  if(!me||view!=="dashboard"||$("#question").open)return;
  const mod=e.ctrlKey||e.metaKey;
  if(mod&&e.key.toLowerCase()==="s"){e.preventDefault();save();return}
  if(mod&&e.key==="Enter"&&e.target.id!=="aiPrompt"){e.preventDefault();togglePower();return}
  if(e.altKey&&/^[1-9]$/.test(e.key)){
    const keys=Object.keys(sections),tab=keys[Number(e.key)-1];
    if(tab){e.preventDefault();switchTab(tab)}
  }
});
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=""}});
function field(id,label,val,ph,max,opts={}){
  const count=max?'<span class="count" id="c_'+id+'"></span>':"";
  const clr=opts.clearable?'<button type="button" class="clear-btn" title="Clear" onclick="clearInput(\\''+id+'\\')">×</button>':"";
  const thumb=opts.thumb?'<img id="th_'+id+'" class="img-thumb" alt="" onerror="this.style.visibility=\\'hidden\\'">':"";
  return '<div class="field"><label for="'+id+'"><span>'+label+'</span>'+count+'</label>'
    +'<div class="input-wrap'+(opts.clearable?" has-clear":"")+'">'
    +'<input id="'+id+'" value="'+esc(val)+'" placeholder="'+esc(ph||"")+'" onfocus="lastFocusId=\\''+id+'\\'" oninput="onEdit()">'
    +clr+thumb+'</div></div>';
}

function renderDashboard(){
  clearTimeout(cityTimer);clearTimeout(gameTimer);
  updateTopBar();
  const p=me.profile;
  const av=p.avatar?'<img src="'+discordImage(p,"avatars",p.avatar,128)+'" alt="">':esc(p.username[0].toUpperCase());
  const isCustom=cfg.mode==="custom";
  const isBoth=cfg.mode==="both";

  $("#app").innerHTML='<div class="grid">'
  +'<nav id="sections" aria-label="Dashboard">'+navigation()+'</nav>'
  +'<section class="panel"><button id="mobilePreview" class="icon-btn" onclick="document.querySelector(&quot;.preview-col&quot;).scrollIntoView({block:&quot;center&quot;})">'+icons.eye+' Preview</button>'
  +'<h1 id="sectionTitle"></h1><p id="subtitle"></p>'
  +'<div class="banner-note banner-info hidden" id="quietNotice">Quiet hours are active. Your presence will return automatically.</div>'
  +(me.is_owner?'<div class="banner-note banner-info" id="adminStats">Loading admin stats…</div>':"")
  +'<div id="msg" role="alert" class="err">'+esc(me.last_error||"")+'</div>'
  +${JSON.stringify(assistantHTML)}
    +'<div id="sec_activity" class="sec-pane">'
  +'<div class="toolbar">'
    +'<div class="seg" role="group" aria-label="Presence mode">'
      +'<button type="button" id="m_rpc" class="'+(!isCustom&&!isBoth?"active":"")+'" onclick="setMode(\\'rpc\\')">Rich Presence</button>'
      +'<button type="button" id="m_custom" class="'+(isCustom?"active":"")+'" onclick="setMode(\\'custom\\')">Custom Status</button>'
      +'<button type="button" id="m_both" class="'+(isBoth?"active":"")+'" title="Game activity and custom status together" onclick="setMode(\\'both\\')">Both</button>'
    +'</div>'
    +'<div class="chips">'
      +'<label class="switch-lbl" title="Automatically push edits to Discord while live"><input type="checkbox" id="chk_auto" '+(autoApply?"checked":"")+' onchange="autoApply=this.checked;if(!autoApply)clearTimeout(autoTimer)"> Auto-apply live</label>'
      +'<button type="button" id="resetFields" class="chip '+(isCustom?"hidden":"")+'" onclick="resetClean()" title="Clear details, state, images, buttons and party">Reset fields</button>'
    +'</div>'
  +'</div>'
  +'<div id="rpc_workspace" class="'+(isCustom?"hidden":"")+'">'
      +'<div id="rot_active_banner" class="banner-note banner-warn '+(cfg.rotator?.enabled?"":"hidden")+'">'
        +'<span><strong>Rotator is active</strong> — Details &amp; State are cycling automatically.</span>'
        +'<span class="chips"><button type="button" class="btn ghost sm" onclick="switchTab(\\'rotator\\')">Edit</button>'
        +'<button type="button" class="btn ghost sm" onclick="turnOffRotator()">Turn off</button></span>'
      +'</div>'

      +'<div class="subcard">'

        +'<div class="subcard-head"><span class="subcard-title">Activity details</span><button class="chip" data-tab="games" onclick="switchTab(this.dataset.tab)">'+icons.games+' Browse library</button></div>'
        +'<div class="field"><label><span>Activity type</span></label>'
          +'<div class="type-pills" id="type_pills">'
            +Object.keys(TYPES).map(t=>'<button type="button" class="type-pill '+((cfg.type||"playing")===t?"active":"")+'" data-type="'+t+'" onclick="setType(\\''+t+'\\')">'+icons[t==='playing'?'games':t]+TYPES[t].replace(" to","").replace(" in","")+'</button>').join("")
          +'</div>'
          +'<input type="hidden" id="f_type" value="'+esc(cfg.type||"playing")+'">'
        +'</div>'
        +'<div class="field-row">'
          +field("f_name","Activity name",cfg.name,"ELDEN RING, Visual Studio Code…",128,{clearable:true})
          +'<div class="field"><label for="f_platform"><span>Platform badge</span></label>'
            +'<select id="f_platform" onchange="onEdit()">'
              +Object.keys(PLATFORMS).map(k=>'<option value="'+k+'" '+(cfg.platform===k?"selected":"")+'>'+PLATFORMS[k]+'</option>').join("")
            +'</select></div>'
        +'</div>'
        +'<div id="stream_wrap" class="field '+(cfg.type==="streaming"?"":"hidden")+'">'
          +field("f_stream_url","Stream URL (Twitch / YouTube)",cfg.stream_url,"https://twitch.tv/username",0,{clearable:true})
        +'</div>'

        +'<div class="field-row">'
          +field("f_details","Details (Line 1)",cfg.details,"Optional — e.g. Ranked solo or {greeting}",128,{clearable:true})
          +field("f_state","State (Line 2)",cfg.state,"Optional — e.g. In lobby or {time}",128,{clearable:true})
        +'</div>'

        +'<div id="game_suggest" class="suggest-bar hidden"></div>'


        +'<details class="tools"><summary>Insert dynamic text</summary>'
          +'<div class="chips" id="ph_live_chips">'
            +PLACEHOLDERS.map((x,idx)=>'<button type="button" class="chip" data-tok="'+esc(x[0])+'" onclick="insertToken(\\''+esc(x[0])+'\\')">+ '+esc(x[0])+'<span class="live-val" id="phv_'+idx+'"></span></button>').join("")
          +'</div>'

        +'</details>'
      +'</div>'
    +'</div>'
  // CUSTOM STATUS MODE
  +'<div id="custom_workspace" class="'+(isCustom||isBoth?"":"hidden")+'">'
    +'<div class="banner-note banner-info"><span>'+(isBoth?"<strong>Both mode</strong> shows the game activity above and this emoji + text bubble under your username, at the same time. This part is optional — leave it empty to show just the game.":"<strong>Custom Status mode</strong> shows an emoji + text bubble under your username instead of a game activity.")+'</span></div>'
    +field("f_cs_msg","Custom status message",cfg.custom_status?.message||"","Chilling · {time} · {weather}",128,{clearable:true})
    +'<div class="field-row">'
      +field("f_cs_emoji","Emoji (paste any emoji)",cfg.custom_status?.emoji_name||"","🔥",0,{clearable:true})
      +field("f_cs_emoji_id","Discord custom emoji ID (optional)",cfg.custom_status?.emoji_id||"","1234567890",0,{clearable:true})
    +'</div>'
    +'<div class="field"><label><span>Pick an emoji</span></label><div class="chips" role="group" aria-label="Emoji picker">'
      +EMOJI_PICKER.map(e=>'<button type="button" class="chip" aria-label="Use emoji '+e+'" onclick="pickEmoji(\\''+e+'\\')">'+e+'</button>').join("")
    +'</div></div>'
    +'<div class="field"><label><span>Insert real-time placeholder</span></label><div class="chips">'
      +PLACEHOLDERS.map(x=>'<button type="button" class="chip" onclick="insertToken(\\''+esc(x[0])+'\\',\\'f_cs_msg\\')">+ '+esc(x[0])+'</button>').join("")
    +'</div></div>'
  +'</div>'

    +'</div>'
    +'<div id="sec_games" class="sec-pane"><div class="subcard">'
    +'<div class="subcard-head"><span class="subcard-title">Games</span></div>'
        +favoriteGamesHTML()
        +recentGamesHTML()
        +'<div class="search-wrap"><svg class="search-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
        +'<input aria-label="Search games" id="f_game_q" placeholder="Search 100,000+ games (ELDEN RING, Valorant, GTA V…)" autocomplete="off" oninput="gameSearch()"></div>'
        +'<div class="chips" style="margin-top:10px"><button type="button" id="fav_only" class="chip" aria-pressed="false" onclick="toggleFavOnly()">Favorites only</button></div>'
        +'<div id="lib_status" class="lib-status">Loading popular games…</div>'
        +'<div id="lib_grid" class="lib-grid"></div>'

    +'</div><div class="subcard"><span class="subcard-title">Apps</span>'
        +'<div class="chips" style="margin-top:10px">'
          +APPS.map(a=>'<button type="button" class="chip" onclick="pickApp(\\''+a[0]+'\\',\\''+a[1]+'\\',\\''+a[2]+'\\',\\''+a[3]+'\\',\\''+a[4]+'\\',\\''+a[5]+'\\')">'
            +'<img src="https://www.google.com/s2/favicons?domain='+a[1]+'&sz=64" alt="" loading="lazy">'+a[0]+'</button>').join("")
        +'</div>'

    +'</div><div class="subcard"><span class="subcard-title">Presets</span>'
        +'<div class="chips" style="margin-top:8px"><span class="subcard-hint" style="align-self:center;margin-right:2px">Presets:</span>'
          +Object.keys(PRESETS).map(n=>'<button type="button" class="chip" onclick="preset(\\''+n+'\\')">'+n+'</button>').join("")
        +'</div>'
        +'<div class="chips" style="margin-top:10px"><span class="subcard-hint" style="align-self:center;margin-right:2px">Quick status:</span>'
          +[["newyear","New Year countdown"],["focus","Focus 25m"],["study","Study"],["afk","AFK"],["sleep","Sleep"]].map(q=>'<button type="button" class="chip" onclick="quickPreset(\\''+q[0]+'\\')">'+q[1]+'</button>').join("")
        +'</div>'
        +'<div class="chips" style="margin-top:10px"><span class="subcard-hint" style="align-self:center;margin-right:2px">Countdown to:</span>'
          +'<select id="f_countdown_kind" aria-label="Countdown kind" style="max-width:130px"><option value="Birthday">Birthday</option><option value="Exam">Exam</option></select>'
          +'<input type="date" id="f_countdown_date" aria-label="Countdown date" style="max-width:170px">'
          +'<button type="button" class="chip" onclick="dateCountdownPreset()">Fill countdown</button>'
        +'</div><div class="subcard-hint" style="margin-top:8px">Quick status fills the activity fields only — nothing starts until you Save &amp; Apply.</div>'
      +'</div>'

    +'</div>'
    +'<div id="sec_media" class="sec-pane">'
      +'<div class="subcard">'

    +'<span class="subcard-title">Activity artwork</span>'
        +'<div class="field-row">'
          +field("f_large_image","Large image URL or key",cfg.large_image,"https://… or asset_key",0,{clearable:true,thumb:true})
          +field("f_large_text","Large image hover text",cfg.large_text,"Hover tooltip",128,{clearable:true})
        +'</div>'
        +'<div class="chips" style="margin:4px 0 10px"><button type="button" class="chip" onclick="useCatGif()">Use animated cat GIF</button><span class="subcard-hint" style="align-self:center">GIF links animate on Discord — paste any https://…gif above.</span></div>'
        +'<div class="field-row">'
          +field("f_small_image","Small corner badge URL or key",cfg.small_image,"Optional badge icon (GIF works too)",0,{clearable:true,thumb:true})
          +field("f_small_text","Small badge hover text",cfg.small_text,"Optional tooltip",128,{clearable:true})
        +'</div>'

    +'</div></div>'
    +'<div id="sec_links" class="sec-pane"><div class="subcard"><span class="subcard-title">Profile buttons</span>'
        +'<div class="field-row">'
          +field("f_btn1","Button 1 label",cfg.buttons[0]?.label||"","Watch / Profile",32,{clearable:true})
          +field("f_btn1u","Button 1 URL",cfg.buttons[0]?.url||"","https://…",0,{clearable:true})
        +'</div>'
        +'<div class="field-row">'
          +field("f_btn2","Button 2 label",cfg.buttons[1]?.label||"","Join Server",32,{clearable:true})
          +field("f_btn2u","Button 2 URL",cfg.buttons[1]?.url||"","https://…",0,{clearable:true})
        +'</div>'
        +'<div class="chips" style="margin-top:10px">'
          +'<span class="subcard-hint" style="align-self:center">Quick buttons:</span>'
          +'<button type="button" class="chip" onclick="addQuickBtn(\\'Watch Live\\',\\'https://twitch.tv\\')">+ Watch Live</button>'
          +'<button type="button" class="chip" onclick="addQuickBtn(\\'Join Discord\\',\\'https://discord.com\\')">+ Join Discord</button>'
          +'<button type="button" class="chip" onclick="addQuickBtn(\\'My GitHub\\',\\'https://github.com\\')">+ My GitHub</button>'
          +'<button type="button" class="chip" onclick="clearButtons()">Clear buttons</button>'
        +'</div>'
        +'<div id="btn_status_note" class="hint-box" style="margin-top:8px"></div>'

    +'</div><div class="subcard"><span class="subcard-title">Party size</span>'
        +'<div class="field-row">'
          +field("f_party_cur","Party — current players (0 = off)",cfg.party_current||0,"0")
          +field("f_party_max","Party — max players",cfg.party_max||0,"0")
        +'</div>'
      +'</div>'
    +'</div>'
    +'<div id="sec_rotator" class="sec-pane">'
      +'<div class="subcard">'

    +'<span class="subcard-title">Session timer</span>'
        +'<div class="field-row">'
          +'<div class="field"><label for="f_timer"><span>Timer display</span></label>'
            +'<select id="f_timer" onchange="onTimerModeChange()">'
              +'<option value="elapsed" '+(cfg.timer&&!cfg.countdown_minutes?"selected":"")+'>Elapsed time (00:00…)</option>'
              +'<option value="countdown" '+(cfg.countdown_minutes>0?"selected":"")+'>Countdown timer</option>'
              +'<option value="none" '+(!cfg.timer&&!cfg.countdown_minutes?"selected":"")+'>Hidden</option>'
            +'</select></div>'
          +'<div id="countdown_wrap" class="'+(cfg.countdown_minutes>0?"":"hidden")+'">'
            +field("f_countdown","Countdown minutes",cfg.countdown_minutes||30,"30")
          +'</div>'
        +'</div>'
          +field("f_autostop","AutoStop after minutes (0 = never)",cfg.autostop_minutes||0,"0")
        +'<div id="autostop_next" class="subcard-hint" style="margin:12px 0"></div>'

    +'</div><div class="subcard"><span class="subcard-title">Status rotation</span>'
          +'<div class="field"><label for="f_rot_on"><span>Status Rotator</span></label>'
            +'<select id="f_rot_on" onchange="onRotatorToggle()">'
              +'<option value="0" '+(!cfg.rotator.enabled?"selected":"")+'>Off</option>'
              +'<option value="1" '+(cfg.rotator.enabled?"selected":"")+'>On (cycles lines below)</option>'
            +'</select></div>'
        +'<div id="rot_panel" class="'+(cfg.rotator.enabled?"":"hidden")+'">'
          +field("f_interval","Default duration in seconds (minimum 15)",cfg.rotator.interval_seconds||60,"60")
          +'<div class="field"><label for="f_rot_shuffle"><span>Shuffle order</span></label>'
            +'<select id="f_rot_shuffle" onchange="onEdit()">'
              +'<option value="0" '+(!cfg.rotator.shuffle?"selected":"")+'>Off (in order)</option>'
              +'<option value="1" '+(cfg.rotator.shuffle?"selected":"")+'>On (fresh random order every cycle)</option>'
            +'</select></div>'
          +'<div class="subcard-hint" style="margin:12px 0">Each status can carry its own activity type and seconds (right boxes); blank seconds = the default above, and a line you never touch keeps inheriting the status above. Extra fields from an imported backup (buttons, images…) are kept as-is. Shuffle plays every status once per cycle in a new random order — never the same status twice in a row across cycles. Cloud switches land on the 2-minute heartbeat, so under 120s rounds up to the next heartbeat.</div>'
          +'<div class="field"><label><span>Statuses to cycle</span></label>'
            +'<div id="rot_list" class="rot-list"></div>'
            +'<div style="margin-top:10px"><button type="button" class="btn ghost sm" onclick="addRotRow()">+ Add status line</button></div>'
          +'</div>'
        +'</div>'
      +'</div>'
    +'</div>'

    +'<div id="sec_schedule" class="sec-pane"><div class="subcard">'
    +'<span class="subcard-title">Profile switches</span><span class="subcard-hint">Create a profile first, then pick when to load it. Changes run on the two-minute cloud refresh.</span>'
    +'<div id="sched_list" style="margin-top:8px"></div>'
    +'<div id="sched_next" class="subcard-hint" style="margin-top:6px"></div>'
    +'<datalist id="profile_names"></datalist>'
    +'<div class="chips" style="margin-top:8px">'
      +'<button type="button" class="btn ghost sm" onclick="addSchedRow()">+ Add scheduled switch</button>'
    +'</div>'

    +'</div><div class="subcard"><span class="subcard-title">Quiet hours</span>'
        +'<div class="field-row">'
          +'<div class="field"><label for="f_quiet_on"><span>Quiet hours</span></label>'
            +'<select id="f_quiet_on" onchange="onEdit()">'
              +'<option value="0" '+(!cfg.quiet_hours?.enabled?"selected":"")+'>Off</option>'
              +'<option value="1" '+(cfg.quiet_hours?.enabled?"selected":"")+'>On</option>'
            +'</select></div>'
          +'<div class="field"><label for="f_quiet_start"><span>Quiet from</span></label>'
            +'<div class="input-wrap"><input id="f_quiet_start" type="time" value="'+esc(cfg.quiet_hours?.start||"23:00")+'" oninput="onEdit()"></div></div>'
          +'<div class="field"><label for="f_quiet_end"><span>Back at</span></label>'
            +'<div class="input-wrap"><input id="f_quiet_end" type="time" value="'+esc(cfg.quiet_hours?.end||"07:00")+'" oninput="onEdit()"></div></div>'
        +'</div>'
        +'<div class="field"><label><span>Start on</span></label>'
          +'<div style="display:flex;gap:12px;flex-wrap:wrap;padding:4px 0">'
          +["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d,i)=>
            '<label style="display:flex;gap:5px;align-items:center;cursor:pointer">'
            +'<input type="checkbox" class="f_quiet_day" value="'+i+'" '
            +((!Array.isArray(cfg.quiet_hours?.days)||cfg.quiet_hours.days.includes(i))?"checked":"")
            +' onchange="onEdit()"> '+d+'</label>').join("")
          +'</div></div>'

    +'<div class="subcard-hint">Select the days the quiet period starts. Times use your location setting.</div>'
        +'<div id="quiet_next" class="subcard-hint" style="margin:12px 0"></div>'

    +'</div></div>'

    +'<div id="sec_spotify" class="sec-pane"><div class="subcard">'
    +'<div class="subcard-head"><span class="subcard-title">Spotify live status</span><span class="subcard-hint">Updates every 2 minutes while your presence is live</span></div>'
    +(me.spotify?.connected
      ?'<p class="subcard-hint">Connected. When a song plays, Discord shows Listening to Spotify with album art and progress. Pause or stop and your fallback below takes over.</p>'
       +'<div class="chips" style="margin-top:10px"><button type="button" class="btn ghost sm" onclick="disconnectSpotify()">Disconnect Spotify</button></div>'
      :me.spotify?.configured
      ?'<p class="subcard-hint">Connect your Spotify once — no password is stored here, Spotify handles the sign-in.</p>'
       +'<div class="chips" style="margin-top:10px"><a class="btn sm" href="/auth/spotify">Connect Spotify</a></div>'
      :'<p class="subcard-hint">Spotify is not switched on for this site yet. The site owner needs to add a Spotify app (SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET) — everything else is ready.</p>')
    +'<label class="switch-lbl" style="margin-top:14px"><input type="checkbox" id="f_spotify_on" '+(cfg.spotify?.enabled?"checked":"")+' onchange="onEdit()"> Show my playing song</label>'
    +'<div class="field-row" style="margin-top:10px"><div class="field"><label for="f_spotify_fallback"><span>When nothing is playing</span></label>'
    +'<select id="f_spotify_fallback" onchange="onEdit()"><option value="keep" '+(cfg.spotify?.fallback!=="hide"?"selected":"")+'>Keep my normal status</option><option value="hide" '+(cfg.spotify?.fallback==="hide"?"selected":"")+'>Hide my status</option></select></div>'
    +'<label class="switch-lbl"><input type="checkbox" id="f_spotify_btn" '+(cfg.spotify?.show_button!==false?"checked":"")+' onchange="onEdit()"> Listen on Spotify button</label></div>'
    +'</div>'
    +'<div class="subcard" style="margin-top:14px"><div class="subcard-head"><span class="subcard-title">Playlist playback — YouTube / Spotify import</span><span class="subcard-hint">Real songs, one by one, with progress</span></div>'
    +'<p class="subcard-hint">Paste any public YouTube or Spotify link — playlist, album, song, or a single video. Real songs are imported with artist, cover and exact length, then your status plays them one by one like real playback — progress bar, next song on time, loops forever. A single video/song loops itself.</p>'
    +'<div class="chips" style="margin-top:10px"><input aria-label="Playlist link" id="f_playlist_url" placeholder="youtu.be/… · youtube.com/playlist?list=… · open.spotify.com/track/…" value="'+esc(cfg.playlist?.url||"")+'" style="max-width:460px;flex:1">'
    +'<button type="button" class="btn sm" onclick="importPlaylist()">Import</button></div>'
    +'<div id="playlist_msg" class="subcard-hint" style="margin-top:8px" role="status"></div>'
    +(cfg.playlist?.tracks?.length
      ?'<div class="subcard-hint" style="margin-top:12px"><b>'+esc(cfg.playlist.name||"Playlist")+'</b> · '+cfg.playlist.tracks.length+' songs · '+(cfg.playlist.provider==="youtube"?"YouTube":"Spotify")+'</div>'
       +'<div id="playlist_now" class="subcard-hint" style="margin-top:6px">'+esc(playlistNowText())+'</div>'
       +'<label class="switch-lbl" style="margin-top:10px"><input type="checkbox" id="f_playlist_on" '+(cfg.playlist.enabled?"checked":"")+' onchange="onEdit()"> Play this playlist as my status</label>'
       +'<label class="switch-lbl" style="margin-left:16px"><input type="checkbox" id="f_playlist_shuffle" '+(cfg.playlist.shuffle?"checked":"")+' onchange="onEdit()"> Shuffle</label>'
       +'<label class="switch-lbl" style="margin-left:16px"><input type="checkbox" id="f_playlist_btn" '+(cfg.playlist.show_button!==false?"checked":"")+' onchange="onEdit()"> Watch/Listen button</label>'
       +'<div style="margin-top:10px;max-height:220px;overflow:auto">'+cfg.playlist.tracks.slice(0,50).map((t,i)=>'<div class="subcard-hint" style="padding:3px 0">'+(i+1)+'. '+esc(t.title)+(t.artist?' — '+esc(t.artist):'')+' · '+fmtTrackDur(t.duration_ms)+'</div>').join("")+'</div>'
      :'<div class="subcard-hint" style="margin-top:10px">No playlist imported yet.</div>')
    +'</div></div>'
    +'<div id="sec_profiles" class="sec-pane">'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Public share page</span>'
    +'<label class="switch-lbl"><input type="checkbox" id="chk_share" '+(me.share_enabled?"checked":"")+' onchange="toggleShare(this.checked)"> Share my status</label></div>'
    +'<div class="subcard-hint">Off by default. When on, anyone with your link sees your status card — never your settings or tokens. Turn it off and the page stops working at once.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Your share link" id="f_share_link" readonly value="'+esc(location.origin+shareHref())+'" style="max-width:340px">'
    +'<button type="button" class="btn ghost sm" onclick="copyShareLink()">Copy link</button>'
    +'<a class="btn ghost sm" id="f_share_preview" style="text-decoration:none" href="'+esc(shareHref())+'" target="_blank" rel="noopener">Preview ↗</a>'
    +'</div>'
    +'<div class="subcard-hint" style="margin-top:12px">Share card theme — link, embed and README badge all follow it:</div>'
    +shareThemePickerHTML()
    +'<div class="subcard-hint" style="margin-top:12px">Avatar frame on your share card and embed:</div>'
    +avatarFramePickerHTML()
    +'<div class="subcard-hint" style="margin-top:12px">Embed this card on your website or blog (works only while sharing is on):</div>'
    +'<div class="chips" style="margin-top:8px">'
    +'<input aria-label="Embed code" id="f_embed_code" readonly value="'+esc(embedSnippet())+'" style="max-width:340px">'
    +'<button type="button" class="btn ghost sm" onclick="copyEmbedCode()">Copy embed code</button>'
    +'</div>'
    +'<div class="subcard-hint" style="margin-top:12px">Custom link name (optional) — your page becomes /u/your-name. Leave empty to use your Discord username.</div>'
    +'<div class="chips" style="margin-top:8px">'
    +'<input aria-label="Custom share slug" id="f_share_slug" placeholder="your-name" maxlength="32" value="'+esc(me.share_slug||"")+'" style="max-width:220px">'
    +'<button type="button" class="btn ghost sm" onclick="saveShareSlug()">Save link name</button>'
    +'</div>'
    +'<div class="subcard-hint" style="margin-top:12px">GitHub README badge — live status card image for your profile README:</div>'
    +'<div class="chips" style="margin-top:8px">'
    +'<input aria-label="README badge markdown" id="f_badge_code" readonly value="'+esc(badgeSnippet())+'" style="max-width:340px">'
    +'<button type="button" class="btn ghost sm" onclick="copyBadgeCode()">Copy badge</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Developer API</span></div>'
    +'<div class="subcard-hint">Read your own live status as JSON: <code>GET /api/v1/status</code> with header <code>Authorization: Bearer YOUR_TOKEN</code>. The token is shown once — only its hash is stored. Generating a new one revokes the old. The same token works for the MCP endpoint <code>POST /mcp</code> (tool: get_status) and the CLI in <code>scripts/xyz_rpc_cli.py</code>.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<span class="subcard-hint" id="api_token_state" style="align-self:center">'+(me.api_token?.exists?("Token active since "+esc(new Date(me.api_token.created_at).toLocaleDateString())):"No token yet")+'</span>'
    +'<button type="button" class="btn ghost sm" onclick="generateApiToken()">'+(me.api_token?.exists?"Regenerate token":"Generate token")+'</button>'
    +(me.api_token?.exists?'<button type="button" class="btn ghost sm" onclick="revokeApiToken()">Revoke</button>':"")
    +'</div>'
    +'<div class="chips" id="api_token_once" style="margin-top:8px;display:none">'
    +'<input aria-label="Your API token" id="f_api_token" readonly value="" style="max-width:340px">'
    +'<button type="button" class="btn ghost sm" onclick="copyApiToken()">Copy token</button>'
    +'<span class="subcard-hint" style="align-self:center">Save it now — it will not be shown again.</span>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Webhook</span></div>'
    +'<div class="subcard-hint">Get a POST to your https URL when your status starts or stops (Discord webhook URLs work). Only the event, time, username and activity name are sent.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Webhook URL" id="f_webhook_url" placeholder="https://discord.com/api/webhooks/…" value="'+esc(me.webhook_url||"")+'" style="max-width:340px">'
    +'<button type="button" class="btn ghost sm" onclick="saveWebhook()">Save webhook</button>'
    +'<button type="button" class="btn ghost sm" onclick="testWebhook()">Send test</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Watching anime (AniList)</span></div>'
    +'<div class="subcard-hint">Search AniList and put the show on your status as Watching, with its real cover art.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Search anime" id="f_anilist_q" placeholder="Anime name (e.g. Frieren)" maxlength="80" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')searchAniList()">'
    +'<button type="button" class="btn ghost sm" onclick="searchAniList()">Search</button>'
    +'</div><div class="chips" id="anilist_results" style="margin-top:10px"></div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Coding on GitHub</span></div>'
    +'<div class="subcard-hint">Enter a GitHub username — your status shows the real repo from the latest public activity.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="GitHub username" id="f_github_user" placeholder="GitHub username" maxlength="39" style="max-width:220px" onkeydown="if(event.key===\\'Enter\\')useGitHubActivity()">'
    +'<button type="button" class="btn ghost sm" onclick="useGitHubActivity()">Use latest activity</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Weather status</span></div>'
    +'<div class="subcard-hint">Real current weather for your city as a custom status. It uses live placeholders, so it stays correct by itself.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="City for weather status" id="f_weather_city" placeholder="City (e.g. Delhi)" maxlength="80" style="max-width:220px" onkeydown="if(event.key===\\'Enter\\')useWeatherStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useWeatherStatus()">Use weather status</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Steam now playing</span></div>'
    +'<div class="subcard-hint">Enter a public Steam profile — if it is in a game right now, that real game goes on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Steam profile" id="f_steam_profile" placeholder="Steam name, ID or profile URL" maxlength="120" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useSteamNowPlaying()">'
    +'<button type="button" class="btn ghost sm" onclick="useSteamNowPlaying()">Use Steam game</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Twitch live</span></div>'
    +'<div class="subcard-hint">Enter a Twitch channel — if it is live right now, your status becomes Streaming with the real title, game and viewer count.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Twitch channel" id="f_twitch_channel" placeholder="Twitch channel or URL" maxlength="80" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useTwitchLive()">'
    +'<button type="button" class="btn ghost sm" onclick="useTwitchLive()">Use Twitch stream</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Calendar status</span></div>'
    +'<div class="subcard-hint">Paste a public iCalendar (.ics) URL — Google Calendar: Settings → your calendar → Secret/public address in iCal format. Your custom status shows the real current or next event.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Calendar iCal URL" id="f_calendar_url" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" style="max-width:340px" onkeydown="if(event.key===\\'Enter\\')useCalendarStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useCalendarStatus()">Use calendar event</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">RSS latest</span></div>'
    +'<div class="subcard-hint">Paste any RSS or Atom feed URL — the newest real item becomes your Watching status, with a Read button to the article.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="RSS feed URL" id="f_rss_url" placeholder="https://example.com/feed.xml" style="max-width:340px" onkeydown="if(event.key===\\'Enter\\')useRssStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useRssStatus()">Use latest item</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Chess rating</span></div>'
    +'<div class="subcard-hint">Your real Lichess or Chess.com ratings on your status, with a button to your profile.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<select aria-label="Chess site" id="f_chess_site" style="max-width:140px"><option value="lichess">Lichess</option><option value="chesscom">Chess.com</option></select>'
    +'<input aria-label="Chess username" id="f_chess_user" placeholder="Chess username" maxlength="32" style="max-width:220px" onkeydown="if(event.key===\\'Enter\\')useChessStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useChessStatus()">Use my ratings</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Codeforces rating</span></div>'
    +'<div class="subcard-hint">Your real Codeforces rating and rank on your status, with a button to your profile.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Codeforces handle" id="f_cf_handle" placeholder="Codeforces handle" maxlength="24" style="max-width:220px" onkeydown="if(event.key===\\'Enter\\')useCodeforcesStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useCodeforcesStatus()">Use my rating</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">LeetCode solved</span></div>'
    +'<div class="subcard-hint">Your real LeetCode solved counts (Easy / Medium / Hard) and global rank on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="LeetCode username" id="f_lc_user" placeholder="LeetCode username" maxlength="30" style="max-width:220px" onkeydown="if(event.key===\\'Enter\\')useLeetCodeStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useLeetCodeStatus()">Use my solved count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Letterboxd latest film</span></div>'
    +'<div class="subcard-hint">Enter a Letterboxd username — the newest film from the real diary goes on your status as Watching, with its poster and your rating.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Letterboxd username" id="f_lb_user" placeholder="Letterboxd username" maxlength="30" style="max-width:220px" onkeydown="if(event.key===\\'Enter\\')useLetterboxdStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useLetterboxdStatus()">Use latest film</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Reading a book</span></div>'
    +'<div class="subcard-hint">Search Open Library and put the book on your status, with its real cover art.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Search books" id="f_book_q" placeholder="Book title (e.g. Atomic Habits)" maxlength="80" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')searchBooks()">'
    +'<button type="button" class="btn ghost sm" onclick="searchBooks()">Search</button>'
    +'</div><div class="chips" id="book_results" style="margin-top:10px"></div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Duolingo streak</span></div>'
    +'<div class="subcard-hint">Your real Duolingo day streak and top language course on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Duolingo username" id="f_duo_user" placeholder="Duolingo username" maxlength="30" style="max-width:220px" onkeydown="if(event.key===\\'Enter\\')useDuolingoStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useDuolingoStatus()">Use my streak</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Stack Overflow reputation</span></div>'
    +'<div class="subcard-hint">Your real Stack Overflow reputation and badges on your status. Paste your user id or profile URL.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Stack Overflow reputation" id="f_so_id" placeholder="User id or profile URL" maxlength="80" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useStackOverflowStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useStackOverflowStatus()">Use my reputation</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">npm downloads</span></div>'
    +'<div class="subcard-hint">Real last-week download count for your npm package on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="npm downloads" id="f_npm_pkg" placeholder="Package name (e.g. react)" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useNpmStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useNpmStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Bluesky latest post</span></div>'
    +'<div class="subcard-hint">Your newest real Bluesky post on your status, with a button to the post.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Bluesky latest post" id="f_bsky_handle" placeholder="Handle (e.g. name.bsky.social)" maxlength="64" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useBlueskyStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useBlueskyStatus()">Use latest post</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">DEV latest article</span></div>'
    +'<div class="subcard-hint">Your newest real DEV (dev.to) article on your status, with reactions and cover art.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="DEV latest article" id="f_devto_user" placeholder="DEV username" maxlength="30" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useDevToStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useDevToStatus()">Use latest article</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">YouTube latest video</span></div>'
    +'<div class="subcard-hint">The newest real video from your channel on your status. Paste your channel id (starts with UC) or channel URL.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="YouTube latest video" id="f_yt_channel" placeholder="Channel id (UC…) or channel URL" maxlength="120" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useYouTubeStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useYouTubeStatus()">Use latest video</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Hacker News karma</span></div>'
    +'<div class="subcard-hint">Your real Hacker News karma and submission count on your status, with a button to your profile.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Hacker News karma" id="f_hn_user" placeholder="Hacker News username" maxlength="32" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useHackerNewsStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useHackerNewsStatus()">Use my karma</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">PyPI downloads</span></div>'
    +'<div class="subcard-hint">Real last-week download count for your PyPI package on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="PyPI downloads" id="f_pypi_pkg" placeholder="Package name (e.g. requests)" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')usePyPiStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="usePyPiStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">crates.io downloads</span></div>'
    +'<div class="subcard-hint">Real total and recent download counts for your Rust crate on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="crates.io downloads" id="f_crate_name" placeholder="Crate name (e.g. serde)" maxlength="64" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useCratesStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useCratesStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Docker Hub pulls</span></div>'
    +'<div class="subcard-hint">Real pull and star counts for your Docker Hub image on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Docker Hub pulls" id="f_docker_image" placeholder="Image (e.g. nginx or user/app)" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useDockerStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useDockerStatus()">Use pull count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Wikipedia edits</span></div>'
    +'<div class="subcard-hint">Your real Wikipedia edit count and editor-since year on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Wikipedia edits" id="f_wiki_user" placeholder="Wikipedia username" maxlength="85" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useWikipediaStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useWikipediaStatus()">Use my edit count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Mastodon latest post</span></div>'
    +'<div class="subcard-hint">Your newest real public Mastodon post on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Mastodon latest post" id="f_masto_handle" placeholder="Handle (e.g. @you@mastodon.social)" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useMastodonStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useMastodonStatus()">Use latest post</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Hugging Face creator</span></div>'
    +'<div class="subcard-hint">Your real Hugging Face followers and model count on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Hugging Face creator" id="f_hf_name" placeholder="Username or organization" maxlength="64" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useHuggingFaceStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useHuggingFaceStatus()">Use my followers</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Firefox add-on users</span></div>'
    +'<div class="subcard-hint">Real daily users and weekly downloads for your Firefox add-on.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Firefox add-on users" id="f_ff_addon" placeholder="Add-on slug or AMO URL" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useFirefoxStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useFirefoxStatus()">Use user count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">WordPress plugin installs</span></div>'
    +'<div class="subcard-hint">Real active installs and rating for your WordPress plugin.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="WordPress plugin installs" id="f_wp_plugin" placeholder="Plugin slug or wordpress.org URL" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useWordPressStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useWordPressStatus()">Use install count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">RubyGems downloads</span></div>'
    +'<div class="subcard-hint">Real total download count for your Ruby gem on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="RubyGems downloads" id="f_gem_name" placeholder="Gem name (e.g. rails)" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useRubyGemsStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useRubyGemsStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">GitLab project stars</span></div>'
    +'<div class="subcard-hint">Real star and fork counts for your GitLab project on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="GitLab project stars" id="f_gitlab_project" placeholder="Project (e.g. gitlab-org/gitlab) or URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useGitLabStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useGitLabStatus()">Use star count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Packagist downloads</span></div>'
    +'<div class="subcard-hint">Real total download count for your PHP package on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Packagist downloads" id="f_packagist_pkg" placeholder="Package (e.g. laravel/framework) or URL" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')usePackagistStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="usePackagistStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">NuGet downloads</span></div>'
    +'<div class="subcard-hint">Real total download count for your .NET package on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="NuGet downloads" id="f_nuget_pkg" placeholder="Package id (e.g. Newtonsoft.Json) or URL" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useNuGetStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useNuGetStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Homebrew installs</span></div>'
    +'<div class="subcard-hint">Real installs in the last 30 days for your Homebrew formula.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Homebrew installs" id="f_brew_formula" placeholder="Formula (e.g. wget) or URL" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useHomebrewStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useHomebrewStatus()">Use install count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Codeberg followers</span></div>'
    +'<div class="subcard-hint">Your real Codeberg follower count on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Codeberg followers" id="f_codeberg_user" placeholder="Username or codeberg.org URL" maxlength="128" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useCodebergStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useCodebergStatus()">Use follower count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Discord server members</span></div>'
    +'<div class="subcard-hint">Real member and online counts for your Discord server from its invite link.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Discord server members" id="f_discord_invite" placeholder="Invite link (e.g. discord.gg/yourserver)" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useDiscordInviteStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useDiscordInviteStatus()">Use member count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Open VSX downloads</span></div>'
    +'<div class="subcard-hint">Real download count for your Open VSX extension on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Open VSX downloads" id="f_openvsx_ext" placeholder="Extension (e.g. namespace/name) or URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useOpenVsxStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useOpenVsxStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Flathub installs</span></div>'
    +'<div class="subcard-hint">Real total install count for your Flathub app on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Flathub installs" id="f_flathub_app" placeholder="App id (e.g. org.mozilla.firefox) or URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useFlathubStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useFlathubStatus()">Use install count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">JetBrains plugin downloads</span></div>'
    +'<div class="subcard-hint">Real download count for your JetBrains Marketplace plugin.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="JetBrains plugin downloads" id="f_jetbrains_plugin" placeholder="Plugin id or plugins.jetbrains.com URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useJetBrainsStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useJetBrainsStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">AtCoder rating</span></div>'
    +'<div class="subcard-hint">Your real AtCoder rating and best rating on your status.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="AtCoder rating" id="f_atcoder_user" placeholder="AtCoder username or URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useAtCoderStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useAtCoderStatus()">Use my rating</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Modrinth downloads</span></div>'
    +'<div class="subcard-hint">Real download and follower counts for your Modrinth project.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Modrinth downloads" id="f_modrinth_project" placeholder="Project slug or modrinth.com URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useModrinthStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useModrinthStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Minecraft server players</span></div>'
    +'<div class="subcard-hint">Real online player count for a Minecraft server.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Minecraft server players" id="f_minecraft_server" placeholder="Server address (e.g. mc.hypixel.net)" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useMinecraftStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useMinecraftStatus()">Use player count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">AUR package votes</span></div>'
    +'<div class="subcard-hint">Real vote count and popularity for your AUR package.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="AUR package votes" id="f_aur_package" placeholder="Package name or aur.archlinux.org URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useAurStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useAurStatus()">Use vote count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Kick channel</span></div>'
    +'<div class="subcard-hint">Your real Kick follower count, or your live stream when you are live.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Kick channel" id="f_kick_channel" placeholder="Kick channel name or URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useKickStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useKickStatus()">Use my channel</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Mixcloud followers</span></div>'
    +'<div class="subcard-hint">Your real Mixcloud follower and show counts.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Mixcloud followers" id="f_mixcloud_user" placeholder="Mixcloud username or URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useMixcloudStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useMixcloudStatus()">Use my followers</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Dailymotion channel</span></div>'
    +'<div class="subcard-hint">Your real Dailymotion follower, video and view counts.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Dailymotion channel" id="f_dailymotion_user" placeholder="Dailymotion username or URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useDailymotionStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useDailymotionStatus()">Use my channel</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Hex.pm downloads</span></div>'
    +'<div class="subcard-hint">Real download counts for your Hex.pm (Elixir/Erlang) package.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Hex.pm downloads" id="f_hex_package" placeholder="Package name or hex.pm URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useHexStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useHexStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">pub.dev package</span></div>'
    +'<div class="subcard-hint">Real likes and 30-day downloads for your Dart/Flutter package.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="pub.dev package" id="f_pubdev_package" placeholder="Package name or pub.dev URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')usePubDevStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="usePubDevStatus()">Use my package</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Terraform module downloads</span></div>'
    +'<div class="subcard-hint">Real download count for your Terraform Registry module.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Terraform module downloads" id="f_terraform_module" placeholder="namespace/name/provider or registry URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useTerraformStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useTerraformStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Hangar plugin downloads</span></div>'
    +'<div class="subcard-hint">Real downloads and stars for your Hangar (PaperMC) plugin.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Hangar plugin downloads" id="f_hangar_project" placeholder="Project slug or hangar.papermc.io URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useHangarStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useHangarStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">SpigotMC plugin downloads</span></div>'
    +'<div class="subcard-hint">Real downloads, likes and rating for your SpigotMC resource.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="SpigotMC plugin downloads" id="f_spigot_resource" placeholder="Resource id or spigotmc.org URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useSpigotStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useSpigotStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Audius followers</span></div>'
    +'<div class="subcard-hint">Your real Audius follower and track counts.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Audius followers" id="f_audius_user" placeholder="Audius handle or audius.co URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useAudiusStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useAudiusStatus()">Use my Audius</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">iNaturalist observations</span></div>'
    +'<div class="subcard-hint">Your real iNaturalist observations, species and identifications.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="iNaturalist observations" id="f_inat_user" placeholder="iNaturalist login or profile URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useINaturalistStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useINaturalistStatus()">Use my observations</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Open Collective backers</span></div>'
    +'<div class="subcard-hint">Your real Open Collective balance and backer count.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Open Collective backers" id="f_oc_collective" placeholder="Collective slug or opencollective.com URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useOpenCollectiveStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useOpenCollectiveStatus()">Use my collective</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Puppet Forge downloads</span></div>'
    +'<div class="subcard-hint">Real download count for your Puppet Forge module.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="Puppet Forge downloads" id="f_puppet_module" placeholder="owner-module or forge.puppet.com URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')usePuppetStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="usePuppetStatus()">Use download count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">GitHub followers</span></div>'
    +'<div class="subcard-hint">Your real GitHub follower and repository counts.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="GitHub followers" id="f_github_user" placeholder="GitHub username or github.com URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useGitHubUserStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useGitHubUserStatus()">Use my GitHub</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">TETR.IO XP</span></div>'
    +'<div class="subcard-hint">Your real TETR.IO XP and games played.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="TETR.IO XP" id="f_tetrio_user" placeholder="TETR.IO username or ch.tetr.io URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useTetrioStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useTetrioStatus()">Use my TETR.IO</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">JSR package score</span></div>'
    +'<div class="subcard-hint">Real score and dependents for your JSR package.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="JSR package score" id="f_jsr_package" placeholder="@scope/name or jsr.io URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useJsrStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useJsrStatus()">Use package score</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">WordPress theme installs</span></div>'
    +'<div class="subcard-hint">Real active installs for your WordPress.org theme.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="WordPress theme installs" id="f_wptheme_slug" placeholder="Theme slug or wordpress.org/themes URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useWpThemeStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useWpThemeStatus()">Use install count</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">OGS Go rating</span></div>'
    +'<div class="subcard-hint">Your real Online Go Server rating.</div>'
    +'<div class="chips" style="margin-top:12px">'
    +'<input aria-label="OGS Go rating" id="f_ogs_user" placeholder="OGS username or profile URL" maxlength="256" style="max-width:260px" onkeydown="if(event.key===\\'Enter\\')useOgsStatus()">'
    +'<button type="button" class="btn ghost sm" onclick="useOgsStatus()">Use my rating</button>'
    +'</div></div>'
    +'<div class="subcard"><div class="subcard-head"><span class="subcard-title">Saved profiles</span></div>'
    +'<div class="chips" id="profile_chips">'+profileChipsHtml()+'</div>'
    +'<div class="chips" style="margin-top:10px">'
      +'<input aria-label="Profile name" id="f_profile_name" placeholder="Profile name (e.g. Work)" maxlength="40" style="max-width:220px">'
      +'<button type="button" class="btn ghost sm" onclick="saveProfile()">Save current as profile</button>'
    +'</div>'

    +'</div></div>'
    +'<div id="sec_backup" class="sec-pane">'
    +'<div class="subcard"><span class="subcard-title">Appearance</span>'
    +'<div class="subcard-hint" style="margin-top:6px">Dashboard accent color. Saved in this browser only.</div>'
    +accentPickerHTML()
    +'</div>'
    +'<div class="subcard"><span class="subcard-title">Recent activity</span>'
    +'<div class="subcard-hint" style="margin-top:6px">Your last status starts, stops and applies. Only you can see this.</div>'
    +historyHTML()
    +'</div><div class="subcard"><span class="subcard-title">Configuration file</span>'
    +'<div class="chips" style="margin-top:10px">'
      +'<button type="button" class="btn ghost sm" onclick="exportBackup()" title="Download config + all profiles as one JSON file">Export backup</button>'
      +'<button type="button" class="btn ghost sm" onclick="document.getElementById(\\'f_backup_file\\').click()" title="Restore a backup file (replaces config + profiles)">Import backup</button>'
      +'<input type="file" id="f_backup_file" accept=".json,application/json" style="display:none" onchange="importBackup(this)">'
      +'<span class="subcard-hint">Export includes your saved settings and all profiles. Unsaved edits and sign-in tokens are excluded.</span>'
    +'</div>'
    +'<div class="chips" style="margin-top:10px">'
    +'<input aria-label="Backup JSON URL" id="f_backup_url" placeholder="https://…/xyz-rpc-backup.json" style="max-width:340px" onkeydown="if(event.key===\\'Enter\\')importBackupUrl()">'
    +'<button type="button" class="btn ghost sm" onclick="importBackupUrl()" title="Restore a backup hosted at an https URL (replaces config + profiles)">Import from URL</button>'
    +'<span class="subcard-hint">Host your exported backup anywhere https (GitHub gist raw, your site) and restore it from the link.</span>'
    +'</div>'
  +'</div>'
    +'<div class="subcard"><span class="subcard-title">Delete my account &amp; data</span>'
    +'<div class="chips" style="margin-top:10px">'
      +'<button type="button" class="btn stop sm" onclick="deleteAccount()">Delete everything</button>'
      +'<span class="subcard-hint">Stops your status and permanently deletes your settings, profiles, share page and stored sign-in. This cannot be undone — export a backup first if you may return.</span>'
    +'</div></div>'

    +'</div>'
    +'<div id="sec_place" class="sec-pane">'
      +'<div class="subcard" style="margin-bottom:0">'
        +'<div class="subcard-head"><span class="subcard-title">Your City (Live Time &amp; Weather)</span><span class="subcard-hint">Powers {time}, {greeting}, {weather}, {temp} &amp; {city}</span></div>'
        +'<div class="search-wrap"><svg class="search-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
        +'<input aria-label="Search cities" id="f_city_q" placeholder="Search city (Delhi, Mumbai, London, Tokyo…)" autocomplete="off" oninput="citySearch()"></div>'
        +'<div id="city_status" class="lib-status">'+(place?.city?esc(place.city)+", "+esc(place.country)+" · "+esc(place.timezone):place?.timezone?"Using your browser timezone ("+esc(place.timezone)+") — search a city for {weather}/{temp}/{city}.":"No city set — {time} uses UTC and weather stays blank.")+'</div>'
        +'<div id="city_grid" class="chips" style="margin-top:8px"></div>'
        +'<div class="chips" style="margin-top:8px"><button type="button" class="btn ghost sm" onclick="detectCity()">Detect my city</button><span class="subcard-hint" style="align-self:center">Uses your browser location once, only if you allow it. Coordinates are not stored.</span></div>'
        +'<div class="chips" style="margin-top:8px"><span class="subcard-hint" style="align-self:center">Quick cities:</span>'
          +[["Delhi","India","Asia/Kolkata",28.6139,77.2090],["Mumbai","India","Asia/Kolkata",19.0760,72.8777],["London","United Kingdom","Europe/London",51.5072,-0.1276],["New York","United States","America/New_York",40.7128,-74.0060],["Tokyo","Japan","Asia/Tokyo",35.6762,139.6503]].map(q=>'<button type="button" class="chip" onclick="setQuickCity(\\''+q[0]+'\\',\\''+q[1]+'\\',\\''+q[2]+'\\','+q[3]+','+q[4]+')">'+q[0]+'</button>').join("")
        +'</div>'
      +'</div>'
    +'</div>'
  +'<input type="hidden" id="f_mode" value="'+(isCustom?"custom":isBoth?"both":"rpc")+'">'
  +'</section>'

  // RIGHT COLUMN: LIVE DISCORD PREVIEW
  +'<div class="preview-col">'
    +'<div class="preview-head"><span class="preview-label">'+icons.eye+'Discord preview</span>'
      +'<span class="pill '+(me.active?"on":"")+'" style="padding:2px 9px;font-size:11.5px"><span class="dot"></span><span id="pv_live_lbl">'+(me.active?"Live on Discord":"Preview")+'</span></span></div>'
    +'<div class="popout"><div class="banner" id="pv_banner"></div><div class="body">'
      +'<div class="avatar-wrap"><div class="avatar">'+av+'</div><span id="pv_dot" class="presence '+(me.active?"on":"")+'"></span></div>'
      +'<div class="displayname">'+esc(p.global_name||p.username)+'</div>'
      +'<div class="username">'+esc(p.username)+'</div>'
      +'<div class="custom-line" id="pv_custom"></div>'
      +'<div id="pv_act_wrap">'
        +'<div class="sec-lbl">Current activity</div>'
        +'<div class="act" id="pv_act">'
          +'<div class="act-top"><div class="kind2" id="pv_type"></div><span class="dots">•••</span></div>'
          +'<div class="act-main">'
            +'<div class="act-imgwrap" id="pv_imgwrap" style="display:none">'
              +'<img class="act-img" id="pv_img" alt="" onerror="onPvImgErr()">'
              +'<div class="act-key hidden" id="pv_imgkey"></div>'
              +'<img class="act-small" id="pv_small" alt="" style="display:none" onerror="this.style.display=\\'none\\'">'
            +'</div>'
            +'<div class="act-text">'
              +'<div class="name" id="pv_name"></div>'
              +'<div class="line" id="pv_details"></div>'
              +'<div class="line" id="pv_state"></div>'
              +'<div class="time" id="pv_time"></div>'
              +'<div class="stream-url" id="pv_stream"></div>'
            +'</div>'
          +'</div>'
          +'<div id="pv_btns" class="pv-btns"></div>'
          +'<div class="rot-note" id="pv_rot"></div>'
        +'</div>'
      +'</div>'
    +'</div></div>'
  +'<div class="rt-bar" id="rt_bar">'
    +'<div class="rt-vals" id="rt_vals">Loading real-time values…</div>'
    +'<span class="subcard-hint" id="rt_sync">'+(me.active?"Live on Discord":"Ready to start")+'</span>'
  +'</div>'
    +'<details class="pv-summary"><summary>View activity data</summary><pre id="pv_json"></pre></details>'
  +'</div>'
  +'</div>';

  const bn=$("#pv_banner");
  if(p.banner){
    bn.style.backgroundImage="url("+discordImage(p,"banners",p.banner,1024)+")";
    bn.style.backgroundSize="cover";
    bn.style.backgroundPosition="center";
  }else if(p.accent_color!=null){
    bn.style.background="#"+Number(p.accent_color).toString(16).padStart(6,"0");
  }

  renderRotatorList();
  renderSchedList();
  updateQuietNext();
  updateAutostopNext();
  aiInit();
  if(me.is_owner)loadAdminStats();
  switchTab(activeTab);
  preview();

  updateTopBar();
}
function setMode(m){
  $("#f_mode").value=m;
  $("#resetFields").classList.toggle("hidden",m==="custom");
  $("#m_rpc").className=m==="rpc"?"active":"";
  $("#m_custom").className=m==="custom"?"active":"";
  $("#m_both").className=m==="both"?"active":"";
  $("#rpc_workspace").classList.toggle("hidden",m==="custom");
  $("#custom_workspace").classList.toggle("hidden",m==="rpc");
  lastFocusId=m==="custom"?"f_cs_msg":"f_details";
  onEdit();
}


function switchTab(t){
  activeTab=Object.hasOwn(sections,t)?t:"activity";
  history.replaceState(null,"","#dashboard/"+activeTab);
  $("#sectionTitle").textContent=sections[activeTab][0];
  document.title=sections[activeTab][0]+" · Xyz RPC";
  $("#subtitle").textContent=sections[activeTab][1];
  document.querySelectorAll(".tab").forEach(b=>{
    const selected=b.dataset.tab===activeTab;
    b.classList.toggle("active",selected);
    if(selected)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  });
  document.querySelectorAll(".sec-pane").forEach(el=>el.classList.toggle("hidden",el.id!=="sec_"+activeTab));
  toggleMenu(false);
  if(activeTab==="games"&&!$("#lib_grid").childElementCount)loadGames($("#f_game_q").value);
  aiTab(activeTab);
  window.scrollTo({top:0,behavior:"instant"});
}
function setType(t){
  $("#f_type").value=t;
  document.querySelectorAll("#type_pills .type-pill").forEach(b=>b.classList.toggle("active",b.dataset.type===t));
  $("#stream_wrap").classList.toggle("hidden",t!=="streaming");
  onEdit();
}

function clearInput(id){
  const el=document.getElementById(id);
  if(!el)return;
  el.value="";
  if(id==="f_details")lastAuto.details="";
  if(id==="f_state")lastAuto.state="";
  onEdit();
}

function insertToken(tok,targetId){
  const id=targetId||(["f_name","f_details","f_state","f_cs_msg"].includes(lastFocusId)?lastFocusId:"f_details");
  const el=document.getElementById(id);
  if(!el)return;
  const s=el.selectionStart??el.value.length, e=el.selectionEnd??el.value.length;
  el.value=el.value.slice(0,s)+(s>0&&el.value[s-1]!==" "?" ":"")+tok+el.value.slice(e);
  el.focus();
  onEdit();
}

function onTimerModeChange(){
  const m=$("#f_timer").value;
  $("#countdown_wrap").classList.toggle("hidden",m!=="countdown");
  onEdit();
}

function onRotatorToggle(){
  const on=$("#f_rot_on").value==="1";
  $("#rot_active_banner").classList.toggle("hidden",!on);
  $("#rot_panel").classList.toggle("hidden",!on);
  if(on&&!rotRows.length)addRotRow();
  onEdit();
}
function turnOffRotator(){ $("#f_rot_on").value="0"; onRotatorToggle(); }

// Rotator rows mirror the local dashboard: details/state/type are null
// when the entry never set them (inherit the base status) and "" when
// cleared on purpose. Any other entry field (buttons, images, party… —
// e.g. from an imported local backup) rides along untouched in extra;
// rebuilding entries from details/state alone used to drop those fields
// (and whole type/buttons-only entries) on the next save.
function rotRowFromEntry(e){
  const extra={...e};
  delete extra.details; delete extra.state; delete extra.type;
  delete extra.duration_seconds;
  return {details:"details" in e?e.details:null,
    state:"state" in e?e.state:null,
    type:"type" in e?e.type:null,
    duration:e.duration_seconds==null?"":e.duration_seconds,extra};
}
function collectRotEntries(rows){
  return rows.map(r=>{
    const e={...(r.extra||{})};
    if(r.details!=null)e.details=r.details.trim();
    if(r.state!=null)e.state=r.state.trim();
    if(r.type)e.type=r.type;
    const d=Number(r.duration);
    if(Number.isFinite(d)&&d>=15)e.duration_seconds=Math.min(86400,Math.floor(d));
    return e;
  }).filter(e=>Object.keys(e).length);
}
function renderRotatorList(){
  const box=$("#rot_list");
  if(!box)return;
  if(!rotRows.length){box.textContent="Add a status line to start a rotation.";return}
  const typeOpts=r=>[["","Type: inherit"],["playing","Playing"],["listening","Listening to"],["watching","Watching"],["competing","Competing in"],["streaming","Streaming"]]
    .map(o=>'<option value="'+o[0]+'"'+((r.type||"")===o[0]?" selected":"")+'>'+o[1]+'</option>').join("");
  box.innerHTML=rotRows.map((r,i)=>{
    const extraKeys=Object.keys(r.extra||{});
    return '<div class="rot-item">'
    +'<input placeholder="Details (Line 1)" value="'+esc(r.details||"")+'" oninput="rotRows['+i+'].details=this.value;onEdit()">'
    +'<input placeholder="State (Line 2)" value="'+esc(r.state||"")+'" oninput="rotRows['+i+'].state=this.value;onEdit()">'
    +'<select title="Activity type for this status (inherit = the type above)" onchange="rotRows['+i+'].type=this.value||null;onEdit()">'+typeOpts(r)+'</select>'
    +'<input type="number" min="15" max="86400" placeholder="seconds" title="Seconds this status stays up (blank = rotate-every default)" value="'+esc(r.duration||"")+'" oninput="rotRows['+i+'].duration=this.value;onEdit()">'
    +'<button type="button" class="icon-btn" onclick="delRotRow('+i+')" title="Remove">✕</button>'
    +'</div>'
    +(extraKeys.length?'<div class="subcard-hint" style="margin:-4px 0 8px">+ '+esc(extraKeys.join(", "))+' from backup (kept as-is)</div>':"");
  }).join("");
}
function addRotRow(){ if(rotRows.length>=20){toast("Up to 20 statuses per rotation",false);return} rotRows.push({details:null,state:null,type:null,duration:"",extra:{}}); renderRotatorList(); onEdit(); }

const DAY_PRESETS={every:null,weekdays:[1,2,3,4,5],weekends:[0,6]};
function schedFromCfg(c){return (c?.profile_schedule||[]).map(e=>({time:e.time||"09:00",
  profile:e.profile||"",days:Array.isArray(e.days)?e.days.slice():null}));}
function schedPreset(days){if(!days||days.length===7)return "every";
  if(JSON.stringify(days)==="[1,2,3,4,5]")return "weekdays";
  if(JSON.stringify(days)==="[0,6]")return "weekends";return "custom";}
function updateSchedNext(){
  const el=$("#sched_next");
  if(el)el.textContent=me?.next_scheduled_switch?
    "Next scheduled switch: "+me.next_scheduled_switch.label:"";
}
function updateQuietNext(){
  const el=$("#quiet_next");
  if(el)el.textContent=me?.quiet_next?
    "Quiet hours: "+me.quiet_next.label:"";
}
function updateAutostopNext(){
  const el=$("#autostop_next");
  if(el)el.textContent=me?.autostop_next?
    "AutoStop: "+me.autostop_next.label:
    (!me?.active&&cfg?.autostop_minutes>0?
     "AutoStop: counts from when you press Start ("+
     cfg.autostop_minutes+" minutes)":"");
}
function renderSchedList(){
  const box=$("#sched_list");
  if(!box)return;
  updateSchedNext();
  const dl=$("#profile_names");
  if(dl)dl.innerHTML=(me?.profiles||[]).map(n=>'<option value="'+esc(n)+'">').join("");
  if(!schedRows.length){box.innerHTML='<span class="subcard-hint">No scheduled switches.</span>';return;}
  box.innerHTML=schedRows.map((r,i)=>{
    const preset=schedPreset(r.days);
    const opts=[["every","Every day"],["weekdays","Weekdays"],["weekends","Weekends"]]
      .concat(preset==="custom"?[["custom","Custom days (from backup)"]]:[])
      .map(o=>'<option value="'+o[0]+'"'+(preset===o[0]?" selected":"")+'>'+o[1]+'</option>').join("");
    return '<div class="rot-item" style="grid-template-columns:120px 1fr 1fr auto;margin-bottom:8px">'
    +'<input type="time" value="'+esc(r.time)+'" title="Switch time" oninput="schedRows['+i+'].time=this.value;onEdit()">'
    +'<input placeholder="Profile name" list="profile_names" value="'+esc(r.profile)+'" oninput="schedRows['+i+'].profile=this.value;onEdit()">'
    +'<select onchange="setSchedDays('+i+',this.value)">'+opts+'</select>'
    +'<button type="button" class="icon-btn" onclick="delSchedRow('+i+')" title="Remove">✕</button>'
    +'</div>';}).join("");
}
function setSchedDays(i,v){ if(v!=="custom")schedRows[i].days=DAY_PRESETS[v]; onEdit(); }
function addSchedRow(){ schedRows.push({time:"09:00",profile:"",days:[1,2,3,4,5]}); renderSchedList(); onEdit(); }
function delSchedRow(i){ schedRows.splice(i,1); renderSchedList(); onEdit(); }
function delRotRow(i){ rotRows.splice(i,1); renderRotatorList(); onEdit(); }

function onEdit(){
  markDirty(true);
  preview();
  if(autoApply&&me?.active){
    scheduleLiveSave(1100);
  }else{
    const s=$("#rt_sync"); if(s&&me?.active)s.textContent="Unsaved edits — click Save & Apply";
  }
}

const setField=(id,v)=>{const el=document.getElementById(id); if(el)el.value=v};

let gameTimer=null, gameSeq=0;
function gameSearch(){
  clearTimeout(gameTimer);
  gameTimer=setTimeout(()=>loadGames(document.getElementById("f_game_q").value.trim()),280);
}
async function loadGames(q){
  const seq=++gameSeq, status=$("#lib_status"), grid=$("#lib_grid");
  if(!grid)return;
  status.textContent=q?"Searching…":"";
  try{
    const d=favOnly?{games:favoriteGames()}:await api("/api/games?q="+encodeURIComponent(q));
    if(seq!==gameSeq)return;
    const games=d.games||[];
    status.textContent=games.length?"":favOnly?"No favorites yet — tap the star on any game to add one.":"No game found for that search.";
    const cur=($("#f_name")?.value||"").toLowerCase();
    grid.innerHTML=games.map(g=>{const fav=isFavorite(g.name);
      return '<div class="lib-wrap"><button type="button" class="lib-card'+(g.name.toLowerCase()===cur?" picked":"")+'" onclick="pickGame(this)" data-name="'+esc(g.name)+'" data-icon="'+esc(g.icon)+'" data-id="'+esc(g.id||"")+'" data-source="'+esc(g.source||"")+'">'
      +'<img src="'+esc(g.icon)+'" alt="" loading="lazy"><span>'+esc(g.name)+'</span>'
      +'<span class="lib-src">'+(g.source==="steam"?"Steam":"Discord")+'</span></button>'
      +'<button type="button" class="fav-btn" aria-pressed="'+fav+'" aria-label="'+(fav?"Remove ":"Add ")+esc(g.name)+(fav?" from favorites":" to favorites")+'" onclick="toggleFavorite(this)" data-name="'+esc(g.name)+'" data-icon="'+esc(g.icon)+'" data-id="'+esc(g.id||"")+'" data-source="'+esc(g.source||"")+'">'+(fav?"\u2605":"\u2606")+'</button></div>'}).join("");
  }catch(e){ if(seq===gameSeq)status.textContent="Game library unavailable — "+e.message; }
}

function renderGameSuggest(){
  const box=$("#game_suggest");
  if(!box)return;
  if(!gameSuggest||(!gameSuggest.details&&!gameSuggest.state)){
    box.classList.add("hidden"); box.innerHTML=""; return;
  }
  box.classList.remove("hidden");
  let html='<span class="s-lbl">Optional game info:</span>';
  if(gameSuggest.details) html+='<button type="button" class="chip" onclick="applySuggest(\\'details\\')">+ '+esc(gameSuggest.details)+'</button>';
  if(gameSuggest.state) html+='<button type="button" class="chip" onclick="applySuggest(\\'state\\')">+ '+esc(gameSuggest.state)+'</button>';
  if(gameSuggest.details&&gameSuggest.state) html+='<button type="button" class="chip accent" onclick="applySuggest(\\'both\\')">Apply both</button>';
  box.innerHTML=html;
}
function applySuggest(which){
  if(!gameSuggest)return;
  if(which==="details"||which==="both"){ setField("f_details",gameSuggest.details); lastAuto.details=gameSuggest.details; }
  if(which==="state"||which==="both"){ setField("f_state",gameSuggest.state); lastAuto.state=gameSuggest.state; }
  onEdit();
}

function setButtonsUI(btns){
  const b=btns||[];
  setField("f_btn1",b[0]?.label||""); setField("f_btn1u",b[0]?.url||"");
  setField("f_btn2",b[1]?.label||""); setField("f_btn2u",b[1]?.url||"");
}
function isAutoButton(b){
  const u=String(b?.url||"");
  return KNOWN_AUTO_URLS.has(u)||u.startsWith("https://www.google.com/search?q=")
    ||u.startsWith("https://store.steampowered.com/app/")||u.startsWith("https://store.steampowered.com/search/");
}
function applyAutoButtons(btns){
  const cur=collect().buttons;
  const allAuto=!cur.length||JSON.stringify(cur)===lastAutoBtns||cur.every(isAutoButton);
  if(allAuto){
    const next=(btns||[]).slice(0,2);
    setButtonsUI(next);
    lastAutoBtns=JSON.stringify(next);
  }
}
function applyAutoParty(pair){
  const curP=($("#f_party_cur")?.value||"0")+"/"+($("#f_party_max")?.value||"0");
  if(curP==="0/0"||curP===lastAutoParty){
    const [pc,pm]=pair||[0,0];
    setField("f_party_cur",String(pc||0));
    setField("f_party_max",String(pm||0));
    lastAutoParty=(pc||0)+"/"+(pm||0);
  }
}
function pickCity(i){
  const c=cityResults[i]; if(!c)return;
  place={city:c.city,country:c.country,timezone:c.timezone,latitude:c.latitude,longitude:c.longitude};
  $("#city_grid").innerHTML="";
  $("#city_status").textContent=c.city+", "+c.country+" · "+c.timezone;
  toast(c.city+" selected",true);
  onEdit();
}
function setQuickCity(city,country,timezone,latitude,longitude){
  place={city,country,timezone,latitude,longitude};
  $("#city_status").textContent=city+", "+country+" · "+timezone;
  toast(city+" selected",true);
  onEdit();
}
function addQuickBtn(label,url){
  if(!$("#f_btn1").value.trim()){ setField("f_btn1",label); setField("f_btn1u",url); }
  else{ setField("f_btn2",label); setField("f_btn2u",url); }
  onEdit();
}
function clearButtons(){
  setButtonsUI([]);
  lastAutoBtns="[]";
  onEdit();
}

function recentGames(){
  try{const r=JSON.parse(localStorage.getItem("xyz_recent_games")||"[]");
    return Array.isArray(r)?r.filter(g=>g&&g.name).slice(0,8):[]}catch{return[]}
}
function rememberGame(g){
  try{
    const list=[g,...recentGames().filter(x=>x.name.toLowerCase()!==g.name.toLowerCase())].slice(0,8);
    localStorage.setItem("xyz_recent_games",JSON.stringify(list));
  }catch{}
  const box=$("#recent_games");if(box)box.outerHTML=recentGamesHTML();
}
function recentGamesHTML(){
  const list=recentGames();
  if(!list.length)return '<div id="recent_games"></div>';
  return '<div id="recent_games" style="margin-bottom:10px"><div class="subcard-hint" style="margin-bottom:6px">Recently used</div><div class="chips">'
    +list.map((g,i)=>'<button type="button" class="chip" onclick="pickRecent('+i+')">'
      +(g.icon?'<img src="'+esc(g.icon)+'" alt="" loading="lazy">':"")+esc(g.name)+'</button>').join("")
    +'</div></div>';
}
function pickRecent(i){
  const g=recentGames()[i];if(!g)return;
  pickGame({dataset:{name:g.name,icon:g.icon||"",id:g.id||"",source:g.source||""}});
}
const ACCENTS=[["mint","Mint","#25b987"],["lavender","Lavender","#9d84f0"],["sky","Sky","#3f93e8"],["rose","Rose","#e46392"],["amber","Amber","#dd9426"]];
function currentAccent(){
  try{const a=localStorage.getItem("xyz_accent");
    return ACCENTS.some(x=>x[0]===a)?a:"mint"}catch{return "mint"}
}
function applyAccent(a){
  const pick=ACCENTS.some(x=>x[0]===a)?a:"mint";
  if(document.documentElement)document.documentElement.dataset.accent=pick;
  try{localStorage.setItem("xyz_accent",pick)}catch{}
  document.querySelectorAll(".accent-swatch").forEach(b=>
    b.setAttribute("aria-pressed",String(b.dataset.accent===pick)));
}
function accentPickerHTML(){
  const cur=currentAccent();
  return '<div class="accent-row" role="group" aria-label="Dashboard accent color">'
    +ACCENTS.map(x=>'<button type="button" class="accent-swatch" data-accent="'+x[0]
      +'" aria-pressed="'+(x[0]===cur)+'" aria-label="'+x[1]+' accent" onclick="applyAccent(\\''+x[0]+'\\')">'
      +'<i style="background:'+x[2]+'"></i>'+x[1]+'</button>').join("")+'</div>';
}
function favoriteGames(){
  try{const r=JSON.parse(localStorage.getItem("xyz_favorite_games")||"[]");
    return Array.isArray(r)?r.filter(g=>g&&g.name).slice(0,24):[]}catch{return[]}
}
function isFavorite(name){
  return favoriteGames().some(g=>g.name.toLowerCase()===String(name||"").toLowerCase());
}
function toggleFavorite(btn){
  const g={name:btn.dataset.name,icon:btn.dataset.icon||"",id:btn.dataset.id||"",source:btn.dataset.source||""};
  const on=isFavorite(g.name);
  const list=on?favoriteGames().filter(x=>x.name.toLowerCase()!==g.name.toLowerCase())
    :[g,...favoriteGames()].slice(0,24);
  try{localStorage.setItem("xyz_favorite_games",JSON.stringify(list))}catch{}
  btn.setAttribute("aria-pressed",String(!on));
  btn.textContent=!on?"\u2605":"\u2606";
  btn.setAttribute("aria-label",(!on?"Remove ":"Add ")+g.name+(!on?" from favorites":" to favorites"));
  const box=$("#favorite_games");if(box)box.outerHTML=favoriteGamesHTML();
  if(favOnly)loadGames("");
  toast(g.name+(!on?" added to favorites":" removed from favorites"),true);
}
function favoriteGamesHTML(){
  const list=favoriteGames();
  if(!list.length)return '<div id="favorite_games"></div>';
  return '<div id="favorite_games" style="margin-bottom:10px"><div class="subcard-hint" style="margin-bottom:6px">Favorites</div><div class="chips">'
    +list.map((g,i)=>'<button type="button" class="chip" onclick="pickFavorite('+i+')">'
      +(g.icon?'<img src="'+esc(g.icon)+'" alt="" loading="lazy">':"")+esc(g.name)+'</button>').join("")
    +'</div></div>';
}
function pickFavorite(i){
  const g=favoriteGames()[i];if(!g)return;
  pickGame({dataset:{name:g.name,icon:g.icon||"",id:g.id||"",source:g.source||""}});
}
let favOnly=false;
function toggleFavOnly(){
  favOnly=!favOnly;
  const b=$("#fav_only");if(b)b.setAttribute("aria-pressed",String(favOnly));
  loadGames(favOnly?"":($("#f_game_q")?.value||""));
}
function daysToNewYear(now){
  const d=now?new Date(now):new Date();
  const target=new Date(d.getFullYear()+1,0,1);
  return {days:Math.ceil((target-d)/86400000),year:target.getFullYear()};
}
const QUICK_PRESETS={
  newyear:()=>{const n=daysToNewYear();return{name:"New Year "+n.year,type:"playing",
    details:n.days+(n.days===1?" day":" days")+" to go",state:"Counting down to January 1, "+n.year}},
  focus:()=>({name:"Focus",type:"playing",details:"Deep focus session",state:"25 minute focus block",countdown:25}),
  study:()=>({name:"Studying",type:"playing",details:"Study session",state:"No distractions",countdown:50}),
  afk:()=>({name:"AFK",type:"playing",details:"Away from keyboard",state:"Back soon"}),
  sleep:()=>({name:"Sleeping",type:"playing",details:"Resting",state:"Back in the morning"})
};
function daysUntilDate(value,now){
  const m=/^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(String(value||""));
  if(!m)return null;
  const target=new Date(+m[1],+m[2]-1,+m[3]);
  if(target.getFullYear()!==+m[1]||target.getMonth()!==+m[2]-1||target.getDate()!==+m[3])return null;
  const d=now?new Date(now):new Date();
  const today=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  return Math.round((target-today)/86400000);
}
function dateCountdownPreset(){
  const kind=$("#f_countdown_kind")?.value==="Exam"?"Exam":"Birthday";
  const value=$("#f_countdown_date")?.value||"";
  const days=daysUntilDate(value);
  if(days===null){toast("Pick a valid date first",false);return;}
  if(days<0){toast("That date is in the past — pick a future date",false);return;}
  const when=new Date(value+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
  applyQuickPreset({name:kind+" countdown",type:"playing",
    details:days===0?"Today!":days+(days===1?" day":" days")+" to go",
    state:"Counting down to "+when});
}
function quickPreset(key){
  const make=QUICK_PRESETS[key];if(!make)return;
  applyQuickPreset(make());
}
function applyQuickPreset(p){
  switchTab("activity");
  setMode("rpc");
  setType(p.type||"playing");
  setField("f_name",p.name);
  setField("f_details",p.details||"");
  setField("f_state",p.state||"");
  if(p.countdown){
    setField("f_timer","countdown");
    setField("f_countdown",String(p.countdown));
    const w=$("#countdown_wrap");if(w)w.classList.remove("hidden");
  }
  lastAuto={details:"",state:"",small_image:lastAuto.small_image,small_text:lastAuto.small_text};
  gameSuggest=null;renderGameSuggest();
  markDirty(true);
  preview();
  toast(p.name+" preset loaded — Save & Apply when ready",true);
}
function historyHTML(){
  const list=Array.isArray(me?.history)?me.history:[];
  if(!list.length)return '<p class="subcard-hint" style="margin-top:8px">No activity yet. Start your status and it will show up here.</p>';
  const label={started:"Started",stopped:"Stopped",applied:"Applied"};
  return '<ul class="hist-list">'+list.map(h=>'<li><b>'+esc(label[h.action]||h.action)+'</b>'
    +'<span>'+esc(h.name||"")+'</span>'
    +'<time datetime="'+esc(new Date(h.at).toISOString())+'">'+esc(new Date(h.at).toLocaleString())+'</time></li>').join("")+'</ul>';
}
async function loadAdminStats(){
  const box=$("#adminStats");if(!box)return;
  try{
    const d=await api("/api/admin/stats");
    box.textContent="Admin: "+d.users+" users · "+d.active+" live now · "
      +d.share_pages+" share pages · Spotify "+(d.spotify_configured?"configured":"not configured");
  }catch{box.textContent="Admin stats unavailable."}
}
async function pickGame(el){
  const name=el.dataset.name, icon=el.dataset.icon, src=el.dataset.source, gid=el.dataset.id;
  rememberGame({name,icon,id:gid,source:src});
  document.querySelectorAll(".lib-card").forEach(c=>c.classList.toggle("picked",c===el));
  switchTab("activity");
  setMode("rpc");
  setType("playing");
  setField("f_name",name);
  setField("f_large_image",icon);
  setField("f_large_text",name);
  setField("f_stream_url","");

  const n=String(name||"").toLowerCase().trim();
  const isCurated=GAME_PRESENCE.some(g=>{
    const escK=g.k.replace(/[.*+?^()|[\\]\\\\]/g,"\\\\$&").replace("$","\\\\$").replace("{","\\\\{").replace("}","\\\\}");
    return new RegExp("(^|[^a-z0-9])"+escK+"([^a-z0-9]|$)").test(n);
  });
  const real=matchGamePresence(name,src,gid,icon);
  const initDet=real.details;
  const initSt=real.state;
  const initSi=real.small_image||"";
  const initSxt=real.small_text||"";
  setField("f_details",initDet);
  setField("f_state",initSt);
  setField("f_small_image",initSi);
  setField("f_small_text",initSxt);
  lastAuto={details:initDet,state:initSt,small_image:initSi,small_text:initSxt};
  applyAutoParty(real.party||[0,0]);
  applyAutoButtons(real.buttons||[]);
  gameSuggest=null;
  renderGameSuggest();
  markDirty(true);
  preview();

  const infoPromise=api("/api/game-info?source="+encodeURIComponent(src)
    +"&id="+encodeURIComponent(gid)+"&name="+encodeURIComponent(name))
    .then(info=>{
      if($("#f_name")?.value!==name)return;
      if(info){
        if(!isCurated){
          if($("#f_details").value===lastAuto.details&&info.details){ setField("f_details",info.details); lastAuto.details=info.details; }
          if($("#f_state").value===lastAuto.state&&info.state){ setField("f_state",info.state); lastAuto.state=info.state; }
          if(info.developer&&$("#f_small_text").value===lastAuto.small_text){
            setField("f_small_text",info.developer); lastAuto.small_text=info.developer;
          }
          if(info.website&&$("#f_small_image").value===lastAuto.small_image){
            const fav=siteFavicon(info.website);
            if(fav){ setField("f_small_image",fav); lastAuto.small_image=fav; }
          }
          if(info.is_multiplayer&&lastAutoParty==="0/0") applyAutoParty([1,4]);
          const enrichedBtns=[];
          if(info.website) enrichedBtns.push({label:name.slice(0,32),url:info.website});
          if(info.store_url) enrichedBtns.push({label:"View on Steam",url:info.store_url});
          if(enrichedBtns.length){
            enrichedBtns.forEach(x=>KNOWN_AUTO_URLS.add(x.url));
            applyAutoButtons(enrichedBtns);
          }
        }
        if(info.details||info.state){ gameSuggest=info; renderGameSuggest(); }
        preview();
      }
    }).catch(()=>{});

  if(autoApply&&me.active){
    // Wait briefly (up to 1.5s) for real metadata before pushing once to Discord so unlisted games get full details in one call.
    await Promise.race([infoPromise, new Promise(r=>setTimeout(r,1500))]);
    if(autoApply&&me.active&&$("#f_name")?.value===name)scheduleLiveSave(1100);
  }else{
    toast(name+" selected",true);
  }
}

async function pickApp(name,domain,type,hint,btnLbl,btnUrl){
  switchTab("activity");
  setMode("rpc");
  setType(type||"playing");
  setField("f_name",name);
  const ico="https://www.google.com/s2/favicons?domain="+domain+"&sz=128";
  setField("f_large_image",ico);
  setField("f_large_text",name);
  setField("f_details",hint||"Active");
  setField("f_state",name);
  setField("f_small_image",ico);
  setField("f_small_text",name);
  if((type||"playing")!=="streaming") setField("f_stream_url","");
  lastAuto={details:hint||"Active",state:name,small_image:ico,small_text:name};
  applyAutoParty([0,0]);
  applyAutoButtons(btnLbl&&btnUrl?[{label:btnLbl,url:btnUrl}]:[]);
  gameSuggest=null;
  renderGameSuggest();
  markDirty(true);
  preview();
  if(autoApply&&me.active)scheduleLiveSave(1100);
  else toast(name+" selected",true);
}

function useCatGif(){ setField("f_large_image",location.origin+"/logo.gif"); markDirty(true); preview(); }
async function preset(name){
  const p=PRESETS[name]; if(!p)return;
  switchTab("activity");
  setMode("rpc");
  setType(p.type);
  setField("f_name",p.name);
  setField("f_large_image",p.large_image);
  setField("f_large_text",p.large_text);
  setField("f_details",p.details||"");
  setField("f_state",p.state||"");
  setField("f_small_image",p.small_image||"");
  setField("f_small_text",p.small_text||"");
  if(p.type!=="streaming") setField("f_stream_url","");
  lastAuto={details:p.details||"",state:p.state||"",small_image:p.small_image||"",small_text:p.small_text||""};
  applyAutoParty([0,0]);
  applyAutoButtons(p.buttons||[]);
  gameSuggest=null; renderGameSuggest();
  markDirty(true);
  preview();
  if(autoApply&&me.active)scheduleLiveSave(1100);
  else toast(name+" preset loaded",true);
}

function scheduleLiveSave(ms){
  clearTimeout(autoTimer);
  const s=$("#rt_sync"); if(s)s.textContent="Applying to Discord…";
  autoTimer=setTimeout(()=>{if(autoApply&&me.active&&dirty)save()},ms);
}

async function resetClean(){
  if(!await ask("Clear text, artwork, links and party settings?","Clear fields"))return;
  switchTab("activity");
  setMode("rpc");
  setType("playing");
  ["f_details","f_state","f_large_image","f_large_text","f_small_image","f_small_text","f_stream_url","f_btn1","f_btn1u","f_btn2","f_btn2u"].forEach(id=>setField(id,""));
  setField("f_party_cur","0"); setField("f_party_max","0");
  turnOffRotator();
  lastAuto={details:"",state:"",small_image:"",small_text:""};
  lastAutoBtns="[]";
  lastAutoParty="0/0";
  gameSuggest=null; renderGameSuggest();
  onEdit();
  toast("Fields cleared — click Save & Apply to update Discord",true);
}

let cityTimer=null, citySeq=0, cityResults=[];
function citySearch(){
  clearTimeout(cityTimer);
  cityTimer=setTimeout(async()=>{
    const q=document.getElementById("f_city_q").value.trim(), seq=++citySeq;
    const status=$("#city_status"), grid=$("#city_grid");
    if(q.length<2){grid.innerHTML="";return}
    status.textContent="Searching…";
    try{
      const d=await api("/api/city?q="+encodeURIComponent(q));
      if(seq!==citySeq)return;
      cityResults=d.cities||[];
      status.textContent=cityResults.length?"Pick your city:":"No city found for that search.";
      grid.innerHTML=cityResults.map((c,i)=>'<button type="button" class="chip" onclick="pickCity('+i+')">'
        +esc(c.city)+(c.admin1?", "+esc(c.admin1):"")+", "+esc(c.country)+" · "+esc(c.timezone)+'</button>').join("");
    }catch(e){ if(seq===citySeq)status.textContent="City search failed — "+e.message; }
  },280);
}

function normUrl(u){
  u=(u||"").trim();
  if(!u)return "";
  return /^https?:\\/\\//i.test(u)?u:"https://"+u;
}

function fmtTrackDur(ms){const s=Math.round(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function playlistNowText(){
  const p=me?.config?.playlist;if(!p?.tracks?.length)return "";
  const total=p.tracks.reduce((a,t)=>a+t.duration_ms,0);
  let el=((Date.now()-(p.anchor_ms||Date.now()))%total+total)%total;
  for(const t of p.tracks){if(el<t.duration_ms)return "▶ Now: "+t.title+(t.artist?" — "+t.artist:"")+" ("+fmtTrackDur(el)+" / "+fmtTrackDur(t.duration_ms)+")";el-=t.duration_ms}
  return "";
}
function playlistMsg(text,ok){
  const el=document.getElementById("playlist_msg");
  if(el){el.textContent=text;el.style.color=ok?"":"#ff8a8a"}
  toast(text,ok);
}
async function importPlaylist(){
  const url=document.getElementById("f_playlist_url")?.value?.trim();
  if(!url){playlistMsg("Paste a YouTube or Spotify link first — playlist, album, song or single video.");return}
  playlistMsg("Importing real songs…",true);
  try{
    const r=await api("/api/playlist/import",{method:"POST",body:JSON.stringify({url})});
    me.config.playlist=r.playlist;renderDashboard();switchTab("spotify");
    playlistMsg("Imported "+r.playlist.tracks.length+" song"+(r.playlist.tracks.length===1?"":"s")+". Press Start and it plays one by one.",true);
  }catch(e){playlistMsg("Import failed: "+(e.message||"unknown error"))}
}
async function disconnectSpotify(){
  try{await api("/api/spotify/disconnect",{method:"POST"});me.spotify={configured:me.spotify?.configured,connected:false};renderDashboard();switchTab("spotify")}
  catch(e){toast(e.message||"Could not disconnect Spotify.")}
}
function collect(){
  const v=id=>(document.getElementById(id)?.value||"").trim();
  const buttons=[];
  if(v("f_btn1")||v("f_btn1u")) buttons.push({label:v("f_btn1"),url:normUrl(v("f_btn1u"))});
  if(v("f_btn2")||v("f_btn2u")) buttons.push({label:v("f_btn2"),url:normUrl(v("f_btn2u"))});

  const tmode=v("f_timer");
  const timer=tmode==="elapsed";
  const countdown_minutes=tmode==="countdown"?(Number(v("f_countdown"))||30):0;
  const entries=collectRotEntries(rotRows);

  return {
    name:v("f_name")||"Xyz RPC",
    type:v("f_type")||"playing",
    platform:v("f_platform")||"desktop",
    details:v("f_details"),
    state:v("f_state"),
    large_image:v("f_large_image"),
    large_text:v("f_large_text"),
    small_image:v("f_small_image"),
    small_text:v("f_small_text"),
    stream_url:v("f_stream_url"),
    buttons,
    timer,
    countdown_minutes,
    mode:v("f_mode")||"rpc",
    custom_status:{message:v("f_cs_msg"),emoji_name:v("f_cs_emoji"),emoji_id:v("f_cs_emoji_id"),
      animated:!!animatedEmojiId&&animatedEmojiId===v("f_cs_emoji_id")},
    party_current:Number(v("f_party_cur"))||0,
    party_max:Number(v("f_party_max"))||0,
    autostop_minutes:Number(v("f_autostop"))||0,
    quiet_hours:{enabled:v("f_quiet_on")==="1",start:v("f_quiet_start")||"23:00",end:v("f_quiet_end")||"07:00",
      days:[...document.querySelectorAll(".f_quiet_day")].filter(el=>el.checked).map(el=>Number(el.value))},
    place:place||{city:"",country:"",timezone:"",latitude:null,longitude:null},
    profile_schedule:schedRows.map(r=>{
      const e={time:r.time,profile:r.profile.trim()};
      if(r.days&&r.days.length<7)e.days=r.days;return e;}),
    rotator:{enabled:v("f_rot_on")==="1",interval_seconds:Math.max(15,Number(v("f_interval"))||60),entries,shuffle:v("f_rot_shuffle")==="1"},
    spotify:{enabled:!!document.getElementById("f_spotify_on")?.checked,fallback:v("f_spotify_fallback")||"keep",show_button:!!document.getElementById("f_spotify_btn")?.checked},
    playlist:{...(me?.config?.playlist||{}),enabled:!!document.getElementById("f_playlist_on")?.checked,shuffle:!!document.getElementById("f_playlist_shuffle")?.checked,show_button:document.getElementById("f_playlist_btn")?!!document.getElementById("f_playlist_btn").checked:true}
  };
}

function counter(id,max){
  const el=document.getElementById(id), c=document.getElementById("c_"+id);
  if(!el||!c)return;
  const n=el.value.length;
  c.textContent=n+" / "+max;
  c.className="count"+(n>max?" over":"");
}

let pvWeather={key:"",weather:"",temp:""};
// Identical to lib.js shuffleOrder (and local mode) so the preview shows
// the exact entry the heartbeat will post.
function shuffleOrderClient(count,cycleIndex,seed){
  if(count<=1)return Array.from({length:count},(_,i)=>i);
  const raw=(cycle)=>{
    let st=((seed>>>0)^Math.imul(cycle,0x9e3779b1))>>>0;
    const rng=()=>{st=(st+0x6d2b79f5)>>>0;let t=st;
      t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;};
    const o=Array.from({length:count},(_,i)=>i);
    for(let i=count-1;i>0;i--){const j=Math.floor(rng()*(i+1));
      const tmp=o[i];o[i]=o[j];o[j]=tmp;}
    return o;};
  const order=raw(cycleIndex);
  if(cycleIndex>0){
    const prevLast=count>2?raw(cycleIndex-1)[count-1]:raw(0)[count-1];
    if(order[0]===prevLast){const tmp=order[0];order[0]=order[1];order[1]=tmp;}
  }
  return order;
}
function weatherLabelClient(code){
  const c=Number(code);
  if(c===0)return "Clear sky"; if(c===1||c===2)return "Partly cloudy"; if(c===3)return "Overcast";
  if(c===45||c===48)return "Fog"; if([51,53,55,56,57].includes(c))return "Drizzle";
  if([61,63,65,66,67,80,81,82].includes(c))return "Rain";
  if([71,73,75,77,85,86].includes(c))return "Snow";
  if([95,96,99].includes(c))return "Thunderstorm"; return "";
}
async function fetchPreviewWeather(c){
  const p=c.place||{};
  if(p.latitude==null||p.longitude==null){pvWeather={key:"",weather:"",temp:""};return}
  const key=p.latitude+","+p.longitude;
  if(pvWeather.key===key)return;
  pvWeather={key,weather:"",temp:""};
  try{
    const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+p.latitude
      +"&longitude="+p.longitude+"&current=temperature_2m,weather_code");
    const j=await r.json();
    if(pvWeather.key!==key)return;
    pvWeather={key,weather:weatherLabelClient(j.current?.weather_code),
      temp:Number.isFinite(j.current?.temperature_2m)?Math.round(j.current.temperature_2m)+"°C":""};
    preview();
  }catch(e){}
}

function fillPreview(text,c){
  if(!text)return "";
  const now=Date.now(), started=me?.active&&me?.started_at?me.started_at:now;
  const tz=c?.place?.timezone||"UTC";
  let time="",date="",day="",hour=0;
  try{
    const parts=new Intl.DateTimeFormat("en-GB",{timeZone:tz,hour12:false,weekday:"long",
      year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(new Date(now));
    const g=t=>parts.find(x=>x.type===t)?.value||"";
    time=g("hour")+":"+g("minute"); date=g("year")+"-"+g("month")+"-"+g("day"); day=g("weekday"); hour=Number(g("hour"))%24;
  }catch(e){
    const d=new Date(now); time=d.toISOString().slice(11,16); date=d.toISOString().slice(0,10);
    day=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][d.getUTCDay()]; hour=d.getUTCHours();
  }
  const greeting=hour<5?"Good night":hour<12?"Good morning":hour<17?"Good afternoon":hour<21?"Good evening":"Good night";
  const dur=ms=>{const m=Math.max(0,Math.floor(ms/60000));return m<60?m+"m":Math.floor(m/60)+"h "+(m%60)+"m"};
  const daysUntil=d=>{const t=Date.parse(d+"T00:00:00Z");return Number.isFinite(t)?Math.ceil((t-now)/86400000):null};
  const bucket=Math.floor(now/120000);
  return String(text)
    .replace(/\\{random:([^}]*)\\}/g,(_,list)=>{const o=list.split(",").map(x=>x.trim()).filter(Boolean);
      if(!o.length)return ""; let h=bucket; for(const ch of list)h=(h*31+ch.charCodeAt(0))>>>0; return o[h%o.length]})
    .replace(/\\{countdown:(\\d{4}-\\d{2}-\\d{2})\\}/g,(_,d)=>{const n=daysUntil(d);
      return n===null?"":n>0?n+" days left":n===0?"today":(-n)+" days ago"})
    .replace(/\\{countup:(\\d{4}-\\d{2}-\\d{2})\\}/g,(_,d)=>{const n=daysUntil(d);return n===null?"":n<0?(-n)+" days":"0 days"})
    .replace(/\\{age:(\\d{4}-\\d{2}-\\d{2})\\}/g,(_,d)=>{const b=new Date(Date.parse(d+"T00:00:00Z"));
      if(isNaN(b))return ""; const n=new Date(now); let a=n.getUTCFullYear()-b.getUTCFullYear();
      if(n.getUTCMonth()<b.getUTCMonth()||(n.getUTCMonth()===b.getUTCMonth()&&n.getUTCDate()<b.getUTCDate()))a--;
      return String(Math.max(0,a))})
    .replaceAll("{time}",time).replaceAll("{date}",date).replaceAll("{day}",day)
    .replaceAll("{greeting}",greeting)
    .replaceAll("{city}",c?.place?.city||"").replaceAll("{country}",c?.place?.country||"")
    .replaceAll("{weather}",pvWeather.weather).replaceAll("{temp}",pvWeather.temp)
    .replaceAll("{elapsed}",dur(now-started)).replaceAll("{uptime}",dur(now-started))
    .replaceAll("{session}",dur(now-started))
    .replace(/\\s{2,}/g," ").trim();
}

function updateLiveBar(c){
  const rt=$("#rt_vals");
  if(!rt)return;
  const now=Date.now(), started=me?.active&&me?.started_at?me.started_at:now;
  const t=fillPreview("{time}",c), g=fillPreview("{greeting}",c);
  const w=pvWeather.weather?(pvWeather.weather+(pvWeather.temp?" · "+pvWeather.temp:"")):pvWeather.key?"Unavailable":"No city set";
  const up=fmtClock((now-started)/1000);
  rt.innerHTML='<span>Time: <b>'+esc(t)+'</b></span>'
    +'<span>Greeting: <b>'+esc(g)+'</b></span>'
    +'<span>Weather: <b>'+esc(w)+'</b></span>'
    +'<span>Session: <b>'+esc(up)+'</b></span>';
  PLACEHOLDERS.forEach((x,idx)=>{
    const el=document.getElementById("phv_"+idx);
    if(!el)return;
    const val=fillPreview(x[0],c);
    el.textContent=val||"—";
  });
}

function onPvImgErr(){
  const img=$("#pv_img"), key=$("#pv_imgkey");
  if(!img||!key)return;
  img.style.display="none";
  key.textContent="Image";
  key.classList.remove("hidden");
}

function updateThumbs(c){
  const t1=$("#th_f_large_image"), t2=$("#th_f_small_image");
  if(t1){
    if(/^https?:\\/\\//.test(c.large_image)){ if(t1.getAttribute("src")!==c.large_image)t1.src=c.large_image; t1.style.visibility="visible"; }
    else t1.style.visibility="hidden";
  }
  if(t2){
    if(/^https?:\\/\\//.test(c.small_image)){ if(t2.getAttribute("src")!==c.small_image)t2.src=c.small_image; t2.style.visibility="visible"; }
    else t2.style.visibility="hidden";
  }
}

// Mirror of server normalizeButtonLabel for the live preview: proper
// plain names, no emoji prefix.
function previewBtnLabel(label,url){
  const raw=String(label||"").trim();
  const aliases={yt:"YouTube",youtube:"YouTube",github:"GitHub",gh:"GitHub",discord:"Discord",twitter:"X",x:"X",insta:"Instagram",instagram:"Instagram",twitch:"Twitch",website:"Website",site:"Website",steam:"Steam",spotify:"Spotify",linkedin:"LinkedIn",telegram:"Telegram"};
  const key=raw.toLowerCase().replace(/[^a-z]/g,"");
  let name=aliases[key];
  if(!name&&(!raw||raw.length<=3||/^(link|click|click here|open|visit|go|here|profile|channel|page)$/i.test(raw))){
    try{const h=new URL(url).hostname.toLowerCase();
      const domains=[["youtube.com","YouTube"],["youtu.be","YouTube"],["github.com","GitHub"],["discord.com","Discord"],["discord.gg","Discord"],["twitter.com","X"],["x.com","X"],["instagram.com","Instagram"],["twitch.tv","Twitch"],["steampowered.com","Steam"],["steamcommunity.com","Steam"],["spotify.com","Spotify"],["linkedin.com","LinkedIn"],["t.me","Telegram"]];
      for(const [d,n] of domains)if(h===d||h.endsWith("."+d)){name=n;break;}
    }catch(e){}
  }
  return name||raw;
}

function preview(){
  if(view!=="dashboard"||!document.getElementById("f_name"))return;
  const c=collect();
  fetchPreviewWeather(c);
  updateThumbs(c);
  updateLiveBar(c);
  counter("f_name",128); counter("f_details",128); counter("f_state",128);
  counter("f_large_text",128); counter("f_small_text",128);
  counter("f_btn1",32); counter("f_btn2",32); counter("f_cs_msg",128);

  let rotNote="";
  const rot=c.rotator;
  if(rot.enabled&&rot.entries.length){
    const started=me.active&&me.started_at?me.started_at:Date.now();
    const iv=Math.max(15,rot.interval_seconds);
    const durs=rot.entries.map(e=>{const d=Number(e.duration_seconds);
      return Number.isFinite(d)&&d>=15?Math.min(d,86400):iv;});
    const cycleSec=durs.reduce((a,b)=>a+b,0);
    const elapsedSec=Math.max(0,Date.now()-started)/1000;
    let pos=elapsedSec%cycleSec;
    const order=rot.shuffle
      ?shuffleOrderClient(durs.length,Math.floor(elapsedSec/cycleSec),Math.floor(started/1000))
      :durs.map((_,i)=>i);
    let idx=order[order.length-1];
    for(const i of order){if(pos<durs[i]){idx=i;break;}pos-=durs[i];}
    const bothMode=c.mode==="both",bothCs=c.custom_status;
    Object.assign(c,rot.entries[idx]);
    if(bothMode){c.mode="both";c.custom_status=bothCs;}
    rotNote="Rotator "+(idx+1)+"/"+rot.entries.length+" · this one "+durs[idx]+"s"
      +(rot.shuffle?" · shuffle on":"");
  }

  const csMsg=fillPreview(c.custom_status.message,c);
  const csEmoji=c.custom_status.emoji_id
    ?'<img src="https://cdn.discordapp.com/emojis/'+esc(c.custom_status.emoji_id)+'.png?size=32" alt="">'
    :(c.custom_status.emoji_name?esc(c.custom_status.emoji_name):"");
  const csLine=(csEmoji||csMsg)?(csEmoji+(csEmoji&&csMsg?" ":"")+esc(csMsg)):"";
  $("#pv_custom").innerHTML=c.mode==="rpc"?"":csLine;
  $("#pv_act_wrap").style.display=c.mode==="custom"?"none":"";

  if(c.mode==="custom"){
    $("#pv_json").textContent=JSON.stringify({mode:"custom",emoji:c.custom_status.emoji_name||null,state:csMsg},null,2);
    return;
  }

  const verb=TYPES[c.type]||"Playing";
  const onLine=PLATFORM_LINE[c.platform]?" on "+PLATFORM_LINE[c.platform]:"";
  $("#pv_type").innerHTML=(PLATFORM_ICON[c.platform]||"")+"<span>"+esc(verb+onLine)+"</span>";
  const rName=fillPreview(c.name,c), rDetails=fillPreview(c.details,c), rState=fillPreview(c.state,c);
  $("#pv_name").textContent=rName;
  $("#pv_details").textContent=rDetails;
  $("#pv_state").textContent=rState+(c.party_max>0?(rState?" ":"")+"("+Math.min(c.party_current,c.party_max)+" of "+c.party_max+")":"");
  $("#pv_stream").textContent=c.type==="streaming"?c.stream_url:"";
  $("#pv_rot").textContent=rotNote;
  tickPreviewTime(c);

  const buttonsHtml=c.buttons.filter(b=>b.label&&/^https?:\\/\\//i.test(b.url)).map(b=>'<a class="pv-btn" href="'+esc(b.url||"#")+'" target="_blank" rel="noopener" title="'+esc(b.url)+'">'+esc(previewBtnLabel(b.label,b.url))+"</a>").join("");

  if($("#pv_btns").dataset.html!==buttonsHtml){$("#pv_btns").innerHTML=buttonsHtml;$("#pv_btns").dataset.html=buttonsHtml}
  const wrap=$("#pv_imgwrap"), img=$("#pv_img"), keyEl=$("#pv_imgkey"), small=$("#pv_small");
  if(/^https?:\\/\\//.test(c.large_image)){
    if(img.getAttribute("src")!==c.large_image){
      img.src=c.large_image; img.style.display="block"; keyEl.classList.add("hidden");
    }
    img.title=c.large_text||""; wrap.style.display="";
  }else if(c.large_image){
    img.removeAttribute("src"); img.style.display="none";
    keyEl.textContent=c.large_image; keyEl.classList.remove("hidden"); wrap.style.display="";
  }else{
    img.removeAttribute("src"); wrap.style.display="none";
  }
  if(/^https?:\\/\\//.test(c.small_image)&&wrap.style.display!=="none"){
    if(small.getAttribute("src")!==c.small_image)small.src=c.small_image; small.title=c.small_text||""; small.style.display="";
  }else{ small.removeAttribute("src"); small.style.display="none"; }

  $("#pv_json").textContent=JSON.stringify({
    sent:{
      name:rName, type:c.type, platform:c.platform,
      details:rDetails||undefined, state:rState||undefined,
      large_image:c.large_image||undefined,
      buttons:c.buttons.length?c.buttons:undefined,
      custom_status:c.mode==="both"&&(csMsg||c.custom_status.emoji_name)?{emoji:c.custom_status.emoji_name||null,state:csMsg}:undefined
    },
    discord_echoed:me?.echoed||null,
    discord_echoed_custom:me?.echoed_custom||null
  },null,2);

  const bnote=$("#btn_status_note");
  if(bnote){
    const hasBtns=c.buttons.some(b=>b.label&&b.url);
    if(!hasBtns) bnote.textContent="";
    else if(me?.active&&me?.echoed){
      if(me.echoed.buttons?.length) bnote.innerHTML="✓ Discord confirmed buttons (<code>"+esc(me.echoed.buttons.map(b=>b?.label||b).join(", "))+"</code>). Note: Discord hides your own buttons on your profile view — ask a friend or check an alt account (and try <b>Desktop</b> platform if console cards hide buttons).";
      else bnote.textContent="⚠ Note: Discord's Headless Sessions API stripped buttons from this activity echo (Discord limits buttons on cloud headless/console sessions; Local Desktop IPC mode shows buttons).";
    }else{
      bnote.textContent="Note: Discord hides Rich Presence buttons when viewing your own profile — friends/alt accounts see them.";
    }
  }
}

function fmtClock(sec){
  sec=Math.max(0,Math.floor(sec));
  const h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=sec%60;
  const mm=String(m).padStart(2,"0"), ss=String(s).padStart(2,"0");
  return h?h+":"+mm+":"+ss:mm+":"+ss;
}
function tickPreviewTime(c){
  const el=$("#pv_time"); if(!el)return;
  c=c||collect();
  const started=me?.active&&me?.started_at?me.started_at:Date.now();
  const padIcon='<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.7l.9 4.6A3 3 0 0 0 6 17.7c.8 0 1.6-.4 2.1-1L9.5 15h5l1.4 1.7c.5.6 1.3 1 2.1 1a3 3 0 0 0 3-2.4l.9-4.6A4.7 4.7 0 0 0 17.3 5ZM9 11H7.5v1.5H6V11H4.5V9.5H6V8h1.5v1.5H9V11Zm6.5 1a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm2.5-2a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>';
  if(c.countdown_minutes){
    const left=(started+c.countdown_minutes*60000-Date.now())/1000;
    el.innerHTML=padIcon+"<span>"+fmtClock(left)+" left</span>";
  }else if(c.timer){
    el.innerHTML=padIcon+"<span>"+fmtClock((Date.now()-started)/1000)+"</span>";
  }else el.innerHTML="";
}

// Tick only the visible page.
setInterval(()=>{
  if(view==="home") tickHomeTime();
  else if(view==="dashboard"&&document.getElementById("f_name")){
    preview();
  }
},1000);

// Check for a session change before merging data from another tab.
function sessionChanged(message){
  aiCancel();
  clearTimeout(autoTimer);clearTimeout(retryTimer);
  autoApply=false;
  if($("#chk_auto"))$("#chk_auto").checked=false;
  $("#msg").textContent=message;
  $("#top_status").className="pill";
  $("#top_status_txt").textContent="Disconnected";
  $("#pv_dot").className="presence";
  $("#pv_live_lbl").textContent="Draft";
  $("#pv_live_lbl").parentNode.className="pill";
  $("#rt_sync").textContent=message;
}
async function pollSession(){
  if(view==="home")return refreshHome();
  if(!me||saving||powering||aiBusy||aiRecorder||document.hidden||$("#question").open)return;
  try{
    const fresh=await api("/api/me");
    if(view!=="dashboard"||saving||powering||$("#question").open)return;
    if(fresh.profile.id!==me.profile.id){
      sessionChanged("Discord account changed. Reload to open the other account.");
      return;
    }
    if(fresh.config_version<me.config_version)return;
    if(JSON.stringify(me.profiles)!==JSON.stringify(fresh.profiles)){
      me.profiles=fresh.profiles;
      renderProfileChips();
      renderSchedList();
    }
    me.config_version=fresh.config_version;
    me.profile=fresh.profile;
    me.quiet=fresh.quiet;
    me.active=fresh.active; me.started_at=fresh.started_at; me.last_error=fresh.last_error;
    me.next_scheduled_switch=fresh.next_scheduled_switch; updateSchedNext();
    me.quiet_next=fresh.quiet_next; updateQuietNext();
    me.autostop_next=fresh.autostop_next; updateAutostopNext();
    if(fresh.echoed!==undefined)me.echoed=fresh.echoed;
    updateTopBar();
    if(!dirty){
      if(JSON.stringify(fresh.config)!==JSON.stringify(cfg)){
        loadDraft(fresh.config);
        renderDashboard();
      }
      $("#rt_sync").textContent=me.quiet?"Quiet hours":me.active?"Live on Discord":"Ready to start";
    }
    if($("#msg")){
      if(me.last_error)$("#msg").textContent=me.last_error;
      else if(!dirty)$("#msg").textContent="";
    }
    preview();
  }catch(e){
    if(view==="dashboard"&&e.status===401)sessionChanged("Session expired. Sign in again to reconnect.");
  }
}
setInterval(pollSession,15000);
document.addEventListener("visibilitychange",()=>{if(view==="dashboard")pollSession()});

function profileChipsHtml(){
  const names=me?.profiles||[];
  if(!names.length)return '<span class="subcard-hint">No profiles yet — set up a status, name it, save it.</span>';
  return names.map(n=>'<span class="chips" style="gap:2px">'
    +'<button type="button" class="chip" data-name="'+esc(n)+'" onclick="applyProfile(this.dataset.name)" title="Switch to this profile">'+esc(n)+'</button>'
    +'<button type="button" class="chip" data-name="'+esc(n)+'" onclick="renameProfile(this.dataset.name)" title="Rename profile" aria-label="Rename profile '+esc(n)+'">✎</button>'
    +'<button type="button" class="chip" data-name="'+esc(n)+'" onclick="duplicateProfile(this.dataset.name)" title="Duplicate profile" aria-label="Duplicate profile '+esc(n)+'">⧉</button>'
    +'<button type="button" class="chip" data-name="'+esc(n)+'" onclick="deleteProfile(this.dataset.name)" title="Delete profile" aria-label="Delete profile '+esc(n)+'">×</button>'
    +'</span>').join("");
}
function renderProfileChips(){ const el=$("#profile_chips"); if(el)el.innerHTML=profileChipsHtml(); }
async function toggleShare(enabled){
  const box=$("#chk_share");
  try{
    const d=await api("/api/share",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled})});
    me.share_enabled=d.share_enabled; me.share_path=d.share_path; me.config_version=d.config_version;
    refreshShareLinks();
    toast(enabled?"Share page is ON — copy your link and send it":"Share page is OFF — the link no longer works",true);
  }catch(e){
    if(box)box.checked=!enabled;
    toast(e.message,false);
  }
}
async function copyShareLink(){
  const link=location.origin+shareHref();
  try{ await navigator.clipboard.writeText(link); toast("Share link copied",true); }
  catch{ const el=$("#f_share_link"); if(el){el.select();document.execCommand("copy");} toast("Share link copied",true); }
}
const SHARE_THEMES=[["lavender","Lavender","#9d84f0"],["mint","Mint","#25b987"],["sky","Sky","#3f93e8"],["rose","Rose","#e46392"],["amber","Amber","#dd9426"],["mono","Mono","#9ca3af"]];
function shareTheme(){
  try{const t=localStorage.getItem("xyz_share_theme");
    return SHARE_THEMES.some(x=>x[0]===t)?t:"lavender"}catch{return "lavender"}
}
function avatarFrame(){try{const f=localStorage.getItem("xyz_avatar_frame");
  return AVATAR_FRAMES.some(x=>x[0]===f)?f:"none"}catch{return "none"}}
function shareThemeQuery(){const t=shareTheme(),f=avatarFrame(),q=[];
  if(t!=="lavender")q.push("theme="+t); if(f!=="none")q.push("frame="+f);
  return q.length?"?"+q.join("&"):""}
const AVATAR_FRAMES=[["none","None"],["ring","Ring"],["glow","Glow"],["rainbow","Rainbow"],["gold","Gold"]];
function avatarFramePickerHTML(){
  const cur=avatarFrame();
  return '<div class="accent-row" role="group" aria-label="Avatar frame">'
    +AVATAR_FRAMES.map(x=>'<button type="button" class="accent-swatch" data-avatar-frame="'+x[0]
      +'" aria-pressed="'+(x[0]===cur)+'" onclick="applyAvatarFrame(\\''+x[0]+'\\')">'+x[1]+'</button>').join("")+'</div>';
}
function applyAvatarFrame(f){
  const pick=AVATAR_FRAMES.some(x=>x[0]===f)?f:"none";
  try{localStorage.setItem("xyz_avatar_frame",pick)}catch{}
  document.querySelectorAll("[data-avatar-frame]").forEach(b=>
    b.setAttribute("aria-pressed",String(b.dataset.avatarFrame===pick)));
  refreshShareLinks();
  toast("Avatar frame: "+pick+" — copy the updated link",true);
}
function shareHref(){return (me?.share_path||"")+shareThemeQuery()}
function shareThemePickerHTML(){
  const cur=shareTheme();
  return '<div class="accent-row" role="group" aria-label="Share card theme">'
    +SHARE_THEMES.map(x=>'<button type="button" class="accent-swatch" data-share-theme="'+x[0]
      +'" aria-pressed="'+(x[0]===cur)+'" aria-label="'+x[1]+' share theme" onclick="applyShareTheme(\\''+x[0]+'\\')">'
      +'<i style="background:'+x[2]+'"></i>'+x[1]+'</button>').join("")+'</div>';
}
function refreshShareLinks(){
  const link=$("#f_share_link"); if(link)link.value=location.origin+shareHref();
  const prev=$("#f_share_preview"); if(prev)prev.href=shareHref();
  const embed=$("#f_embed_code"); if(embed)embed.value=embedSnippet();
  const badge=$("#f_badge_code"); if(badge)badge.value=badgeSnippet();
}
function applyShareTheme(t){
  const pick=SHARE_THEMES.some(x=>x[0]===t)?t:"lavender";
  try{localStorage.setItem("xyz_share_theme",pick)}catch{}
  document.querySelectorAll("[data-share-theme]").forEach(b=>
    b.setAttribute("aria-pressed",String(b.dataset.shareTheme===pick)));
  refreshShareLinks();
  toast("Share theme: "+pick+" — copy the updated link",true);
}
function embedSnippet(){
  const slug=String(me?.share_path||"").replace(/^\\\/u\\\//,"");
  return '<iframe src="'+location.origin+'/embed/'+slug+shareThemeQuery()+'" width="360" height="110" style="border:0" loading="lazy" title="My Discord status"></iframe>';
}
async function copyEmbedCode(){
  try{ await navigator.clipboard.writeText(embedSnippet()); toast("Embed code copied",true); }
  catch{ const el=$("#f_embed_code"); if(el){el.select();document.execCommand("copy");} toast("Embed code copied",true); }
}
function badgeSnippet(){
  const slug=String(me?.share_path||"").replace(/^\\/u\\//,"");
  return "[![My Discord status]("+location.origin+"/og/"+slug+".svg"+shareThemeQuery()+")]("+location.origin+"/u/"+slug+shareThemeQuery()+")";
}
async function copyBadgeCode(){
  try{ await navigator.clipboard.writeText(badgeSnippet()); toast("README badge copied",true); }
  catch{ const el=$("#f_badge_code"); if(el){el.select();document.execCommand("copy");} toast("README badge copied",true); }
}
async function saveShareSlug(){
  const slug=($("#f_share_slug")?.value||"").trim().toLowerCase();
  try{
    const d=await api("/api/share",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug})});
    me.share_slug=d.share_slug; me.share_path=d.share_path; me.config_version=d.config_version;
    refreshShareLinks();
    toast(slug?"Your link is now "+location.origin+d.share_path:"Link name cleared — username link is back",true);
  }catch(e){ toast(e.message,false); }
}
async function saveWebhook(){
  const url=($("#f_webhook_url")?.value||"").trim();
  try{
    const d=await api("/api/webhook",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url})});
    me.webhook_url=d.webhook_url; me.config_version=d.config_version;
    toast(url?"Webhook saved — it fires on start and stop":"Webhook removed",true);
  }catch(e){ toast(e.message,false); }
}
async function testWebhook(){
  try{ await api("/api/webhook/test",{method:"POST"}); toast("Test ping sent ✓",true); }
  catch(e){ toast(e.message,false); }
}
let anilistHits=[];
async function searchAniList(){
  const q=($("#f_anilist_q")?.value||"").trim();
  const box=$("#anilist_results");
  if(q.length<2){ toast("Type an anime name first",false); return; }
  if(box)box.innerHTML='<span class="subcard-hint">Searching AniList…</span>';
  try{
    const d=await api("/api/anilist?q="+encodeURIComponent(q));
    anilistHits=d.results||[];
    if(box)box.innerHTML=anilistHits.length?anilistHits.map((m,i)=>
      '<button type="button" class="chip" onclick="useAniList('+i+')" title="Put this on your status">'+esc(m.title)+(m.episodes?" · "+m.episodes+" ep":"")+'</button>').join("")
      :'<span class="subcard-hint">No anime found for that name.</span>';
  }catch(e){ if(box)box.innerHTML=""; toast(e.message,false); }
}
function useAniList(i){
  const m=anilistHits[i]; if(!m)return;
  setType("watching");
  setField("f_name",m.title);
  setField("f_details","Watching anime");
  setField("f_state",m.episodes?m.episodes+" episodes":"");
  if(m.cover){ setField("f_large_image",m.cover); setField("f_large_text",m.title); }
  markDirty(true); preview();
  toast('Status set to Watching '+m.title+' — press Start or Save',true);
}
async function useGitHubActivity(){
  const user=($("#f_github_user")?.value||"").trim();
  if(!user){ toast("Enter a GitHub username first",false); return; }
  try{
    const d=await api("/api/github?user="+encodeURIComponent(user));
    setType("playing");
    setField("f_name","Visual Studio Code");
    setField("f_details","Coding "+d.activity.repo);
    setField("f_state",d.activity.action+" on GitHub");
    markDirty(true); preview();
    toast("Status set from "+d.activity.repo+" — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
const EMOJI_PICKER=["🔥","🎮","🎧","💻","🌙","☀️","❄️","🌧️","⚡","❤️","😴","📚","☕","🚀","🎯","🏆","👑","💎","🌸","🐱"];
function pickEmoji(e){
  setField("f_cs_emoji",e); setField("f_cs_emoji_id","");
  markDirty(true); preview();
}
async function useWeatherStatus(){
  const q=($("#f_weather_city")?.value||"").trim()||place?.city||"";
  if(!q){ toast("Type a city first",false); return; }
  try{
    const d=await api("/api/weather?q="+encodeURIComponent(q));
    place={city:d.city,country:d.country,timezone:d.timezone,latitude:d.latitude,longitude:d.longitude};
    if(($("#f_mode")?.value||"rpc")==="rpc")setMode("both");
    setField("f_cs_msg","{weather}, {temp} in {city}");
    setField("f_cs_emoji",d.weather.is_day?"☀️":"🌙"); setField("f_cs_emoji_id","");
    markDirty(true); preview();
    toast(d.city+" now: "+d.weather.label+", "+d.weather.temp_c+"°C — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useSteamNowPlaying(){
  const who=($("#f_steam_profile")?.value||"").trim();
  if(!who){ toast("Enter a Steam profile first",false); return; }
  try{
    const d=await api("/api/steam?profile="+encodeURIComponent(who));
    const pr=d.profile;
    if(!pr.in_game){ toast(pr.name+" is not in a game right now"+(pr.privacy!=="public"?" (profile is "+pr.privacy+")":""),false); return; }
    setType("playing");
    setField("f_name",pr.game);
    setField("f_details","Playing on Steam");
    setField("f_state","");
    markDirty(true); preview();
    toast("Status set to "+pr.game+" — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useTwitchLive(){
  const channel=($("#f_twitch_channel")?.value||"").trim();
  if(!channel){ toast("Enter a Twitch channel first",false); return; }
  try{
    const d=await api("/api/twitch?channel="+encodeURIComponent(channel));
    const t=d.twitch;
    if(!t.live){ toast(t.display_name+" is not live right now",false); return; }
    setType("streaming");
    setField("f_name",t.game||"Twitch");
    setField("f_details",t.title);
    setField("f_state",t.viewers!=null?t.viewers.toLocaleString()+" watching":"Live on Twitch");
    setField("f_stream_url",t.url);
    if(t.avatar)setField("f_large_image",t.avatar);
    setField("f_btn1","Twitch"); setField("f_btn1u",t.url);
    markDirty(true); preview();
    toast(t.display_name+" is live — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useCalendarStatus(){
  const url=($("#f_calendar_url")?.value||"").trim();
  if(!url){ toast("Paste your calendar (.ics) URL first",false); return; }
  try{
    const d=await api("/api/calendar?url="+encodeURIComponent(url));
    const ev=d.events.current||d.events.next;
    if(!ev){ toast("No current or upcoming event in that calendar",false); return; }
    if(($("#f_mode")?.value||"rpc")==="rpc")setMode("both");
    const when=d.events.current?"Now: ":"Next: ";
    setField("f_cs_msg",when+ev.summary+(ev.location?" · "+ev.location:""));
    setField("f_cs_emoji","📅"); setField("f_cs_emoji_id","");
    markDirty(true); preview();
    toast(when+ev.summary+" — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useRssStatus(){
  const url=($("#f_rss_url")?.value||"").trim();
  if(!url){ toast("Paste an RSS feed URL first",false); return; }
  try{
    const d=await api("/api/rss?url="+encodeURIComponent(url));
    setType("watching");
    setField("f_name",d.feed.feed_title||"RSS");
    setField("f_details",d.feed.title);
    setField("f_state","Latest from the feed");
    if(d.feed.link){ setField("f_btn1","Read"); setField("f_btn1u",d.feed.link); }
    markDirty(true); preview();
    toast("Status set to the latest item — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useChessStatus(){
  const user=($("#f_chess_user")?.value||"").trim();
  const site=$("#f_chess_site")?.value||"lichess";
  if(!user){ toast("Enter your chess username first",false); return; }
  try{
    const d=await api("/api/chess?site="+site+"&user="+encodeURIComponent(user));
    const c=d.chess;
    setType("playing");
    setField("f_name","Chess");
    setField("f_details",c.ratings.slice(0,3).map(r=>r.mode+" "+r.rating).join(" · "));
    setField("f_state",c.username+" on "+c.site);
    setField("f_btn1",c.site); setField("f_btn1u",c.url);
    markDirty(true); preview();
    toast("Ratings set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useCodeforcesStatus(){
  const handle=($("#f_cf_handle")?.value||"").trim();
  if(!handle){ toast("Enter your Codeforces handle first",false); return; }
  try{
    const d=await api("/api/codeforces?handle="+encodeURIComponent(handle));
    const c=d.codeforces;
    if(c.rating==null){ toast(c.handle+" has no rated contests yet",false); return; }
    setType("playing");
    setField("f_name","Codeforces");
    setField("f_details","Rating "+c.rating+(c.rank?" · "+c.rank:""));
    setField("f_state",(c.max_rating!=null?"Max "+c.max_rating+" · ":"")+c.handle);
    if(c.avatar)setField("f_large_image",c.avatar);
    setField("f_btn1","Codeforces"); setField("f_btn1u",c.url);
    markDirty(true); preview();
    toast("Rating set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useLeetCodeStatus(){
  const user=($("#f_lc_user")?.value||"").trim();
  if(!user){ toast("Enter your LeetCode username first",false); return; }
  try{
    const d=await api("/api/leetcode?user="+encodeURIComponent(user));
    const l=d.leetcode;
    setType("playing");
    setField("f_name","LeetCode");
    setField("f_details",l.solved.all+" solved · E"+l.solved.easy+" M"+l.solved.medium+" H"+l.solved.hard);
    setField("f_state",l.ranking?"Global rank #"+l.ranking.toLocaleString():l.username+" on LeetCode");
    setField("f_btn1","LeetCode"); setField("f_btn1u",l.url);
    markDirty(true); preview();
    toast("Solved count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useLetterboxdStatus(){
  const user=($("#f_lb_user")?.value||"").trim();
  if(!user){ toast("Enter your Letterboxd username first",false); return; }
  try{
    const d=await api("/api/letterboxd?user="+encodeURIComponent(user));
    const f=d.film;
    setType("watching");
    setField("f_name",f.title);
    setField("f_details","Watched on Letterboxd"+(f.year?" · "+f.year:""));
    setField("f_state",f.rating!=null?"Rated "+f.rating+"/5":(f.watched_date?"Watched "+f.watched_date:""));
    if(f.poster){ setField("f_large_image",f.poster); setField("f_large_text",f.title); }
    if(f.url){ setField("f_btn1","Letterboxd"); setField("f_btn1u",f.url); }
    markDirty(true); preview();
    toast("Status set to "+f.title+" — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
let bookHits=[];
async function searchBooks(){
  const q=($("#f_book_q")?.value||"").trim();
  const box=$("#book_results");
  if(q.length<2){ toast("Type a book title first",false); return; }
  if(box)box.innerHTML='<span class="subcard-hint">Searching Open Library…</span>';
  try{
    const d=await api("/api/books?q="+encodeURIComponent(q));
    bookHits=d.results||[];
    if(box)box.innerHTML=bookHits.length?bookHits.map((b,i)=>
      '<button type="button" class="chip" onclick="useBook('+i+')" title="Put this on your status">'+esc(b.title)+(b.author?" · "+esc(b.author):"")+'</button>').join("")
      :'<span class="subcard-hint">No books found for that title.</span>';
  }catch(e){ if(box)box.innerHTML=""; toast(e.message,false); }
}
function useBook(i){
  const b=bookHits[i]; if(!b)return;
  setType("watching");
  setField("f_name",b.title);
  setField("f_details","Reading a book");
  setField("f_state",(b.author?"by "+b.author:"")+(b.year?" · "+b.year:""));
  if(b.cover){ setField("f_large_image",b.cover); setField("f_large_text",b.title); }
  if(b.url){ setField("f_btn1","Open Library"); setField("f_btn1u",b.url); }
  markDirty(true); preview();
  toast("Status set to Reading "+b.title+" — press Start or Save",true);
}
async function useDuolingoStatus(){
  const user=($("#f_duo_user")?.value||"").trim();
  if(!user){ toast("Enter your Duolingo username first",false); return; }
  try{
    const d=await api("/api/duolingo?user="+encodeURIComponent(user));
    const g=d.duolingo;
    setType("playing");
    setField("f_name","Duolingo");
    setField("f_details",g.streak+" day streak");
    setField("f_state",g.course?"Learning "+g.course+" · "+g.course_xp.toLocaleString()+" XP":g.total_xp.toLocaleString()+" total XP");
    setField("f_btn1","Duolingo"); setField("f_btn1u",g.url);
    markDirty(true); preview();
    toast("Streak set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useStackOverflowStatus(){
  const id=($("#f_so_id")?.value||"").trim();
  if(!id){ toast("Enter your Stack Overflow user id or profile URL first",false); return; }
  try{
    const d=await api("/api/stackoverflow?id="+encodeURIComponent(id));
    const so=d.stackoverflow;
    setType("playing");
    setField("f_name","Stack Overflow");
    setField("f_details",so.reputation.toLocaleString()+" reputation");
    setField("f_state",so.badges.gold+" gold · "+so.badges.silver+" silver · "+so.badges.bronze+" bronze");
    if(so.avatar)setField("f_large_image",so.avatar);
    if(so.url){ setField("f_btn1","Stack Overflow"); setField("f_btn1u",so.url); }
    markDirty(true); preview();
    toast("Reputation set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useNpmStatus(){
  const pkg=($("#f_npm_pkg")?.value||"").trim();
  if(!pkg){ toast("Enter an npm package name first",false); return; }
  try{
    const d=await api("/api/npm?package="+encodeURIComponent(pkg));
    const n=d.npm;
    setType("playing");
    setField("f_name",n.package);
    setField("f_details",n.downloads.toLocaleString()+" downloads last week");
    setField("f_state","on npm");
    setField("f_btn1","npm"); setField("f_btn1u",n.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useBlueskyStatus(){
  const handle=($("#f_bsky_handle")?.value||"").trim();
  if(!handle){ toast("Enter your Bluesky handle first",false); return; }
  try{
    const d=await api("/api/bluesky?handle="+encodeURIComponent(handle));
    const b=d.bluesky;
    setType("watching");
    setField("f_name","Bluesky");
    setField("f_details",b.text||("Latest post by "+b.name));
    setField("f_state","@"+b.handle+(b.likes?" · "+b.likes.toLocaleString()+" likes":""));
    if(b.avatar)setField("f_large_image",b.avatar);
    setField("f_btn1","Bluesky"); setField("f_btn1u",b.url);
    markDirty(true); preview();
    toast("Latest post set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useDevToStatus(){
  const user=($("#f_devto_user")?.value||"").trim();
  if(!user){ toast("Enter your DEV username first",false); return; }
  try{
    const d=await api("/api/devto?user="+encodeURIComponent(user));
    const a=d.article;
    setType("watching");
    setField("f_name",a.title);
    setField("f_details","Reading on DEV");
    setField("f_state",a.reactions.toLocaleString()+" reactions · "+a.comments.toLocaleString()+" comments");
    if(a.cover){ setField("f_large_image",a.cover); setField("f_large_text",a.title); }
    if(a.url){ setField("f_btn1","DEV"); setField("f_btn1u",a.url); }
    markDirty(true); preview();
    toast("Latest article set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useYouTubeStatus(){
  const channel=($("#f_yt_channel")?.value||"").trim();
  if(!channel){ toast("Enter your YouTube channel id or channel URL first",false); return; }
  try{
    const d=await api("/api/youtube?channel="+encodeURIComponent(channel));
    const v=d.video;
    setType("watching");
    setField("f_name",v.title);
    setField("f_details",v.channel?"Latest from "+v.channel:"Latest video");
    setField("f_state","on YouTube");
    if(v.thumbnail){ setField("f_large_image",v.thumbnail); setField("f_large_text",v.title); }
    setField("f_btn1","YouTube"); setField("f_btn1u",v.url);
    markDirty(true); preview();
    toast("Latest video set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}

async function useHackerNewsStatus(){
  const user=($("#f_hn_user")?.value||"").trim();
  if(!user){ toast("Enter your Hacker News username first",false); return; }
  try{
    const d=await api("/api/hackernews?user="+encodeURIComponent(user));
    const h=d.hackernews;
    setType("playing");
    setField("f_name","Hacker News");
    setField("f_details",h.karma.toLocaleString()+" karma");
    setField("f_state",h.submissions.toLocaleString()+" submissions");
    setField("f_btn1","Hacker News"); setField("f_btn1u",h.url);
    markDirty(true); preview();
    toast("Karma set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function usePyPiStatus(){
  const pkg=($("#f_pypi_pkg")?.value||"").trim();
  if(!pkg){ toast("Enter a PyPI package name first",false); return; }
  try{
    const d=await api("/api/pypi?package="+encodeURIComponent(pkg));
    const p=d.pypi;
    setType("playing");
    setField("f_name",p.package);
    setField("f_details",p.last_week.toLocaleString()+" downloads last week");
    setField("f_state","on PyPI");
    setField("f_btn1","PyPI"); setField("f_btn1u",p.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useCratesStatus(){
  const crate=($("#f_crate_name")?.value||"").trim();
  if(!crate){ toast("Enter a crates.io crate name first",false); return; }
  try{
    const d=await api("/api/crates?crate="+encodeURIComponent(crate));
    const c=d.crates;
    setType("playing");
    setField("f_name",c.name);
    setField("f_details",c.recent_downloads
      ? c.recent_downloads.toLocaleString()+" downloads in 90 days"
      : c.downloads.toLocaleString()+" downloads");
    setField("f_state",(c.version?"v"+c.version+" · ":"")
      +c.downloads.toLocaleString()+" total on crates.io");
    setField("f_btn1","crates.io"); setField("f_btn1u",c.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useDockerStatus(){
  const image=($("#f_docker_image")?.value||"").trim();
  if(!image){ toast("Enter a Docker Hub image first",false); return; }
  try{
    const d=await api("/api/docker?image="+encodeURIComponent(image));
    const dk=d.docker;
    setType("playing");
    setField("f_name",dk.namespace==="library"?dk.name:dk.namespace+"/"+dk.name);
    setField("f_details",dk.pulls.toLocaleString()+" pulls on Docker Hub");
    setField("f_state",dk.stars.toLocaleString()+" stars");
    setField("f_btn1","Docker Hub"); setField("f_btn1u",dk.url);
    markDirty(true); preview();
    toast("Pull count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useWikipediaStatus(){
  const user=($("#f_wiki_user")?.value||"").trim();
  if(!user){ toast("Enter your Wikipedia username first",false); return; }
  try{
    const d=await api("/api/wikipedia?user="+encodeURIComponent(user));
    const w=d.wikipedia;
    setType("playing");
    setField("f_name","Wikipedia");
    setField("f_details",w.edits.toLocaleString()+" edits");
    setField("f_state",w.since?"Editor since "+w.since:"Wikipedia editor");
    setField("f_btn1","Wikipedia"); setField("f_btn1u",w.url);
    markDirty(true); preview();
    toast("Edit count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}

async function useMastodonStatus(){
  const handle=($("#f_masto_handle")?.value||"").trim();
  if(!handle){ toast("Enter your Mastodon handle first",false); return; }
  try{
    const d=await api("/api/mastodon?handle="+encodeURIComponent(handle));
    const m=d.mastodon;
    setType("playing");
    setField("f_name","Mastodon");
    setField("f_details",m.text||"Latest post");
    setField("f_state","@"+m.handle+" · "+m.favourites.toLocaleString()+" favourites");
    if(m.avatar)setField("f_large",m.avatar);
    setField("f_btn1","Mastodon"); setField("f_btn1u",m.url);
    markDirty(true); preview();
    toast("Latest post set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useHuggingFaceStatus(){
  const name=($("#f_hf_name")?.value||"").trim();
  if(!name){ toast("Enter your Hugging Face name first",false); return; }
  try{
    const d=await api("/api/huggingface?name="+encodeURIComponent(name));
    const h=d.huggingface;
    setType("playing");
    setField("f_name","Hugging Face");
    setField("f_details",h.followers.toLocaleString()+" followers");
    setField("f_state",h.models.toLocaleString()+" models · "+h.spaces.toLocaleString()+" Spaces");
    setField("f_btn1","Hugging Face"); setField("f_btn1u",h.url);
    markDirty(true); preview();
    toast("Followers set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useFirefoxStatus(){
  const addon=($("#f_ff_addon")?.value||"").trim();
  if(!addon){ toast("Enter your Firefox add-on slug first",false); return; }
  try{
    const d=await api("/api/firefox?addon="+encodeURIComponent(addon));
    const f=d.firefox;
    setType("playing");
    setField("f_name",f.name);
    setField("f_details",f.daily_users.toLocaleString()+" daily users");
    setField("f_state",f.weekly_downloads.toLocaleString()+" downloads this week"
      +(f.rating?" · "+f.rating+" rating":""));
    setField("f_btn1","Firefox Add-ons"); setField("f_btn1u",f.url);
    markDirty(true); preview();
    toast("User count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useWordPressStatus(){
  const plugin=($("#f_wp_plugin")?.value||"").trim();
  if(!plugin){ toast("Enter your WordPress plugin slug first",false); return; }
  try{
    const d=await api("/api/wordpress?plugin="+encodeURIComponent(plugin));
    const w=d.wordpress;
    setType("playing");
    setField("f_name",w.name);
    setField("f_details",w.active_installs.toLocaleString()+"+ active installs");
    setField("f_state",(w.rating?w.rating+"% rating":"WordPress plugin")
      +(w.version?" · v"+w.version:""));
    setField("f_btn1","WordPress.org"); setField("f_btn1u",w.url);
    markDirty(true); preview();
    toast("Install count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useRubyGemsStatus(){
  const gem=($("#f_gem_name")?.value||"").trim();
  if(!gem){ toast("Enter a RubyGems gem name first",false); return; }
  try{
    const d=await api("/api/rubygems?gem="+encodeURIComponent(gem));
    const g=d.rubygems;
    setType("playing");
    setField("f_name",g.name);
    setField("f_details",g.downloads.toLocaleString()+" downloads");
    setField("f_state",(g.version?"v"+g.version+" · ":"")
      +g.version_downloads.toLocaleString()+" for this version on RubyGems");
    setField("f_btn1","RubyGems"); setField("f_btn1u",g.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}

async function useGitLabStatus(){
  const project=($("#f_gitlab_project")?.value||"").trim();
  if(!project){ toast("Enter a GitLab project first",false); return; }
  try{
    const d=await api("/api/gitlab?project="+encodeURIComponent(project));
    const g=d.gitlab;
    setType("playing");
    setField("f_name",g.name);
    setField("f_details",g.stars.toLocaleString()+" stars");
    setField("f_state",g.forks.toLocaleString()+" forks on GitLab");
    setField("f_btn1","GitLab"); setField("f_btn1u",g.url);
    markDirty(true); preview();
    toast("Star count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function usePackagistStatus(){
  const pkg=($("#f_packagist_pkg")?.value||"").trim();
  if(!pkg){ toast("Enter a Packagist package first",false); return; }
  try{
    const d=await api("/api/packagist?package="+encodeURIComponent(pkg));
    const p=d.packagist;
    setType("playing");
    setField("f_name",p.name);
    setField("f_details",p.downloads.toLocaleString()+" downloads");
    setField("f_state",p.monthly.toLocaleString()+" this month on Packagist"
      +(p.stars?" · "+p.stars.toLocaleString()+" GitHub stars":""));
    setField("f_btn1","Packagist"); setField("f_btn1u",p.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useNuGetStatus(){
  const pkg=($("#f_nuget_pkg")?.value||"").trim();
  if(!pkg){ toast("Enter a NuGet package id first",false); return; }
  try{
    const d=await api("/api/nuget?package="+encodeURIComponent(pkg));
    const n=d.nuget;
    setType("playing");
    setField("f_name",n.name);
    setField("f_details",n.downloads.toLocaleString()+" downloads");
    setField("f_state",(n.version?"v"+n.version+" · ":"")+"on NuGet");
    setField("f_btn1","NuGet"); setField("f_btn1u",n.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useHomebrewStatus(){
  const formula=($("#f_brew_formula")?.value||"").trim();
  if(!formula){ toast("Enter a Homebrew formula first",false); return; }
  try{
    const d=await api("/api/homebrew?formula="+encodeURIComponent(formula));
    const h=d.homebrew;
    setType("playing");
    setField("f_name",h.name);
    setField("f_details",h.installs30d.toLocaleString()+" installs in 30 days");
    setField("f_state",h.desc||"Homebrew formula");
    setField("f_btn1","Homebrew"); setField("f_btn1u",h.url);
    markDirty(true); preview();
    toast("Install count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useCodebergStatus(){
  const user=($("#f_codeberg_user")?.value||"").trim();
  if(!user){ toast("Enter your Codeberg username first",false); return; }
  try{
    const d=await api("/api/codeberg?user="+encodeURIComponent(user));
    const c=d.codeberg;
    setType("playing");
    setField("f_name","Codeberg");
    setField("f_details",c.followers.toLocaleString()+" followers");
    setField("f_state","@"+c.login+" · "+c.following.toLocaleString()+" following");
    setField("f_btn1","Codeberg"); setField("f_btn1u",c.url);
    markDirty(true); preview();
    toast("Follower count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useDiscordInviteStatus(){
  const invite=($("#f_discord_invite")?.value||"").trim();
  if(!invite){ toast("Paste your Discord invite link first",false); return; }
  try{
    const d=await api("/api/discord-invite?invite="+encodeURIComponent(invite));
    const s=d.discord;
    setType("playing");
    setField("f_name",s.name);
    setField("f_details",s.members.toLocaleString()+" members");
    setField("f_state",s.online.toLocaleString()+" online on Discord");
    setField("f_btn1","Join Discord"); setField("f_btn1u",s.url);
    markDirty(true); preview();
    toast("Member count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useOpenVsxStatus(){
  const ext=($("#f_openvsx_ext")?.value||"").trim();
  if(!ext){ toast("Enter an Open VSX extension first",false); return; }
  try{
    const d=await api("/api/openvsx?extension="+encodeURIComponent(ext));
    const o=d.openvsx;
    setType("playing");
    setField("f_name",o.name);
    setField("f_details",o.downloads.toLocaleString()+" downloads");
    setField("f_state",(o.version?"v"+o.version+" · ":"")
      +(o.rating?o.rating+" stars on Open VSX":"on Open VSX"));
    setField("f_btn1","Open VSX"); setField("f_btn1u",o.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useFlathubStatus(){
  const app=($("#f_flathub_app")?.value||"").trim();
  if(!app){ toast("Enter a Flathub app id first",false); return; }
  try{
    const d=await api("/api/flathub?app="+encodeURIComponent(app));
    const f=d.flathub;
    setType("playing");
    setField("f_name",f.name);
    setField("f_details",f.installs.toLocaleString()+" installs");
    setField("f_state",f.installs_last_day
      ? f.installs_last_day.toLocaleString()+" installs in the last day on Flathub"
      : "on Flathub");
    setField("f_btn1","Flathub"); setField("f_btn1u",f.url);
    markDirty(true); preview();
    toast("Install count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useJetBrainsStatus(){
  const plugin=($("#f_jetbrains_plugin")?.value||"").trim();
  if(!plugin){ toast("Enter a JetBrains plugin id or URL first",false); return; }
  try{
    const d=await api("/api/jetbrains?plugin="+encodeURIComponent(plugin));
    const j=d.jetbrains;
    setType("playing");
    setField("f_name",j.name);
    setField("f_details",j.downloads.toLocaleString()+" downloads");
    setField("f_state","on JetBrains Marketplace");
    setField("f_btn1","JetBrains"); setField("f_btn1u",j.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useAtCoderStatus(){
  const user=($("#f_atcoder_user")?.value||"").trim();
  if(!user){ toast("Enter your AtCoder username first",false); return; }
  try{
    const d=await api("/api/atcoder?user="+encodeURIComponent(user));
    const a=d.atcoder;
    setType("playing");
    setField("f_name","AtCoder");
    setField("f_details",a.rating.toLocaleString()+" rating");
    setField("f_state","@"+a.user+" · best "+a.max_rating.toLocaleString()
      +" · "+a.contests.toLocaleString()+" rated contests");
    setField("f_btn1","AtCoder"); setField("f_btn1u",a.url);
    markDirty(true); preview();
    toast("Rating set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useModrinthStatus(){
  const project=($("#f_modrinth_project")?.value||"").trim();
  if(!project){ toast("Enter your Modrinth project first",false); return; }
  try{
    const d=await api("/api/modrinth?project="+encodeURIComponent(project));
    const m=d.modrinth;
    setType("playing");
    setField("f_name",m.title);
    setField("f_details",m.downloads.toLocaleString()+" downloads");
    setField("f_state",m.followers.toLocaleString()+" followers on Modrinth");
    if(m.icon) setField("f_large_image",m.icon);
    setField("f_btn1","Modrinth"); setField("f_btn1u",m.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useMinecraftStatus(){
  const server=($("#f_minecraft_server")?.value||"").trim();
  if(!server){ toast("Enter a Minecraft server address first",false); return; }
  try{
    const d=await api("/api/minecraft?server="+encodeURIComponent(server));
    const m=d.minecraft;
    if(!m.online){ toast("That server is offline right now",false); return; }
    setType("playing");
    setField("f_name","Minecraft");
    setField("f_details",m.players.toLocaleString()+" players online");
    setField("f_state",m.address+(m.version?" · "+m.version:""));
    markDirty(true); preview();
    toast("Player count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useAurStatus(){
  const pkg=($("#f_aur_package")?.value||"").trim();
  if(!pkg){ toast("Enter your AUR package first",false); return; }
  try{
    const d=await api("/api/aur?package="+encodeURIComponent(pkg));
    const a=d.aur;
    setType("playing");
    setField("f_name",a.name);
    setField("f_details",a.votes.toLocaleString()+" AUR votes");
    setField("f_state","popularity "+a.popularity+(a.version?" · v"+a.version:""));
    setField("f_btn1","AUR"); setField("f_btn1u",a.url);
    markDirty(true); preview();
    toast("Vote count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useKickStatus(){
  const channel=($("#f_kick_channel")?.value||"").trim();
  if(!channel){ toast("Enter your Kick channel first",false); return; }
  try{
    const d=await api("/api/kick?channel="+encodeURIComponent(channel));
    const k=d.kick;
    if(k.live){
      setType("streaming");
      setField("f_name",k.username);
      setField("f_details",k.title||"Live on Kick");
      setField("f_state",k.viewers.toLocaleString()+" watching");
    }else{
      setType("watching");
      setField("f_name",k.username);
      setField("f_details",k.followers.toLocaleString()+" followers");
      setField("f_state","on Kick");
    }
    setField("f_btn1","Kick"); setField("f_btn1u",k.url);
    markDirty(true); preview();
    toast("Channel set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useMixcloudStatus(){
  const user=($("#f_mixcloud_user")?.value||"").trim();
  if(!user){ toast("Enter your Mixcloud username first",false); return; }
  try{
    const d=await api("/api/mixcloud?user="+encodeURIComponent(user));
    const m=d.mixcloud;
    setType("listening");
    setField("f_name",m.name);
    setField("f_details",m.followers.toLocaleString()+" followers");
    setField("f_state",m.shows.toLocaleString()+" shows on Mixcloud");
    setField("f_btn1","Mixcloud"); setField("f_btn1u",m.url);
    markDirty(true); preview();
    toast("Followers set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useDailymotionStatus(){
  const user=($("#f_dailymotion_user")?.value||"").trim();
  if(!user){ toast("Enter your Dailymotion username first",false); return; }
  try{
    const d=await api("/api/dailymotion?user="+encodeURIComponent(user));
    const m=d.dailymotion;
    setType("watching");
    setField("f_name",m.name);
    setField("f_details",m.followers.toLocaleString()+" followers");
    setField("f_state",m.videos.toLocaleString()+" videos · "+m.views.toLocaleString()+" views");
    if(m.avatar) setField("f_large_image",m.avatar);
    setField("f_btn1","Dailymotion"); setField("f_btn1u",m.url);
    markDirty(true); preview();
    toast("Channel set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useHexStatus(){
  const pkg=($("#f_hex_package")?.value||"").trim();
  if(!pkg){ toast("Enter your Hex.pm package first",false); return; }
  try{
    const d=await api("/api/hex?package="+encodeURIComponent(pkg));
    const h=d.hex;
    setType("playing");
    setField("f_name",h.name);
    setField("f_details",h.downloads.toLocaleString()+" downloads");
    setField("f_state",h.week.toLocaleString()+" this week on Hex.pm"+(h.version?" · v"+h.version:""));
    setField("f_btn1","Hex.pm"); setField("f_btn1u",h.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function usePubDevStatus(){
  const pkg=($("#f_pubdev_package")?.value||"").trim();
  if(!pkg){ toast("Enter your pub.dev package first",false); return; }
  try{
    const d=await api("/api/pubdev?package="+encodeURIComponent(pkg));
    const p=d.pubdev;
    setType("playing");
    setField("f_name",p.name);
    setField("f_details",p.likes.toLocaleString()+" likes on pub.dev");
    setField("f_state",p.downloads30.toLocaleString()+" downloads in 30 days");
    setField("f_btn1","pub.dev"); setField("f_btn1u",p.url);
    markDirty(true); preview();
    toast("Package set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useTerraformStatus(){
  const mod=($("#f_terraform_module")?.value||"").trim();
  if(!mod){ toast("Enter your Terraform module first",false); return; }
  try{
    const d=await api("/api/terraform?module="+encodeURIComponent(mod));
    const t=d.terraform;
    setType("playing");
    setField("f_name",t.namespace+"/"+t.name);
    setField("f_details",t.downloads.toLocaleString()+" downloads");
    setField("f_state","Terraform module for "+t.provider+(t.version?" · v"+t.version:""));
    setField("f_btn1","Terraform Registry"); setField("f_btn1u",t.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useHangarStatus(){
  const project=($("#f_hangar_project")?.value||"").trim();
  if(!project){ toast("Enter your Hangar project first",false); return; }
  try{
    const d=await api("/api/hangar?project="+encodeURIComponent(project));
    const h=d.hangar;
    setType("playing");
    setField("f_name",h.name);
    setField("f_details",h.downloads.toLocaleString()+" downloads");
    setField("f_state",h.stars.toLocaleString()+" stars on Hangar");
    setField("f_btn1","Hangar"); setField("f_btn1u",h.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useSpigotStatus(){
  const resource=($("#f_spigot_resource")?.value||"").trim();
  if(!resource){ toast("Enter your SpigotMC resource first",false); return; }
  try{
    const d=await api("/api/spigot?resource="+encodeURIComponent(resource));
    const s=d.spigot;
    setType("playing");
    setField("f_name",s.name);
    setField("f_details",s.downloads.toLocaleString()+" downloads");
    setField("f_state",(s.rating?s.rating+" rating ("+s.ratingCount.toLocaleString()+") · ":"")+s.likes.toLocaleString()+" likes on SpigotMC");
    setField("f_btn1","SpigotMC"); setField("f_btn1u",s.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useAudiusStatus(){
  const user=($("#f_audius_user")?.value||"").trim();
  if(!user){ toast("Enter your Audius handle first",false); return; }
  try{
    const d=await api("/api/audius?user="+encodeURIComponent(user));
    const a=d.audius;
    setType("listening");
    setField("f_name",a.name);
    setField("f_details",a.followers.toLocaleString()+" followers on Audius");
    setField("f_state",a.tracks.toLocaleString()+" tracks");
    if(a.avatar) setField("f_large",a.avatar);
    setField("f_btn1","Audius"); setField("f_btn1u",a.url);
    markDirty(true); preview();
    toast("Audius set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useINaturalistStatus(){
  const user=($("#f_inat_user")?.value||"").trim();
  if(!user){ toast("Enter your iNaturalist login first",false); return; }
  try{
    const d=await api("/api/inaturalist?user="+encodeURIComponent(user));
    const n=d.inaturalist;
    setType("playing");
    setField("f_name",n.name);
    setField("f_details",n.observations.toLocaleString()+" observations");
    setField("f_state",n.species.toLocaleString()+" species · "+n.identifications.toLocaleString()+" identifications on iNaturalist");
    if(n.avatar) setField("f_large",n.avatar);
    setField("f_btn1","iNaturalist"); setField("f_btn1u",n.url);
    markDirty(true); preview();
    toast("Observations set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useOpenCollectiveStatus(){
  const collective=($("#f_oc_collective")?.value||"").trim();
  if(!collective){ toast("Enter your Open Collective slug first",false); return; }
  try{
    const d=await api("/api/opencollective?collective="+encodeURIComponent(collective));
    const o=d.opencollective;
    setType("playing");
    setField("f_name",o.slug);
    setField("f_details",o.backers.toLocaleString()+" backers on Open Collective");
    setField("f_state",(o.balance/100).toLocaleString(undefined,{style:"currency",currency:o.currency})+" balance");
    setField("f_btn1","Open Collective"); setField("f_btn1u",o.url);
    markDirty(true); preview();
    toast("Collective set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function usePuppetStatus(){
  const mod=($("#f_puppet_module")?.value||"").trim();
  if(!mod){ toast("Enter your Puppet module first",false); return; }
  try{
    const d=await api("/api/puppet?module="+encodeURIComponent(mod));
    const p=d.puppet;
    setType("playing");
    setField("f_name",p.slug);
    setField("f_details",p.downloads.toLocaleString()+" downloads");
    setField("f_state",p.followers.toLocaleString()+" followers on Puppet Forge"+(p.version?" · v"+p.version:""));
    setField("f_btn1","Puppet Forge"); setField("f_btn1u",p.url);
    markDirty(true); preview();
    toast("Download count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useGitHubUserStatus(){
  const user=($("#f_github_user")?.value||"").trim();
  if(!user){ toast("Enter your GitHub username first",false); return; }
  try{
    const d=await api("/api/github-user?user="+encodeURIComponent(user));
    const g=d.github;
    setType("playing");
    setField("f_name",g.name);
    setField("f_details",g.followers.toLocaleString()+" followers on GitHub");
    setField("f_state",g.repos.toLocaleString()+" public repos · "+g.following.toLocaleString()+" following");
    if(g.avatar) setField("f_large",g.avatar);
    setField("f_btn1","GitHub"); setField("f_btn1u",g.url);
    markDirty(true); preview();
    toast("GitHub set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useTetrioStatus(){
  const user=($("#f_tetrio_user")?.value||"").trim();
  if(!user){ toast("Enter your TETR.IO username first",false); return; }
  try{
    const d=await api("/api/tetrio?user="+encodeURIComponent(user));
    const t=d.tetrio;
    setType("playing");
    setField("f_name","TETR.IO");
    setField("f_details",t.xp.toLocaleString()+" XP");
    setField("f_state",t.gamesPlayed.toLocaleString()+" games played · "+t.gamesWon.toLocaleString()+" won");
    if(t.avatar) setField("f_large",t.avatar);
    setField("f_btn1","TETR.IO"); setField("f_btn1u",t.url);
    markDirty(true); preview();
    toast("TETR.IO set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useJsrStatus(){
  const pkg=($("#f_jsr_package")?.value||"").trim();
  if(!pkg){ toast("Enter your JSR package first",false); return; }
  try{
    const d=await api("/api/jsr?package="+encodeURIComponent(pkg));
    const j=d.jsr;
    setType("playing");
    setField("f_name","@"+j.scope+"/"+j.name);
    setField("f_details",j.score+" score on JSR");
    setField("f_state",j.dependents.toLocaleString()+" dependents"+(j.latestVersion?" · v"+j.latestVersion:""));
    setField("f_btn1","JSR"); setField("f_btn1u",j.url);
    markDirty(true); preview();
    toast("Package score set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useWpThemeStatus(){
  const theme=($("#f_wptheme_slug")?.value||"").trim();
  if(!theme){ toast("Enter your WordPress theme first",false); return; }
  try{
    const d=await api("/api/wp-theme?theme="+encodeURIComponent(theme));
    const t=d.theme;
    setType("playing");
    setField("f_name",t.name);
    setField("f_details",t.activeInstalls.toLocaleString()+"+ active installs");
    setField("f_state",t.downloaded.toLocaleString()+" downloads on WordPress.org"+(t.rating?" · "+t.rating+" rating":""));
    if(t.screenshot) setField("f_large",t.screenshot);
    setField("f_btn1","WordPress.org"); setField("f_btn1u",t.url);
    markDirty(true); preview();
    toast("Install count set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function useOgsStatus(){
  const user=($("#f_ogs_user")?.value||"").trim();
  if(!user){ toast("Enter your OGS username first",false); return; }
  try{
    const d=await api("/api/ogs?user="+encodeURIComponent(user));
    const o=d.ogs;
    setType("playing");
    setField("f_name","Online Go");
    setField("f_details",o.rating.toLocaleString()+" rating on OGS");
    setField("f_state","±"+o.deviation+" deviation");
    if(o.avatar) setField("f_large",o.avatar);
    setField("f_btn1","OGS"); setField("f_btn1u",o.url);
    markDirty(true); preview();
    toast("Rating set — press Start or Save",true);
  }catch(e){ toast(e.message,false); }
}
async function importBackupUrl(){
  const url=($("#f_backup_url")?.value||"").trim();
  if(!url){ toast("Paste the backup JSON URL first",false); return; }
  if(!await ask("Replace your current setup and all profiles with the backup at this URL?","Import backup"))return;
  try{
    clearTimeout(autoTimer);clearTimeout(retryTimer);
    const d=await api("/api/backup/import-url",{method:"POST",
      headers:{"Content-Type":"application/json"},body:JSON.stringify({url})});
    cfg=d.config; me.config_version=d.config_version; me.profiles=d.profiles; me.active=d.active; me.quiet=!!d.quiet; me.last_error=d.last_error||null;
    if(d.echoed!==undefined)me.echoed=d.echoed;
    me.autostop_next=null;
    loadDraft(cfg);
    activeTab="activity";renderDashboard(); markDirty(false);
    toast(d.applied?"Backup imported and live ✓":"Backup imported ✓",true);
    if(d.last_error)$("#msg").textContent=d.last_error;
  }catch(e){ toast(e.message,false); }
}
function detectCity(){
  if(!navigator.geolocation){ toast("Your browser does not support location",false); return; }
  toast("Asking your browser for location…",true);
  navigator.geolocation.getCurrentPosition(async(pos)=>{
    try{
      const d=await api("/api/reverse?lat="+pos.coords.latitude+"&lon="+pos.coords.longitude);
      place={city:d.city,country:d.country,
        timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",
        latitude:d.latitude,longitude:d.longitude};
      const st=$("#city_status"); if(st)st.textContent=d.city+", "+d.country+" · "+place.timezone;
      markDirty(true); preview();
      toast("City set to "+d.city+" — press Save",true);
    }catch(e){ toast(e.message,false); }
  },()=>toast("Location was not allowed — search your city instead",false),
  {timeout:10000,maximumAge:600000});
}
async function generateApiToken(){
  if(me.api_token?.exists && !await ask("Generate a new token? The old token stops working at once.","Regenerate"))return;
  try{
    const d=await api("/api/token",{method:"POST"});
    me.api_token={exists:true,created_at:d.created_at}; me.config_version=d.config_version;
    const box=$("#api_token_once"),input=$("#f_api_token"),state=$("#api_token_state");
    if(box)box.style.display=""; if(input)input.value=d.token;
    if(state)state.textContent="Token active since "+new Date(d.created_at).toLocaleDateString();
    toast("Token created — copy it now, it is shown only once",true);
  }catch(e){ toast(e.message,false); }
}
async function revokeApiToken(){
  if(!await ask("Revoke your API token? Anything using it stops working.","Revoke"))return;
  try{
    const d=await api("/api/token",{method:"DELETE"});
    me.api_token=d.api_token; me.config_version=d.config_version;
    const box=$("#api_token_once"),input=$("#f_api_token"),state=$("#api_token_state");
    if(box)box.style.display="none"; if(input)input.value="";
    if(state)state.textContent="No token yet";
    toast("API token revoked",true);
  }catch(e){ toast(e.message,false); }
}
async function copyApiToken(){
  const input=$("#f_api_token"); if(!input||!input.value)return;
  try{ await navigator.clipboard.writeText(input.value); toast("Token copied",true); }
  catch{ input.select();document.execCommand("copy"); toast("Token copied",true); }
}
async function deleteAccount(){
  if(!await ask("Delete your account and all data? Your status stops and this cannot be undone.","Continue"))return;
  if(!await ask("Last check — really delete everything?","Delete everything"))return;
  try{
    await api("/api/account/delete",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({confirm:"DELETE"})});
    dirty=false; me=null; cfg=null;
    location.href="/";
  }catch(e){ toast(e.message,false); }
}
async function saveProfile(){
  const name=($("#f_profile_name")?.value||"").trim();
  if(!name){ toast("Name the profile first",false); return; }
  if(me.profiles.includes(name)&&!await ask("Replace the saved profile "+name+"?","Replace"))return;
  try{
    const d=await api("/api/profiles",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name,config:collect()})});
    me.config_version=d.config_version??me.config_version;
    me.profiles=d.profiles; renderProfileChips();renderSchedList();
    const inp=$("#f_profile_name"); if(inp)inp.value="";
    toast('Profile "'+name+'" saved ✓',true);
  }catch(e){ toast(e.message,false); }
}
async function applyProfile(name){
  if(dirty&&!await ask("Replace unsaved changes with this profile?","Load profile"))return;
  clearTimeout(autoTimer);clearTimeout(retryTimer);
  try{
    const d=await api("/api/profiles/apply",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name})});
    cfg=d.config; me.config_version=d.config_version; me.profiles=d.profiles; me.active=d.active; me.quiet=!!d.quiet; me.last_error=d.last_error||null;
    if(d.echoed!==undefined)me.echoed=d.echoed;
    me.autostop_next=null; // config replaced; poll brings the new deadline
    loadDraft(cfg);
    activeTab="activity";renderDashboard(); markDirty(false);
    toast(d.applied?'Profile "'+name+'" is live ✓':'Profile "'+name+'" loaded ✓',true);
    if(d.last_error)$("#msg").textContent=d.last_error;
  }catch(e){ toast(e.message,false); }
}
async function exportBackup(){
  try{
    const r=await fetch("/api/backup",{headers:{"X-RPC-Account":me.profile.id}});
    if(!r.ok)throw new Error("export failed ("+r.status+")");
    const url=URL.createObjectURL(await r.blob());
    const a=document.createElement("a");
    a.href=url; a.download="xyz-rpc-backup.json"; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast("Backup downloaded ✓",true);
  }catch(e){ toast(e.message,false); }
}
async function importBackup(input){
  const file=input.files&&input.files[0];
  input.value="";
  if(!file)return;
  if(!await ask("Replace your current setup and all profiles with this backup?","Import backup"))return;
  try{
    clearTimeout(autoTimer);clearTimeout(retryTimer);
    const d=await api("/api/backup/import",{method:"POST",
      headers:{"Content-Type":"application/json"},body:await file.text()});
    cfg=d.config; me.config_version=d.config_version; me.profiles=d.profiles; me.active=d.active; me.quiet=!!d.quiet; me.last_error=d.last_error||null;
    if(d.echoed!==undefined)me.echoed=d.echoed;
    me.autostop_next=null; // config replaced; poll brings the new deadline
    loadDraft(cfg);
    activeTab="activity";renderDashboard(); markDirty(false);
    toast(d.applied?"Backup imported and live ✓":"Backup imported ✓",true);
    if(d.last_error)$("#msg").textContent=d.last_error;
  }catch(e){ toast(e.message,false); }
}
async function renameProfile(name){
  const next=await ask('Rename “'+name+'”',"Rename",name);
  if(next==null||!next.trim()||next.trim()===name)return;
  try{
    const d=await api("/api/profiles/rename",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name,new_name:next.trim()})});
    me.config_version=d.config_version??me.config_version;
    me.profiles=d.profiles;
    // Follow the rename in the form (incl. unsaved schedule edits)
    // without clobbering other unsaved fields with the server config.
    schedRows.forEach(r=>{if(r.profile===d.old_name)r.profile=d.name;});
    (cfg.profile_schedule||[]).forEach(e=>{if(e.profile===d.old_name)e.profile=d.name;});
    renderProfileChips(); renderSchedList();
    toast('Profile renamed to "'+d.name+'" ✓'+(d.schedule_refs
      ?" ("+d.schedule_refs+" scheduled switch(es) updated)":""),true);
  }catch(e){ toast(e.message,false); }
}
async function duplicateProfile(name){
  const next=await ask('Duplicate “'+name+'”',"Duplicate",name.slice(0,35)+" copy");
  if(next==null||!next.trim()||next.trim()===name)return;
  try{
    const d=await api("/api/profiles/duplicate",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name,new_name:next.trim()})});
    me.config_version=d.config_version??me.config_version;
    me.profiles=d.profiles;
    // Scheduled switches stay on the original — form rows unchanged.
    renderProfileChips();
    toast('Profile duplicated as "'+d.name+'" ✓ (scheduled switches stay on "'+d.source_name+'")',true);
  }catch(e){ toast(e.message,false); }
}
async function deleteProfile(name){
  const refs=schedRows.filter(r=>r.profile===name).length;
  if(!await ask('Delete profile "'+name+'"'+(refs
    ?" and its "+refs+" scheduled switch(es)?":"?"),"Delete"))return;
  try{
    const d=await api("/api/profiles/delete",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name})});
    me.config_version=d.config_version??me.config_version;
    me.profiles=d.profiles;
    // Its scheduled switches are gone server-side; drop them from the
    // form too (incl. unsaved rows) so a later save can't revive them.
    schedRows=schedRows.filter(r=>r.profile!==name);
    if(cfg.profile_schedule)
      cfg.profile_schedule=cfg.profile_schedule.filter(e=>e.profile!==name);
    renderProfileChips(); renderSchedList();
    toast('Profile "'+name+'" deleted ✓'+(d.schedule_removed
      ?" ("+d.schedule_removed+" scheduled switch(es) removed)":""),true);
  }catch(e){ toast(e.message,false); }
}


function setBusy(){
  $("#btn_save").disabled=$("#btn_power").disabled=!!(saving||powering||aiBusy||aiRecorder);
  if(saving)$("#btn_save").textContent="Saving…";
  if(powering)$("#btn_power").textContent=me.active?"Stopping…":"Starting…";
}
function syncResult(d){
  me.config_version=d.config_version??me.config_version;
  if(d.started_at)me.started_at=d.started_at;
  me.active=d.active;
  me.quiet=!!d.quiet;
  me.last_error=d.last_error||null;
  me.echoed=d.echoed||null;
  me.autostop_next=d.autostop_next||null;
  $("#msg").textContent=me.last_error||"";
  updateAutostopNext();
  updateTopBar();
  preview();
}
async function save(isRetry=false){
  if(aiBusy||aiRecorder){
    if(isRetry)retryTimer=setTimeout(()=>{if(me.active&&!dirty)save(true)},1200);
    else if(dirty&&autoApply&&me.active)scheduleLiveSave(1200);
    return;
  }
  clearTimeout(autoTimer);clearTimeout(retryTimer);
  if(saving||powering){saveQueued=true;return}
  saving=true;setBusy();
  const sent=JSON.stringify(collect());
  try{
    const d=await api("/api/config",{method:"PUT",headers:{"Content-Type":"application/json"},body:sent});
    cfg=d.config;
    markDirty(sent!==JSON.stringify(collect()));
    syncResult(d);
    const message=d.last_error|| (d.quiet?"Saved for after quiet hours":d.applied?"Applied to Discord":"Changes saved");
    $("#rt_sync").textContent=dirty?"Unsaved changes":message;
    toast(message,!d.last_error);
    if(d.retry_after&&!isRetry&&!dirty&&me.active){
      retryTimer=setTimeout(()=>{if(!dirty&&me.active)save(true)},Math.ceil(d.retry_after*1000)+350);
    }
  }catch(e){
    $("#msg").textContent=e.message;
    $("#rt_sync").textContent="Could not save changes";
    toast(e.message,false);
  }finally{
    saving=false;updateTopBar();setBusy();
    if(saveQueued){saveQueued=false;if(dirty&&autoApply&&me.active)scheduleLiveSave(1100)}
  }
}
async function togglePower(){
  if(powering||saving||aiBusy||aiRecorder)return;
  clearTimeout(autoTimer);clearTimeout(retryTimer);
  const stopping=me.active;
  const sent=JSON.stringify(collect());
  powering=true;setBusy();
  try{
    const d=await api(stopping?"/api/stop":"/api/start",stopping?{method:"POST"}:
      {method:"POST",headers:{"Content-Type":"application/json"},body:sent});
    if(!stopping){
      me.started_at=d.started_at;
      cfg=d.config;
      if(sent===JSON.stringify(collect())){
        loadDraft(cfg);renderDashboard();
      }else markDirty(true);
    }
    syncResult(d);
    const msg=d.last_error||(stopping?"Presence stopped":me.quiet?"Started in quiet hours":"Live on Discord");
    $("#rt_sync").textContent=msg;
    toast(msg,!d.last_error);
  }catch(e){
    $("#msg").textContent=e.message;toast(e.message,false);
  }finally{
    powering=false;saveQueued=false;updateTopBar();setBusy();
  }
}
${assistantScript}
applyAccent(currentAccent());
if(typeof navigator!=="undefined"&&"serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{});
boot();
</script></body></html>`;
