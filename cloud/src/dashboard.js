// Premium dark dashboard, embedded — no build step, no CDN.
export const DASHBOARD_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Discord Custom RPC — Cloud</title>
<style>
:root{--bg:#0b0f19;--card:#131a2a;--line:#232c42;--text:#eef1f8;--muted:#93a0b8;--accent:#5865f2;--mint:#34d399;--rose:#fb7185}
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,sans-serif;background:radial-gradient(900px 500px at 80% -10%,#1d2a52,var(--bg));color:var(--text);min-height:100vh}
.wrap{max-width:980px;margin:0 auto;padding:28px 18px 60px}
h1{font-size:28px;margin:0} .sub{color:var(--muted);margin:6px 0 22px}
.grid{display:grid;grid-template-columns:1fr 340px;gap:18px}@media(max-width:820px){.grid{grid-template-columns:1fr}}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;box-shadow:0 18px 40px rgba(0,0,0,.35)}
label{display:block;font-size:12px;color:var(--muted);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.06em}
input,select,textarea{width:100%;background:#0d1322;border:1px solid var(--line);border-radius:10px;color:var(--text);padding:10px 12px;font:inherit}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
button{background:var(--accent);color:#fff;border:0;border-radius:12px;padding:12px 18px;font:inherit;font-weight:600;cursor:pointer}
button.ghost{background:transparent;border:1px solid var(--line);color:var(--text)}
button.stop{background:var(--rose)} button:disabled{opacity:.5}
.actions{display:flex;gap:10px;margin-top:20px;flex-wrap:wrap}
.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;border:1px solid var(--line);color:var(--muted)}
.pill.on{color:#06281c;background:var(--mint);border-color:var(--mint);font-weight:700}
.preview{background:#1e1f22;border-radius:16px;padding:18px}
.preview .who{display:flex;gap:12px;align-items:center}
.avatar{width:52px;height:52px;border-radius:50%;background:var(--accent);display:grid;place-items:center;font-weight:800;font-size:20px;overflow:hidden}
.avatar img{width:100%;height:100%;object-fit:cover}
.act{margin-top:16px;background:#2b2d31;border-radius:12px;padding:14px}
.act .kind{font-size:11px;text-transform:uppercase;color:#b5bac1;letter-spacing:.05em}
.act .name{font-weight:700;margin-top:2px}.act .line{color:#dbdee1;font-size:14px}
.act .time{color:#b5bac1;font-size:13px;margin-top:4px}
.act button{width:100%;margin-top:10px;background:#4e5058;padding:9px}
.err{color:var(--rose);white-space:pre-wrap;margin-top:12px;font-size:14px}
.ok{color:var(--mint)} .muted{color:var(--muted);font-size:13px}
a{color:#8ea1ff}
</style></head><body><div class="wrap">
<h1>🌹 Discord Custom RPC <span class="pill">Cloud 24/7</span></h1>
<p class="sub">Your status stays alive even when your PC is off. Official Discord login only — no token, no selfbot.</p>
<div id="app"><div class="card"><p>Loading…</p></div></div>
</div>
<script>
const $=s=>document.querySelector(s); let me=null, cfg=null;
const TYPES={playing:"Playing",listening:"Listening to",watching:"Watching",competing:"Competing in",streaming:"Streaming"};
async function api(path,opts){const r=await fetch(path,opts);const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||(d.errors||[]).join("\\n")||r.status);return d}
function esc(s){return String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
async function boot(){
  try{ me=await api("/api/me"); cfg=me.config; render(); }
  catch(e){ $("#app").innerHTML='<div class="card"><h2>Login with Discord</h2><p class="muted">Discord will ask you to authorize this app to update your activity. That is the official way cloud RPC works — you can revoke it anytime in Discord Settings → Authorized Apps.</p><a href="/auth/login"><button>Login with Discord</button></a></div>'; }
}
function field(id,label,val,ph){return '<label>'+label+'</label><input id="'+id+'" value="'+esc(val)+'" placeholder="'+(ph||"")+'" oninput="preview()">'}
function render(){
  const p=me.profile, av=p.avatar?'<img src="https://cdn.discordapp.com/avatars/'+p.id+'/'+p.avatar+'.png?size=128">':esc(p.username[0].toUpperCase());
  $("#app").innerHTML='<div class="grid"><div class="card">'
  +'<div>Logged in as <b>'+esc(p.username)+'</b> <span id="state" class="pill '+(me.active?"on":"")+'">'+(me.active?"● LIVE 24/7":"○ stopped")+'</span> <a href="/auth/logout" class="muted">logout</a></div>'
  +field("f_name","Activity name",cfg.name,"My Game")
  +'<div class="row"><div><label>Type</label><select id="f_type" onchange="preview()">'+Object.keys(TYPES).map(t=>'<option '+(cfg.type===t?"selected":"")+'>'+t+'</option>').join("")+'</select></div>'
  +'<div>'+field("f_platform","Platform",cfg.platform,"desktop")+'</div></div>'
  +field("f_details","Details",cfg.details,"In a match · {elapsed}")
  +field("f_state","State",cfg.state,"Solo queue")
  +'<div class="row"><div>'+field("f_large_image","Large image key",cfg.large_image,"logo")+'</div><div>'+field("f_large_text","Large image text",cfg.large_text,"")+'</div></div>'
  +'<div class="row"><div>'+field("f_small_image","Small image key",cfg.small_image,"")+'</div><div>'+field("f_small_text","Small image text",cfg.small_text,"")+'</div></div>'
  +field("f_stream_url","Stream URL (streaming only)",cfg.stream_url,"https://twitch.tv/you")
  +'<div class="row"><div>'+field("f_btn1","Button 1 label",cfg.buttons[0]?.label||"","Watch")+'</div><div>'+field("f_btn1u","Button 1 URL",cfg.buttons[0]?.url||"","https://…")+'</div></div>'
  +'<div class="row"><div>'+field("f_btn2","Button 2 label",cfg.buttons[1]?.label||"","Join")+'</div><div>'+field("f_btn2u","Button 2 URL",cfg.buttons[1]?.url||"","https://…")+'</div></div>'
  +'<div class="row"><div><label>Timer</label><select id="f_timer"><option value="elapsed" '+(cfg.timer&&!cfg.countdown_minutes?"selected":"")+'>Elapsed</option><option value="none" '+(!cfg.timer?"selected":"")+'>None</option></select></div>'
  +'<div>'+field("f_countdown","Countdown minutes (0 = off)",cfg.countdown_minutes||0,"50")+'</div></div>'
  +'<label>Rotator — one entry per line: details | state</label><textarea id="f_rotator" rows="4" placeholder="In a match | Solo&#10;Chilling | {time}">'
  +esc((cfg.rotator.entries||[]).map(e=>(e.details||"")+" | "+(e.state||"")).join("\\n"))+'</textarea>'
  +'<div class="row"><div>'+field("f_interval","Rotator seconds",cfg.rotator.interval_seconds||60,"60")+'</div>'
  +'<div><label>Rotator</label><select id="f_rot_on"><option value="0" '+(!cfg.rotator.enabled?"selected":"")+'>Off</option><option value="1" '+(cfg.rotator.enabled?"selected":"")+'>On</option></select></div></div>'
  +'<div class="actions"><button onclick="save()">Save</button>'
  +(me.active?'<button class="stop" onclick="act(\\'/api/stop\\')">Stop</button>':'<button onclick="act(\\'/api/start\\')">▶ Start 24/7</button>')
  +'</div><div id="msg" class="err">'+esc(me.last_error||"")+'</div>'
  +'<p class="muted">Placeholders: {time} {date} {day} {elapsed}. Images use art-asset keys from your Discord application.</p></div>'
  +'<div class="card"><label>Live preview</label><div class="preview"><div class="who"><div class="avatar">'+av+'</div><div><b>'+esc(p.username)+'</b><div class="muted" id="pv_kind"></div></div></div>'
  +'<div class="act"><div class="kind" id="pv_type"></div><div class="name" id="pv_name"></div><div class="line" id="pv_details"></div><div class="line" id="pv_state"></div><div class="time" id="pv_time"></div><div id="pv_btns"></div></div></div></div></div>';
  preview();
}
function collect(){
  const v=id=>document.getElementById(id).value.trim();
  const buttons=[]; if(v("f_btn1"))buttons.push({label:v("f_btn1"),url:v("f_btn1u")}); if(v("f_btn2"))buttons.push({label:v("f_btn2"),url:v("f_btn2u")});
  const entries=v("f_rotator").split("\\n").filter(Boolean).map(l=>{const[d,s]=l.split("|").map(x=>(x||"").trim());return{details:d,state:s}});
  return {name:v("f_name"),type:v("f_type"),platform:v("f_platform")||"desktop",details:v("f_details"),state:v("f_state"),
    large_image:v("f_large_image"),large_text:v("f_large_text"),small_image:v("f_small_image"),small_text:v("f_small_text"),
    stream_url:v("f_stream_url"),buttons,timer:v("f_timer")==="elapsed",countdown_minutes:Number(v("f_countdown"))||0,
    rotator:{enabled:v("f_rot_on")==="1",interval_seconds:Number(v("f_interval"))||60,entries}};
}
function preview(){
  if(!document.getElementById("f_name"))return; const c=collect();
  $("#pv_kind").textContent=TYPES[c.type]+" "+c.name;
  $("#pv_type").textContent=TYPES[c.type]; $("#pv_name").textContent=c.name;
  $("#pv_details").textContent=c.details; $("#pv_state").textContent=c.state;
  $("#pv_time").textContent=c.countdown_minutes?c.countdown_minutes+":00 left":(c.timer?"00:00 elapsed":"");
  $("#pv_btns").innerHTML=c.buttons.map(b=>"<button>"+esc(b.label)+"</button>").join("");
}
async function save(){ try{ const d=await api("/api/config",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(collect())});
  cfg=d.config; $("#msg").innerHTML='<span class="ok">Saved'+(me.active?" and applied live":"")+'.</span>'; }
  catch(e){ $("#msg").textContent=e.message; } }
async function act(path){ try{ await save(); const d=await api(path,{method:"POST"}); me.active=d.active; render(); }
  catch(e){ $("#msg").textContent=e.message; } }
boot();
</script></body></html>`;
