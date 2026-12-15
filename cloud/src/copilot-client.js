// Inline script is shipped with the editor so no external JS host is needed.
export const assistantScript=String.raw`
let aiOwner="",aiStore,aiBusy=false,aiAgent=false,aiPending=null,aiPrevious=null,aiUsage=null;
let aiRecorder=null,aiStopTimer,aiRun=0,aiLast="",aiDrawerName="",aiQuotaTimer;
const aiSamples=[
 ["Play a game","GTA 5 laga do PS5 par"],
 ["Status studio","Suggest 3 short, moody late-night coding statuses"],
 ["Daily routine","Weekdays: code at 9 AM, play Valorant at 6 PM, quiet 11 PM to 7 AM"],
 ["RPC doctor","Check my status settings and explain any problems"],
 ["Custom status","Set a custom status with a moon emoji, local time and weather"],
 ["Rotate","Alternate studying and a coffee break every 20 minutes"]
];
function aiPersist(){
  try{localStorage.setItem("rpc.chat."+aiOwner,JSON.stringify(aiStore))}
  catch{toast("Browser storage unavailable. This conversation is temporary.",false)}
}
function aiInit(){
  if(aiOwner!==me.profile.id){
    aiCancel();
    aiOwner=me.profile.id;
    aiStore={threads:[[]],memory:""};
    try{
      const saved=JSON.parse(localStorage.getItem("rpc.chat."+aiOwner));
      if(Array.isArray(saved?.threads)&&saved.threads.length&&saved.threads.every(Array.isArray))aiStore=saved;
    }catch{}
    aiUsage=aiPrevious=aiPending=null;aiAgent=false;aiLast="";
  }
  aiDrawerName="";
  aiMode(aiAgent);aiPaint();
  if(!$("#aiFloat")){
    const b=document.createElement("button");b.id="aiFloat";b.className="btn primary";
    b.innerHTML=icons.copilot+" Copilot";b.onclick=()=>switchTab("copilot");$("#app").append(b);
  }
}
function aiCancel(){
  aiRun++;aiBusy=false;aiPending=null;aiAgent=false;
  clearTimeout(aiStopTimer);clearTimeout(aiQuotaTimer);
  if(aiRecorder){
    aiRecorder.onstop=null;
    if(aiRecorder.state!=="inactive")aiRecorder.stop();
    aiRecorder.stream.getTracks().forEach(t=>t.stop());aiRecorder=null;
  }
  if($("#aiMic")){$("#aiMic").textContent="Voice";aiMode(false);aiSetBusy(false)}
}
function aiTab(t){
  if($("#aiFloat"))$("#aiFloat").classList.toggle("hidden",t==="copilot");
  if(t==="copilot"){
    aiPaint();aiRefreshQuota();
  }else{
    if(aiRecorder)aiCancel();
    clearTimeout(aiQuotaTimer);
  }
}
function aiMode(agent){
  aiAgent=agent;
  $("#aiAsk").classList.toggle("active",!agent);$("#aiAgent").classList.toggle("active",agent);
  $("#aiAsk").setAttribute("aria-pressed",!agent);$("#aiAgent").setAttribute("aria-pressed",agent);
  $("#aiModeNote").textContent=agent?"Agent can publish simple changes immediately. Profiles, links, schedules and resets need approval.":"Ask previews changes first. Apply only when you are ready.";
}
function aiDrawUsage(){
  const u=aiUsage,el=$("#aiUsage");
  if(!u||!el)return;
  el.textContent=u.minute+"/"+u.rpm+" RPM · "+u.daily+"/"+u.rpd+" RPD"+(u.retry?" · retry in "+u.retry+"s":"");
  clearTimeout(aiQuotaTimer);
  if(activeTab==="copilot"&&(u.minuteReset||u.daily)){
    const due=Math.min(u.minuteReset||Infinity,u.reset);
    aiQuotaTimer=setTimeout(aiRefreshQuota,Math.max(1200,due-Date.now()+300));
  }
}
async function aiRequest(route,body){
  const headers={"X-RPC-Account":aiOwner};
  if(body&&!(body instanceof Blob))headers["Content-Type"]="application/json";
  const res=await fetch("/api/copilot/"+route,{method:body?"POST":"GET",headers,
    body:body instanceof Blob?body:body?JSON.stringify(body):undefined});
  const data=await res.json().catch(()=>({}));
  if(data.usage){aiUsage=data.usage;aiDrawUsage()}
  if(!res.ok)throw Error(data.error||data.errors?.join(" · ")||("Copilot server error ("+res.status+") — please try again in a moment."));
  return data;
}
async function aiRefreshQuota(){
  if(view!=="dashboard"||activeTab!=="copilot")return;
  try{await aiRequest("quota")}catch(e){if($("#aiUsage"))$("#aiUsage").textContent=e.message}
}
function aiSay(role,content){
  aiStore.threads[0].push({role,content});
  aiStore.threads[0]=aiStore.threads[0].slice(-40);
  aiPersist();aiPaint();
}
function aiSetBusy(b){
  aiBusy=b;
  if(!$("#aiPending"))return;
  setBusy();
  $("#aiPending").hidden=!b;
  $("#aiCompose").querySelectorAll("button").forEach(el=>el.disabled=b);
  $("#aiUndo").disabled=b||!aiPrevious;
  document.querySelectorAll(".ai-bar button,#aiThread button").forEach(el=>el.disabled=b);
}
function aiNew(){
  if(aiBusy)return;
  if(aiStore.threads[0].length)aiStore.threads.unshift([]);
  aiStore.threads=aiStore.threads.slice(0,10);aiPending=null;aiLast="";
  $("#aiPrompt").value="";aiDrawer("");aiPersist();aiPaint();
}
function aiDrawer(name){
  const drawer=$("#aiDrawer");
  aiDrawerName=name===aiDrawerName?"":name;
  drawer.hidden=!aiDrawerName;
  if(!aiDrawerName)return;
  if(name==="history"){
    drawer.innerHTML=aiStore.threads.map((thread,i)=>'<button class="ai-history" onclick="aiOpen('+i+')">'+(i?"":"Current · ")+esc(thread.find(m=>m.role==="user")?.content?.slice(0,75)||"New chat")+'</button>').join("")+
      '<button class="chip" onclick="aiClear()">Clear chats</button>';
  }else{
    drawer.innerHTML='<label for="aiMemory">Preferences for this account on this device</label><textarea id="aiMemory" maxlength="1200" rows="4" placeholder="Hinglish, PS5, favourite games, channel links…"></textarea><button class="btn primary sm" onclick="aiRemember()">Save preferences</button>';
    $("#aiMemory").value=aiStore.memory||"";
  }
}
function aiRemember(){
  aiStore.memory=$("#aiMemory").value.trim();aiPersist();aiDrawer("");toast("Preferences saved",true);
}
function aiOpen(i){
  if(aiBusy)return;
  aiStore.threads.unshift(aiStore.threads.splice(i,1)[0]);aiPending=null;aiLast="";
  aiDrawer("");aiPersist();aiPaint();
}
async function aiClear(){
  if(aiBusy||!await ask("Clear your chats on this device?","Clear chats"))return;
  aiStore.threads=[[]];aiNew();
}
function aiPaint(){
  const el=$("#aiThread");if(!el||!aiStore)return;
  const thread=aiStore.threads[0];
  let html=thread.length?thread.map(m=>'<div class="ai-bubble '+(m.role==="user"?"user":"assistant")+'">'+esc(m.content)+'</div>').join(""):
    '<div class="ai-welcome">'+icons.copilot+'<h2>What should your profile say?</h2><p>Type in Hindi, English or Hinglish, or start with a suggestion.</p><div class="ai-prompts">'+aiSamples.map(([title,prompt],i)=>'<button onclick="aiFill('+i+')"><strong>'+title+'</strong>'+prompt+'</button>').join("")+'</div></div>';
  const p=aiPending;
  if(p?.ideas){
    html+=p.ideas.map((idea,i)=>'<div class="ai-card"><strong>'+esc(idea.name||"Idea "+(i+1))+'</strong><p class="ai-line">'+esc([idea.details,idea.state].filter(Boolean).join(" · "))+'</p><button class="chip" onclick="aiIdea('+i+')">Preview this</button></div>').join("");
  }else if(p?.result){
    const {result:r,body:b}=p;
    const c=b.action==="save_profile"?b.config:r.config;
    const status=c.mode==="custom"?[c.custom_status.emoji_name,c.custom_status.message]:c.mode==="both"?[c.name,c.details,c.state,[c.custom_status.emoji_name,c.custom_status.message].filter(Boolean).join(" ")]:[c.name,c.details,c.state];
    const changes=Object.entries(c).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(cfg[k]));
    html+='<div class="ai-card">'+(c.large_image?.startsWith("https://")?'<img class="ai-thumb" alt="" src="'+esc(c.large_image)+'" onerror="this.remove()">':"")+
      '<div class="ai-small">'+esc(b.action.replaceAll("_"," "))+" "+esc(b.profile||"")+' · '+(r.active?"On":"Off")+'</div>'+
      '<h3>'+esc(c.mode==="custom"?"Custom status":c.mode==="both"?"Both · "+(TYPES[c.type]||"Playing")+" · "+PLATFORMS[c.platform]:(TYPES[c.type]||"Playing")+" · "+PLATFORMS[c.platform])+'</h3>'+
      '<p class="ai-line">'+esc(status.filter(Boolean).join("\n"))+'</p>'+
      (r.names.length?'<p class="ai-line">Profiles: '+esc(r.names.join(", "))+'</p>':"")+
      (r.overwrite.length?'<strong>Replace '+esc(r.overwrite.join(", "))+'?</strong>':"")+
      (c.buttons||[]).map(x=>'<div class="ai-small">'+esc(x.label+" → "+x.url)+'</div>').join("")+
      '<details><summary>Review settings</summary><pre>'+esc(JSON.stringify({changes:Object.fromEntries(changes),profiles:r.profileConfigs},null,2))+'</pre></details>'+
      '<div class="ai-actions"><button class="btn primary sm" onclick="aiApply()">Apply</button>'+
      (["start","update","apply_profile"].includes(b.action)&&!r.names.length?'<button class="chip" onclick="aiEdit()">Edit draft</button>':"")+
      '<button class="chip" onclick="aiDismiss()">Discard</button></div></div>';
  }else if(p?.special){
    html+='<button class="btn primary sm" onclick="aiSpecial()">'+esc(p.special)+'</button>';
  }
  if(aiLast&&!aiBusy)html+='<button class="chip" onclick="aiSend(aiLast,true)">↻ Regenerate</button>';
  el.innerHTML=html;
  aiSetBusy(aiBusy);aiDrawUsage();
  if(thread.length)el.scrollTop=el.scrollHeight;
}
function aiFill(i){$("#aiPrompt").value=aiSamples[i][1];$("#aiPrompt").focus()}
function aiDismiss(){aiPending=null;aiPaint()}

// Known-game scan of the user's own words. The model sometimes answers
// "Minecraft on PS5 ready." with only a platform patch and no game
// field; without this fallback the old activity (name, artwork,
// details, buttons) silently stayed. Longest key wins so
// "grand theft auto vi" beats "gta vi" style prefixes.
function aiGameInMessage(message){
  const text=" "+String(message||"").toLowerCase().replace(/[^a-z0-9]+/g," ")+" ";
  let best="";
  for(const g of GAME_PRESENCE){
    const key=g.k.replace(/[^a-z0-9]+/g," ").trim();
    if(key.length>best.length&&text.includes(" "+key+" "))best=key;
  }
  if(!best)return "";
  const pretty={pubg:"PUBG",bgmi:"BGMI",dota:"Dota 2"};
  return pretty[best]||best.replace(/\b\w/g,ch=>ch.toUpperCase());
}

async function aiResolve(base,part,message=""){
  const c=structuredClone(base);
  let game=part.game||"";
  let gameFromMessage=false;
  const sameName=(a,b)=>String(a||"").trim().toLowerCase()===String(b||"").trim().toLowerCase();
  // Model named the new game only in patch.name: resolve artwork and
  // lines for it instead of keeping the previous game's.
  if(!game&&!part.app&&part.patch?.name&&!sameName(part.patch.name,base.name))
    game=String(part.patch.name).trim();
  // Model dropped the game entirely: trust the user's message when it
  // names a known game different from the current activity.
  if(!game&&!part.app&&message){
    const found=aiGameInMessage(message);
    if(found&&!sameName(found,base.name)){game=found;gameFromMessage=true;}
  }
  if(/^(gta|grand theft auto)\s*(5|v)$/i.test(game))game="Grand Theft Auto V";
  if(game||part.app){
    Object.assign(c,{mode:c.mode==="both"?"both":"rpc",type:"playing",small_image:"",small_text:"",stream_url:"",
      party_current:0,party_max:0,buttons:[],rotator:{...c.rotator,enabled:false}});
    if(game){
      const hits=await api("/api/games?q="+encodeURIComponent(game)).catch(()=>({games:[]}));
      const title=game.toLowerCase();
      const hit=hits.games.find(g=>g.name.toLowerCase()===title)||hits.games.find(g=>g.name.toLowerCase().startsWith(title+" "));
      const fallback=title==="grand theft auto v"?siteFavicon("https://rockstargames.com"):"";
      const icon=hit?.icon||fallback;
      const info=matchGamePresence(game,hit?.source,hit?.id,icon);
      // A message-scanned key is lowercase ("minecraft"); the library's
      // canonical name wins. A model-supplied title stays as given.
      const name=gameFromMessage?(hit?.name||game):game;
      Object.assign(c,{name,large_image:icon,large_text:name,details:info.details,state:info.state,
        small_image:icon?info.small_image:"",small_text:info.small_text,
        buttons:info.buttons||[],
        party_current:info.party?.[0]||0,party_max:info.party?.[1]||0});
    }else{
      const app=APPS.find(a=>a[0].toLowerCase()===part.app.toLowerCase());
      if(!app)throw Error("I couldn't find that app. Try its name from Game library.");
      Object.assign(c,{name:app[0],type:app[2],large_image:siteFavicon("https://"+app[1]),
        large_text:app[0],details:app[3],state:"",
        buttons:app[4]&&app[5]?[{label:app[4],url:app[5]}]:[]});
    }
  }
  if(part.city){
    const cities=(await api("/api/city?q="+encodeURIComponent(part.city))).cities;
    if(!cities?.length)throw Error("City not found. Choose one in Location first.");
    const {city,country,timezone,latitude,longitude}=cities[0];
    c.place={city,country,timezone,latitude,longitude};
  }
  for(const [key,value] of Object.entries(part.patch||{})){
    c[key]=["quiet_hours","rotator","custom_status","spotify"].includes(key)?{...c[key],...value}:value;
  }
  return c;
}

async function aiTask(fn){
  if(aiBusy||aiRecorder||saving||powering)return;
  const seq=++aiRun;
  aiSetBusy(true);
  try{await fn(seq)}
  catch(e){if(seq===aiRun)aiSay("assistant",e.message||"Please try again.")}
  finally{if(seq===aiRun){aiSetBusy(false);aiPaint()}}
}
function aiSend(message,again=false){
  if(aiBusy||aiRecorder)return;
  const input=$("#aiPrompt");
  const prompt=(message||input.value).trim();
  if(!prompt)return;
  aiTask(async seq=>{
    const history=aiStore.threads[0].slice(-8);
    const current=collect(),version=me.config_version||0;
    const prior=aiPending;
    const refining=!again&&prior?.body?.version===version&&["update","start"].includes(prior.body.action)&&
      !prior.result.names.length&&prior.fingerprint===JSON.stringify(current);
    const draft=refining?prior.result.config:current;
    const agent=aiAgent&&!again&&!dirty&&!refining;
    aiLast=prompt;input.value="";
    aiSay("user",prompt);
    const {plan}=await aiRequest("chat",{message:prompt,history,preferences:aiStore.memory,draft});
    if(seq!==aiRun)return;
    aiPending=null;
    aiSay("assistant",plan.reply);
    if(plan.action==="answer"){aiPending=plan.ideas.length?{ideas:plan.ideas}:refining?prior:null;return}
    if(plan.action==="remember"){aiPending={special:"Review memory",memory:plan.memory};return}
    if(plan.action==="backup"){aiPending={special:"Download backup"};return}
    if(plan.action==="restore"){aiPending={special:"Choose backup file"};return}
    if(plan.action==="undo"){await aiPrepareUndo(seq);return}
    if(activeTab!=="copilot")throw Error("Open Copilot and regenerate to preview this change.");
    if((me.config_version||0)!==version||JSON.stringify(current)!==JSON.stringify(collect()))throw Error("Your settings changed. Regenerate with the new draft.");
    if(refining&&prior.body.action==="start"&&plan.action==="update")plan.action="start";
    await aiPrepare(plan,seq,agent,draft,prompt);
  });
}
function aiSpecial(){
  const p=aiPending;aiDismiss();
  if(p.memory!==undefined){
    aiDrawerName="";aiDrawer("memory");
    $("#aiMemory").value=[aiStore.memory,p.memory].filter(Boolean).join("\n").slice(0,1200);
  }else if(p.special==="Download backup")exportBackup();
  else $("#f_backup_file").click();
}
function aiIdea(i){
  const patch=aiPending.ideas[i];
  aiTask(seq=>aiPrepare({action:"update",patch},seq,false));
}
async function aiPrepare(plan,seq,agent,base,message=""){
  const {action,profile}=plan;
  const version=me.config_version||0;
  const current=collect(),fingerprint=JSON.stringify(current);
  const draft=base||current;
  const config=await aiResolve(draft,plan,message);
  const profiles=[];
  for(const part of plan.profiles||[]){
    const base={...draft,place:config.place,quiet_hours:config.quiet_hours,profile_schedule:[]};
    profiles.push({name:part.name,config:await aiResolve(base,part)});
  }
  if(seq!==aiRun)return;
  const body={action,profile,config,profiles,version};
  const result=await aiRequest("commit",{...body,preview:true});
  if(seq!==aiRun)return;
  aiPending={body,result,fingerprint};
  const safeKeys=["mode","type","name","state","details","platform","party_current","party_max","timer","countdown_minutes","autostop_minutes","custom_status"];
  const simple=["start","stop","update"].includes(action)&&!profiles.length&&!plan.city&&
    Object.keys(plan.patch||{}).every(k=>safeKeys.includes(k));
  if(agent&&simple&&!dirty&&activeTab==="copilot"&&aiAgent)await aiCommit(seq);
}
function aiRequestUndo(){aiTask(aiPrepareUndo)}
async function aiPrepareUndo(seq){
  if(!aiPrevious)throw Error("No Copilot edits to undo in this session.");
  const body={action:"undo",...aiPrevious};
  const result=await aiRequest("commit",{...body,preview:true});
  if(seq===aiRun)aiPending={body,result,fingerprint:JSON.stringify(collect())};
}
function aiEdit(){
  if(aiBusy)return;
  const p=aiPending;
  if(p.fingerprint!==JSON.stringify(collect()))return toast("Draft changed. Regenerate first.",false);
  const saved=cfg;
  clearTimeout(autoTimer);clearTimeout(retryTimer);
  aiPending=null;loadDraft(p.result.config);activeTab="activity";renderDashboard();
  cfg=saved;markDirty(true);toast("Draft loaded. Save to apply.",true);
}
function aiApply(){aiTask(aiCommit)}
async function aiCommit(seq){
  const p=aiPending;
  const {body,result}=p;
  const impact=body.action==="reset"?"Stop and reset the current activity?":
    body.action==="undo"?"Restore the previous settings, profiles and power state?":
    body.action==="delete_profile"?"Delete "+body.profile+" and its scheduled switches?":
    result.overwrite.length?"Overwrite "+result.overwrite.join(", ")+"?":"";
  if((impact||dirty)&&!await ask([impact,dirty?"This also replaces your current draft.":""].join(" "),"Confirm"))return;
  if(seq!==aiRun||activeTab!=="copilot")return;
  if(p.fingerprint!==JSON.stringify(collect())||(me.config_version||0)!==body.version)throw Error("Settings changed. Preview again.");
  clearTimeout(autoTimer);clearTimeout(retryTimer);
  saving=true;setBusy();
  try{
    const d=await aiRequest("commit",{...body,confirmed:true});
    aiPrevious={version:d.config_version,previous:d.previous};
    aiPending=null;
    const keepDraft=dirty&&["stop","save_profile","delete_profile"].includes(body.action);
    me.profiles=d.profiles;me.started_at=d.started_at;me.config=d.config;
    if(keepDraft){
      cfg=d.config;
      if(body.action==="delete_profile")schedRows=schedRows.filter(r=>r.profile!==body.profile);
      renderProfileChips();renderSchedList();
    }else{
      loadDraft(d.config);renderDashboard();
    }
    syncResult(d);
    aiSay("assistant",d.last_error?"Saved. Discord reported: "+d.last_error:
      (body.action==="save_profile"?"Profile saved. ":body.action==="delete_profile"?"Profile deleted. ":"Settings applied. ")+
      (d.quiet?"Hidden during quiet hours.":d.active?"Cloud presence is on.":"Cloud presence is off."));
  }finally{
    saving=false;updateTopBar();setBusy();
  }
}

async function aiVoice(){
  if(aiRecorder){if(aiRecorder.state==="recording")aiRecorder.stop();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return toast("Voice needs HTTPS and a microphone-enabled browser.",false);
  if(!await ask("Record up to 20 seconds and send the audio to Cloudflare for transcription?","Record"))return;
  let stream;
  const run=aiRun;
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(run!==aiRun||view!=="dashboard"||activeTab!=="copilot"){stream.getTracks().forEach(t=>t.stop());return}
    const rec=aiRecorder=new MediaRecorder(stream,{audioBitsPerSecond:64000});
    const chunks=[];
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    rec.onstop=()=>{
      clearTimeout(aiStopTimer);stream.getTracks().forEach(t=>t.stop());aiRecorder=null;
      if(!$("#aiMic"))return;
      $("#aiMic").textContent="Voice";setBusy();
      aiTask(async seq=>{
        const d=await aiRequest("voice",new Blob(chunks,{type:rec.mimeType}));
        if(seq===aiRun){$("#aiPrompt").value=d.transcript;$("#aiPrompt").focus()}
      });
    };
    rec.start();setBusy();$("#aiMic").textContent="● Stop";
    aiStopTimer=setTimeout(()=>{if(rec.state==="recording")rec.stop()},20000);
  }catch{stream?.getTracks().forEach(t=>t.stop());aiRecorder=null;toast("Microphone unavailable. You can still type.",false)}
}
async function aiUpload(input){
  const file=input.files?.[0];input.value="";
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8388608)return toast("Choose a PNG, WebP or JPEG under 8 MB.",false);
  if(!await ask("Publish this artwork at a shareable URL for 30 days? Anyone with the link can see it.","Upload image"))return;
  aiTask(async seq=>{
    const img=await createImageBitmap(file);
    const canvas=document.createElement("canvas"),scale=Math.min(1,512/Math.max(img.width,img.height));
    canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
    const ctx=canvas.getContext("2d");ctx.fillStyle="#19191f";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.86));
    if(!blob)throw Error("Could not process image.");
    const d=await aiRequest("image",blob);
    if(seq!==aiRun)return;
    $("#aiPrompt").value="Use this as my large image: "+d.url;
    aiSay("assistant","Your image link is ready. Specify large image or small badge in the message, then press Send.");
  });
}
`;
