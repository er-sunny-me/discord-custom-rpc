// Real Xtranslate website (source: Xyzz-4/xtranslate-website index.html),
// served at the nexusbot.in root. Design/content kept intact;
// canonical/OG point at nexusbot.in/.
export const XTRANSLATE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="color-scheme" content="light dark" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<title>Xtranslate — Real-time voice translator for Windows</title>
<meta name="description" content="Xtranslate is a lightweight real-time voice and live-caption translator for Windows. Zero-driver mode, two-way Hindi ⇄ English by default, powered by the Gemini Live API." />
<link rel="canonical" href="https://nexusbot.in/" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Xtranslate" />
<meta property="og:title" content="Xtranslate — Real-time voice translator for Windows" />
<meta property="og:description" content="Xtranslate is a lightweight real-time voice and live-caption translator for Windows. Zero-driver mode, two-way Hindi ⇄ English by default, powered by the Gemini Live API." />
<meta property="og:url" content="https://nexusbot.in/" />
<meta property="og:image" content="https://nexusbot.in/logo.svg" />
<meta name="twitter:card" content="summary" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet" />
<style>
  :root{
    --bg:#eef1f4; --bg2:#e3e9ee; --surface:#ffffff; --surface2:#f6f8fa;
    --ink:#0c141b; --muted:#4c5d6a; --line:#d3dde4;
    --in:#0e7c86; --in-soft:#dff3f4; --out:#b45a08; --out-soft:#fdeeda;
    --accent:#0c141b; --accent-ink:#ffffff;
    --win:#0d151d; --win2:#121e29; --win-line:#223242; --win-ink:#e8f1f6; --win-muted:#8fa6b5;
    --win-in:#2dd4d8; --win-out:#ffb454; --ok:#34d399;
    --shadow:0 24px 60px -24px rgba(12,30,45,.35);
    --radius:18px;
  }
  @media (prefers-color-scheme: dark){
    :root{
      --bg:#0a1016; --bg2:#0d151d; --surface:#111c26; --surface2:#0e1822;
      --ink:#e9f2f7; --muted:#9db2c0; --line:#20303f;
      --in:#2dd4d8; --in-soft:#10333a; --out:#ffb454; --out-soft:#3a2a12;
      --accent:#e9f2f7; --accent-ink:#0a1016;
      --shadow:0 24px 60px -20px rgba(0,0,0,.7);
    }
  }
  *{box-sizing:border-box}
  html{scroll-behavior:smooth}
  @media (prefers-reduced-motion: reduce){ html{scroll-behavior:auto} }
  body{
    margin:0; background:var(--bg); color:var(--ink);
    font-family:"Manrope",system-ui,-apple-system,"Segoe UI",sans-serif;
    font-size:16.5px; line-height:1.6; -webkit-font-smoothing:antialiased;
    padding-bottom:max(env(safe-area-inset-bottom,0px), var(--bottom-padding,0px));
  }
  button,[role="button"],select,summary,input:not([type="checkbox"],[type="radio"]){min-height:2.25rem}
  h1,h2,h3{font-family:"Archivo","Manrope",sans-serif; line-height:1.08; letter-spacing:-.02em; margin:0}
  p{margin:0}
  a{color:inherit}
  .wrap{max-width:1120px; margin:0 auto; padding:0 20px}
  .mono{font-family:"JetBrains Mono",ui-monospace,monospace}

  /* ---------- nav ---------- */
  nav{
    position:sticky; top:0; z-index:50;
    background:color-mix(in srgb, var(--bg) 86%, transparent);
    backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px);
    border-bottom:1px solid var(--line);
  }
  .nav-in{display:flex; align-items:center; gap:18px; height:62px}
  .brand{display:flex; align-items:center; gap:10px; font-family:"Archivo",sans-serif; font-weight:800; font-size:19px; letter-spacing:-.02em; text-decoration:none; min-height:36px}
  .brand .x{color:var(--in)}
  .brand-mark{width:30px;height:30px;border-radius:9px;background:var(--win);display:grid;place-items:center;flex:none}
  .brand-mark svg{display:block}
  .nav-links{display:flex; gap:4px; margin-left:auto}
  .nav-links a{text-decoration:none; color:var(--muted); font-weight:600; font-size:14.5px; padding:9px 12px; border-radius:9px; min-height:36px; display:inline-flex; align-items:center}
  .nav-links a:hover{color:var(--ink); background:var(--surface2)}
  .btn{
    display:inline-flex; align-items:center; justify-content:center; gap:8px;
    font-weight:700; font-size:15px; text-decoration:none; cursor:pointer;
    padding:12px 20px; border-radius:12px; border:1px solid transparent; min-height:44px;
    font-family:inherit; transition:transform .15s ease, background .15s ease, border-color .15s ease;
  }
  .btn:active{transform:translateY(1px)}
  .btn-solid{background:var(--accent); color:var(--accent-ink)}
  .btn-solid:hover{opacity:.88}
  .btn-ghost{background:transparent; color:var(--ink); border-color:var(--line)}
  .btn-ghost:hover{background:var(--surface)}
  .btn-nav{padding:9px 16px; min-height:38px; font-size:14.5px}
  @media (max-width:760px){ .nav-links{display:none} .nav-in .btn{margin-left:auto} }

  /* ---------- hero ---------- */
  .hero{padding:64px 0 26px}
  .hero-grid{display:grid; grid-template-columns:1.02fr .98fr; gap:48px; align-items:center}
  @media (max-width:920px){ .hero-grid{grid-template-columns:1fr; gap:36px} .hero{padding-top:40px} }
  .pill{
    display:inline-flex; align-items:center; gap:8px; font-size:13px; font-weight:700;
    border:1px solid var(--line); background:var(--surface); border-radius:999px; padding:6px 13px; color:var(--muted);
  }
  .pill .dot{width:8px;height:8px;border-radius:50%;background:var(--ok);flex:none}
  h1{font-size:clamp(38px,5.6vw,62px); font-weight:800; margin:20px 0 18px}
  h1 .hi{color:var(--out)}
  h1 .en{color:var(--in)}
  .lede{font-size:18.5px; color:var(--muted); max-width:34em}
  .lede strong{color:var(--ink)}
  .cta-row{display:flex; flex-wrap:wrap; gap:12px; margin:28px 0 18px}
  .hero-note{font-size:14px; color:var(--muted)}
  .hero-note .mono{font-size:13px}

  /* ---------- app window / demo ---------- */
  .app{
    background:var(--win); color:var(--win-ink); border-radius:20px; overflow:hidden;
    box-shadow:var(--shadow); border:1px solid var(--win-line);
  }
  .app-bar{display:flex; align-items:center; gap:8px; padding:13px 16px; border-bottom:1px solid var(--win-line); background:var(--win2)}
  .app-bar .lights{display:flex; gap:7px}
  .app-bar .lights i{width:11px;height:11px;border-radius:50%;display:block}
  .app-bar .lights i:nth-child(1){background:#ff5f57}.app-bar .lights i:nth-child(2){background:#febc2e}.app-bar .lights i:nth-child(3){background:#28c840}
  .app-title{font-family:"Archivo",sans-serif; font-weight:700; font-size:14.5px; margin-left:6px}
  .app-title span{color:var(--win-muted); font-weight:500}
  .app-status{margin-left:auto; display:inline-flex; align-items:center; gap:7px; font-family:"JetBrains Mono",monospace; font-size:12px; color:var(--win-muted)}
  .app-status .dot{width:8px;height:8px;border-radius:50%;background:#5b7183}
  .app-status.live{color:var(--ok)}
  .app-status.live .dot{background:var(--ok); box-shadow:0 0 0 4px rgba(52,211,153,.18)}
  .app-body{padding:18px 18px 20px}
  .lang-row{display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:16px}
  .lang-chip{
    font-family:"JetBrains Mono",monospace; font-size:13px; font-weight:700;
    border:1px solid var(--win-line); border-radius:10px; padding:7px 12px; background:var(--win2);
  }
  .lang-chip small{display:block; font-size:10.5px; font-weight:500; color:var(--win-muted); letter-spacing:.06em; text-transform:uppercase}
  .lang-chip.out{color:var(--win-out)} .lang-chip.in{color:var(--win-in)}
  .swap{color:var(--win-muted); font-size:17px}
  .dir-row{display:flex; gap:8px; flex-wrap:wrap; margin-bottom:16px}
  .dir-btn{
    font-family:inherit; font-size:13.5px; font-weight:700; cursor:pointer;
    background:transparent; color:var(--win-muted); border:1px solid var(--win-line);
    border-radius:999px; padding:8px 14px; min-height:36px;
  }
  .dir-btn[aria-pressed="true"]{background:var(--win-ink); color:var(--win); border-color:var(--win-ink)}
  .wave{display:flex; align-items:center; gap:3px; height:34px; margin:2px 0 14px}
  .wave i{flex:1; min-width:2px; border-radius:2px; background:linear-gradient(180deg,var(--win-in),var(--win-out)); height:18%; opacity:.35; transition:height .18s ease, opacity .18s ease}
  .app.running .wave i{opacity:.95}
  .captions{display:grid; gap:10px; min-height:196px; align-content:start}
  .cap{
    border:1px solid var(--win-line); border-radius:14px; padding:13px 15px; background:rgba(255,255,255,.02);
    opacity:0; transform:translateY(6px); transition:opacity .35s ease, transform .35s ease;
  }
  .cap.show{opacity:1; transform:none}
  .cap .tag{font-family:"JetBrains Mono",monospace; font-size:11.5px; font-weight:700; letter-spacing:.08em; display:flex; gap:8px; align-items:center; margin-bottom:5px}
  .cap.in .tag{color:var(--win-in)} .cap.out .tag{color:var(--win-out)}
  .cap .tag .src{color:var(--win-muted); font-weight:500; letter-spacing:0}
  .cap .orig{color:var(--win-muted); font-size:14.5px}
  .cap .trans{font-size:17.5px; font-weight:700; line-height:1.4}
  .cap .cursor{display:inline-block; width:8px; height:1em; background:currentColor; vertical-align:-2px; margin-left:2px; animation:blink 1s steps(1) infinite}
  @keyframes blink{50%{opacity:0}}
  @media (prefers-reduced-motion: reduce){ .cap{transition:none} .cap .cursor{animation:none} .wave i{transition:none} }
  .app-foot{display:flex; align-items:center; gap:12px; margin-top:16px; flex-wrap:wrap}
  .start-btn{
    font-family:"Archivo",sans-serif; font-weight:800; letter-spacing:.04em; font-size:14px; cursor:pointer;
    border:none; border-radius:12px; padding:13px 22px; min-height:46px;
    background:var(--win-in); color:#06262b;
  }
  .start-btn.stop{background:#ff5f57; color:#2b0605}
  .app-foot .hint{font-size:13px; color:var(--win-muted)}
  .demo-label{text-align:center; font-size:13px; color:var(--muted); margin-top:12px}

  /* ---------- strip ---------- */
  .strip{border-top:1px solid var(--line); border-bottom:1px solid var(--line); background:var(--surface2); margin-top:44px}
  .strip-in{display:flex; flex-wrap:wrap; gap:10px 34px; padding:18px 0; justify-content:center}
  .strip span{font-size:14px; font-weight:700; color:var(--muted); display:inline-flex; gap:8px; align-items:center}
  .strip b{color:var(--ink)}

  /* ---------- sections ---------- */
  section{padding:72px 0 8px}
  .sec-head{max-width:44em; margin-bottom:36px}
  .sec-head h2{font-size:clamp(28px,3.6vw,40px); font-weight:800; margin-bottom:12px}
  .sec-head p{color:var(--muted); font-size:17px}
  .kicker{font-family:"JetBrains Mono",monospace; font-size:12.5px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--in); margin-bottom:12px}

  .steps{display:grid; grid-template-columns:repeat(3,1fr); gap:16px}
  @media (max-width:860px){ .steps{grid-template-columns:1fr} }
  .step{background:var(--surface); border:1px solid var(--line); border-radius:var(--radius); padding:24px}
  .step .num{font-family:"JetBrains Mono",monospace; font-weight:700; font-size:13px; color:var(--in); border:1px solid var(--line); width:34px; height:34px; border-radius:10px; display:grid; place-items:center; margin-bottom:16px; background:var(--surface2)}
  .step h3{font-size:19px; margin-bottom:8px}
  .step p{color:var(--muted); font-size:15.5px}
  .step p strong{color:var(--ink)}

  .dir-cards{display:grid; grid-template-columns:repeat(3,1fr); gap:16px; margin-top:16px}
  @media (max-width:860px){ .dir-cards{grid-template-columns:1fr} }
  .dir-card{border-radius:var(--radius); padding:24px; border:1px solid var(--line); background:var(--surface)}
  .dir-card .flow{font-family:"JetBrains Mono",monospace; font-size:13px; font-weight:700; margin-bottom:12px; display:flex; align-items:center; gap:8px; flex-wrap:wrap}
  .dir-card h3{font-size:18px; margin-bottom:8px}
  .dir-card p{color:var(--muted); font-size:15.5px}
  .tag-in{color:var(--in)} .tag-out{color:var(--out)}
  .badge{display:inline-block; font-size:11.5px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; background:var(--in-soft); color:var(--in); border-radius:999px; padding:3px 10px; vertical-align:2px; margin-left:8px}

  .feat-grid{display:grid; grid-template-columns:repeat(3,1fr); gap:16px}
  @media (max-width:920px){ .feat-grid{grid-template-columns:repeat(2,1fr)} }
  @media (max-width:600px){ .feat-grid{grid-template-columns:1fr} }
  .feat{background:var(--surface); border:1px solid var(--line); border-radius:var(--radius); padding:24px}
  .feat .ico{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;margin-bottom:16px;background:var(--in-soft);color:var(--in)}
  .feat:nth-child(even) .ico{background:var(--out-soft);color:var(--out)}
  .feat h3{font-size:17.5px; margin-bottom:7px}
  .feat p{color:var(--muted); font-size:15px}
  .feat .mono{font-size:13px}

  /* virtual mic */
  .vmic{background:var(--win); color:var(--win-ink); border-radius:24px; padding:clamp(26px,4.5vw,48px); border:1px solid var(--win-line)}
  .vmic h2{font-size:clamp(26px,3.4vw,38px); font-weight:800; margin-bottom:12px}
  .vmic .kicker{color:var(--win-out)}
  .vmic p.lead{color:var(--win-muted); font-size:17px; max-width:42em}
  .vmic-grid{display:grid; grid-template-columns:1fr 1fr; gap:36px; margin-top:30px}
  @media (max-width:860px){ .vmic-grid{grid-template-columns:1fr} }
  .vmic ol{margin:0; padding:0; list-style:none; counter-reset:vm; display:grid; gap:16px}
  .vmic ol li{counter-increment:vm; display:flex; gap:14px; color:var(--win-muted); font-size:15.5px}
  .vmic ol li::before{
    content:counter(vm); flex:none; width:30px; height:30px; border-radius:9px; display:grid; place-items:center;
    font-family:"JetBrains Mono",monospace; font-size:13px; font-weight:700; color:var(--win-out);
    border:1px solid var(--win-line); background:var(--win2);
  }
  .vmic ol strong{color:var(--win-ink)}
  .vmic .apps{display:grid; gap:12px; align-content:start}
  .vmic .app-row{display:flex; align-items:center; gap:14px; border:1px solid var(--win-line); background:var(--win2); border-radius:14px; padding:15px 17px}
  .vmic .app-row b{font-size:16px}
  .vmic .app-row span{color:var(--win-muted); font-size:14px; display:block}
  .vmic .note{margin-top:26px; font-size:14px; color:var(--win-muted); border-top:1px solid var(--win-line); padding-top:18px}
  .vmic .note strong{color:var(--win-ink)}

  /* install */
  .install-grid{display:grid; grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr); gap:16px; align-items:start}
  .install-grid>*,.two>*,.hero-grid>*,.vmic-grid>*{min-width:0}
  .code-card{max-width:100%}
  @media (max-width:860px){ .install-grid{grid-template-columns:1fr} }
  .req{background:var(--surface); border:1px solid var(--line); border-radius:var(--radius); padding:24px}
  .req h3{font-size:18px; margin-bottom:14px}
  .req ul{margin:0; padding:0; list-style:none; display:grid; gap:12px}
  .req li{display:flex; gap:11px; color:var(--muted); font-size:15.5px}
  .req li svg{flex:none; margin-top:3px; color:var(--in)}
  .req li strong{color:var(--ink)}
  .req a{font-weight:700; color:var(--in); text-underline-offset:3px}
  .code-card{background:var(--win); color:var(--win-ink); border-radius:var(--radius); border:1px solid var(--win-line); overflow:hidden}
  .code-head{display:flex; align-items:center; padding:12px 16px; border-bottom:1px solid var(--win-line); background:var(--win2); font-size:13.5px; font-weight:700}
  .copy-btn{
    margin-left:auto; font-family:inherit; font-size:13px; font-weight:700; cursor:pointer;
    background:transparent; color:var(--win-muted); border:1px solid var(--win-line);
    border-radius:9px; padding:7px 13px; min-height:36px;
  }
  .copy-btn:hover{color:var(--win-ink)}
  .code-card pre{margin:0; padding:18px; white-space:pre-wrap; overflow-wrap:anywhere; font-family:"JetBrains Mono",monospace; font-size:14px; line-height:1.75}
  .code-card .c{color:var(--win-muted)} .code-card .g{color:var(--win-in)}
  .after-code{margin-top:16px; color:var(--muted); font-size:15.5px}
  .after-code strong{color:var(--ink)}
  .after-code .mono{font-size:13.5px; background:var(--surface); border:1px solid var(--line); border-radius:6px; padding:1px 7px}

  /* privacy + specs */
  .two{display:grid; grid-template-columns:1.08fr .92fr; gap:16px; align-items:start}
  @media (max-width:860px){ .two{grid-template-columns:1fr} }
  .panel{background:var(--surface); border:1px solid var(--line); border-radius:var(--radius); padding:26px}
  .panel h3{font-size:19px; margin-bottom:16px}
  .priv-list{margin:0; padding:0; list-style:none; display:grid; gap:15px}
  .priv-list li{display:flex; gap:12px; font-size:15.5px; color:var(--muted)}
  .priv-list li strong{color:var(--ink)}
  .priv-list svg{flex:none; margin-top:3px; color:var(--in)}
  .priv-list .mono{font-size:13px}
  .spec{width:100%; border-collapse:collapse; font-size:15px}
  .spec th,.spec td{text-align:left; padding:10px 0; border-bottom:1px solid var(--line); vertical-align:top}
  .spec tr:last-child th,.spec tr:last-child td{border-bottom:none}
  .spec th{color:var(--muted); font-weight:600; width:42%; padding-right:14px}
  .spec td{font-weight:600}
  .spec .mono{font-size:13px; font-weight:500; overflow-wrap:anywhere}
  .priv-list .mono,.vmic .mono{overflow-wrap:anywhere}

  /* faq */
  .faq{display:grid; gap:10px; max-width:820px}
  details{background:var(--surface); border:1px solid var(--line); border-radius:14px; padding:0 20px}
  summary{cursor:pointer; font-weight:700; font-size:16.5px; padding:17px 0; list-style:none; display:flex; justify-content:space-between; align-items:center; gap:14px}
  summary::-webkit-details-marker{display:none}
  summary::after{content:"+"; font-family:"JetBrains Mono",monospace; font-size:20px; color:var(--in); flex:none}
  details[open] summary::after{content:"–"}
  details p{color:var(--muted); padding:0 0 18px; font-size:15.5px; max-width:46em}
  details p strong{color:var(--ink)}
  details .mono{font-size:13.5px}

  /* final cta + footer */
  .final{margin:76px 0 0; background:var(--win); color:var(--win-ink); border-radius:24px; padding:clamp(30px,5vw,56px); text-align:center; border:1px solid var(--win-line)}
  .final h2{font-size:clamp(28px,4vw,44px); font-weight:800; margin-bottom:14px}
  .final h2 .hi{color:var(--win-out)} .final h2 .en{color:var(--win-in)}
  .final p{color:var(--win-muted); max-width:36em; margin:0 auto 26px; font-size:17px}
  .final .btn-solid{background:var(--win-ink); color:var(--win)}
  .final .btn-ghost{color:var(--win-ink); border-color:var(--win-line)}
  .final .btn-ghost:hover{background:var(--win2)}
  footer{padding:40px 0 48px; margin-top:56px; border-top:1px solid var(--line)}
  .foot-in{display:flex; flex-wrap:wrap; gap:14px 30px; align-items:center; color:var(--muted); font-size:14.5px}
  .foot-in a{font-weight:700; text-decoration:none; min-height:36px; display:inline-flex; align-items:center}
  .foot-in a:hover{color:var(--ink)}
  .foot-in .right{margin-left:auto}
  @media (max-width:640px){ .foot-in .right{margin-left:0} }

  /* ===== Premium layer (14 Dec 2026) ===== */
  body{background:
    radial-gradient(900px 520px at 12% -8%, color-mix(in srgb, var(--in) 20%, transparent), transparent 60%),
    radial-gradient(820px 500px at 92% 0%, color-mix(in srgb, var(--out) 17%, transparent), transparent 60%),
    linear-gradient(180deg, var(--bg), var(--bg2));}
  nav{background:color-mix(in srgb, var(--bg) 72%, transparent); box-shadow:0 10px 34px -22px rgba(0,0,0,.45)}
  .hero{padding:88px 0 34px}
  h1{font-size:clamp(44px,6.4vw,74px); letter-spacing:-.035em}
  h1 .hi{background:linear-gradient(92deg,var(--out),#ffcf7d); -webkit-background-clip:text; background-clip:text; color:transparent}
  h1 .en{background:linear-gradient(92deg,var(--in),#7deef0); -webkit-background-clip:text; background-clip:text; color:transparent}
  .lede{font-size:19.5px}
  .pill{backdrop-filter:blur(10px); box-shadow:0 8px 24px -16px rgba(0,0,0,.5)}
  .btn{border-radius:14px; padding:14px 24px; box-shadow:0 14px 30px -16px rgba(0,0,0,.55)}
  .btn-solid{background:linear-gradient(135deg,var(--in),#0a5f68); color:#fff; border:none}
  .btn-solid:hover{opacity:1; transform:translateY(-2px)}
  .btn-ghost{backdrop-filter:blur(8px)}
  .btn-ghost:hover{transform:translateY(-2px)}
  .app{border-radius:24px; transform:perspective(1200px) rotateY(-4deg) rotateX(1.5deg); transition:transform .5s ease; box-shadow:0 44px 90px -34px rgba(0,0,0,.65), 0 0 0 1px color-mix(in srgb, var(--in) 26%, transparent), 0 0 90px -30px var(--in)}
  .app:hover{transform:none}
  .strip{margin-top:54px; border-block:1px solid var(--line); background:color-mix(in srgb, var(--surface) 62%, transparent); backdrop-filter:blur(12px)}
  section{padding:84px 0}
  h2{font-size:clamp(30px,4vw,44px); letter-spacing:-.03em}
  .feat,.dir-card,.step,.panel,.faq details{border-radius:20px; box-shadow:0 22px 46px -30px rgba(0,0,0,.5); transition:transform .25s ease, box-shadow .25s ease}
  .feat:hover,.dir-card:hover,.step:hover{transform:translateY(-4px)}
  .final{border-radius:28px; padding:64px 28px; background:radial-gradient(640px 320px at 20% 0%, color-mix(in srgb, var(--in) 26%, transparent), transparent 62%), radial-gradient(640px 320px at 85% 100%, color-mix(in srgb, var(--out) 24%, transparent), transparent 62%), var(--surface); border:1px solid var(--line); box-shadow:var(--shadow)}
  footer{border-top:1px solid var(--line); backdrop-filter:blur(10px)}
  @keyframes rise{from{opacity:0; transform:translateY(22px)} to{opacity:1; transform:none}}
  .hero-grid>*{animation:rise .8s ease both}
  .hero-grid>*:nth-child(2){animation-delay:.14s}
  @media (prefers-reduced-motion: reduce){ .hero-grid>*{animation:none} .app{transform:none} .btn,.feat,.dir-card,.step{transition:none} }
  @media (max-width:920px){ .hero{padding-top:48px} .app{transform:none} section{padding:60px 0} }
</style>
</head>
<body>

<nav aria-label="Main">
  <div class="wrap nav-in">
    <a class="brand" href="#top" aria-label="Xtranslate home">
      <span class="brand-mark" aria-hidden="true">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M4 5v14M4 12h7M20 5v14M20 12h-7" stroke="#2dd4d8" stroke-width="2.4" stroke-linecap="round"/><path d="M9 8l3 4-3 4M15 8l-3 4 3 4" stroke="#ffb454" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </span>
      <span><span class="x">X</span>translate</span>
    </a>
    <div class="nav-links">
      <a href="#how">How it works</a>
      <a href="#features">Features</a>
      <a href="#virtual-mic">Virtual Mic</a>
      <a href="#install">Install</a>
      <a href="#privacy">Privacy</a>
      <a href="#faq">FAQ</a>
    </div>
    <a class="btn btn-solid btn-nav" href="https://github.com/er-sunny-me/x-live-Translator.git" target="_blank" rel="noopener">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
      GitHub
    </a>
  </div>
</nav>

<header class="hero" id="top">
  <div class="wrap hero-grid">
    <div>
      <span class="pill"><span class="dot" aria-hidden="true"></span> Windows 10 / 11 · Zero-driver mode · Microsoft Store certification</span>
      <h1>Speak <span class="hi">Hindi</span>.<br />They hear <span class="en">English</span>.<br />Live.</h1>
      <p class="lede">Xtranslate is a lightweight <strong>real-time voice &amp; live-caption translator</strong> for Windows, built in Rust and powered by the Gemini Live API. It captures your mic and your system audio directly — <strong>no VB-CABLE, no Voicemeeter, no audio routing setup</strong> — and translates both directions as the conversation happens.</p>
      <div class="cta-row">
        <a class="btn btn-solid" href="https://github.com/er-sunny-me/x-live-Translator.git" target="_blank" rel="noopener">Get it on GitHub</a>
        <a class="btn btn-ghost" href="#install">How to install</a>
      </div>
      <p class="hero-note">Default setup: <span class="mono">hi ⇄ en</span>, Hinglish included. Bring your own free Gemini API key — your audio goes straight to Google, never through a developer server.</p>
    </div>

    <div>
      <div class="app" id="demoApp">
        <div class="app-bar">
          <span class="lights" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="app-title">Xtranslate <span>— Live Translation</span></span>
          <span class="app-status" id="demoStatus"><span class="dot" aria-hidden="true"></span><span id="demoStatusText">Stopped</span></span>
        </div>
        <div class="app-body">
          <div class="lang-row">
            <span class="lang-chip out"><small>My language</small>hi · Hindi</span>
            <span class="swap" aria-hidden="true">⇄</span>
            <span class="lang-chip in"><small>Target language</small>en · English</span>
          </div>
          <div class="dir-row" role="group" aria-label="Translation direction">
            <button type="button" class="dir-btn" data-dir="two" aria-pressed="true">Two-way</button>
            <button type="button" class="dir-btn" data-dir="in" aria-pressed="false">Target → Me</button>
            <button type="button" class="dir-btn" data-dir="out" aria-pressed="false">Me → Target</button>
          </div>
          <div class="wave" id="wave" aria-hidden="true"></div>
          <div class="captions" id="captions" aria-live="polite"></div>
          <div class="app-foot">
            <button type="button" class="start-btn" id="startBtn">START TRANSLATION</button>
            <span class="hint" id="demoHint">Press start — captions appear as speech comes in.</span>
          </div>
        </div>
      </div>
      <p class="demo-label">Interactive preview of the app window — try the direction switch.</p>
    </div>
  </div>

  <div class="strip">
    <div class="wrap strip-in">
      <span><b>Zero-driver</b> by default</span>
      <span><b>WASAPI loopback</b> system capture</span>
      <span><b>[IN] / [OUT]</b> live captions</span>
      <span><b>Echo protection</b> built in</span>
      <span><b>Rust</b> native app</span>
      <span><b>No telemetry</b>, no backend</span>
    </div>
  </div>
</header>

<main>
  <!-- HOW IT WORKS -->
  <section id="how">
    <div class="wrap">
      <div class="sec-head">
        <p class="kicker">How it works</p>
        <h2>Install, add your key, press start.</h2>
        <p>Most live translators make you install virtual cables and rewire your audio devices first. Xtranslate skips that entirely — it listens to Windows itself.</p>
      </div>
      <div class="steps">
        <div class="step">
          <div class="num">1</div>
          <h3>It captures both sides</h3>
          <p>Your <strong>default microphone</strong> and your <strong>system audio</strong> (native WASAPI loopback) are captured automatically — and if you switch output device mid-call, it recovers on its own.</p>
        </div>
        <div class="step">
          <div class="num">2</div>
          <h3>Gemini Live translates</h3>
          <p>Audio streams directly from your PC to the <strong>Gemini Live API</strong> with your own key. The interpreter prompt is tuned for <strong>Hindi and Hinglish</strong> — mixed Hindi-English sentences included.</p>
        </div>
        <div class="step">
          <div class="num">3</div>
          <h3>You hear it, and read it</h3>
          <p>Translated speech plays on your speakers or headphones while <strong><span class="mono">[IN]</span> and <span class="mono">[OUT]</span> captions</strong> stream in the window. Barge-in flushes the queue the moment new speech arrives.</p>
        </div>
      </div>

      <div class="dir-cards">
        <div class="dir-card">
          <p class="flow"><span class="tag-in">[IN]</span> System audio → My language</p>
          <h3>Target → Me</h3>
          <p>Watch a stream, video or call in another language and hear — plus read — it in yours. Microphone stays off.</p>
        </div>
        <div class="dir-card">
          <p class="flow"><span class="tag-out">[OUT]</span> Microphone → Target language</p>
          <h3>Me → Target</h3>
          <p>Speak naturally; your translated voice plays to the selected output, with captions so you can verify what was said.</p>
        </div>
        <div class="dir-card">
          <p class="flow"><span class="tag-in">[IN]</span> + <span class="tag-out">[OUT]</span> Both inputs</p>
          <h3>Two-way <span class="badge">Default</span></h3>
          <p>Full conversation mode: both directions translated at once, each with its own caption stream and echo protection between them.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- FEATURES -->
  <section id="features">
    <div class="wrap">
      <div class="sec-head">
        <p class="kicker">Features</p>
        <h2>Built for real calls, not demos.</h2>
        <p>The hard part of live translation isn't the translation — it's echo, repeats, room noise and devices changing mid-sentence. That's where most of the engineering here went.</p>
      </div>
      <div class="feat-grid">
        <div class="feat">
          <div class="ico"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z"/></svg></div>
          <h3>Zero-driver default mode</h3>
          <p>Ready on first launch. No Voicemeeter, no VB-CABLE, no manual routing — default mic in, system audio via WASAPI loopback.</p>
        </div>
        <div class="feat">
          <div class="ico"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 12h6M7 15.5h9M16.5 12H17"/></svg></div>
          <h3>Live captions, both ways</h3>
          <p><span class="mono">[IN]</span> and <span class="mono">[OUT]</span> translations stream into the window as speech happens, next to the spoken playback.</p>
        </div>
        <div class="feat">
          <div class="ico"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg></div>
          <h3>Echo &amp; repeat protection</h3>
          <p>The mic pauses during translated playback, returned phrases are detected and suppressed, and rendered voice is subtracted from the system mix — so it doesn't translate itself in a loop.</p>
        </div>
        <div class="feat">
          <div class="ico"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/></svg></div>
          <h3>Mic noise threshold</h3>
          <p>Room noise triggering captions? Raise the threshold. Quiet speech getting cut? Lower it — or set it to zero to disable filtering entirely.</p>
        </div>
        <div class="feat">
          <div class="ico"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-2.6-6.3M21 4v5h-5"/></svg></div>
          <h3>Device-change recovery</h3>
          <p>Plug in headphones or switch your default output mid-session — system-audio capture follows the active Windows playback device.</p>
        </div>
        <div class="feat">
          <div class="ico"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/></svg></div>
          <h3>Hinglish-aware</h3>
          <p>Defaults to <span class="mono">hi ⇄ en</span> with a prompt that expects Hindi and English in the same sentence — the way people actually talk. Set any language codes you need.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- VIRTUAL MIC -->
  <section id="virtual-mic">
    <div class="wrap">
      <div class="vmic">
        <p class="kicker">Optional · Virtual Mic mode</p>
        <h2>Send your translated voice into Discord, Meet or a game.</h2>
        <p class="lead">Zero-driver mode plays translation on your own speakers. When the other side needs to <em>hear</em> your translated voice, the optional virtual microphone routes it into another app's mic input instead. It's off by default — enable it only when you need it.</p>
        <div class="vmic-grid">
          <ol>
            <li><span>The virtual mic driver bundle (<span class="mono">.inf</span> + <span class="mono">.sys</span>) lives in the <span class="mono">driver\\</span> folder next to the app.</span></li>
            <li><span>Open <strong>Settings &amp; Audio Routing</strong> and click <strong>Install Virtual Mic Driver</strong> (Windows UAC prompt).</span></li>
            <li><span>Turn on <strong>“Send my translation to a virtual mic instead of speakers”</strong> and pick the device, or leave it on Auto.</span></li>
            <li><span>In Discord / Meet / your game, select the <strong>virtual microphone as Input Device</strong> and keep physical headphones as output.</span></li>
          </ol>
          <div class="apps">
            <div class="app-row"><div><b>Discord</b><span>Voice channels &amp; calls — they hear English, you speak Hindi.</span></div></div>
            <div class="app-row"><div><b>Google Meet</b><span>Meetings and classes across languages, captions on your side.</span></div></div>
            <div class="app-row"><div><b>Games</b><span>In-game voice chat with teammates who don't share your language.</span></div></div>
          </div>
        </div>
        <p class="note"><strong>Honest status:</strong> the driver currently in the repo is <strong>test-signed</strong> (test certificate + install script included), so on a normal Windows PC it may need test-signing/trust steps before Windows accepts it — a production-signed driver is still to come. Zero-driver mode needs none of this. In protected Virtual Mic mode each short reply is also buffered and checked against recent phrases, so a returned echo doesn't get re-translated; end any mic test or input monitoring before starting Two-way mode.</p>
      </div>
    </div>
  </section>

  <!-- INSTALL -->
  <section id="install">
    <div class="wrap">
      <div class="sec-head">
        <p class="kicker">Install</p>
        <h2>Running in about two minutes.</h2>
        <p>Xtranslate 1.0 is in <strong>Microsoft Store certification</strong> right now. Until it goes live there, you can build it from source in about two minutes.</p>
      </div>
      <div class="install-grid">
        <div class="req">
          <h3>You'll need</h3>
          <ul>
            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m4 12.5 5 5L20 6.5"/></svg><span><strong>Windows 10 or 11</strong>, 64-bit.</span></li>
            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m4 12.5 5 5L20 6.5"/></svg><span>A <strong>Gemini API key</strong> from <a href="https://aistudio.google.com/" target="_blank" rel="noopener">Google AI Studio</a> — yours, so usage stays under your account.</span></li>
            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m4 12.5 5 5L20 6.5"/></svg><span><strong>Rust (stable)</strong> from <a href="https://rustup.rs/" target="_blank" rel="noopener">rustup.rs</a> to build from source.</span></li>
            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m4 12.5 5 5L20 6.5"/></svg><span><strong>Headphones recommended</strong> for two-way calls — they keep speaker audio out of your mic.</span></li>
          </ul>
        </div>
        <div>
          <div class="code-card">
            <div class="code-head">PowerShell — build &amp; run
              <button type="button" class="copy-btn" id="copyBtn">Copy</button>
            </div>
            <pre id="installCode"><span class="c"># Clone the repo</span>
git clone https://github.com/er-sunny-me/x-live-Translator.git
<span class="g">cd</span> x-live-Translator

<span class="c"># Build and launch</span>
cargo build --release
cargo run --release</pre>
          </div>
          <p class="after-code">Then paste your Gemini API key, set <strong>My Language</strong> and <strong>Target Language</strong> (for example <span class="mono">hi</span> and <span class="mono">en</span>), pick a direction and click <strong>START TRANSLATION</strong>. Wait for <strong>Ready</strong> before speaking — and stop before changing direction.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- PRIVACY + SPECS -->
  <section id="privacy">
    <div class="wrap">
      <div class="sec-head">
        <p class="kicker">Privacy</p>
        <h2>Your voice never touches a developer server.</h2>
        <p>There isn't one. Xtranslate is a client-side app: audio goes from your PC directly to Google, under your own API key.</p>
      </div>
      <div class="two">
        <div class="panel">
          <h3>How your data is handled</h3>
          <ul class="priv-list">
            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z"/></svg><span><strong>Zero telemetry, no backend.</strong> The developer collects nothing — no recordings, transcripts, keys or personal data.</span></li>
            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z"/></svg><span><strong>Direct to Google over TLS.</strong> Mic and system audio stream to the Gemini Live API (<span class="mono">wss://generativelanguage.googleapis.com</span>) using your key, under Google's terms.</span></li>
            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z"/></svg><span><strong>Only while you run it.</strong> Capture starts when you click START TRANSLATION and stops the moment you stop or close the app. No background recording.</span></li>
            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z"/></svg><span><strong>Key protected by Windows DPAPI.</strong> Settings and logs live in <span class="mono">%APPDATA%\\x-live-Translator</span> — delete that folder and everything local is gone. Captions are kept out of log files.</span></li>
          </ul>
        </div>
        <div class="panel">
          <h3>Under the hood</h3>
          <table class="spec">
            <tr><th>Platform</th><td>Windows 10 / 11 (64-bit)</td></tr>
            <tr><th>Built with</th><td>Rust · eframe UI · cpal · Tokio</td></tr>
            <tr><th>System capture</th><td>Native WASAPI loopback</td></tr>
            <tr><th>Translation</th><td>Gemini Live API<br /><span class="mono">gemini-3.1-flash-live-preview</span></td></tr>
            <tr><th>Audio</th><td>16 kHz in · 24 kHz out</td></tr>
            <tr><th>Default languages</th><td><span class="mono">hi ⇄ en</span> (Hinglish-aware)</td></tr>
            <tr><th>Packaging</th><td>MSIX manifest + WiX installer in repo</td></tr>
            <tr><th>Version</th><td>0.1.0 — early, actively built</td></tr>
          </table>
        </div>
      </div>
    </div>
  </section>

  <!-- FAQ -->
  <section id="faq">
    <div class="wrap">
      <div class="sec-head">
        <p class="kicker">FAQ</p>
        <h2>Questions, answered straight.</h2>
      </div>
      <div class="faq">
        <details>
          <summary>Do I need VB-CABLE or Voicemeeter?</summary>
          <p><strong>No.</strong> That's the whole point of Zero-Driver Mode — Xtranslate captures your default mic and system audio (WASAPI loopback) natively. A virtual mic driver is only needed for the optional mode where your translated voice goes <em>into</em> Discord, Meet or a game.</p>
        </details>
        <details>
          <summary>Why do I need my own Gemini API key?</summary>
          <p>Translation runs on Google's Gemini Live API, and Xtranslate has no developer backend to route it through. Using <strong>your own key</strong> from Google AI Studio means your audio goes straight from your PC to Google under your account — and nobody in between can see it.</p>
        </details>
        <details>
          <summary>Which languages does it support?</summary>
          <p>It defaults to <span class="mono">hi ⇄ en</span> with special handling for <strong>Hinglish</strong> — Hindi and English mixed in one sentence. You can set My Language and Target Language to other language codes in the app; quality depends on what the Gemini Live model handles well.</p>
        </details>
        <details>
          <summary>Will it translate its own voice in a loop?</summary>
          <p>Echo protection is on by default to prevent exactly that: the mic pauses during translated playback (plus a short tail), repeated/returned phrases are suppressed, and the rendered voice is subtracted from the system mix. Headphones still give the cleanest two-way experience, and you can disable protection if your devices are fully isolated.</p>
        </details>
        <details>
          <summary>Does it record in the background?</summary>
          <p><strong>No.</strong> Capture runs only between START TRANSLATION and STOP — or closing the app. Settings stay in <span class="mono">%APPDATA%\\x-live-Translator</span>, your API key is protected with Windows DPAPI, and captions are excluded from log files.</p>
        </details>
        <details>
          <summary>Is it on the Microsoft Store yet?</summary>
          <p>Almost — <strong>Xtranslate 1.0 is in Microsoft Store certification</strong>. Once it passes, it will be a one-click install from the Store. Until then, building from source with <span class="mono">cargo run --release</span> is the way in.</p>
        </details>
      </div>

      <div class="final">
        <h2>Your next call doesn't need<br />a <span class="hi">common</span> <span class="en">language</span>.</h2>
        <p>Clone the repo, add your Gemini key, and press START TRANSLATION. Zero drivers, zero routing, both directions live.</p>
        <div class="cta-row" style="justify-content:center; margin:0">
          <a class="btn btn-solid" href="https://github.com/er-sunny-me/x-live-Translator.git" target="_blank" rel="noopener">View source on GitHub</a>
          <a class="btn btn-ghost" href="#install">Install steps</a>
        </div>
      </div>
    </div>
  </section>
</main>

<footer>
  <div class="wrap foot-in">
    <span><strong style="color:var(--ink)">Xtranslate</strong> · x-live-Translator</span>
    <a href="https://github.com/er-sunny-me/x-live-Translator.git" target="_blank" rel="noopener">GitHub repo</a>
    <a href="#privacy">Privacy</a>
    <a href="#virtual-mic">Virtual Mic</a>
    <a href="https://zero0.in/">Xyz RPC</a><span class="right">Built by er-sunny-me · Rust + Gemini Live API · hello@nexusbot.in</span>
  </div>
</footer>

<script>
(function(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- waveform bars ---------- */
  var wave = document.getElementById("wave");
  var bars = [];
  for (var i = 0; i < 42; i++){ var b = document.createElement("i"); wave.appendChild(b); bars.push(b); }
  var waveTimer = null;
  function waveTick(){
    bars.forEach(function(bar, idx){
      var h = 14 + Math.abs(Math.sin(Date.now()/260 + idx*0.55)) * 62 + Math.random()*22;
      bar.style.height = Math.min(100, h) + "%";
    });
  }
  function waveStart(){ if (reduced || waveTimer) return; waveTick(); waveTimer = setInterval(waveTick, 160); }
  function waveStop(){ clearInterval(waveTimer); waveTimer = null; bars.forEach(function(bar){ bar.style.height = "18%"; }); }

  /* ---------- demo conversation ---------- */
  var script = [
    { dir:"in",  src:"System audio · English", orig:"“Hey! Can you hear me clearly on the call?”", trans:"“Hey! Kya tumhe call par meri awaaz saaf sunai de rahi hai?”" },
    { dir:"out", src:"Microphone · Hindi",     orig:"“Haan, bilkul saaf hai. Main Hindi me bol raha hoon, tumhe English me sunai dega.”", trans:"“Yes, perfectly clear. I'm speaking in Hindi, and you'll hear it in English.”" },
    { dir:"in",  src:"System audio · English", orig:"“That's amazing — there's almost no delay.”", trans:"“Ye toh kamaal hai — delay lagbhag hai hi nahi.”" },
    { dir:"out", src:"Microphone · Hinglish",  orig:"“Bas START dabao, koi driver ya cable setup nahi chahiye.”", trans:"“Just press START — no driver or cable setup needed.”" }
  ];

  var app = document.getElementById("demoApp");
  var captions = document.getElementById("captions");
  var startBtn = document.getElementById("startBtn");
  var statusEl = document.getElementById("demoStatus");
  var statusText = document.getElementById("demoStatusText");
  var hint = document.getElementById("demoHint");
  var dirBtns = Array.prototype.slice.call(document.querySelectorAll(".dir-btn"));

  var running = false, direction = "two", timers = [], step = 0;

  function later(fn, ms){ timers.push(setTimeout(fn, ms)); }
  function clearTimers(){ timers.forEach(clearTimeout); timers = []; }

  function visibleLines(){
    return script.filter(function(l){ return direction === "two" || l.dir === direction; });
  }

  function makeCap(line){
    var el = document.createElement("div");
    el.className = "cap " + line.dir;
    var tag = document.createElement("div"); tag.className = "tag";
    tag.innerHTML = (line.dir === "in" ? "[IN]" : "[OUT]") + ' <span class="src"></span>';
    tag.querySelector(".src").textContent = line.src;
    var orig = document.createElement("div"); orig.className = "orig"; orig.textContent = line.orig;
    var trans = document.createElement("div"); trans.className = "trans";
    el.appendChild(tag); el.appendChild(orig); el.appendChild(trans);
    return { el: el, trans: trans };
  }

  function typeInto(el, text, done){
    if (reduced){ el.textContent = text; done(); return; }
    var i = 0;
    var cursor = document.createElement("span"); cursor.className = "cursor";
    (function tick(){
      if (!running) return;
      i += 2;
      el.textContent = text.slice(0, i);
      el.appendChild(cursor);
      if (i < text.length){ later(tick, 26); }
      else { cursor.remove(); done(); }
    })();
  }

  function playNext(){
    if (!running) return;
    var lines = visibleLines();
    if (step >= lines.length){
      hint.textContent = "Ready — waiting for speech…";
      later(function(){ if (running){ captions.innerHTML = ""; step = 0; playNext(); } }, 5200);
      return;
    }
    var line = lines[step++];
    var cap = makeCap(line);
    captions.appendChild(cap.el);
    while (captions.children.length > 2) captions.removeChild(captions.firstChild);
    requestAnimationFrame(function(){ cap.el.classList.add("show"); });
    hint.textContent = line.dir === "in" ? "Translating incoming audio…" : "Translating your voice…";
    later(function(){
      typeInto(cap.trans, line.trans, function(){
        hint.textContent = "Ready — wait for Ready before speaking again.";
        later(playNext, 1900);
      });
    }, reduced ? 0 : 650);
  }

  function setRunning(on){
    running = on;
    clearTimers();
    app.classList.toggle("running", on);
    statusEl.classList.toggle("live", on);
    startBtn.textContent = on ? "STOP TRANSLATION" : "START TRANSLATION";
    startBtn.classList.toggle("stop", on);
    if (on){
      statusText.textContent = "Ready";
      captions.innerHTML = ""; step = 0;
      waveStart();
      playNext();
    } else {
      statusText.textContent = "Stopped";
      hint.textContent = "Press start — captions appear as speech comes in.";
      waveStop();
    }
  }

  startBtn.addEventListener("click", function(){ setRunning(!running); });

  dirBtns.forEach(function(btn){
    btn.addEventListener("click", function(){
      direction = btn.getAttribute("data-dir");
      dirBtns.forEach(function(b){ b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      if (running){ clearTimers(); captions.innerHTML = ""; step = 0; playNext(); }
    });
  });

  /* auto-start the preview when it scrolls into view (once) */
  var started = false;
  if ("IntersectionObserver" in window && !reduced){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting && !started){ started = true; setRunning(true); io.disconnect(); }
      });
    }, { threshold: 0.35 });
    io.observe(app);
  } else if (reduced){
    /* static full transcript for reduced motion */
    visibleLines().slice(0,2).forEach(function(line){
      var cap = makeCap(line);
      cap.trans.textContent = line.trans;
      cap.el.classList.add("show");
      captions.appendChild(cap.el);
    });
    statusText.textContent = "Ready";
  }

  /* ---------- copy install commands ---------- */
  var copyBtn = document.getElementById("copyBtn");
  copyBtn.addEventListener("click", function(){
    var text = "git clone https://github.com/er-sunny-me/x-live-Translator.git\\ncd x-live-Translator\\ncargo build --release\\ncargo run --release";
    function done(){ copyBtn.textContent = "Copied ✓"; setTimeout(function(){ copyBtn.textContent = "Copy"; }, 2000); }
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(function(){ copyBtn.textContent = "Copy failed"; });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch(e){ copyBtn.textContent = "Copy failed"; }
      ta.remove();
    }
  });
})();
</script>
</body>
</html>
`;
