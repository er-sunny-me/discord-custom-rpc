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
.popout{background:#232428;border-radius:14px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.45);
  border:1px solid rgba(255,255,255,.06)}
.popout .banner{height:56px;background:#3a3f6e}
.popout .body{padding:0 16px 16px}
.popout .avatar-wrap{margin-top:-34px;position:relative;width:72px}
.avatar{width:72px;height:72px;border-radius:50%;background:var(--accent);border:6px solid #232428;
  display:grid;place-items:center;font-weight:700;font-size:26px;color:#fff;overflow:hidden}
.avatar img{width:100%;height:100%;object-fit:cover}
.presence{position:absolute;right:2px;bottom:4px;width:18px;height:18px;border-radius:50%;
  background:#80848e;border:4px solid #232428}
.presence.on{background:#23a55a}
.popout .username{font-size:19px;font-weight:700;color:#f2f3f5;margin-top:8px;line-height:1.25}
.popout .kind{color:#b5bac1;font-size:13.5px;margin-top:1px;min-height:20px}
.act{margin-top:14px;background:#2b2d31;border-radius:10px;padding:12px 14px}
.act .kind2{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#b5bac1}
.act .name{font-weight:650;color:#f2f3f5;margin-top:3px;font-size:15px}
.act .line{color:#dbdee1;font-size:14px}
.act .line:empty{display:none}
.act .time{color:#b5bac1;font-size:13.5px;margin-top:2px}
.act .time:empty{display:none}
.act button{width:100%;margin-top:10px;background:#4e5058;color:#fff;padding:8px;font-size:14px;font-weight:550;border-radius:6px}
.act button:hover{background:#5d6069}
.act .act-main{display:flex;gap:12px;align-items:flex-start}
.act .act-img{width:56px;height:56px;border-radius:9px;object-fit:cover;flex:none;background:#1e1f22}
.act .act-text{min-width:0}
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
    +'<select id="f_timer"><option value="elapsed" '+(cfg.timer&&!cfg.countdown_minutes?"selected":"")+'>Elapsed</option>'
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
    +'<textarea id="f_rotator" rows="4" placeholder="In a match | Solo&#10;Chilling | {time}">'
    +esc((cfg.rotator.entries||[]).map(e=>(e.details||"")+" | "+(e.state||"")).join("\\n"))+'</textarea></div>'
    +'<div class="field-row">'+field("f_interval","Change every (seconds)",cfg.rotator.interval_seconds||60,"60")
    +'<div class="field"><label for="f_rot_on"><span>Rotator</span></label>'
    +'<select id="f_rot_on"><option value="0" '+(!cfg.rotator.enabled?"selected":"")+'>Off</option>'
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
  +'<div class="preview-col"><p class="preview-label">Live preview</p>'
  +'<div class="popout"><div class="banner"></div><div class="body">'
  +'<div class="avatar-wrap"><div class="avatar">'+av+'</div><span class="presence '+(me.active?"on":"")+'"></span></div>'
  +'<div class="username">'+esc(p.username)+'</div><div class="kind" id="pv_kind"></div>'
  +'<div class="act"><div class="kind2" id="pv_type"></div>'
  +'<div class="act-main"><img class="act-img" id="pv_img" alt="" style="display:none">'
  +'<div class="act-text"><div class="name" id="pv_name"></div>'
  +'<div class="line" id="pv_details"></div><div class="line" id="pv_state"></div>'
  +'<div class="time" id="pv_time"></div></div></div><div id="pv_btns"></div></div>'
  +'</div></div>'
  +'<p class="preview-note">This is how your profile popout looks to everyone else. It updates as you type.</p>'
  +'</div></div>';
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
  toast(c.city+" set — Save to keep it",true);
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
function preview(){
  if(!document.getElementById("f_name"))return; const c=collect();
  if(c.mode==="custom"){
    const line=(c.custom_status.emoji_name?c.custom_status.emoji_name+" ":"")+c.custom_status.message;
    $("#pv_kind").textContent=line;
    $("#pv_type").textContent="Custom status"; $("#pv_name").textContent=line;
    $("#pv_details").textContent=""; $("#pv_state").textContent="";
    $("#pv_time").textContent="";
    $("#pv_btns").innerHTML="";
    const img0=$("#pv_img"); img0.removeAttribute("src"); img0.style.display="none";
    counter("f_details"); counter("f_state");
    return;
  }
  $("#pv_kind").textContent=TYPES[c.type]+" "+c.name
    +(PLATFORM_LINE[c.platform]?" on "+PLATFORM_LINE[c.platform]:"");
  $("#pv_type").textContent=TYPES[c.type]; $("#pv_name").textContent=c.name;
  $("#pv_details").textContent=c.details;
  $("#pv_state").textContent=c.state+(c.party_max>0?" ("+Math.min(c.party_current,c.party_max)+" of "+c.party_max+")":"");
  tickPreviewTime(c);
  $("#pv_btns").innerHTML=c.buttons.map(b=>"<button>"+esc(b.label)+"</button>").join("");
  const img=$("#pv_img");
  if(/^https:\\/\\//.test(c.large_image)){ img.src=c.large_image; img.style.display=""; }
  else { img.removeAttribute("src"); img.style.display="none"; }
  counter("f_details"); counter("f_state");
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
