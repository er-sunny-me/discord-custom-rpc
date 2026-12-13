"""Embedded dashboard UI — one self-contained HTML/CSS/JS string, no CDN."""

DASHBOARD_HTML = r"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Xyz RPC</title>
<style>
:root{--bg:#0b0e14;--card:#151a24;--card2:#1b2230;--text:#e8ecf4;--muted:#8b94a7;
--accent:#5865f2;--mint:#34d399;--rose:#f472b6;--border:#252d3d}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(1000px 500px at 80% -10%,#232a4d,var(--bg));
color:var(--text);font:15px/1.5 system-ui,Segoe UI,Roboto,sans-serif;padding:24px}
.wrap{max-width:1080px;margin:auto}h1{margin:0 0 4px;font-size:26px}
.sub{color:var(--muted);margin-bottom:20px}.grid{display:grid;grid-template-columns:1fr 360px;gap:18px}
@media(max-width:860px){.grid{grid-template-columns:1fr}}
.card{background:linear-gradient(160deg,var(--card2),var(--card));border:1px solid var(--border);
border-radius:16px;padding:18px;margin-bottom:18px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
label{display:block;color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.06em;margin:12px 0 4px}
input,select,textarea{width:100%;background:#0e1219;border:1px solid var(--border);color:var(--text);
border-radius:10px;padding:10px 12px;font:inherit}textarea{min-height:110px;font-family:ui-monospace,Consolas,monospace;font-size:13px}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
button{background:var(--accent);color:#fff;border:0;border-radius:10px;padding:10px 16px;
font:inherit;font-weight:600;cursor:pointer}button.ghost{background:#232b3b}button.danger{background:#b3384d}
button:hover{filter:brightness(1.12)}.btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700}
.on{background:rgba(52,211,153,.15);color:var(--mint)}.off{background:rgba(244,114,182,.15);color:var(--rose)}
.preview{background:#11141c;border-radius:14px;padding:16px;border:1px solid var(--border)}
.preview .kind{color:var(--muted);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.preview .name{font-size:18px;font-weight:700;margin:2px 0}
.preview .line{color:#c7cedd}.preview .time{color:var(--muted);font-size:13px;margin-top:6px}
.art{width:64px;height:64px;border-radius:12px;background:linear-gradient(135deg,var(--accent),var(--rose));
display:flex;align-items:center;justify-content:center;font-size:26px;float:left;margin-right:14px}
.msg{min-height:22px;color:var(--mint);margin-top:10px}.err{color:#fb7185}
.rotrow{display:grid;grid-template-columns:1fr 1fr 128px 84px auto auto auto auto;gap:6px;margin-bottom:8px}
.rotrow button{padding:8px 10px}.rotrow button:disabled{opacity:.35;cursor:default}
@media(max-width:560px){.rotrow{grid-template-columns:1fr 1fr 70px auto}}
small{color:var(--muted)}
</style></head><body><div class="wrap">
<h1>🌹 Xyz RPC</h1>
<div class="sub">Local &amp; open source — no login, no token, no cloud.
<span id="conn" class="pill off">checking…</span></div>
<div class="grid"><div>
<div class="card"><h3>Activity</h3>
<label>Application ID (client_id)</label><input id="client_id" inputmode="numeric">
<div class="row"><div><label>Type</label><select id="activity_type">
<option>playing</option><option>listening</option><option>watching</option>
<option>competing</option><option>streaming</option></select></div>
<div><label>Platform label</label><input id="platform" placeholder="PC / Xbox / PlayStation"></div></div>
<label>Details <small>({time} {date} {day} {greeting} {elapsed} {uptime} {weather} {temp} {city} {countdown:2027-01-01} {random:a,b} work)</small></label><input id="details">
<label>State</label><input id="state">
<div class="row"><div><label>Large image key</label><input id="large_image"></div>
<div><label>Large image text</label><input id="large_text"></div>
<div><label>Small image key</label><input id="small_image"></div>
<div><label>Small image text</label><input id="small_text"></div></div>
<label>Stream URL (streaming only)</label><input id="stream_url" placeholder="https://twitch.tv/you">
<div class="row"><div><label>Button 1 label</label><input id="b1label"></div>
<div><label>Button 1 URL</label><input id="b1url"></div>
<div><label>Button 2 label</label><input id="b2label"></div>
<div><label>Button 2 URL</label><input id="b2url"></div></div>
<div class="row"><div><label>Party — current players <small>(blank = off)</small></label>
<input id="party_current" type="number" min="0" placeholder="2"></div>
<div><label>Party — max players</label>
<input id="party_max" type="number" min="1" placeholder="5"></div></div>
<label><input type="checkbox" id="start_timestamp" style="width:auto"> Show elapsed timer</label>
<label>Countdown minutes <small>(0 = off; e.g. 50 for a study session)</small></label>
<input id="countdown_minutes" type="number" min="0" value="0">
<small id="end_hint"></small>
<label>AutoStop after minutes <small>(0 = never)</small></label><input id="autostop_minutes" type="number" min="0" max="43200" value="0">
<div><small id="autostop_next"></small></div>
<label><input type="checkbox" id="quiet_enabled" style="width:auto"> Quiet hours <small>(status hides itself, e.g. while you sleep)</small></label>
<div class="row"><div><label>Quiet from</label><input id="quiet_start" type="time" value="23:00"></div>
<div><label>Back at</label><input id="quiet_end" type="time" value="07:00"></div></div>
<label>Quiet on <small>(the day the window starts — Fri 23:00 covers Sat morning)</small></label>
<div id="quiet_days" style="display:flex;gap:10px;flex-wrap:wrap">
<label><input type="checkbox" class="quiet_day" value="0" style="width:auto" checked> Sun</label>
<label><input type="checkbox" class="quiet_day" value="1" style="width:auto" checked> Mon</label>
<label><input type="checkbox" class="quiet_day" value="2" style="width:auto" checked> Tue</label>
<label><input type="checkbox" class="quiet_day" value="3" style="width:auto" checked> Wed</label>
<label><input type="checkbox" class="quiet_day" value="4" style="width:auto" checked> Thu</label>
<label><input type="checkbox" class="quiet_day" value="5" style="width:auto" checked> Fri</label>
<label><input type="checkbox" class="quiet_day" value="6" style="width:auto" checked> Sat</label></div>
<div><small id="quiet_next"></small></div>
<label>City <small>(powers {weather} {temp} {city} {country} — free Open-Meteo, no key)</small></label>
<div class="row"><input id="city_search" placeholder="Search your city…">
<button class="ghost" onclick="searchCity()">Search</button></div>
<div id="city_results"></div>
<small id="city_status">No city set — weather placeholders stay empty.</small>
<button class="ghost" id="city_clear" onclick="clearCity()" style="display:none">Clear city</button>
<div class="btns"><button onclick="save()">Save &amp; apply</button>
<button class="ghost" onclick="act('/api/start')">▶ Start</button>
<button class="danger" onclick="act('/api/stop')">■ Stop</button></div>
<div id="msg" class="msg"></div></div>

<div class="card"><h3>Rotator</h3>
<label><input type="checkbox" id="rot_enabled" style="width:auto" onchange="rotToggled()"> Cycle activities automatically</label>
<label><input type="checkbox" id="rot_shuffle" style="width:auto"> Shuffle — fresh random order every cycle (each entry once per cycle)</label>
<label>Interval (seconds, min 5)</label><input id="rot_interval" type="number" min="5" value="30">
<label>Entries</label>
<div id="rot_rows"></div>
<div class="btns"><button class="ghost" onclick="addRotRow()">+ Add status</button></div>
<small>Each row overrides the fields above; a field you never touch keeps
inheriting them, and clearing a field you typed in clears it for that
entry. Each row can also carry its own activity type. Seconds blank =
the interval above. Extra entry fields from config.json (images,
buttons…) are kept as-is — edit those in the file. Save &amp; apply to
use it.</small>
<div><small id="rot_now"></small></div></div>
</div><div>
<div class="card"><h3>Live preview</h3><div class="preview">
<div class="art">🎮</div><div class="kind" id="p_kind">Playing</div>
<div class="name" id="p_name">Your App</div>
<div class="line" id="p_details"></div><div class="line" id="p_state"></div>
<div class="time" id="p_time"></div><div style="clear:both"></div></div>
<small>Exactly what Discord shows, minus your uploaded art.</small></div>

<div class="card"><h3>Profiles</h3><select id="profiles"></select>
<div class="btns"><button class="ghost" onclick="switchProfile()">Switch profile</button>
<button class="ghost" onclick="renameProfile()">Rename</button>
<button class="ghost" onclick="duplicateProfile()">Duplicate</button>
<button class="ghost" onclick="deleteProfile()">Delete</button></div>
<label>Save current setup as</label>
<input id="profile_name" maxlength="40" placeholder="Work / Gaming / Chill">
<div class="btns"><button class="ghost" onclick="saveProfile()">Save profile</button></div>
<small>Saving captures the form as-is, even before Save &amp; apply, and
never changes your live status. Same name again = update that profile.</small>
<h3 style="margin-top:20px">Profile schedule</h3>
<div id="sched_rows"></div>
<div class="btns"><button class="ghost" onclick="addSchedRow()">+ Add scheduled switch</button></div>
<datalist id="profile_names"></datalist>
<small>Switch profiles by the clock — e.g. Work at 09:00 on weekdays,
Chill at 18:00. Starting after a switch time catches up at once; a
manual switch sticks until the next scheduled time. Save &amp; apply
to use it.</small>
<div><small id="sched_next"></small></div>
<h3 style="margin-top:20px">Backup — local ⇄ cloud</h3>
<div class="btns"><button class="ghost" onclick="exportBackup()">Export backup</button>
<button class="ghost" onclick="document.getElementById('backup_file').click()">Import backup</button>
<input type="file" id="backup_file" accept=".json,application/json" style="display:none" onchange="importBackup(this)"></div>
<small>One JSON file with your setup + every profile — the same file cloud
mode uses, so you can move your setup to cloud (or bring a cloud backup
here). Import replaces config + all profiles and keeps your Application ID.
Secrets are never exported.</small>
<h3 style="margin-top:20px">Game presets</h3><select id="presets"></select>
<div class="btns"><button class="ghost" onclick="applyPreset()">Apply preset</button></div>
<small>Presets keep your Application ID. Art keys must exist in your Discord app.</small></div>
</div></div></div>
<script>
const $=id=>document.getElementById(id);
const FIELDS=["client_id","activity_type","platform","details","state","large_image",
"large_text","small_image","small_text","stream_url"];
let cfg={};
let schedRows=[];
let rotRows=[];
function fill(c){cfg=c;FIELDS.forEach(f=>$(f).value=c[f]||"");
 $("activity_type").value=c.activity_type||"playing";
 // An epoch start_timestamp (timer already running since a fixed time)
 // counts as "show elapsed" — and collect() keeps the epoch, so saving
 // from the dashboard never silently resets or drops it.
 $("start_timestamp").checked=c.start_timestamp===true||
  (Number.isInteger(c.start_timestamp)&&c.start_timestamp>0);
 const party=c.party||{};
 $("party_current").value=party.current==null?"":String(party.current);
 $("party_max").value=party.max==null?"":String(party.max);
 const end=c.end_timestamp;
 $("countdown_minutes").value=(end&&typeof end==="object")?end.minutes_from_now||0:0;
 $("end_hint").textContent=Number.isInteger(end)?
  "A fixed end time is set in config.json and is kept as-is — enter "+
  "countdown minutes above to replace it.":"";
 $("autostop_minutes").value=c.autostop_minutes||0;
 const q=c.quiet_hours||{};$("quiet_enabled").checked=!!q.enabled;
 $("quiet_start").value=q.start||"23:00";$("quiet_end").value=q.end||"07:00";
 document.querySelectorAll(".quiet_day").forEach(el=>{el.checked=
  !Array.isArray(q.days)||q.days.includes(Number(el.value));});
 const b=c.buttons||[];$("b1label").value=b[0]?.label||"";$("b1url").value=b[0]?.url||"";
 $("b2label").value=b[1]?.label||"";$("b2url").value=b[1]?.url||"";
 const r=c.rotator||{};$("rot_enabled").checked=!!r.enabled;
 $("rot_shuffle").checked=!!r.shuffle;
 $("rot_interval").value=r.interval_seconds||30;
 rotRows=Array.isArray(r.entries)?r.entries.map(rotRowFromEntry):defaultRotRows();
 renderRot();
 schedRows=(c.profile_schedule||[]).map(e=>({time:e.time||"09:00",
  profile:e.profile||"",days:Array.isArray(e.days)?e.days.slice():null}));
 renderSched();cityStatus();preview();}
const DAY_PRESETS={every:null,weekdays:[1,2,3,4,5],weekends:[0,6]};
function schedPreset(days){if(!days||days.length===7)return "every";
 if(JSON.stringify(days)==="[1,2,3,4,5]")return "weekdays";
 if(JSON.stringify(days)==="[0,6]")return "weekends";return "custom";}
function renderSched(){const box=$("sched_rows");box.innerHTML="";
 if(!schedRows.length){box.innerHTML="<small>No scheduled switches.</small>";return;}
 schedRows.forEach((r,i)=>{const row=document.createElement("div");
  row.className="row";row.style.gridTemplateColumns="110px 1fr 1fr auto";
  row.style.marginBottom="8px";
  const time=document.createElement("input");time.type="time";time.value=r.time;
  time.oninput=()=>{r.time=time.value;};
  const prof=document.createElement("input");prof.value=r.profile;
  prof.placeholder="Profile name";prof.setAttribute("list","profile_names");
  prof.oninput=()=>{r.profile=prof.value;};
  const days=document.createElement("select");
  [["every","Every day"],["weekdays","Weekdays"],["weekends","Weekends"]]
   .forEach(([v,label])=>{const o=document.createElement("option");
    o.value=v;o.textContent=label;days.appendChild(o);});
  if(schedPreset(r.days)==="custom"){const o=document.createElement("option");
   o.value="custom";o.textContent="Custom days (from config)";days.appendChild(o);}
  days.value=schedPreset(r.days);
  days.onchange=()=>{if(days.value!=="custom")r.days=DAY_PRESETS[days.value];};
  const del=document.createElement("button");del.className="danger";
  del.textContent="×";del.title="Remove this scheduled switch";
  del.onclick=()=>{schedRows.splice(i,1);renderSched();};
  row.append(time,prof,days,del);box.appendChild(row);});}
function addSchedRow(){schedRows.push({time:"09:00",profile:"",days:[1,2,3,4,5]});
 renderSched();}
// Rotator rows: details/state/type are null when the entry never set
// them (inherit the fields above) and "" when set empty on purpose
// (clear them for that entry) — the editor must not blur the two. Any
// other entry field from config.json rides along untouched in `extra`.
function rotRowFromEntry(e){const extra={...e};
 delete extra.details;delete extra.state;delete extra.duration_seconds;
 delete extra.activity_type;
 return {details:"details" in e?e.details:null,
  state:"state" in e?e.state:null,
  type:"activity_type" in e?e.activity_type:null,
  duration:e.duration_seconds==null?"":String(e.duration_seconds),extra};}
function defaultRotRows(){return [
 {details:"First status",state:"One",type:null,duration:"",extra:{}},
 {details:"Second status",state:"Two",type:null,duration:"",extra:{}}];}
function rotToggled(){if($("rot_enabled").checked&&!rotRows.length){
 rotRows=defaultRotRows();renderRot();}}
function renderRot(){const box=$("rot_rows");box.innerHTML="";
 if(!rotRows.length){box.innerHTML="<small>No entries yet.</small>";return;}
 rotRows.forEach((r,i)=>{const row=document.createElement("div");
  row.className="rotrow";
  const mk=(value,placeholder,title,type)=>{const el=document.createElement("input");
   if(type)el.type=type;el.value=value==null?"":value;
   el.placeholder=placeholder;el.title=title;return el;};
  const det=mk(r.details,"Details (line 1)","Details for this entry");
  det.oninput=()=>{r.details=det.value;};
  const sta=mk(r.state,"State (line 2)","State for this entry");
  sta.oninput=()=>{r.state=sta.value;};
  const typ=document.createElement("select");
  typ.title="Activity type for this entry (inherit = the type above)";
  [["","Type: inherit"],["playing","Playing"],["listening","Listening to"],
   ["watching","Watching"],["competing","Competing in"],
   ["streaming","Streaming"]].forEach(([v,label])=>{
   const o=document.createElement("option");
   o.value=v;o.textContent=label;typ.appendChild(o);});
  typ.value=r.type||"";
  typ.onchange=()=>{r.type=typ.value||null;};
  const dur=mk(r.duration,"secs",
   "Seconds this status stays up (blank = interval)","number");
  dur.min="5";dur.max="86400";
  dur.oninput=()=>{r.duration=dur.value;};
  const btn=(label,title,fn,disabled)=>{const b=document.createElement("button");
   b.className="ghost";b.textContent=label;b.title=title;
   b.disabled=!!disabled;b.onclick=fn;return b;};
  row.append(det,sta,typ,dur,
   btn("↑","Move up",()=>moveRotRow(i,-1),i===0),
   btn("↓","Move down",()=>moveRotRow(i,1),i===rotRows.length-1),
   btn("⧉","Duplicate this status",()=>dupRotRow(i)),
   btn("×","Remove this status",()=>delRotRow(i)));
  box.appendChild(row);
  const extraKeys=Object.keys(r.extra);
  if(extraKeys.length){const note=document.createElement("small");
   note.textContent="+ "+extraKeys.join(", ")+
    " from config.json (kept as-is)";
   note.style.display="block";note.style.margin="-4px 0 8px";
   box.appendChild(note);}});}
function addRotRow(){rotRows.push({details:null,state:null,type:null,duration:"",extra:{}});
 renderRot();}
function delRotRow(i){rotRows.splice(i,1);renderRot();}
function dupRotRow(i){rotRows.splice(i+1,0,
 JSON.parse(JSON.stringify(rotRows[i])));renderRot();}
function moveRotRow(i,dir){const j=i+dir;
 if(j<0||j>=rotRows.length)return;
 [rotRows[i],rotRows[j]]=[rotRows[j],rotRows[i]];renderRot();}
function cityStatus(){const p=cfg.place||{};
 $("city_status").textContent=p.city?p.city+", "+(p.country||"")+" — weather placeholders live.":
  "No city set — weather placeholders stay empty.";
 $("city_clear").style.display=p.city?"":"none";}
async function searchCity(){const q=$("city_search").value.trim();if(!q)return;
 const box=$("city_results");box.innerHTML="<small>Searching…</small>";
 try{const r=await fetch("https://geocoding-api.open-meteo.com/v1/search?name="+
   encodeURIComponent(q)+"&count=5&language=en&format=json");
  const d=await r.json();const hits=d.results||[];
  if(!hits.length){box.innerHTML="<small>No matches — try another spelling.</small>";return;}
  box.innerHTML="";hits.forEach(h=>{const b=document.createElement("button");
   b.className="ghost";b.style.display="block";b.style.margin="6px 0";
   b.textContent=h.name+", "+(h.admin1?h.admin1+", ":"")+(h.country||"");
   b.onclick=()=>{cfg.place={city:h.name,country:h.country||"",
    timezone:h.timezone||"",latitude:h.latitude,longitude:h.longitude};
    box.innerHTML="";cityStatus();note("City set — Save & apply to use it ✓");};
   box.appendChild(b);});
 }catch(e){box.innerHTML="<small>City search failed (offline?) — weather stays empty.</small>";}}
function clearCity(){delete cfg.place;cityStatus();note("City cleared — Save & apply ✓");}
function collect(){const c={...cfg};FIELDS.forEach(f=>{const v=$(f).value.trim();
 if(v)c[f]=v;else delete c[f];});
 c.start_timestamp=$("start_timestamp").checked?
  (Number.isInteger(cfg.start_timestamp)&&cfg.start_timestamp>0?
   cfg.start_timestamp:true):false;
 const pCur=$("party_current").value.trim(),pMax=$("party_max").value.trim();
 if(!pCur&&!pMax)delete c.party;
 else{const cur=pCur?Number(pCur):0,max=Number(pMax);
  if(!pMax||!Number.isInteger(cur)||!Number.isInteger(max)||
     cur<0||max<1||cur>max)
   throw new Error("Party needs whole numbers with 0 <= current <= max "+
    "and max at least 1 (leave both blank to turn party off).");
  c.party={current:cur,max};}
 const cd=Number($("countdown_minutes").value)||0;
 if(cd>0)c.end_timestamp={minutes_from_now:cd};
 else if(Number.isInteger(cfg.end_timestamp))c.end_timestamp=cfg.end_timestamp;
 else delete c.end_timestamp;
 const as=Number($("autostop_minutes").value)||0;
 if(as>0)c.autostop_minutes=as;else delete c.autostop_minutes;
 if($("quiet_enabled").checked){const qdays=[...document.querySelectorAll(".quiet_day")]
   .filter(el=>el.checked).map(el=>Number(el.value));
  if(!qdays.length)throw new Error("Quiet hours: pick at least one day (or turn quiet hours off).");
  c.quiet_hours={enabled:true,start:$("quiet_start").value||"23:00",
   end:$("quiet_end").value||"07:00"};
  if(qdays.length<7)c.quiet_hours.days=qdays;}
 else delete c.quiet_hours;
 c.buttons=[[$("b1label").value,$("b1url").value],[$("b2label").value,$("b2url").value]]
  .filter(([l,u])=>l&&u).map(([label,url])=>({label,url}));
 if($("rot_enabled").checked||cfg.rotator){
  const interval=Number($("rot_interval").value)||30;
  if(interval<5)throw new Error(
   "Rotator interval must be at least 5 seconds.");
  const entries=[];
  rotRows.forEach((r,i)=>{const e={...r.extra};
   if(r.details!==null)e.details=r.details;
   if(r.state!==null)e.state=r.state;
   if(r.type)e.activity_type=r.type;
   const d=String(r.duration).trim();
   if(d){const n=Number(d);
    if(!Number.isFinite(n)||n<5||n>86400)throw new Error(
     "Rotator entry "+(i+1)+": seconds must be 5-86400 "+
     "(blank = interval).");
    e.duration_seconds=n;}
   if(Object.keys(e).length)entries.push(e);});
  c.rotator={enabled:$("rot_enabled").checked,
   interval_seconds:interval,entries};
  if($("rot_shuffle").checked)c.rotator.shuffle=true;}
 else delete c.rotator;
 const sched=schedRows.filter(r=>r.profile.trim()).map(r=>{
  if(!r.time)throw new Error("Profile schedule: every switch needs a time.");
  const e={time:r.time,profile:r.profile.trim()};
  if(r.days&&r.days.length<7)e.days=r.days;return e;});
 if(sched.length)c.profile_schedule=sched;else delete c.profile_schedule;
 return c;}
function preview(){const t=$("activity_type").value;
 $("p_kind").textContent={playing:"Playing",listening:"Listening to",watching:"Watching",
 competing:"Competing in",streaming:"Streaming"}[t];
 $("p_name").textContent=$("large_text").value||"Your App";
 $("p_details").textContent=[$("details").value,$("platform").value].filter(Boolean).join(" · ");
 const pCur=$("party_current").value.trim(),pMax=$("party_max").value.trim();
 $("p_state").textContent=[$("state").value,
  pMax?"("+ (pCur||0)+" of "+pMax+")":""].filter(Boolean).join(" ");
 const cd=Number($("countdown_minutes").value)||0;
 $("p_time").textContent=cd>0?(cd>=60?Math.floor(cd/60)+":"+
   String(cd%60).padStart(2,"0"):cd)+":00 left":
  $("start_timestamp").checked?"00:00 elapsed":"";}
document.addEventListener("input",preview);
async function api(path,body){const r=await fetch(path,{method:body?"POST":"GET",
 headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 const d=await r.json();if(!r.ok)throw new Error(d.error||r.status);return d;}
function note(t,err){$("msg").textContent=t;$("msg").className="msg"+(err?" err":"");}
async function save(){try{await api("/api/config",{config:collect()});
 note("Saved and applied ✓");status();}catch(e){note(e.message,true);}}
async function act(p){try{await api(p,{});note("Done ✓");status();}catch(e){note(e.message,true);}}
function fillSelect(id,names,selected){const el=$(id);el.innerHTML="";
 if(id==="profiles"){const dl=$("profile_names");dl.innerHTML="";
  names.forEach(n=>{const o=document.createElement("option");
   o.value=n;dl.appendChild(o);});}
 (names.length?names:["(none)"]).forEach(n=>{const o=document.createElement("option");
  o.textContent=n;o.value=n;el.appendChild(o);});
 if(selected&&names.includes(selected))el.value=selected;}
async function switchProfile(){try{const d=await api("/api/profile",{name:$("profiles").value});
 fill(d.config);note("Profile switched ✓");}catch(e){note(e.message,true);}}
async function saveProfile(){try{const name=$("profile_name").value.trim();
 if(!name)throw new Error("Give the profile a name first.");
 const d=await api("/api/profile/save",{name,config:collect()});
 fillSelect("profiles",d.profiles,d.name);$("profile_name").value="";
 note("Profile "+(d.created?"saved":"updated")+" ✓");}catch(e){note(e.message,true);}}
async function renameProfile(){const name=$("profiles").value;
 if(!name||name==="(none)")return;
 const next=prompt('Rename profile "'+name+'" to:',name);
 if(next==null||!next.trim()||next.trim()===name)return;
 try{const d=await api("/api/profile/rename",{name,new_name:next.trim()});
  fillSelect("profiles",d.profiles,d.name);
  schedRows.forEach(r=>{if(r.profile===d.old_name)r.profile=d.name;});
  renderSched();
  note('Profile renamed to "'+d.name+'" ✓'+(d.schedule_refs?
   " ("+d.schedule_refs+" scheduled switch(es) updated)":""));}
 catch(e){note(e.message,true);}}
async function duplicateProfile(){const name=$("profiles").value;
 if(!name||name==="(none)")return;
 const next=prompt('Duplicate profile "'+name+'" as:',name+" copy");
 if(next==null||!next.trim()||next.trim()===name)return;
 try{const d=await api("/api/profile/duplicate",{name,new_name:next.trim()});
  fillSelect("profiles",d.profiles,d.name);
  note('Profile duplicated as "'+d.name+'" ✓ (scheduled switches stay on "'+d.source_name+'")');}
 catch(e){note(e.message,true);}}
async function deleteProfile(){const name=$("profiles").value;
 if(!name||name==="(none)")return;
 const refs=schedRows.filter(r=>r.profile===name).length;
 if(!confirm('Delete profile "'+name+'"'+(refs?
  " and its "+refs+" scheduled switch(es)?":"?")))return;
 try{const d=await api("/api/profile/delete",{name});
 fillSelect("profiles",d.profiles);
 schedRows=schedRows.filter(r=>r.profile!==name);renderSched();
 note("Profile deleted ✓"+(d.schedule_removed?
  " ("+d.schedule_removed+" scheduled switch(es) removed)":""));}
 catch(e){note(e.message,true);}}
async function applyPreset(){try{const d=await api("/api/preset",{name:$("presets").value});
 fill(d.config);note("Preset applied ✓");}catch(e){note(e.message,true);}}
async function exportBackup(){try{const d=await api("/api/backup");
 const url=URL.createObjectURL(new Blob([JSON.stringify(d.backup,null,2)],
  {type:"application/json"}));
 const a=document.createElement("a");a.href=url;
 a.download="xyz-rpc-backup.json";a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 note(d.warnings&&d.warnings.length?
  "Backup downloaded ✓ Note: "+d.warnings.join(" "):"Backup downloaded ✓");
 }catch(e){note(e.message,true);}}
async function importBackup(input){const file=input.files&&input.files[0];
 input.value="";if(!file)return;
 if(file.size>256*1024){note("Backup file too large (max 256 KB).",true);return;}
 if(!confirm("Import this backup? It replaces your current setup and all profiles. Your Application ID stays."))return;
 try{let backup;try{backup=JSON.parse(await file.text());}
  catch(e){throw new Error("Backup file is not valid JSON.");}
  const d=await api("/api/backup/import",{backup});
  fill(d.config);fillSelect("profiles",d.profiles);status();
  note(d.warnings&&d.warnings.length?
   "Backup imported and live ✓ Note: "+d.warnings.join(" "):
   "Backup imported and live ✓");
 }catch(e){note(e.message,true);}}
async function status(){try{const s=await api("/api/status");
 const el=$("conn");el.textContent=s.quiet?"● quiet hours — status hidden":
  s.connected?"● connected to Discord":
  s.running?"● waiting for Discord":
  s.auto_stopped?"● auto-stopped":"● stopped";
 el.className="pill "+(s.connected?"on":"off");
 const qn=$("quiet_next");
 if(qn)qn.textContent=s.quiet_next?
  "Quiet hours: "+s.quiet_next.label:"";
 const an=$("autostop_next");
 if(an)an.textContent=s.autostop_next?
  "AutoStop: "+s.autostop_next.label:
  (s.autostop_minutes>0&&!s.running&&!s.auto_stopped?
   "AutoStop: counts from when you press Start ("+
   s.autostop_minutes+" minutes)":"");
 const nxt=$("sched_next");
 if(nxt)nxt.textContent=s.next_scheduled_switch?
  "Next scheduled switch: "+s.next_scheduled_switch.label:"";
 const rot=s.rotator,rn=$("rot_now");
 if(rn)rn.textContent=(rot&&rot.enabled&&s.running&&rot.index!=null)?
  "Now showing entry "+(rot.index+1)+" of "+rot.entries+
  " · next in "+Math.ceil(rot.next_in_seconds)+"s":"";
 if(s.schedule_error)note(s.schedule_error,true);
 else if(s.last_error&&!s.connected)note(s.last_error,true);}catch(e){}}
(async()=>{try{fill((await api("/api/config")).config);
 fillSelect("profiles",(await api("/api/profiles")).profiles);
 fillSelect("presets",(await api("/api/presets")).presets);
 status();setInterval(status,3000);}catch(e){note(e.message,true);}})();
</script></body></html>
"""
