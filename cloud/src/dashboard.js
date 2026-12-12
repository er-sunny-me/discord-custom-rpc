// Cloud dashboard, embedded — no build step, no CDN.
// Warm charcoal, one accent (Discord blurple), mint only for "live".
export const DASHBOARD_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Custom RPC — Cloud</title>
<style>
:root{
  --bg:#171614; --panel:#201e1b; --panel-2:#262320; --line:#322e29; --line-soft:#2a2723;
  --text:#f2efe9; --muted:#a8a296; --faint:#7d776c;
  --accent:#5865f2; --accent-hover:#4752c4; --mint:#3ba55d; --mint-text:#57c785;
  --danger:#d9534f; --danger-hover:#c24340;
  --radius:14px;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--text);
  font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  font-size:15px;line-height:1.5;-webkit-font-smoothing:antialiased}
a{color:#9aa7ff;text-decoration:none} a:hover{text-decoration:underline}
::selection{background:rgba(88,101,242,.45)}

/* ---------- top bar ---------- */
.topbar{position:sticky;top:0;z-index:20;background:rgba(23,22,20,.92);backdrop-filter:blur(8px);
  border-bottom:1px solid var(--line-soft)}
.topbar-in{max-width:1080px;margin:0 auto;padding:0 20px;height:58px;display:flex;align-items:center;gap:12px}
.logo{display:flex;align-items:center;gap:10px;color:var(--text);font-weight:650;font-size:15.5px;letter-spacing:-.01em}
.logo:hover{text-decoration:none}
.logo-mark{width:30px;height:30px;border-radius:9px;background:var(--accent);display:grid;place-items:center;flex:none}
.topbar .spacer{flex:1}
.topbar .tag{color:var(--faint);font-size:13px}
@media(max-width:560px){.topbar .tag{display:none}}

.wrap{max-width:1080px;margin:0 auto;padding:34px 20px 70px}
.intro{max-width:640px;margin-bottom:28px}
.intro h1{font-size:26px;line-height:1.2;letter-spacing:-.02em;margin:0 0 8px;font-weight:700}
.intro p{color:var(--muted);margin:0;font-size:15px}

/* ---------- layout ---------- */
.grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:22px;align-items:start}
@media(max-width:880px){.grid{grid-template-columns:1fr}}
.panel{background:var(--panel);border:1px solid var(--line-soft);border-radius:var(--radius);padding:24px}
@media(max-width:560px){.panel{padding:18px}}

/* ---------- account row ---------- */
.account{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:18px;border-bottom:1px solid var(--line-soft)}
.account .who{font-weight:600}
.account .logout{margin-left:auto;color:var(--muted);font-size:13.5px}
.pill{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:999px;font-size:12.5px;
  font-weight:600;border:1px solid var(--line);color:var(--muted)}
.pill .dot{width:7px;height:7px;border-radius:50%;background:var(--faint)}
.pill.on{color:var(--mint-text);border-color:rgba(59,165,93,.45);background:rgba(59,165,93,.12)}
.pill.on .dot{background:var(--mint)}

/* ---------- presets ---------- */
.presets{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
.presets .lbl{align-self:center;color:var(--faint);font-size:13px;margin-right:2px}
.chip{background:var(--panel-2);border:1px solid var(--line);color:var(--text);border-radius:999px;
  padding:6px 14px;font:inherit;font-size:13.5px;font-weight:550;cursor:pointer;transition:border-color .15s,background .15s}
.chip:hover{border-color:#4a453d;background:#2b2824}
.chip:active{transform:translateY(1px)}

/* ---------- game library ---------- */
.lib-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;margin-top:14px}
.lib-card{background:var(--panel-2);border:1px solid var(--line-soft);border-radius:12px;padding:14px 8px 11px;
  display:flex;flex-direction:column;align-items:center;gap:9px;cursor:pointer;color:var(--text);
  font:inherit;text-align:center;transition:border-color .15s,background .15s}
.lib-card:hover{border-color:#4a453d;background:#2b2824}
.lib-card img{width:44px;height:44px;border-radius:10px;object-fit:cover;background:#1a1917}
.lib-card span{font-size:12.5px;font-weight:550;line-height:1.3;word-break:break-word}
.lib-src{font-size:10.5px;font-weight:600;color:var(--faint);border:1px solid var(--line);border-radius:999px;padding:0 7px;line-height:1.7}
.lib-status{color:var(--faint);font-size:13.5px;margin-top:14px}
.lib-status:empty{display:none}
.apps-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.app-chip{display:inline-flex;align-items:center;gap:8px;background:var(--panel-2);border:1px solid var(--line);
  color:var(--text);border-radius:999px;padding:6px 13px 6px 9px;font:inherit;font-size:13.5px;font-weight:550;cursor:pointer}
.app-chip:hover{border-color:#4a453d;background:#2b2824}
.app-chip img{width:18px;height:18px}

/* ---------- form sections ---------- */
section.block{margin-top:30px}
section.block:first-of-type{margin-top:24px}
.block-head{display:flex;align-items:baseline;gap:10px;margin-bottom:4px}
.block-head h2{font-size:15px;font-weight:650;letter-spacing:-.005em;margin:0}
.block-head .hint{color:var(--faint);font-size:13px}
.field{margin-top:16px}
.field-row{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:560px){.field-row{grid-template-columns:1fr}}
label{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;font-weight:550;
  color:var(--muted);margin-bottom:6px}
.count{font-size:12px;color:var(--faint);font-variant-numeric:tabular-nums;font-weight:400}
.count.over{color:#e5736e;font-weight:600}
input,select,textarea{width:100%;background:#1a1917;border:1px solid var(--line);border-radius:9px;
  color:var(--text);padding:10px 12px;font:inherit;font-size:14.5px;transition:border-color .15s,box-shadow .15s}
input::placeholder,textarea::placeholder{color:#5f5a51}
input:hover,select:hover,textarea:hover{border-color:#423d36}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--accent);
  box-shadow:0 0 0 3px rgba(88,101,242,.25)}
textarea{resize:vertical;min-height:96px;line-height:1.55}
select{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23a8a296' stroke-width='1.6' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 12px center;padding-right:32px}

/* ---------- actions ---------- */
.actions{display:flex;gap:10px;margin-top:32px;flex-wrap:wrap;align-items:center}
button{font:inherit;font-weight:600;font-size:14.5px;border-radius:9px;padding:11px 20px;cursor:pointer;
  border:1px solid transparent;transition:background .15s,border-color .15s}
button.primary{background:var(--accent);color:#fff}
button.primary:hover{background:var(--accent-hover)}
button.ghost{background:transparent;border-color:var(--line);color:var(--text)}
button.ghost:hover{border-color:#4a453d;background:var(--panel-2)}
button.stop{background:transparent;border-color:rgba(217,83,79,.55);color:#e5736e}
button.stop:hover{background:rgba(217,83,79,.12);border-color:var(--danger)}
button:disabled{opacity:.5;cursor:default}
.err{color:#e5736e;white-space:pre-wrap;margin-top:14px;font-size:14px}
.err:empty{display:none}
.note{color:var(--faint);font-size:13px;margin:22px 0 0;padding-top:16px;border-top:1px solid var(--line-soft)}
.note code{background:var(--panel-2);border:1px solid var(--line-soft);border-radius:5px;padding:0 5px;
  font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:var(--muted)}

/* ---------- preview: Discord profile popout ---------- */
.preview-col{position:sticky;top:82px}
@media(max-width:880px){.preview-col{position:static}}
.preview-label{font-size:13px;font-weight:600;color:var(--muted);margin:0 0 10px 2px}
.popout{background:#111214;border-radius:12px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.55);
  border:1px solid rgba(255,255,255,.05);font-family:"gg sans","Noto Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.popout .banner{height:60px;background:#5865f2;background-size:cover;background-position:center}
.popout .body{padding:0 16px 16px}
.popout .avatar-wrap{margin-top:-40px;position:relative;width:80px}
.avatar{width:80px;height:80px;border-radius:50%;background:var(--accent);border:7px solid #111214;
  display:grid;place-items:center;font-weight:700;font-size:28px;color:#fff;overflow:hidden}
.avatar img{width:100%;height:100%;object-fit:cover}
.presence{position:absolute;right:3px;bottom:5px;width:20px;height:20px;border-radius:50%;
  background:#80848e;border:5px solid #111214}
.presence.on{background:#23a55a}
.popout .displayname{font-size:20px;font-weight:700;color:#f2f3f5;margin-top:10px;line-height:1.2}
.popout .username{color:#dbdee1;font-size:14px;margin-top:1px}
.popout .custom-line{color:#dbdee1;font-size:14px;margin-top:8px;display:flex;align-items:center;gap:6px}
.popout .custom-line:empty{display:none}
.popout .custom-line img{width:18px;height:18px}
.popout .divider{height:1px;background:rgba(255,255,255,.07);margin:14px 0 0}
.act{margin-top:14px;background:#1e1f22;border-radius:8px;padding:12px}
.act .kind2{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.02em;color:#f2f3f5;
  display:flex;align-items:center;gap:6px}
.act .kind2 svg{flex:none;color:#b5bac1}
.act .act-main{display:flex;gap:12px;align-items:flex-start;margin-top:10px}
.act .act-imgwrap{position:relative;flex:none;width:60px;height:60px}
.act .act-img{width:60px;height:60px;border-radius:8px;object-fit:cover;background:#2b2d31;display:block}
.act .act-small{position:absolute;right:-5px;bottom:-5px;width:24px;height:24px;border-radius:50%;
  object-fit:cover;border:3px solid #1e1f22;background:#2b2d31}
.act .act-text{min-width:0;flex:1}
.act .name{font-weight:600;color:#f2f3f5;font-size:15px;line-height:1.3;word-break:break-word}
.act .line{color:#dbdee1;font-size:14px;line-height:1.35;word-break:break-word}
.act .line:empty{display:none}
.act .time{color:#dbdee1;font-size:14px;line-height:1.35}
.act .time:empty{display:none}
.act .stream-url{color:#00a8fc;font-size:13px;word-break:break-all}
.act .stream-url:empty{display:none}
.act button{width:100%;margin-top:8px;background:#4e5058;color:#fff;padding:8px 16px;font-size:14px;
  font-weight:500;border-radius:4px;cursor:default}
.act .rot-note{color:#949ba4;font-size:12px;margin-top:10px}
.act .rot-note:empty{display:none}
.preview-note{color:var(--faint);font-size:13px;margin:12px 2px 0}

/* ---------- login ---------- */
.login{max-width:430px;margin:56px auto 0;text-align:left}
.login .panel{padding:30px}
.login h2{font-size:20px;letter-spacing:-.015em;margin:0 0 10px}
.login p{color:var(--muted);margin:0 0 22px;font-size:14.5px}
.login .primary{display:inline-flex;align-items:center;gap:9px}
.login .fine{color:var(--faint);font-size:13px;margin:18px 0 0}
.loading{color:var(--muted);padding:8px 2px}

/* ---------- footer / toast ---------- */
footer{border-top:1px solid var(--line-soft);margin-top:10px}
.footer-in{max-width:1080px;margin:0 auto;padding:20px;display:flex;gap:14px;flex-wrap:wrap;
  color:var(--faint);font-size:13.5px;align-items:center}
.footer-in .spacer{flex:1}
#toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,16px);z-index:50;
  background:#2b2824;border:1px solid var(--line);color:var(--text);border-radius:10px;
  padding:11px 18px;font-size:14px;font-weight:550;box-shadow:0 14px 36px rgba(0,0,0,.5);
  opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;max-width:min(92vw,480px);text-align:center}
#toast.show{opacity:1;transform:translate(-50%,0)}
#toast.ok{border-color:rgba(59,165,93,.55)}
#toast.bad{border-color:rgba(217,83,79,.6)}
</style></head><body>

<header class="topbar"><div class="topbar-in">
  <a class="logo" href="/">
    <span class="logo-mark"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="9" width="4" height="9" rx="2" fill="#fff"/><rect x="10" y="4" width="4" height="14" rx="2" fill="#fff" opacity=".75"/><rect x="17" y="12" width="4" height="6" rx="2" fill="#fff" opacity=".5"/></svg></span>
    Custom RPC
  </a>
  <span class="tag">Cloud presence, around the clock</span>
  <span class="spacer"></span>
  <a href="https://github.com/er-sunny-me/discord-custom-rpc" style="color:var(--muted);font-size:13.5px">GitHub</a>
</div></header>

<div class="wrap">
  <div id="app"><p class="loading">Loading your dashboard…</p></div>
</div>

<footer><div class="footer-in">
  <span>Custom RPC — open source, official Discord login only. No token, no selfbot.</span>
  <span class="spacer"></span>
  <a href="https://github.com/er-sunny-me/discord-custom-rpc">github.com/er-sunny-me/discord-custom-rpc</a>
</div></footer>

<div id="toast" role="status"></div>

<script>
const $=s=>document.querySelector(s); let me=null, cfg=null, toastTimer=null, place=null;
const TYPES={playing:"Playing",listening:"Listening to",watching:"Watching",competing:"Competing in",streaming:"Streaming"};
const PLATFORMS={desktop:"Desktop",xbox:"Xbox",ps5:"PlayStation 5",ps4:"PlayStation 4",meta_quest:"Meta Quest (VR)",android:"Android (Mobile)",ios:"iOS (Mobile)",samsung:"Samsung",embedded:"Console (Embedded)"};
const PLATFORM_LINE={xbox:"Xbox",ps5:"PlayStation 5",ps4:"PlayStation 4",meta_quest:"Meta Quest",embedded:"Console"};
// Presets only set name + type. Details/state are the user's own words —
// a preset must never invent a status that then leaks onto every game.
const PRESETS={
  Coding:{name:"Visual Studio Code",type:"playing",details:"",state:""},
  Gaming:{name:"Minecraft",type:"playing",details:"",state:""},
  Music:{name:"Spotify",type:"listening",details:"",state:""},
  Studying:{name:"Studying",type:"playing",details:"",state:""},
  Streaming:{name:"Live Stream",type:"streaming",details:"",state:""}
};
async function api(path,opts){const r=await fetch(path,opts);const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||(d.errors||[]).join("\\n")||r.status);return d}
function esc(s){return String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function toast(text,ok){
  const t=$("#toast"); t.textContent=text; t.className="show "+(ok?"ok":"bad");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>{t.className=""},3400);
}
async function boot(){
  const err=new URLSearchParams(location.search).get("login_error");
  try{ me=await api("/api/me"); cfg=me.config; place=cfg.place||null; render(); }
  catch(e){
    $("#app").innerHTML='<div class="login"><div class="panel">'
    +'<h2>Set your Discord status, once.</h2>'
    +'<p>Your activity stays on around the clock — even with your PC off. Log in with Discord and this app updates your presence through Discord\\'s official API.</p>'
    +'<a href="/auth/login"><button class="primary"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.2.4a18 18 0 0 1 4.5 2.3 15.6 15.6 0 0 0-13.4 0A18 18 0 0 1 10.8 3.4L10.6 3a19.8 19.8 0 0 0-4.9 1.5C2.6 9.1 2 13.6 2.4 18a19.9 19.9 0 0 0 6 3l.5-.7a12.9 12.9 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4a12.9 12.9 0 0 1-2 1l.5.7a19.9 19.9 0 0 0 6-3c.5-5.1-.8-9.5-3.8-13.6ZM8.7 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm6.6 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z"/></svg>Log in with Discord</button></a>'
    +'<p class="fine">Discord will ask you to authorize activity updates. You can revoke it any time in Discord Settings → Authorized Apps. Your password is never seen by this app.</p>'
    +(err?'<div class="err">Login did not finish ('+esc(err)+'). Please try again.</div>':"")
    +'</div></div>';
  }
}
function field(id,label,val,ph,max){
  const count=max?'<span class="count" id="c_'+id+'"></span>':"";
  return '<div class="field"><label for="'+id+'"><span>'+label+'</span>'+count+'</label>'
    +'<input id="'+id+'" value="'+esc(val)+'" placeholder="'+(ph||"")+'" oninput="preview()"></div>';
}
function block(title,hint,inner){
  return '<section class="block"><div class="block-head"><h2>'+title+'</h2>'
    +(hint?'<span class="hint">'+hint+'</span>':"")+'</div>'+inner+'</section>';
}
function render(){
  const p=me.profile, av=p.avatar?'<img src="https://cdn.discordapp.com/avatars/'+p.id+'/'+p.avatar+'.png?size=128" alt="">':esc(p.username[0].toUpperCase());
  $("#app").innerHTML=
    '<div class="intro"><h1>Your status, always on.</h1>'
    +'<p>Pick what Discord shows on your profile. Save applies instantly while live — no need to restart.</p></div>'
  +'<div class="grid"><div class="panel">'
  +'<div class="account"><span class="who">'+esc(p.username)+'</span>'
  +'<span id="state" class="pill '+(me.active?"on":"")+'"><span class="dot"></span>'+(me.active?"Live 24/7":"Stopped")+'</span>'
  +'<a href="/auth/logout" class="logout">Log out</a></div>'
  +'<div class="presets"><span class="lbl">Start from a preset</span>'
  +Object.keys(PRESETS).map(n=>'<button type="button" class="chip" onclick="preset(\\''+n+'\\')">'+n+'</button>').join("")
  +'</div>'
  +block("Game library","search 100,000+ games — Discord + Steam library, logo included",
      '<div class="field"><label for="f_game_q"><span>Search games</span></label>'
    +'<input id="f_game_q" placeholder="Minecraft, Valorant, GTA…" autocomplete="off" oninput="gameSearch()"></div>'
    +'<div id="lib_status" class="lib-status">Loading popular games…</div>'
    +'<div id="lib_grid" class="lib-grid"></div>'
    +'<div class="field"><label><span>Apps &amp; tools</span></label><div class="apps-row">'
    +APPS.map(a=>'<button type="button" class="app-chip" onclick="pickApp(\\''+a[0]+'\\',\\''+a[1]+'\\',\\''+a[2]+'\\')">'
      +'<img src="https://cdn.simpleicons.org/'+a[1]+'" alt="" loading="lazy">'+a[0]+'</button>').join("")
    +'</div></div>')
  +block("Activity","what people see first",
      field("f_name","Activity name",cfg.name,"My Game")
    +'<div class="field-row"><div class="field"><label for="f_type"><span>Type</span></label><select id="f_type" onchange="preview()">'
    +Object.keys(TYPES).map(t=>'<option '+(cfg.type===t?"selected":"")+'>'+t+'</option>').join("")+'</select></div>'
    +'<div class="field"><label for="f_platform"><span>Platform — device shown on your profile</span></label><select id="f_platform" onchange="preview()">'
    +Object.keys(PLATFORMS).map(p=>'<option value="'+p+'" '+(cfg.platform===p?"selected":"")+'>'+PLATFORMS[p]+'</option>').join("")+'</select></div></div>'
    +field("f_details","Details",cfg.details,"In a match · {elapsed}",128)
    +field("f_state","State",cfg.state,"Solo queue",128)
    +'<div class="field-row">'+field("f_party_cur","Party — current size (0 = off)",cfg.party_current||0,"35")
    +field("f_party_max","Party — max size",cfg.party_max||0,"50")+'</div>'
    +field("f_stream_url","Stream URL — streaming type only",cfg.stream_url,"https://twitch.tv/you"))
  +block("Custom status","emoji + message instead of the activity above",
      '<div class="field"><label for="f_mode"><span>Mode</span></label><select id="f_mode" onchange="preview()">'
    +'<option value="rpc" '+(cfg.mode!=="custom"?"selected":"")+'>Activity (RPC)</option>'
    +'<option value="custom" '+(cfg.mode==="custom"?"selected":"")+'>Custom status</option></select></div>'
    +field("f_cs_msg","Custom status message",cfg.custom_status?.message||"","{greeting}! {weather} {temp} in {city}",128)
    +'<div class="field-row">'+field("f_cs_emoji","Emoji — paste one, e.g. 🔥",cfg.custom_status?.emoji_name||"","🔥")
    +field("f_cs_emoji_id","Custom emoji ID — optional",cfg.custom_status?.emoji_id||"","1234567890")+'</div>'
    +'<p class="note" style="border:none;padding:0;margin-top:14px">Discord allows one activity per cloud session, so Custom status replaces the game activity while this mode is on. Online / Idle / Do Not Disturb cannot be set through Discord\\'s official API — that stays whatever your Discord app shows.</p>')
  +block("Images","logo URL from the library, or your own art-asset key",
      '<div class="field-row">'+field("f_large_image","Large image — URL or key",cfg.large_image,"logo")
    +field("f_large_text","Large image text",cfg.large_text,"Hover text")+'</div>'
    +'<div class="field-row">'+field("f_small_image","Small image key",cfg.small_image,"")
    +field("f_small_text","Small image text",cfg.small_text,"")+'</div>')
  +block("Buttons","up to two, shown under your activity",
      '<div class="field-row">'+field("f_btn1","Button 1 label",cfg.buttons[0]?.label||"","Watch")
    +field("f_btn1u","Button 1 URL",cfg.buttons[0]?.url||"","https://…")+'</div>'
    +'<div class="field-row">'+field("f_btn2","Button 2 label",cfg.buttons[1]?.label||"","Join")
    +field("f_btn2u","Button 2 URL",cfg.buttons[1]?.url||"","https://…")+'</div>')
  +block("Timer","elapsed time or a countdown",
      '<div class="field-row"><div class="field"><label for="f_timer"><span>Timer</span></label>'
    +'<select id="f_timer" onchange="preview()"><option value="elapsed" '+(cfg.timer&&!cfg.countdown_minutes?"selected":"")+'>Elapsed</option>'
    +'<option value="none" '+(!cfg.timer?"selected":"")+'>None</option></select></div>'
    +field("f_countdown","Countdown minutes — 0 turns it off",cfg.countdown_minutes||0,"50")+'</div>'
    +field("f_autostop","AutoStop after minutes — 0 = never (60 = 1 hour)",cfg.autostop_minutes||0,"0"))
  +block("Config","your city powers time, weather and greeting placeholders",
      '<div class="field"><label for="f_city_q"><span>Search your city</span></label>'
    +'<input id="f_city_q" placeholder="Delhi, Mumbai, London…" autocomplete="off" oninput="citySearch()"></div>'
    +'<div id="city_status" class="lib-status">'+(cfg.place?.city?esc(cfg.place.city)+", "+esc(cfg.place.country)+" · "+esc(cfg.place.timezone):"No city set yet — placeholders use UTC and weather stays empty.")+'</div>'
    +'<div id="city_grid" class="apps-row"></div>')
  +block("Rotator","cycle details and state lines automatically",
      '<div class="field"><label for="f_rotator"><span>One entry per line: details | state</span></label>'
    +'<textarea id="f_rotator" rows="4" oninput="preview()" placeholder="In a match | Solo&#10;Chilling | {time}">'
    +esc((cfg.rotator.entries||[]).map(e=>(e.details||"")+" | "+(e.state||"")).join("\\n"))+'</textarea></div>'
    +'<div class="field-row">'+field("f_interval","Change every (seconds)",cfg.rotator.interval_seconds||60,"60")
    +'<div class="field"><label for="f_rot_on"><span>Rotator</span></label>'
    +'<select id="f_rot_on" onchange="preview()"><option value="0" '+(!cfg.rotator.enabled?"selected":"")+'>Off</option>'
    +'<option value="1" '+(cfg.rotator.enabled?"selected":"")+'>On</option></select></div></div>')
  +'<div class="actions"><button class="ghost" onclick="save()">'+(me.active?"Save &amp; Apply":"Save changes")+'</button>'
  +(me.active?'<button class="stop" onclick="act(\\'/api/stop\\')">Stop presence</button>'
             :'<button class="primary" onclick="act(\\'/api/start\\')">Start 24/7</button>')
  +'</div><div id="msg" class="err">'+esc(me.last_error||"")+'</div>'
  +'<p class="note">Placeholders for details, state and custom status — they update on their own:<br>'
  +'<code>{time}</code> <code>{date}</code> <code>{day}</code> <code>{greeting}</code> '
  +'<code>{weather}</code> <code>{temp}</code> <code>{city}</code> <code>{country}</code> '
  +'<code>{elapsed}</code> <code>{uptime}</code> <code>{session}</code><br>'
  +'<code>{countdown:2027-01-01}</code> days left · <code>{countup:2026-01-01}</code> days since · '
  +'<code>{age:2004-04-04}</code> age in years · <code>{random:GG,WP,HF}</code> rotates every 2 minutes.</p>'
  +'</div>'
  +'<div class="preview-col"><p class="preview-label">Live preview — exactly what Discord shows</p>'
  +'<div class="popout"><div class="banner" id="pv_banner"></div><div class="body">'
  +'<div class="avatar-wrap"><div class="avatar">'+av+'</div><span class="presence '+(me.active?"on":"")+'" title="'+(me.active?"Online":"Offline")+'"></span></div>'
  +'<div class="displayname">'+esc(p.global_name||p.username)+'</div>'
  +'<div class="username">'+esc(p.username)+'</div>'
  +'<div class="custom-line" id="pv_custom"></div>'
  +'<div class="divider"></div>'
  +'<div class="act" id="pv_act"><div class="kind2" id="pv_type"></div>'
  +'<div class="act-main"><div class="act-imgwrap" id="pv_imgwrap" style="display:none">'
  +'<img class="act-img" id="pv_img" alt=""><img class="act-small" id="pv_small" alt="" style="display:none"></div>'
  +'<div class="act-text"><div class="name" id="pv_name"></div>'
  +'<div class="line" id="pv_details"></div><div class="line" id="pv_state"></div>'
  +'<div class="time" id="pv_time"></div><div class="stream-url" id="pv_stream"></div></div></div>'
  +'<div id="pv_btns"></div><div class="rot-note" id="pv_rot"></div></div>'
  +'</div></div>'
  +'<p class="preview-note">Updates as you type — platform, images, party, buttons, timer and placeholders included. Empty lines are hidden, just like Discord.</p>'
  +'</div></div>';
  const bn=$("#pv_banner");
  if(p.banner)bn.style.backgroundImage="url(https://cdn.discordapp.com/banners/"+p.id+"/"+p.banner+".png?size=480)";
  else if(p.accent_color!=null)bn.style.background="#"+Number(p.accent_color).toString(16).padStart(6,"0");
  preview();
  loadGames("");
}
const APPS=[["VS Code","vscodium","Code editor"],["Cursor","cursor","AI code editor"],["Spotify","spotify","Music"],
  ["YouTube","youtube","Videos"],["Chrome","googlechrome","Web browser"],["Firefox","firefox","Web browser"],
  ["Discord","discord","Chat"],["GitHub","github","Code hosting"],["Twitch","twitch","Live streams"],
  ["Steam","steam","Games"],["Netflix","netflix","Movies & shows"],["WhatsApp","whatsapp","Messaging"],
  ["Instagram","instagram","Photos & reels"],["X","x","Posts"],["Telegram","telegram","Messaging"],
  ["Figma","figma","Design"],["Blender","blender","3D creation"],["Unity","unity","Game engine"],
  ["Unreal Engine","unrealengine","Game engine"],["OBS Studio","obsstudio","Recording & streaming"],
  ["Notion","notion","Notes"],["Obsidian","obsidian","Notes"],["Android","android","Mobile"],
  ["Apple","apple",""],["Linux","linux","Operating system"]];
let gameTimer=null, gameSeq=0;
function gameSearch(){
  clearTimeout(gameTimer);
  gameTimer=setTimeout(()=>loadGames(document.getElementById("f_game_q").value.trim()),300);
}
async function loadGames(q){
  const seq=++gameSeq, status=$("#lib_status"), grid=$("#lib_grid");
  if(!grid)return;
  status.textContent=q?"Searching…":"Loading popular games…";
  try{
    const d=await api("/api/games?q="+encodeURIComponent(q));
    if(seq!==gameSeq)return; // a newer search already won
    const games=d.games||[];
    status.textContent=games.length?(q?"":"Popular right now — search 100,000+ games from Discord + Steam"):"No game found for that search.";
    grid.innerHTML=games.map(g=>'<button type="button" class="lib-card" onclick="pickGame(this)" data-name="'+esc(g.name)+'" data-icon="'+esc(g.icon)+'" data-id="'+esc(g.id||"")+'" data-source="'+esc(g.source||"")+'">'
      +'<img src="'+esc(g.icon)+'" alt="" loading="lazy"><span>'+esc(g.name)+'</span>'
      +'<span class="lib-src">'+(g.source==="steam"?"Steam":"Discord")+'</span></button>').join("");
  }catch(e){ if(seq===gameSeq)status.textContent="Game library could not load — "+e.message; }
}
const setField=(id,v)=>{const el=document.getElementById(id); if(el)el.value=v};
async function pickGame(el){
  const name=el.dataset.name, icon=el.dataset.icon;
  // Name + logo now; details/state cleared immediately so leftover preset
  // text can never ride along, then filled with this game's REAL data
  // (genres/themes, developer, year) — or left empty if none exists.
  setField("f_name",name); setField("f_large_image",icon); setField("f_large_text",name);
  setField("f_details",""); setField("f_state",""); setField("f_type","playing");
  preview();
  try{
    const info=await api("/api/game-info?source="+encodeURIComponent(el.dataset.source)
      +"&id="+encodeURIComponent(el.dataset.id)+"&name="+encodeURIComponent(name));
    if(document.getElementById("f_name").value!==name)return; // user moved on
    setField("f_details",info.details||""); setField("f_state",info.state||"");
    preview();
  }catch(e){ /* no metadata: empty details/state is the honest result */ }
  if(me.active){ save(); } // live: apply to Discord right away
  else toast(name+" selected — press Start 24/7 to go live",true);
}
function pickApp(name,slug,category){
  setField("f_name",name);
  setField("f_large_image","https://cdn.simpleicons.org/"+slug);
  setField("f_large_text",name);
  setField("f_details",category||""); setField("f_state","");
  preview();
  if(me.active){ save(); }
  else toast(name+" selected — press Start 24/7 to go live",true);
}
function preset(name){
  const p=PRESETS[name]; if(!p)return;
  const set=(id,v)=>{const el=document.getElementById(id); if(el)el.value=v};
  set("f_name",p.name); set("f_type",p.type); set("f_details",p.details); set("f_state",p.state);
  preview(); toast(name+" preset applied — Save to keep it",true);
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
      grid.innerHTML=cityResults.map((c,i)=>'<button type="button" class="app-chip" onclick="pickCity('+i+')">'
        +esc(c.city)+(c.admin1?", "+esc(c.admin1):"")+", "+esc(c.country)+" · "+esc(c.timezone)+'</button>').join("");
    }catch(e){ if(seq===citySeq)status.textContent="City search failed — "+e.message; }
  },300);
}
function pickCity(i){
  const c=cityResults[i]; if(!c)return;
  place={city:c.city,country:c.country,timezone:c.timezone,latitude:c.latitude,longitude:c.longitude};
  $("#city_grid").innerHTML="";
  $("#city_status").textContent=c.city+", "+c.country+" · "+c.timezone+" — Save to keep it.";
  toast(c.city+" set — Save to keep it",true); preview();
}
function collect(){
  const v=id=>document.getElementById(id).value.trim();
  const buttons=[]; if(v("f_btn1"))buttons.push({label:v("f_btn1"),url:v("f_btn1u")}); if(v("f_btn2"))buttons.push({label:v("f_btn2"),url:v("f_btn2u")});
  const entries=v("f_rotator").split("\\n").filter(Boolean).map(l=>{const[d,s]=l.split("|").map(x=>(x||"").trim());return{details:d,state:s}});
  return {name:v("f_name"),type:v("f_type"),platform:v("f_platform")||"desktop",details:v("f_details"),state:v("f_state"),
    large_image:v("f_large_image"),large_text:v("f_large_text"),small_image:v("f_small_image"),small_text:v("f_small_text"),
    stream_url:v("f_stream_url"),buttons,timer:v("f_timer")==="elapsed",countdown_minutes:Number(v("f_countdown"))||0,
    mode:v("f_mode"),
    custom_status:{message:v("f_cs_msg"),emoji_name:v("f_cs_emoji"),emoji_id:v("f_cs_emoji_id"),animated:false},
    party_current:Number(v("f_party_cur"))||0,party_max:Number(v("f_party_max"))||0,
    autostop_minutes:Number(v("f_autostop"))||0,
    place:place||{city:"",country:"",timezone:"",latitude:null,longitude:null},
    rotator:{enabled:v("f_rot_on")==="1",interval_seconds:Number(v("f_interval"))||60,entries}};
}
function counter(id){
  const el=document.getElementById(id), c=document.getElementById("c_"+id);
  if(!el||!c)return;
  const n=el.value.length;
  c.textContent=n+" / 128";
  c.className="count"+(n>128?" over":"");
}
// Small platform glyphs (inline SVG, currentColor) for the activity header.
const PLATFORM_ICON={
  desktop:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  xbox:'<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 4.2c-.7-.6-1.6-.9-2.5-.7-1.6.4-3.1 1.7-4.4 3.3C10.7 7.2 9.2 5.9 7.6 5.5c-.9-.2-1.8.1-2.5.7C6.4 8.6 8.9 11 12 13.4c3.1-2.4 5.6-4.8 6.9-7.2ZM12 15.2c-2.6 2-4.7 4.4-5.7 6.6A10 10 0 0 0 17.7 21.8C16.7 19.6 14.6 17.2 12 15.2Z" transform="scale(.92) translate(1 1)"/></svg>',
  ps5:'<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M9.2 3.1v14.2c0 .5.6.8 1 .5l2.4-1.6V5.4c0-1-.7-1.9-1.7-2.1L9.2 3.1Zm4.6 11.2 6.4 2.2c.6.2 1.2-.2 1.3-.8.1-.6-.3-1.1-.9-1.3l-6.8-2.3v2.2Zm-8.4 2.9 2.9 1v-2.2l-2.9-1c-.6-.2-1.2.2-1.3.8-.1.6.3 1.1.9 1.3l.4.1Z"/></svg>',
  meta_quest:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a3 3 0 0 1-3 3h-2.2a2 2 0 0 1-1.5-.7L13 14h-2l-1.3 1.3a2 2 0 0 1-1.5.7H6a3 3 0 0 1-3-3V9Z"/><circle cx="8" cy="11" r="1" fill="currentColor"/><circle cx="16" cy="11" r="1" fill="currentColor"/></svg>',
  android:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>',
  embedded:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.7l.9 4.6A3 3 0 0 0 6 17.7c.8 0 1.6-.4 2.1-1L9.5 15h5l1.4 1.7c.5.6 1.3 1 2.1 1a3 3 0 0 0 3-2.4l.9-4.6A4.7 4.7 0 0 0 17.3 5Z"/></svg>'
};
PLATFORM_ICON.ps4=PLATFORM_ICON.ps5; PLATFORM_ICON.ios=PLATFORM_ICON.android; PLATFORM_ICON.samsung=PLATFORM_ICON.android;
// Client-side placeholder resolution for the preview — same rules as the
// worker (lib.js fillPlaceholders), so what you see is what Discord gets.
let pvWeather={key:"",weather:"",temp:""};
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
  }catch(e){ /* weather stays empty in preview, same as Discord */ }
}
function fillPreview(text,c){
  if(!text)return "";
  const now=Date.now(), started=me.active&&me.started_at?me.started_at:now;
  const tz=c.place?.timezone||"UTC";
  let time="",date="",day="",hour=0;
  try{
    const parts=new Intl.DateTimeFormat("en-GB",{timeZone:tz,hour12:false,weekday:"long",
      year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(new Date(now));
    const g=t=>parts.find(x=>x.type===t)?.value||"";
    time=g("hour")+":"+g("minute"); date=g("year")+"-"+g("month")+"-"+g("day"); day=g("weekday"); hour=Number(g("hour"))%24;
  }catch(e){ const d=new Date(now); time=d.toISOString().slice(11,16); date=d.toISOString().slice(0,10);
    day=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][d.getUTCDay()]; hour=d.getUTCHours(); }
  const greeting=hour<5?"Good night":hour<12?"Good morning":hour<17?"Good afternoon":hour<21?"Good evening":"Good night";
  const dur=ms=>{const m=Math.max(0,Math.floor(ms/60000));return m<60?m+"m":Math.floor(m/60)+"h "+(m%60)+"m"};
  const daysUntil=d=>{const t=Date.parse(d+"T00:00:00Z");return Number.isFinite(t)?Math.ceil((t-now)/86400000):null};
  const bucket=Math.floor(now/120000);
  return String(text)
    .replace(/\{random:([^}]*)\}/g,(_,list)=>{const o=list.split(",").map(x=>x.trim()).filter(Boolean);
      if(!o.length)return ""; let h=bucket; for(const ch of list)h=(h*31+ch.charCodeAt(0))>>>0; return o[h%o.length]})
    .replace(/\{countdown:(\d{4}-\d{2}-\d{2})\}/g,(_,d)=>{const n=daysUntil(d);
      return n===null?"":n>0?n+" days left":n===0?"today":(-n)+" days ago"})
    .replace(/\{countup:(\d{4}-\d{2}-\d{2})\}/g,(_,d)=>{const n=daysUntil(d);return n===null?"":n<0?(-n)+" days":"0 days"})
    .replace(/\{age:(\d{4}-\d{2}-\d{2})\}/g,(_,d)=>{const b=new Date(Date.parse(d+"T00:00:00Z"));
      if(isNaN(b))return ""; const n=new Date(now); let a=n.getUTCFullYear()-b.getUTCFullYear();
      if(n.getUTCMonth()<b.getUTCMonth()||(n.getUTCMonth()===b.getUTCMonth()&&n.getUTCDate()<b.getUTCDate()))a--;
      return String(Math.max(0,a))})
    .replaceAll("{time}",time).replaceAll("{date}",date).replaceAll("{day}",day)
    .replaceAll("{greeting}",greeting)
    .replaceAll("{city}",c.place?.city||"").replaceAll("{country}",c.place?.country||"")
    .replaceAll("{weather}",pvWeather.weather).replaceAll("{temp}",pvWeather.temp)
    .replaceAll("{elapsed}",dur(now-started)).replaceAll("{uptime}",dur(now-started))
    .replaceAll("{session}",dur(now-started))
    .replace(/\s{2,}/g," ").trim();
}
function preview(){
  if(!document.getElementById("f_name"))return; const c=collect();
  fetchPreviewWeather(c);
  counter("f_details"); counter("f_state");
  // Custom status line under the username (Discord shows it there), and in
  // custom mode it replaces the activity card entirely.
  const csMsg=fillPreview(c.custom_status.message,c);
  const csEmoji=c.custom_status.emoji_id
    ?'<img src="https://cdn.discordapp.com/emojis/'+esc(c.custom_status.emoji_id)+'.png?size=32" alt="">'
    :(c.custom_status.emoji_name?esc(c.custom_status.emoji_name):"");
  const csLine=(csEmoji||csMsg)?(csEmoji+(csEmoji&&csMsg?" ":"")+esc(csMsg)):"";
  $("#pv_custom").innerHTML=c.mode==="custom"?csLine:"";
  if(c.mode==="custom"){
    $("#pv_act").style.display="none";
    return;
  }
  $("#pv_act").style.display="";
  // Rotator: Discord cycles entries; preview shows the entry live right now.
  let details=c.details, state=c.state, rotNote="";
  const rot=c.rotator;
  if(rot.enabled&&rot.entries.length){
    const started=me.active&&me.started_at?me.started_at:Date.now();
    const idx=Math.floor(Math.max(0,Date.now()-started)/(Math.max(15,rot.interval_seconds)*1000))%rot.entries.length;
    details=rot.entries[idx].details||""; state=rot.entries[idx].state||"";
    rotNote="Rotator entry "+(idx+1)+" of "+rot.entries.length+" — changes every "+rot.interval_seconds+"s";
  }
  const verb=TYPES[c.type];
  const onLine=PLATFORM_LINE[c.platform]?" on "+PLATFORM_LINE[c.platform]:"";
  $("#pv_type").innerHTML=(PLATFORM_ICON[c.platform]||"")+"<span>"+esc(verb+onLine)+"</span>";
  $("#pv_name").textContent=fillPreview(c.name,c);
  $("#pv_details").textContent=fillPreview(details,c);
  const stateText=fillPreview(state,c);
  $("#pv_state").textContent=stateText+(c.party_max>0
    ?(stateText?" ":"")+"("+Math.min(c.party_current,c.party_max)+" of "+c.party_max+")":"");
  $("#pv_stream").textContent=c.type==="streaming"?c.stream_url:"";
  $("#pv_rot").textContent=rotNote;
  tickPreviewTime(c);
  $("#pv_btns").innerHTML=c.buttons.map(b=>'<button type="button" disabled title="'+esc(b.url)+'">'+esc(b.label)+"</button>").join("");
  const wrap=$("#pv_imgwrap"), img=$("#pv_img"), small=$("#pv_small");
  if(/^https:\\/\\//.test(c.large_image)){
    img.src=c.large_image; img.title=c.large_text||""; wrap.style.display="";
    if(/^https:\\/\\//.test(c.small_image)){ small.src=c.small_image; small.title=c.small_text||""; small.style.display=""; }
    else { small.removeAttribute("src"); small.style.display="none"; }
  } else { img.removeAttribute("src"); wrap.style.display="none"; }
}
// Real ticking preview timer, from the actual start time — the same
// elapsed/countdown Discord shows. Not live yet = counts from 00:00.
function fmtClock(sec){
  sec=Math.max(0,Math.floor(sec));
  const h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=sec%60;
  const mm=String(m).padStart(2,"0"), ss=String(s).padStart(2,"0");
  return h?h+":"+mm+":"+ss:mm+":"+ss;
}
function tickPreviewTime(c){
  const el=$("#pv_time"); if(!el)return;
  c=c||collect();
  const started=me.active&&me.started_at?me.started_at:Date.now();
  if(c.countdown_minutes){
    const left=(started+c.countdown_minutes*60000-Date.now())/1000;
    el.textContent=fmtClock(left)+" left";
  } else if(c.timer){
    el.textContent=fmtClock((Date.now()-started)/1000)+" elapsed";
  } else el.textContent="";
}
setInterval(()=>{ if(document.getElementById("pv_time"))tickPreviewTime(); },1000);
// Placeholders ({time}, rotator entry, {random}) move on their own —
// refresh the whole preview periodically so it never goes stale.
setInterval(()=>{ if(document.getElementById("f_name"))preview(); },15000);
async function save(){ try{ const d=await api("/api/config",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(collect())});
  cfg=d.config;
  if(d.applied){ $("#msg").textContent=""; toast("Applied to Discord",true); }
  else if(me.active){ $("#msg").textContent=d.last_error||"Saved, but Discord did not confirm the update.";
    toast("Saved, but not applied — see the message below",false); }
  else { $("#msg").textContent=""; toast("Saved",true); } }
  catch(e){ $("#msg").textContent=e.message; toast("Could not save — see the message below",false); } }
async function act(path){ try{ await save(); const d=await api(path,{method:"POST"}); me.active=d.active;
  if(d.started_at)me.started_at=d.started_at; render();
  toast(me.active?"Your status is live, 24/7":"Presence stopped",true); }
  catch(e){ $("#msg").textContent=e.message; toast("Something went wrong — see the message below",false); } }
boot();
</script></body></html>`;
