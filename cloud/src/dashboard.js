// Cloud dashboard + Home page, embedded — no build step, no CDN.
// Clean dark slate design, Discord blurple accent, live green only when active.
export const DASHBOARD_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Custom RPC — 24/7 Discord Rich Presence</title>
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
.logo-mark{width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#5865f2,#404eed);
  display:grid;place-items:center;flex:none;box-shadow:0 4px 14px rgba(88,101,242,.35)}
.badge{font-size:11.5px;font-weight:600;color:var(--muted);background:var(--panel-2);
  border:1px solid var(--line);border-radius:999px;padding:2px 9px}
.nav-links{display:flex;align-items:center;gap:4px;margin-left:6px}
.nav-link{background:transparent;border:0;color:var(--muted);font:inherit;font-size:13.5px;font-weight:600;
  padding:6px 11px;border-radius:8px;cursor:pointer;transition:all .15s}
.nav-link:hover{color:var(--text);background:var(--panel-2);text-decoration:none}
.nav-link.active{color:var(--text);background:var(--panel-3)}
.topbar .spacer{flex:1}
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

/* ---------- layout ---------- */
.wrap{max-width:1160px;margin:0 auto;padding:24px 20px 80px}
.grid{display:grid;grid-template-columns:minmax(0,1fr) 365px;gap:22px;align-items:start}
@media(max-width:940px){.grid{grid-template-columns:1fr}}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:20px;
  box-shadow:0 16px 40px rgba(0,0,0,.32)}
@media(max-width:560px){.panel{padding:15px}}

/* ---------- HOME / LANDING PAGE ---------- */
.home-hero{position:relative;display:grid;grid-template-columns:minmax(0,1.08fr) 388px;gap:40px;align-items:center;padding:34px 0 42px}
@media(max-width:940px){.home-hero{grid-template-columns:1fr;gap:28px;padding:18px 0 32px}}
.home-hero::before{content:"";position:absolute;inset:-24px -40px 0;pointer-events:none;z-index:-1;
  background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1px);background-size:22px 22px;
  mask-image:radial-gradient(ellipse 75% 70% at 50% 35%,#000 30%,transparent 78%);-webkit-mask-image:radial-gradient(ellipse 75% 70% at 50% 35%,#000 30%,transparent 78%)}
.eyebrow{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;
  background:rgba(255,255,255,.04);border:1px solid var(--line-strong);color:var(--text);font-size:12.5px;font-weight:600}
.eyebrow .pulse{width:7px;height:7px;border-radius:50%;background:var(--live);box-shadow:0 0 0 3px rgba(35,165,90,.28)}
.home-hero h1{font-size:clamp(32px,4.6vw,50px);line-height:1.06;letter-spacing:-.035em;margin:18px 0 14px;font-weight:800}
.home-hero h1 .hl{background:linear-gradient(120deg,#fff 25%,#9aa7ff 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.home-hero p.lead{color:var(--muted);font-size:16px;line-height:1.65;margin:0 0 24px;max-width:520px}
.hero-cta{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.stats-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:26px;padding-top:22px;border-top:1px solid var(--line)}
@media(max-width:560px){.stats-row{grid-template-columns:repeat(2,minmax(0,1fr))}}
.stat-item strong{display:block;font-size:17px;font-weight:750;color:var(--text);letter-spacing:-.02em}
.stat-item span{font-size:12px;color:var(--muted)}

.showcase{position:relative;background:linear-gradient(180deg,rgba(25,29,40,.92),rgba(19,22,31,.96));
  border:1px solid var(--line-strong);border-radius:18px;padding:14px;
  box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 80px rgba(88,101,242,.12)}
.demo-tabs{display:flex;gap:4px;flex-wrap:nowrap;overflow-x:auto;margin-bottom:12px}
.demo-tab{background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--muted);border-radius:8px;
  padding:5px 9px;font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap;flex:1;text-align:center;transition:all .15s}
.demo-tab:hover{color:var(--text);border-color:var(--line-strong)}
.demo-tab.active{background:var(--accent);border-color:var(--accent);color:#fff}
.demo-bar{margin-top:11px;display:grid;grid-template-columns:1fr 122px;gap:8px}
.demo-bar input,.demo-bar select{padding:7px 10px;font-size:12.5px;border-radius:8px;background:rgba(11,13,18,.8)}

.plat-strip{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding:14px 18px;margin:6px 0 34px;background:var(--panel);border:1px solid var(--line);border-radius:14px}
.plat-strip-lbl{font-size:12.5px;font-weight:600;color:var(--muted)}
.plat-strip-list{display:flex;gap:8px;flex-wrap:wrap}
.plat-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:8px;
  background:var(--panel-2);border:1px solid var(--line);color:var(--text);font-size:12.5px;font-weight:550}

.section-hd{margin:42px 0 18px;display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}
.section-hd h2{margin:0;font-size:22px;letter-spacing:-.025em;font-weight:750}
.section-hd span{color:var(--muted);font-size:13.5px}

.bento{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px}
.bento-card{grid-column:span 6;background:var(--panel);border:1px solid var(--line);border-radius:15px;padding:20px;
  transition:border-color .15s,transform .15s}
.bento-card.wide{grid-column:span 7}
.bento-card.narrow{grid-column:span 5}
@media(max-width:820px){.bento-card,.bento-card.wide,.bento-card.narrow{grid-column:span 12}}
.bento-card:hover{border-color:var(--line-strong);transform:translateY(-2px)}
.bento-ico{width:36px;height:36px;border-radius:10px;background:var(--accent-soft);border:1px solid rgba(88,101,242,.25);
  color:#a8b2ff;display:grid;place-items:center;margin-bottom:12px}
.bento-card h3{margin:0 0 6px;font-size:15.5px;font-weight:700;letter-spacing:-.01em}
.bento-card p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.55}
.bento-preview{margin-top:12px;display:flex;gap:6px;flex-wrap:wrap}
.bento-pill{font-size:12px;padding:3px 9px;border-radius:7px;background:var(--panel-2);border:1px solid var(--line);color:#d1d5db;font-family:ui-monospace,Consolas,monospace}

.steps-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
@media(max-width:760px){.steps-grid{grid-template-columns:1fr}}
.step-card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px}
.step-num{font-size:12px;font-weight:750;color:#93a1ff;letter-spacing:.08em;margin-bottom:8px;display:block}
.step-card h3{margin:0 0 6px;font-size:15px;font-weight:700}
.step-card p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.5}

.faq-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media(max-width:760px){.faq-list{grid-template-columns:1fr}}
.faq-item{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
.faq-item summary{cursor:pointer;font-weight:650;font-size:14px;list-style:none;display:flex;justify-content:space-between;align-items:center}
.faq-item p{margin:9px 0 0;color:var(--muted);font-size:13.5px;line-height:1.55}

.cta-band{margin-top:38px;background:linear-gradient(135deg,rgba(88,101,242,.18),rgba(25,29,40,.95));
  border:1px solid rgba(88,101,242,.35);border-radius:16px;padding:26px 24px;
  display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}
.cta-band h2{margin:0 0 4px;font-size:20px;letter-spacing:-.02em}
.cta-band p{margin:0;color:var(--muted);font-size:14px}

/* ---------- mode & tabs ---------- */
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:14px}
.seg{display:inline-flex;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:3px;gap:3px}
.seg button{background:transparent;border:0;color:var(--muted);padding:6px 13px;border-radius:7px;
  font-size:13px;font-weight:600;cursor:pointer;transition:all .15s}
.seg button:hover{color:var(--text)}
.seg button.active{background:var(--panel-3);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,.35)}

.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}
.tab{background:transparent;border:1px solid transparent;color:var(--muted);padding:6px 12px;border-radius:9px;
  font:inherit;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:all .15s}
.tab:hover{background:var(--panel-2);color:var(--text)}
.tab.active{background:var(--accent-soft);color:#b8c0ff;border-color:rgba(88,101,242,.35)}
.tab .t-badge{font-size:11px;padding:1px 6px;border-radius:999px;background:var(--panel-3);color:var(--muted)}
.tab.active .t-badge{background:rgba(88,101,242,.3);color:#dce0ff}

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
.rot-item{display:grid;grid-template-columns:1fr 1fr 92px auto;gap:8px;align-items:center;
  background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:9px}
@media(max-width:560px){.rot-item{grid-template-columns:1fr}}
.rot-item input{background:var(--panel)}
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
#toast.bad{border-color:rgba(237,66,69,.6)}
.hidden{display:none!important}
</style></head><body>

<header class="topbar"><div class="topbar-in">
  <a class="logo" href="#home" onclick="openHome();return false">
    <span class="logo-mark"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="9" width="4" height="9" rx="2" fill="#fff"/><rect x="10" y="4" width="4" height="14" rx="2" fill="#fff" opacity=".8"/><rect x="17" y="12" width="4" height="6" rx="2" fill="#fff" opacity=".55"/></svg></span>
    Custom RPC
  </a>
  <span class="badge">Cloud 24/7</span>
  <nav class="nav-links" id="nav_links">
    <button type="button" class="nav-link" id="nav_home" onclick="openHome()">Home</button>
    <button type="button" class="nav-link hidden" id="nav_dash" onclick="openDashboard()">Dashboard</button>
  </nav>
  <span id="top_status" class="pill hidden"><span class="dot"></span><span id="top_status_txt">Stopped</span></span>
  <span class="spacer"></span>
  <div id="top_guest" class="top-actions hidden">
    <a href="/auth/login"><button type="button" class="btn primary sm">Log in with Discord</button></a>
  </div>
  <div id="top_actions" class="top-actions hidden">
    <button type="button" id="btn_save" class="btn ghost sm" onclick="save()">Save changes</button>
    <button type="button" id="btn_power" class="btn live-btn sm" onclick="togglePower()">Start 24/7</button>
    <span id="top_user" class="user-pill"></span>
  </div>
</div></header>

<div class="wrap">
  <div id="app"><p class="loading">Loading Custom RPC…</p></div>
</div>

<footer><div class="footer-in">
  <span>Custom RPC — Open source, official Discord OAuth2. No token, no selfbot.</span>
  <span class="spacer"></span>
  <a href="https://github.com/er-sunny-me/discord-custom-rpc">GitHub</a>
</div></footer>

<div id="toast" role="status"></div>

<script>
const $=s=>document.querySelector(s);
let me=null, cfg=null, toastTimer=null, place=null;
let view="home", activeTab="all", dirty=false, lastFocusId="f_details";
let rotRows=[], schedRows=[], gameSuggest=null, lastAuto={details:"",state:"",small_image:"",small_text:""}, lastAutoBtns="[]", lastAutoParty="0/0";
let autoApply=false, autoTimer=null, demoStart=Date.now()-1454000;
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

const DEMO_GAMES=[
  {label:"GTA VI",name:"Grand Theft Auto VI",type:"playing",platform:"ps5",details:"Exploring Vice City",state:"Leonida",icon:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",small:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",buttons:[{label:"Grand Theft Auto VI",url:"https://www.rockstargames.com/VI"},{label:"Rockstar Games",url:"https://www.rockstargames.com"}]},
  {label:"GTA V",name:"Grand Theft Auto V",type:"playing",platform:"ps5",details:"GTA Online · Free Mode",state:"Los Santos · {time}",icon:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",small:"https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128",buttons:[{label:"GTA Online",url:"https://www.rockstargames.com/gta-online"}]},
  {label:"ELDEN RING",name:"ELDEN RING",type:"playing",platform:"ps5",details:"Exploring the Lands Between",state:"Shadow of the Erdtree",icon:"https://www.google.com/s2/favicons?domain=bandainamcoent.com&sz=128",small:"https://www.google.com/s2/favicons?domain=bandainamcoent.com&sz=128",buttons:[{label:"ELDEN RING",url:"https://en.bandainamcoent.eu/elden-ring/elden-ring"}]},
  {label:"VALORANT",name:"VALORANT",type:"playing",platform:"desktop",details:"Competitive · Ascent",state:"In a Match (1 of 5)",icon:"https://www.google.com/s2/favicons?domain=playvalorant.com&sz=128",small:"https://www.google.com/s2/favicons?domain=playvalorant.com&sz=128",buttons:[{label:"Play VALORANT",url:"https://playvalorant.com"}]},
  {label:"Spotify",name:"Spotify",type:"listening",platform:"desktop",details:"Midnight City",state:"M83 · {greeting}",icon:"https://www.google.com/s2/favicons?domain=open.spotify.com&sz=128",small:"https://www.google.com/s2/favicons?domain=open.spotify.com&sz=128",buttons:[{label:"Listen on Spotify",url:"https://open.spotify.com"}]}
];
let demoIdx=0, demoState={...DEMO_GAMES[0]};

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
  const r=await fetch(path,opts);
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||(d.errors||[]).join("\\n")||r.status);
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
  $("#nav_home").classList.toggle("active",view==="home");
  if(me){
    const p=me.profile;
    $("#nav_dash").classList.remove("hidden");
    $("#nav_dash").classList.toggle("active",view==="dashboard");
    $("#top_guest").classList.add("hidden");
    $("#top_status").classList.remove("hidden");
    $("#top_status").className="pill"+(me.active?" on":"");
    $("#top_status_txt").textContent=me.active?(me.quiet?"Quiet hours":"Live 24/7"):"Stopped";
    $("#top_actions").classList.remove("hidden");
    const pwr=$("#btn_power");
    pwr.textContent=me.active?"Stop":"Start 24/7";
    pwr.className="btn sm "+(me.active?"stop":"live-btn");
    const av=p.avatar?'<img src="https://cdn.discordapp.com/avatars/'+p.id+'/'+p.avatar+'.png?size=64" alt="">'
      :'<span class="u-init">'+esc(p.username[0].toUpperCase())+'</span>';
    $("#top_user").innerHTML=av+'<span>'+esc(p.global_name||p.username)+'</span><a href="/auth/logout">Log out</a>';
    markDirty(dirty);
  }else{
    $("#nav_dash").classList.add("hidden");
    $("#top_status").classList.add("hidden");
    $("#top_actions").classList.add("hidden");
    $("#top_guest").classList.remove("hidden");
  }
}

function openHome(){ view="home"; try{history.replaceState(null,"","#home");}catch(e){} renderHome(); }
function openDashboard(){ if(!me)return; view="dashboard"; try{history.replaceState(null,"","#dashboard");}catch(e){} renderDashboard(); }

async function boot(){
  const err=new URLSearchParams(location.search).get("login_error");
  try{
    me=await api("/api/me");
    cfg=me.config;
    place=cfg.place||null;
    if(!place?.timezone){
      const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
      if(tz) place={city:place?.city||"",country:place?.country||"",timezone:tz,latitude:place?.latitude??null,longitude:place?.longitude??null};
    }
    rotRows=(cfg.rotator?.entries||[]).map(e=>({details:e.details||"",state:e.state||"",duration:e.duration_seconds||""}));
    schedRows=schedFromCfg(cfg);
    if(location.hash==="#home"){ view="home"; renderHome(); }
    else{ view="dashboard"; renderDashboard(); }
  }catch(e){
    me=null;
    view="home";
    renderHome(err);
  }
}

/* ---------- HOME / LANDING PAGE ---------- */
function renderHome(loginErr){
  updateTopBar();
  const discordSvg='<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.2.4a18 18 0 0 1 4.5 2.3 15.6 15.6 0 0 0-13.4 0A18 18 0 0 1 10.8 3.4L10.6 3a19.8 19.8 0 0 0-4.9 1.5C2.6 9.1 2 13.6 2.4 18a19.9 19.9 0 0 0 6 3l.5-.7a12.9 12.9 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4a12.9 12.9 0 0 1-2 1l.5.7a19.9 19.9 0 0 0 6-3c.5-5.1-.8-9.5-3.8-13.6ZM8.7 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm6.6 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z"/></svg>';
  const ctaBtn=me
    ?'<button type="button" class="btn primary lg" onclick="openDashboard()">Open Dashboard →</button>'
    :'<a href="/auth/login"><button type="button" class="btn primary lg">'+discordSvg+'Log in with Discord</button></a>';
  const icoCloud='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>';
  const icoGames='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.7l.9 4.6A3 3 0 0 0 6 17.7c.8 0 1.6-.4 2.1-1L9.5 15h5l1.4 1.7c.5.6 1.3 1 2.1 1a3 3 0 0 0 3-2.4l.9-4.6A4.7 4.7 0 0 0 17.3 5Z"/></svg>';
  const icoClock='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const icoRot='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';

  const nowSample=fillPreview("{time}",{place:{timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}});

  $("#app").innerHTML=''
  +(loginErr?'<div class="err" style="margin-bottom:18px">Discord login did not finish ('+esc(loginErr)+'). Please try again.</div>':"")
  +'<section class="home-hero">'
    +'<div>'
      +'<span class="eyebrow"><span class="pulse"></span> Official Discord OAuth2 · Free &amp; Open Source</span>'
      +'<h1>Custom Discord status, <span class="hl">always online.</span></h1>'
      +'<p class="lead">Set any game, console badge, live clock, weather, or custom buttons on your Discord profile right from your browser — even with your PC turned off.</p>'
      +'<div class="hero-cta">'+ctaBtn
        +'<a href="#features"><button type="button" class="btn ghost lg">See how it works</button></a>'
      +'</div>'
      +'<div class="stats-row">'
        +'<div class="stat-item"><strong>100k+</strong><span>Games &amp; apps</span></div>'
        +'<div class="stat-item"><strong>24 / 7</strong><span>Cloud uptime</span></div>'
        +'<div class="stat-item"><strong>9</strong><span>Platform badges</span></div>'
        +'<div class="stat-item"><strong>Zero</strong><span>Tokens or installs</span></div>'
      +'</div>'
    +'</div>'

    +'<div class="showcase">'
      +'<div class="demo-tabs" id="demo_tabs">'
        +DEMO_GAMES.map((g,i)=>'<button type="button" class="demo-tab'+(i===demoIdx?" active":"")+'" onclick="pickDemo('+i+')">'+esc(g.label)+'</button>').join("")
      +'</div>'
      +'<div class="popout">'
        +'<div class="banner"></div>'
        +'<div class="body">'
          +'<div class="avatar-wrap"><div class="avatar">U</div><span class="presence on"></span></div>'
          +'<div class="displayname">Your Profile</div>'
          +'<div class="username">@discord_user</div>'
          +'<div class="sec-lbl">Current activity</div>'
          +'<div class="act">'
            +'<div class="act-top"><div class="kind2" id="dm_type"></div><span class="dots">•••</span></div>'
            +'<div class="act-main">'
              +'<div class="act-imgwrap"><img class="act-img" id="dm_img" alt="" onerror="onDmImgErr()"><div class="act-key hidden" id="dm_imgfb"></div><img class="act-small" id="dm_small" alt="" onerror="this.style.display=\\'none\\'"></div>'
              +'<div class="act-text">'
                +'<div class="name" id="dm_name"></div>'
                +'<div class="line" id="dm_details"></div>'
                +'<div class="line" id="dm_state"></div>'
                +'<div class="time" id="dm_time"></div>'
              +'</div>'
            +'</div>'
            +'<div id="dm_btns" class="pv-btns"></div>'
          +'</div>'
        +'</div>'
      +'</div>'
      +'<div class="demo-bar">'
        +'<input id="dm_in_det" value="'+esc(demoState.details)+'" placeholder="Try typing Details ({time})" oninput="demoState.details=this.value;renderDemo()">'
        +'<select id="dm_in_plat" onchange="demoState.platform=this.value;renderDemo()">'
          +["ps5","xbox","desktop","android"].map(k=>'<option value="'+k+'" '+(demoState.platform===k?"selected":"")+'>'+PLATFORMS[k]+'</option>').join("")
        +'</select>'
      +'</div>'
    +'</div>'
  +'</section>'

  +'<div class="plat-strip">'
    +'<span class="plat-strip-lbl">Works on every Discord platform badge</span>'
    +'<div class="plat-strip-list">'
      +[["ps5","PlayStation 5"],["ps4","PlayStation 4"],["xbox","Xbox"],["desktop","Desktop"],["meta_quest","Meta Quest"],["android","Android / iOS"]].map(x=>'<span class="plat-badge">'+(PLATFORM_ICON[x[0]]||"")+'<span>'+x[1]+'</span></span>').join("")
    +'</div>'
  +'</div>'

  +'<section id="features">'
    +'<div class="section-hd"><h2>Built like a real desktop client, hosted in the cloud</h2><span>Everything stays live without keeping your PC on</span></div>'
    +'<div class="bento">'
      +'<div class="bento-card wide">'
        +'<div class="bento-ico">'+icoCloud+'</div>'
        +'<h3>24/7 Cloud Heartbeat</h3>'
        +'<p>Powered by official Discord OAuth2 and a Cloudflare Worker cron heartbeat. Close your browser or shut down your PC — your status stays online around the clock.</p>'
        +'<div class="bento-preview"><span class="bento-pill">Official OAuth2</span><span class="bento-pill">AES-GCM encrypted tokens</span><span class="bento-pill">Zero selfbots</span></div>'
      +'</div>'
      +'<div class="bento-card narrow">'
        +'<div class="bento-ico">'+icoGames+'</div>'
        +'<h3>100,000+ Games &amp; Real Details</h3>'
        +'<p>Pick from Discord + Steam libraries with automatic game logos, studio badges, party counters, and links.</p>'
        +'<div class="bento-preview"><span class="bento-pill">GTA VI</span><span class="bento-pill">ELDEN RING</span><span class="bento-pill">VALORANT</span></div>'
      +'</div>'
      +'<div class="bento-card narrow">'
        +'<div class="bento-ico">'+icoClock+'</div>'
        +'<h3>Real-Time Placeholders</h3>'
        +'<p>Display live local time, city weather, temperature, session uptime, and event countdowns inside your status.</p>'
        +'<div class="bento-preview"><span class="bento-pill">{time} → '+esc(nowSample)+'</span><span class="bento-pill">{weather}</span><span class="bento-pill">{elapsed}</span></div>'
      +'</div>'
      +'<div class="bento-card wide">'
        +'<div class="bento-ico">'+icoRot+'</div>'
        +'<h3>Visual Status Rotator &amp; Auto-Apply</h3>'
        +'<p>Cycle through multiple statuses on custom durations, switch between Rich Presence and Custom Status in one click, and inspect exact Discord echoes in real time.</p>'
        +'<div class="bento-preview"><span class="bento-pill">Row-by-row editor</span><span class="bento-pill">Per-line timers</span><span class="bento-pill">Auto-retry cooldowns</span></div>'
      +'</div>'
    +'</div>'
  +'</section>'

  +'<section id="how">'
    +'<div class="section-hd"><h2>Go live in 30 seconds</h2><span>No downloads or developer portal setup needed</span></div>'
    +'<div class="steps-grid">'
      +'<div class="step-card"><span class="step-num">STEP 01</span><h3>Connect with Discord</h3><p>Authorize cleanly with Discord\\'s official OAuth2 screen. Revoke anytime in Settings → Authorized Apps.</p></div>'
      +'<div class="step-card"><span class="step-num">STEP 02</span><h3>Pick a game or customize</h3><p>Search any game, pick your PlayStation/Xbox/Desktop badge, add buttons, or insert live placeholders.</p></div>'
      +'<div class="step-card"><span class="step-num">STEP 03</span><h3>Start 24/7</h3><p>Press Start once and your presence goes live instantly — edit anytime while running.</p></div>'
    +'</div>'
  +'</section>'

  +'<section id="faq">'
    +'<div class="section-hd"><h2>Frequently asked</h2><span>Honest answers</span></div>'
    +'<div class="faq-list">'
      +'<details class="faq-item"><summary>Is my Discord account safe?</summary><p>Yes. It uses Discord\\'s official OAuth2 Headless Sessions API — never asks for your password, token, or selfbot script.</p></details>'
      +'<details class="faq-item"><summary>Does my PC or phone need to stay on?</summary><p>No. Once you press Start 24/7, the cloud heartbeat keeps your presence active around the clock.</p></details>'
      +'<details class="faq-item"><summary>Can I update my game or text while live?</summary><p>Yes. Any change you save applies immediately via a fresh session, or toggle Auto-apply live.</p></details>'
      +'<details class="faq-item"><summary>Is it free and open source?</summary><p>Yes — 100% free, MIT-licensed, and inspectable on GitHub with zero paid paywalls.</p></details>'
    +'</div>'
  +'</section>'

  +'<div class="cta-band">'
    +'<div><h2>Ready to set your Discord status?</h2><p>Log in with Discord and go live in under 30 seconds.</p></div>'
    +'<div>'+ctaBtn+'</div>'
  +'</div>';

  renderDemo();
}

function onDmImgErr(){
  const img=$("#dm_img"), fb=$("#dm_imgfb");
  if(!img||!fb)return;
  img.style.display="none";
  fb.textContent=demoState.label||"RPC";
  fb.classList.remove("hidden");
}
function pickDemo(i){
  demoIdx=i;
  demoState={...DEMO_GAMES[i]};
  document.querySelectorAll("#demo_tabs .demo-tab").forEach((b,idx)=>b.classList.toggle("active",idx===i));
  const d=$("#dm_in_det"), p=$("#dm_in_plat");
  if(d)d.value=demoState.details;
  if(p)p.value=demoState.platform;
  renderDemo();
}
function renderDemo(){
  if(view!=="home"||!$("#dm_name"))return;
  const verb=TYPES[demoState.type]||"Playing";
  const onLine=PLATFORM_LINE[demoState.platform]?" on "+PLATFORM_LINE[demoState.platform]:"";
  $("#dm_type").innerHTML=(PLATFORM_ICON[demoState.platform]||"")+"<span>"+esc(verb+onLine)+"</span>";
  $("#dm_name").textContent=demoState.name;
  $("#dm_details").textContent=fillPreview(demoState.details,{place:{timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}});
  $("#dm_state").textContent=fillPreview(demoState.state,{place:{timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}});
  const img=$("#dm_img"), fb=$("#dm_imgfb"), sm=$("#dm_small");
  if(fb)fb.classList.add("hidden");
  if(demoState.icon){ img.style.display="block"; img.style.visibility="visible"; img.src=demoState.icon; }
  if(sm){ if(demoState.small){ sm.src=demoState.small; sm.style.display=""; } else sm.style.display="none"; }
  const padIcon='<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.7l.9 4.6A3 3 0 0 0 6 17.7c.8 0 1.6-.4 2.1-1L9.5 15h5l1.4 1.7c.5.6 1.3 1 2.1 1a3 3 0 0 0 3-2.4l.9-4.6A4.7 4.7 0 0 0 17.3 5ZM9 11H7.5v1.5H6V11H4.5V9.5H6V8h1.5v1.5H9V11Zm6.5 1a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm2.5-2a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>';
  $("#dm_time").innerHTML=padIcon+"<span>"+fmtClock((Date.now()-demoStart)/1000)+"</span>";
  $("#dm_btns").innerHTML=(demoState.buttons||[]).map(b=>'<a class="pv-btn" href="'+esc(b.url)+'" target="_blank" rel="noopener">'+esc(b.label)+'</a>').join("");
}

/* ---------- DASHBOARD ---------- */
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
  updateTopBar();
  const p=me.profile;
  const av=p.avatar?'<img src="https://cdn.discordapp.com/avatars/'+p.id+'/'+p.avatar+'.png?size=128" alt="">':esc(p.username[0].toUpperCase());
  const isCustom=cfg.mode==="custom";

  $("#app").innerHTML='<div class="grid">'
  +'<div class="panel">'
  +'<div class="toolbar">'
    +'<div class="seg" role="tablist" aria-label="Presence mode">'
      +'<button type="button" id="m_rpc" class="'+(!isCustom?"active":"")+'" onclick="setMode(\\'rpc\\')">Rich Presence</button>'
      +'<button type="button" id="m_custom" class="'+(isCustom?"active":"")+'" onclick="setMode(\\'custom\\')">Custom Status</button>'
    +'</div>'
    +'<div class="chips">'
      +'<label class="switch-lbl" title="Automatically push edits to Discord while live"><input type="checkbox" id="chk_auto" '+(autoApply?"checked":"")+' onchange="autoApply=this.checked"> Auto-apply live</label>'
      +'<button type="button" class="chip" onclick="resetClean()" title="Clear details, state, images, buttons and party">Reset fields</button>'
    +'</div>'
  +'</div>'

  +'<div class="rt-bar" id="rt_bar">'
    +'<div class="rt-vals" id="rt_vals">Loading real-time values…</div>'
    +'<span class="subcard-hint" id="rt_sync">'+(me.active?"Live on Discord":"Ready to start")+'</span>'
  +'</div>'

  +'<div class="subcard" style="margin-bottom:14px">'
    +'<div class="subcard-head"><span class="subcard-title">Profiles</span>'
    +'<span class="subcard-hint">Save this setup as Work / Gaming / Chill — switch in one click</span></div>'
    +'<div class="chips" id="profile_chips">'+profileChipsHtml()+'</div>'
    +'<div class="chips" style="margin-top:10px">'
      +'<input id="f_profile_name" placeholder="Profile name (e.g. Work)" maxlength="40" style="max-width:220px">'
      +'<button type="button" class="btn ghost sm" onclick="saveProfile()">Save current as profile</button>'
    +'</div>'
    +'<div style="margin-top:14px"><span class="subcard-title">Profile schedule</span> '
    +'<span class="subcard-hint">Switch profiles by the clock — Work at 09:00 on weekdays, Chill at 18:00. Starting after a switch time catches up; a manual switch sticks until the next scheduled time. Uses your city timezone; switches land on the 2-minute heartbeat.</span></div>'
    +'<div id="sched_list" style="margin-top:8px"></div>'
    +'<div id="sched_next" class="subcard-hint" style="margin-top:6px"></div>'
    +'<datalist id="profile_names"></datalist>'
    +'<div class="chips" style="margin-top:8px">'
      +'<button type="button" class="btn ghost sm" onclick="addSchedRow()">+ Add scheduled switch</button>'
    +'</div>'
    +'<div class="chips" style="margin-top:10px">'
      +'<button type="button" class="btn ghost sm" onclick="exportBackup()" title="Download config + all profiles as one JSON file">Export backup</button>'
      +'<button type="button" class="btn ghost sm" onclick="document.getElementById(\\'f_backup_file\\').click()" title="Restore a backup file (replaces config + profiles)">Import backup</button>'
      +'<input type="file" id="f_backup_file" accept=".json,application/json" style="display:none" onchange="importBackup(this)">'
      +'<span class="subcard-hint">Backup = current setup + every profile, one JSON file. No tokens inside.</span>'
    +'</div>'
  +'</div>'

  +'<div id="rpc_workspace" class="'+(isCustom?"hidden":"")+'">'
    +'<div class="tabs">'
      +'<button type="button" class="tab active" data-tab="all" onclick="switchTab(\\'all\\')">All Options</button>'
      +'<button type="button" class="tab" data-tab="activity" onclick="switchTab(\\'activity\\')">Activity &amp; Games</button>'
      +'<button type="button" class="tab" data-tab="media" onclick="switchTab(\\'media\\')">Images &amp; Buttons</button>'
      +'<button type="button" class="tab" data-tab="rotator" onclick="switchTab(\\'rotator\\')">Timer &amp; Rotator <span class="t-badge" id="rot_badge">'+(cfg.rotator?.enabled?"ON":"OFF")+'</span></button>'
      +'<button type="button" class="tab" data-tab="place" onclick="switchTab(\\'place\\')">City &amp; Weather</button>'
    +'</div>'

    // SECTION 1: ACTIVITY & GAMES
    +'<div id="sec_activity" class="sec-pane">'
      +'<div class="subcard">'
        +'<div class="subcard-head"><span class="subcard-title">Quick pick — Games &amp; Apps</span>'
        +'<span class="subcard-hint">Clean name + logo without forced tags</span></div>'
        +'<div class="search-wrap"><svg class="search-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
        +'<input id="f_game_q" placeholder="Search 100,000+ games (ELDEN RING, Valorant, GTA V…)" autocomplete="off" oninput="gameSearch()"></div>'
        +'<div id="lib_status" class="lib-status">Loading popular games…</div>'
        +'<div id="lib_grid" class="lib-grid"></div>'
        +'<div class="chips" style="margin-top:10px">'
          +APPS.map(a=>'<button type="button" class="chip" onclick="pickApp(\\''+a[0]+'\\',\\''+a[1]+'\\',\\''+a[2]+'\\',\\''+a[3]+'\\',\\''+a[4]+'\\',\\''+a[5]+'\\')">'
            +'<img src="https://www.google.com/s2/favicons?domain='+a[1]+'&sz=64" alt="" loading="lazy">'+a[0]+'</button>').join("")
        +'</div>'
        +'<div class="chips" style="margin-top:8px"><span class="subcard-hint" style="align-self:center;margin-right:2px">Presets:</span>'
          +Object.keys(PRESETS).map(n=>'<button type="button" class="chip" onclick="preset(\\''+n+'\\')">'+n+'</button>').join("")
        +'</div>'
      +'</div>'

      +(me.quiet?'<div class="banner-note banner-info"><span><strong>Quiet hours</strong> — your status is hidden right now and returns by itself at '+esc(cfg.quiet_hours?.end||"")+'. Press Stop to cancel.</span></div>':"")
      +'<div id="rot_active_banner" class="banner-note banner-warn '+(cfg.rotator?.enabled?"":"hidden")+'">'
        +'<span><strong>Rotator is active</strong> — Details &amp; State are cycling automatically below.</span>'
        +'<span class="chips"><button type="button" class="btn ghost sm" onclick="switchTab(\\'rotator\\')">Edit</button>'
        +'<button type="button" class="btn ghost sm" onclick="turnOffRotator()">Turn off</button></span>'
      +'</div>'

      +'<div class="subcard">'
        +'<div class="subcard-head"><span class="subcard-title">Activity &amp; Real-Time Text</span><span class="subcard-hint">Updates live preview as you type</span></div>'
        +'<div class="field-row">'
          +field("f_name","Activity name",cfg.name,"ELDEN RING, Visual Studio Code…",128,{clearable:true})
          +'<div class="field"><label for="f_platform"><span>Platform badge</span></label>'
            +'<select id="f_platform" onchange="onEdit()">'
              +Object.keys(PLATFORMS).map(k=>'<option value="'+k+'" '+(cfg.platform===k?"selected":"")+'>'+PLATFORMS[k]+'</option>').join("")
            +'</select></div>'
        +'</div>'

        +'<div class="field"><label><span>Activity type</span></label>'
          +'<div class="type-pills" id="type_pills">'
            +Object.keys(TYPES).map(t=>'<button type="button" class="type-pill '+((cfg.type||"playing")===t?"active":"")+'" data-type="'+t+'" onclick="setType(\\''+t+'\\')">'+TYPES[t].replace(" to","").replace(" in","")+'</button>').join("")
          +'</div>'
          +'<input type="hidden" id="f_type" value="'+esc(cfg.type||"playing")+'">'
        +'</div>'

        +'<div id="stream_wrap" class="field '+(cfg.type==="streaming"?"":"hidden")+'">'
          +field("f_stream_url","Stream URL (Twitch / YouTube)",cfg.stream_url,"https://twitch.tv/username",0,{clearable:true})
        +'</div>'

        +'<div class="field-row">'
          +field("f_details","Details (Line 1)",cfg.details,"Optional — e.g. Ranked solo or {greeting}",128,{clearable:true})
          +field("f_state","State (Line 2)",cfg.state,"Optional — e.g. In lobby or {time}",128,{clearable:true})
        +'</div>'

        +'<div id="game_suggest" class="suggest-bar hidden"></div>'

        +'<div class="field"><label><span>Real-time options (click to insert into focused box)</span></label>'
          +'<div class="chips" id="ph_live_chips">'
            +PLACEHOLDERS.map((x,idx)=>'<button type="button" class="chip" data-tok="'+esc(x[0])+'" onclick="insertToken(\\''+esc(x[0])+'\\')">+ '+esc(x[0])+'<span class="live-val" id="phv_'+idx+'"></span></button>').join("")
          +'</div>'
        +'</div>'
      +'</div>'
    +'</div>'

    // SECTION 2: MEDIA & BUTTONS
    +'<div id="sec_media" class="sec-pane">'
      +'<div class="subcard">'
        +'<div class="subcard-head"><span class="subcard-title">Images, Buttons &amp; Party</span><span class="subcard-hint">Optional artwork, clickable links, and party size</span></div>'
        +'<div class="field-row">'
          +field("f_large_image","Large image URL or key",cfg.large_image,"https://… or asset_key",0,{clearable:true,thumb:true})
          +field("f_large_text","Large image hover text",cfg.large_text,"Hover tooltip",128,{clearable:true})
        +'</div>'
        +'<div class="field-row">'
          +field("f_small_image","Small corner badge URL or key",cfg.small_image,"Optional badge icon",0,{clearable:true,thumb:true})
          +field("f_small_text","Small badge hover text",cfg.small_text,"Optional tooltip",128,{clearable:true})
        +'</div>'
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
        +'<div class="field-row">'
          +field("f_party_cur","Party — current players (0 = off)",cfg.party_current||0,"0")
          +field("f_party_max","Party — max players",cfg.party_max||0,"0")
        +'</div>'
      +'</div>'
    +'</div>'

    // SECTION 3: TIMER & ROTATOR
    +'<div id="sec_rotator" class="sec-pane">'
      +'<div class="subcard">'
        +'<div class="subcard-head"><span class="subcard-title">Timer, AutoStop &amp; Status Rotator</span><span class="subcard-hint">Real-time clock &amp; automatic cycling</span></div>'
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
        +'<div class="field-row">'
          +field("f_autostop","AutoStop after minutes (0 = never)",cfg.autostop_minutes||0,"0")
          +'<div class="field"><label for="f_rot_on"><span>Status Rotator</span></label>'
            +'<select id="f_rot_on" onchange="onRotatorToggle()">'
              +'<option value="0" '+(!cfg.rotator.enabled?"selected":"")+'>Off</option>'
              +'<option value="1" '+(cfg.rotator.enabled?"selected":"")+'>On (cycles lines below)</option>'
            +'</select></div>'
        +'</div>'
        +'<div id="autostop_next" class="subcard-hint" style="margin:-4px 0 8px"></div>'
        +'<div class="field-row">'
          +'<div class="field"><label for="f_quiet_on"><span>Quiet hours (status hides itself)</span></label>'
            +'<select id="f_quiet_on" onchange="onEdit()">'
              +'<option value="0" '+(!cfg.quiet_hours?.enabled?"selected":"")+'>Off</option>'
              +'<option value="1" '+(cfg.quiet_hours?.enabled?"selected":"")+'>On</option>'
            +'</select></div>'
          +'<div class="field"><label for="f_quiet_start"><span>Quiet from</span></label>'
            +'<div class="input-wrap"><input id="f_quiet_start" type="time" value="'+esc(cfg.quiet_hours?.start||"23:00")+'" oninput="onEdit()"></div></div>'
          +'<div class="field"><label for="f_quiet_end"><span>Back at</span></label>'
            +'<div class="input-wrap"><input id="f_quiet_end" type="time" value="'+esc(cfg.quiet_hours?.end||"07:00")+'" oninput="onEdit()"></div></div>'
        +'</div>'
        +'<div class="field"><label><span>Quiet on (day the window starts)</span></label>'
          +'<div style="display:flex;gap:12px;flex-wrap:wrap;padding:4px 0">'
          +["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d,i)=>
            '<label style="display:flex;gap:5px;align-items:center;cursor:pointer">'
            +'<input type="checkbox" class="f_quiet_day" value="'+i+'" '
            +((!Array.isArray(cfg.quiet_hours?.days)||cfg.quiet_hours.days.includes(i))?"checked":"")
            +' onchange="onEdit()"> '+d+'</label>').join("")
          +'</div></div>'
        +'<div class="subcard-hint" style="margin:-4px 0 8px">Inside the window your status disappears and returns on its own — e.g. 23:00 to 07:00 while you sleep, weekdays only. The day is the day the window starts, so Friday 23:00 covers Saturday morning. Uses your city timezone below (UTC until a city is set); changes land on the 2-minute heartbeat.</div>'
        +'<div id="quiet_next" class="subcard-hint" style="margin:-4px 0 8px"></div>'
        +'<div id="rot_panel" class="'+(cfg.rotator.enabled?"":"hidden")+'">'
          +field("f_interval","Rotate every (seconds, min 15) — default per status",cfg.rotator.interval_seconds||60,"60")
          +'<div class="field"><label for="f_rot_shuffle"><span>Shuffle order</span></label>'
            +'<select id="f_rot_shuffle" onchange="onEdit()">'
              +'<option value="0" '+(!cfg.rotator.shuffle?"selected":"")+'>Off (in order)</option>'
              +'<option value="1" '+(cfg.rotator.shuffle?"selected":"")+'>On (fresh random order every cycle)</option>'
            +'</select></div>'
          +'<div class="subcard-hint" style="margin:-4px 0 8px">Each status can carry its own seconds (right box); blank = the default above. Shuffle plays every status once per cycle in a new random order — never the same status twice in a row across cycles. Cloud switches land on the 2-minute heartbeat, so under 120s rounds up to the next heartbeat.</div>'
          +'<div class="field"><label><span>Statuses to cycle</span></label>'
            +'<div id="rot_list" class="rot-list"></div>'
            +'<div style="margin-top:10px"><button type="button" class="btn ghost sm" onclick="addRotRow()">+ Add status line</button></div>'
          +'</div>'
        +'</div>'
      +'</div>'
    +'</div>'

    // SECTION 4: CITY & WEATHER
    +'<div id="sec_place" class="sec-pane">'
      +'<div class="subcard" style="margin-bottom:0">'
        +'<div class="subcard-head"><span class="subcard-title">Your City (Live Time &amp; Weather)</span><span class="subcard-hint">Powers {time}, {greeting}, {weather}, {temp} &amp; {city}</span></div>'
        +'<div class="search-wrap"><svg class="search-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
        +'<input id="f_city_q" placeholder="Search city (Delhi, Mumbai, London, Tokyo…)" autocomplete="off" oninput="citySearch()"></div>'
        +'<div id="city_status" class="lib-status">'+(place?.city?esc(place.city)+", "+esc(place.country)+" · "+esc(place.timezone):place?.timezone?"Using your browser timezone ("+esc(place.timezone)+") — search a city for {weather}/{temp}/{city}.":"No city set — {time} uses UTC and weather stays blank.")+'</div>'
        +'<div id="city_grid" class="chips" style="margin-top:8px"></div>'
        +'<div class="chips" style="margin-top:8px"><span class="subcard-hint" style="align-self:center">Quick cities:</span>'
          +[["Delhi","India","Asia/Kolkata",28.6139,77.2090],["Mumbai","India","Asia/Kolkata",19.0760,72.8777],["London","United Kingdom","Europe/London",51.5072,-0.1276],["New York","United States","America/New_York",40.7128,-74.0060],["Tokyo","Japan","Asia/Tokyo",35.6762,139.6503]].map(q=>'<button type="button" class="chip" onclick="setQuickCity(\\''+q[0]+'\\',\\''+q[1]+'\\',\\''+q[2]+'\\','+q[3]+','+q[4]+')">'+q[0]+'</button>').join("")
        +'</div>'
      +'</div>'
    +'</div>'
  +'</div>'

  // CUSTOM STATUS MODE
  +'<div id="custom_workspace" class="'+(isCustom?"":"hidden")+'">'
    +'<div class="banner-note banner-info"><span><strong>Custom Status mode</strong> shows an emoji + text bubble under your username instead of a game activity.</span></div>'
    +field("f_cs_msg","Custom status message",cfg.custom_status?.message||"","Chilling · {time} · {weather}",128,{clearable:true})
    +'<div class="field-row">'
      +field("f_cs_emoji","Emoji (paste any emoji)",cfg.custom_status?.emoji_name||"","🔥",0,{clearable:true})
      +field("f_cs_emoji_id","Discord custom emoji ID (optional)",cfg.custom_status?.emoji_id||"","1234567890",0,{clearable:true})
    +'</div>'
    +'<div class="field"><label><span>Insert real-time placeholder</span></label><div class="chips">'
      +PLACEHOLDERS.map(x=>'<button type="button" class="chip" onclick="insertToken(\\''+esc(x[0])+'\\',\\'f_cs_msg\\')">+ '+esc(x[0])+'</button>').join("")
    +'</div></div>'
  +'</div>'

  +'<input type="hidden" id="f_mode" value="'+(isCustom?"custom":"rpc")+'">'
  +'<div id="msg" class="err">'+esc(me.last_error||"")+'</div>'
  +'</div>'

  // RIGHT COLUMN: LIVE DISCORD PREVIEW
  +'<div class="preview-col">'
    +'<div class="preview-head"><span class="preview-label">Live Discord Preview</span>'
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
    +'<details class="pv-summary"><summary>Inspect exact Discord payload</summary><pre id="pv_json"></pre></details>'
  +'</div>'
  +'</div>';

  const bn=$("#pv_banner");
  if(p.banner)bn.style.backgroundImage="url(https://cdn.discordapp.com/banners/"+p.id+"/"+p.banner+".png?size=480)";
  else if(p.accent_color!=null)bn.style.background="#"+Number(p.accent_color).toString(16).padStart(6,"0");

  renderRotatorList();
  renderSchedList();
  updateQuietNext();
  updateAutostopNext();
  switchTab(activeTab);
  preview();
  loadGames("");
}

function setMode(m){
  $("#f_mode").value=m;
  $("#m_rpc").className=m==="rpc"?"active":"";
  $("#m_custom").className=m==="custom"?"active":"";
  $("#rpc_workspace").classList.toggle("hidden",m==="custom");
  $("#custom_workspace").classList.toggle("hidden",m!=="custom");
  lastFocusId=m==="custom"?"f_cs_msg":"f_details";
  onEdit();
}

function switchTab(t){
  activeTab=t;
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===t));
  const map={all:["sec_activity","sec_media","sec_rotator","sec_place"],activity:["sec_activity"],media:["sec_media"],rotator:["sec_rotator"],place:["sec_place"]};
  const show=map[t]||map.all;
  document.querySelectorAll(".sec-pane").forEach(p=>p.classList.toggle("hidden",!show.includes(p.id)));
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
  $("#rot_badge").textContent=on?"ON":"OFF";
  $("#rot_active_banner").classList.toggle("hidden",!on);
  $("#rot_panel").classList.toggle("hidden",!on);
  onEdit();
}
function turnOffRotator(){ $("#f_rot_on").value="0"; onRotatorToggle(); }

function renderRotatorList(){
  const box=$("#rot_list");
  if(!box)return;
  if(!rotRows.length) rotRows=[{details:"In a match",state:"Solo"},{details:"Chilling",state:"{time}"}];
  box.innerHTML=rotRows.map((r,i)=>'<div class="rot-item">'
    +'<input placeholder="Details (Line 1)" value="'+esc(r.details)+'" oninput="rotRows['+i+'].details=this.value;onEdit()">'
    +'<input placeholder="State (Line 2)" value="'+esc(r.state)+'" oninput="rotRows['+i+'].state=this.value;onEdit()">'
    +'<input type="number" min="15" max="86400" placeholder="seconds" title="Seconds this status stays up (blank = rotate-every default)" value="'+esc(r.duration||"")+'" oninput="rotRows['+i+'].duration=this.value;onEdit()">'
    +'<button type="button" class="icon-btn" onclick="delRotRow('+i+')" title="Remove">✕</button>'
    +'</div>').join("");
}
function addRotRow(){ rotRows.push({details:"",state:"",duration:""}); renderRotatorList(); onEdit(); }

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
    const d=await api("/api/games?q="+encodeURIComponent(q));
    if(seq!==gameSeq)return;
    const games=d.games||[];
    status.textContent=games.length?"":"No game found for that search.";
    const cur=($("#f_name")?.value||"").toLowerCase();
    grid.innerHTML=games.map(g=>'<button type="button" class="lib-card'+(g.name.toLowerCase()===cur?" picked":"")+'" onclick="pickGame(this)" data-name="'+esc(g.name)+'" data-icon="'+esc(g.icon)+'" data-id="'+esc(g.id||"")+'" data-source="'+esc(g.source||"")+'">'
      +'<img src="'+esc(g.icon)+'" alt="" loading="lazy"><span>'+esc(g.name)+'</span>'
      +'<span class="lib-src">'+(g.source==="steam"?"Steam":"Discord")+'</span></button>').join("");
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
  markDirty(true); preview();
  if(me?.active) scheduleLiveSave(400);
}
function setQuickCity(city,country,timezone,latitude,longitude){
  place={city,country,timezone,latitude,longitude};
  $("#city_status").textContent=city+", "+country+" · "+timezone;
  toast(city+" selected",true);
  markDirty(true); preview();
  if(me?.active) scheduleLiveSave(400);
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

async function pickGame(el){
  const name=el.dataset.name, icon=el.dataset.icon, src=el.dataset.source, gid=el.dataset.id;
  document.querySelectorAll(".lib-card").forEach(c=>c.classList.toggle("picked",c===el));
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

  if(me.active){
    // Wait briefly (up to 1.5s) for real metadata before pushing once to Discord so unlisted games get full details in one call.
    await Promise.race([infoPromise, new Promise(r=>setTimeout(r,1500))]);
    if($("#f_name")?.value===name) scheduleLiveSave(250);
  }else{
    toast(name+" selected — press Start 24/7 when ready",true);
  }
}

async function pickApp(name,domain,type,hint,btnLbl,btnUrl){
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
  if(me.active) scheduleLiveSave(750);
  else toast(name+" selected",true);
}

async function preset(name){
  const p=PRESETS[name]; if(!p)return;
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
  if(me.active) scheduleLiveSave(750);
  else toast(name+" preset loaded",true);
}

function scheduleLiveSave(ms){
  clearTimeout(autoTimer);
  const s=$("#rt_sync"); if(s)s.textContent="Applying to Discord…";
  autoTimer=setTimeout(()=>save(),ms);
}

function resetClean(){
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

function collect(){
  const v=id=>(document.getElementById(id)?.value||"").trim();
  const buttons=[];
  if(v("f_btn1")||v("f_btn1u")) buttons.push({label:v("f_btn1"),url:normUrl(v("f_btn1u"))});
  if(v("f_btn2")||v("f_btn2u")) buttons.push({label:v("f_btn2"),url:normUrl(v("f_btn2u"))});

  const tmode=v("f_timer");
  const timer=tmode==="elapsed";
  const countdown_minutes=tmode==="countdown"?(Number(v("f_countdown"))||30):0;
  const entries=rotRows.map(r=>{const e={details:(r.details||"").trim(),state:(r.state||"").trim()};
    const d=Number(r.duration); if(Number.isFinite(d)&&d>=15)e.duration_seconds=Math.min(86400,Math.floor(d));
    return e;}).filter(e=>e.details||e.state);

  return {
    name:v("f_name")||"Custom RPC",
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
    custom_status:{message:v("f_cs_msg"),emoji_name:v("f_cs_emoji"),emoji_id:v("f_cs_emoji_id"),animated:false},
    party_current:Number(v("f_party_cur"))||0,
    party_max:Number(v("f_party_max"))||0,
    autostop_minutes:Number(v("f_autostop"))||0,
    quiet_hours:{enabled:v("f_quiet_on")==="1",start:v("f_quiet_start")||"23:00",end:v("f_quiet_end")||"07:00",
      days:[...document.querySelectorAll(".f_quiet_day")].filter(el=>el.checked).map(el=>Number(el.value))},
    place:place||{city:"",country:"",timezone:"",latitude:null,longitude:null},
    profile_schedule:schedRows.filter(r=>r.profile.trim()).map(r=>{
      const e={time:r.time||"09:00",profile:r.profile.trim()};
      if(r.days&&r.days.length<7)e.days=r.days;return e;}),
    rotator:{enabled:v("f_rot_on")==="1",interval_seconds:Math.max(15,Number(v("f_interval"))||60),entries,shuffle:v("f_rot_shuffle")==="1"}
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
  if(p.latitude==null||p.longitude==null)return;
  const key=p.latitude+","+p.longitude;
  if(pvWeather.key===key)return;
  pvWeather={key,weather:"",temp:""};
  try{
    const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+p.latitude
      +"&longitude="+p.longitude+"&current=temperature_2m,weather_code");
    const j=await r.json();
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
  const w=pvWeather.weather?(pvWeather.weather+(pvWeather.temp?" · "+pvWeather.temp:"")):"No city set";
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
    if(/^https?:\\/\\//.test(c.large_image)){ t1.src=c.large_image; t1.style.visibility="visible"; }
    else t1.style.visibility="hidden";
  }
  if(t2){
    if(/^https?:\\/\\//.test(c.small_image)){ t2.src=c.small_image; t2.style.visibility="visible"; }
    else t2.style.visibility="hidden";
  }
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

  const csMsg=fillPreview(c.custom_status.message,c);
  const csEmoji=c.custom_status.emoji_id
    ?'<img src="https://cdn.discordapp.com/emojis/'+esc(c.custom_status.emoji_id)+'.png?size=32" alt="">'
    :(c.custom_status.emoji_name?esc(c.custom_status.emoji_name):"");
  const csLine=(csEmoji||csMsg)?(csEmoji+(csEmoji&&csMsg?" ":"")+esc(csMsg)):"";
  $("#pv_custom").innerHTML=c.mode==="custom"?csLine:"";
  $("#pv_act_wrap").style.display=c.mode==="custom"?"none":"";

  if(c.mode==="custom"){
    $("#pv_json").textContent=JSON.stringify({mode:"custom",emoji:c.custom_status.emoji_name||null,state:csMsg},null,2);
    return;
  }

  let details=c.details, state=c.state, rotNote="";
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
    details=rot.entries[idx].details||""; state=rot.entries[idx].state||"";
    rotNote="Rotator "+(idx+1)+"/"+rot.entries.length+" · this one "+durs[idx]+"s"
      +(rot.shuffle?" · shuffle on":"");
  }

  const verb=TYPES[c.type]||"Playing";
  const onLine=PLATFORM_LINE[c.platform]?" on "+PLATFORM_LINE[c.platform]:"";
  $("#pv_type").innerHTML=(PLATFORM_ICON[c.platform]||"")+"<span>"+esc(verb+onLine)+"</span>";
  const rName=fillPreview(c.name,c), rDetails=fillPreview(details,c), rState=fillPreview(state,c);
  $("#pv_name").textContent=rName;
  $("#pv_details").textContent=rDetails;
  $("#pv_state").textContent=rState+(c.party_max>0?(rState?" ":"")+"("+Math.min(c.party_current,c.party_max)+" of "+c.party_max+")":"");
  $("#pv_stream").textContent=c.type==="streaming"?c.stream_url:"";
  $("#pv_rot").textContent=rotNote;
  tickPreviewTime(c);

  $("#pv_btns").innerHTML=c.buttons.filter(b=>b.label).map(b=>'<a class="pv-btn" href="'+esc(b.url||"#")+'" target="_blank" rel="noopener" title="'+esc(b.url)+'">'+esc(b.label)+"</a>").join("");

  const wrap=$("#pv_imgwrap"), img=$("#pv_img"), keyEl=$("#pv_imgkey"), small=$("#pv_small");
  if(/^https?:\\/\\//.test(c.large_image)){
    img.src=c.large_image; img.title=c.large_text||""; img.style.display="block";
    keyEl.classList.add("hidden"); wrap.style.display="";
  }else if(c.large_image){
    img.removeAttribute("src"); img.style.display="none";
    keyEl.textContent=c.large_image; keyEl.classList.remove("hidden"); wrap.style.display="";
  }else{
    img.removeAttribute("src"); wrap.style.display="none";
  }
  if(/^https?:\\/\\//.test(c.small_image)&&wrap.style.display!=="none"){
    small.src=c.small_image; small.title=c.small_text||""; small.style.display="";
  }else{ small.removeAttribute("src"); small.style.display="none"; }

  $("#pv_json").textContent=JSON.stringify({
    sent:{
      name:rName, type:c.type, platform:c.platform,
      details:rDetails||undefined, state:rState||undefined,
      large_image:c.large_image||undefined,
      buttons:c.buttons.length?c.buttons:undefined
    },
    discord_echoed:me?.echoed||null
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

// Real-time 1s loop: ticks demo timer on Home, and live preview + real-time chips on Dashboard.
setInterval(()=>{
  if(view==="home") renderDemo();
  else if(view==="dashboard"&&document.getElementById("f_name")){
    const c=collect();
    tickPreviewTime(c);
    updateLiveBar(c);
  }
},1000);

// Poll live server state every 15s while active so errors/autostop reflect in real time.
setInterval(async()=>{
  if(!me||view!=="dashboard")return;
  try{
    const fresh=await api("/api/me");
    me.active=fresh.active; me.started_at=fresh.started_at; me.last_error=fresh.last_error;
    me.next_scheduled_switch=fresh.next_scheduled_switch; updateSchedNext();
    me.quiet_next=fresh.quiet_next; updateQuietNext();
    me.autostop_next=fresh.autostop_next; updateAutostopNext();
    if(fresh.echoed!==undefined)me.echoed=fresh.echoed;
    updateTopBar();
    const dot=$("#pv_dot"), lbl=$("#pv_live_lbl");
    if(dot)dot.className="presence "+(me.active?"on":"");
    if(lbl)lbl.textContent=me.active?"Live on Discord":"Preview";
    if($("#msg")){
      if(me.last_error)$("#msg").textContent=me.last_error;
      else if(!dirty)$("#msg").textContent="";
    }
    preview();
  }catch(e){}
},15000);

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
async function saveProfile(){
  const name=($("#f_profile_name")?.value||"").trim();
  if(!name){ toast("Name the profile first",false); return; }
  try{
    const d=await api("/api/profiles",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name,config:collect()})});
    me.profiles=d.profiles; renderProfileChips();
    const inp=$("#f_profile_name"); if(inp)inp.value="";
    toast('Profile "'+name+'" saved ✓',true);
  }catch(e){ toast(e.message,false); }
}
async function applyProfile(name){
  try{
    const d=await api("/api/profiles/apply",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name})});
    cfg=d.config; me.profiles=d.profiles; me.active=d.active;
    if(d.echoed!==undefined)me.echoed=d.echoed;
    me.autostop_next=null; // config replaced; poll brings the new deadline
    place=cfg.place||null;
    rotRows=(cfg.rotator?.entries||[]).map(e=>({details:e.details||"",state:e.state||"",duration:e.duration_seconds||""}));
    schedRows=schedFromCfg(cfg);
    renderDashboard(); markDirty(false);
    toast(d.applied?'Profile "'+name+'" is live ✓':'Profile "'+name+'" loaded ✓',true);
    if(d.last_error)$("#msg").textContent=d.last_error;
  }catch(e){ toast(e.message,false); }
}
async function exportBackup(){
  try{
    const r=await fetch("/api/backup");
    if(!r.ok)throw new Error("export failed ("+r.status+")");
    const url=URL.createObjectURL(await r.blob());
    const a=document.createElement("a");
    a.href=url; a.download="discord-custom-rpc-backup.json"; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast("Backup downloaded ✓",true);
  }catch(e){ toast(e.message,false); }
}
async function importBackup(input){
  const file=input.files&&input.files[0];
  input.value="";
  if(!file)return;
  if(!confirm("Import this backup? It replaces your current setup and all profiles."))return;
  try{
    const d=await api("/api/backup/import",{method:"POST",
      headers:{"Content-Type":"application/json"},body:await file.text()});
    cfg=d.config; me.profiles=d.profiles; me.active=d.active;
    if(d.echoed!==undefined)me.echoed=d.echoed;
    me.autostop_next=null; // config replaced; poll brings the new deadline
    place=cfg.place||null;
    rotRows=(cfg.rotator?.entries||[]).map(e=>({details:e.details||"",state:e.state||"",duration:e.duration_seconds||""}));
    schedRows=schedFromCfg(cfg);
    renderDashboard(); markDirty(false);
    toast(d.applied?"Backup imported and live ✓":"Backup imported ✓",true);
    if(d.last_error)$("#msg").textContent=d.last_error;
  }catch(e){ toast(e.message,false); }
}
async function renameProfile(name){
  const next=prompt('Rename profile "'+name+'" to:',name);
  if(next==null||!next.trim()||next.trim()===name)return;
  try{
    const d=await api("/api/profiles/rename",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name,new_name:next.trim()})});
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
  const next=prompt('Duplicate profile "'+name+'" as:',name+" copy");
  if(next==null||!next.trim()||next.trim()===name)return;
  try{
    const d=await api("/api/profiles/duplicate",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name,new_name:next.trim()})});
    me.profiles=d.profiles;
    // Scheduled switches stay on the original — form rows unchanged.
    renderProfileChips();
    toast('Profile duplicated as "'+d.name+'" ✓ (scheduled switches stay on "'+d.source_name+'")',true);
  }catch(e){ toast(e.message,false); }
}
async function deleteProfile(name){
  const refs=schedRows.filter(r=>r.profile===name).length;
  if(!confirm('Delete profile "'+name+'"'+(refs
    ?" and its "+refs+" scheduled switch(es)?":"?")))return;
  try{
    const d=await api("/api/profiles/delete",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name})});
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

async function save(isRetry){
  clearTimeout(autoTimer);
  clearTimeout(retryTimer);
  if(saving){ saveQueued=true; return; }
  saving=true;
  const s=$("#rt_sync");
  if(s&&me?.active)s.textContent="Syncing to Discord…";
  try{
    const d=await api("/api/config",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(collect())});
    cfg=d.config;
    if(d.echoed!==undefined)me.echoed=d.echoed;
    if(d.autostop_next!==undefined){me.autostop_next=d.autostop_next;updateAutostopNext();}
    markDirty(false);
    preview();
    if(d.applied){ $("#msg").textContent=""; if(s)s.textContent="Synced to Discord ✓"; toast("Applied to Discord ✓",true); }
    else if(me.active){
      $("#msg").textContent=d.last_error||"Saved, but Discord did not confirm the update.";
      if(d.retry_after&&!isRetry){
        const ms=Math.min(Math.ceil(d.retry_after*1000)+350,15000);
        if(s)s.textContent="Discord cooldown — retrying in "+Math.ceil(ms/1000)+"s…";
        toast("Discord cooldown — auto-retrying in "+Math.ceil(ms/1000)+"s",false);
        retryTimer=setTimeout(()=>save(true),ms);
      }else{
        if(s)s.textContent="Sync issue";
        toast("Saved, see message below",false);
      }
    }
    else{ $("#msg").textContent=""; if(s)s.textContent="Saved (stopped)"; toast("Saved ✓",true); }
  }catch(e){
    $("#msg").textContent=e.message;
    toast("Could not save — check errors",false);
  }finally{
    saving=false;
    if(saveQueued){ saveQueued=false; scheduleLiveSave(400); }
  }
}

async function togglePower(){
  const stopping=!!me.active;
  const path=stopping?"/api/stop":"/api/start";
  try{
    if(!stopping) await save();
    const d=await api(path,{method:"POST"});
    me.active=d.active;
    if(d.started_at)me.started_at=d.started_at;
    if(d.echoed!==undefined)me.echoed=d.echoed;
    me.autostop_next=d.autostop_next||null; updateAutostopNext();
    updateTopBar();
    const dot=$("#pv_dot"), lbl=$("#pv_live_lbl"), s=$("#rt_sync");
    if(dot)dot.className="presence "+(me.active?"on":"");
    if(lbl)lbl.textContent=me.active?"Live on Discord":"Preview";
    if(s)s.textContent=me.active?"Live on Discord":"Stopped";
    preview();
    toast(me.active?"Status is live 24/7 ✓":"Presence stopped",true);
  }catch(e){
    $("#msg").textContent=e.message;
    toast("Action failed — see message below",false);
  }
}

boot();
</script></body></html>`;
