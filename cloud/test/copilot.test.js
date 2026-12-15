import test from "node:test";
import assert from "node:assert/strict";
import {CopilotQuota} from "../src/quota.js";
import {copilot} from "../src/copilot.js";
import {parsePlan,parseButtonRequest,parseGifRequest,parseSpotifyRequest,parseQuickRequest} from "../src/plan.js";

function fixture(){
  const calls=[],stores=new Map();
  const env={AI_RPM:"2",AI_RPD:"3",AI:{
    async run(name,input){
      calls.push({name,input});
      if(input.audio)return {text:"GTA 5 laga do"};
      return {response:{reply:"Ready",action:"start",game:"Grand Theft Auto V",patch:{platform:"ps5"}}};
    }
  },COPILOT_QUOTA:{
    idFromName:id=>id,
    get(id){
      if(!stores.has(id)){
        const data=new Map();
        let queue=Promise.resolve();
        const storage={transaction:fn=>queue=queue.then(()=>fn({get:k=>data.get(k),put:(k,v)=>data.set(k,v)}))};
        stores.set(id,new CopilotQuota({storage},env));
      }
      return {fetch:(url,options)=>stores.get(id).fetch(new Request(url,options))};
    }
  }};
  const request=(id="1",route="chat",body={message:"GTA 5 laga do PS5 par"})=>{
    const path="/api/copilot/"+route;
    const options=route==="quota"?{}:{method:"POST",body:route==="voice"?new Blob(["dummy"],{type:"audio/webm"}):JSON.stringify(body)};
    return copilot(new Request("https://rpc.test"+path,options),env,id,
      {profile:{id},tokens:{access_token:"do-not-send"},session_token:"private-session",config:{}},path);
  };
  return {calls,request,env};
}

test("Simultaneous calls share rolling RPM across tabs; separate identities have separate quotas",async t=>{
  let now=Date.UTC(2026,11,13,12,0,59);
  t.mock.method(Date,"now",()=>now);
  const {request,calls}=fixture();
  const burst=await Promise.all(Array.from({length:8},()=>request()));
  assert.equal(burst.filter(r=>r.status===429).length,6);
  assert.equal(calls.length,2);
  assert.equal((await request("2")).status,200);
  now+=2000;
  const blocked=await request();
  assert.equal(blocked.headers.get("Retry-After"),"58");
  now+=58000;
  assert.equal((await request()).status,200);
  now+=60000;
  const daily=await request();
  assert.equal(daily.status,429);
  assert.equal((await daily.json()).usage.daily,3);
  now=Date.UTC(2026,11,14);
  assert.equal((await request()).status,200);
});

test("Voice and chat use Cloudflare bindings and share usage; no account tokens in model input",async()=>{
  const {request,calls}=fixture();
  assert.equal((await (await request("1","quota")).json()).usage.daily,0);
  const voice=await (await request("1","voice")).json();
  assert.equal(voice.transcript,"GTA 5 laga do");
  assert.equal(calls[0].input.audio,btoa("dummy"));
  const {plan,usage}=await (await request()).json();
  assert.equal(plan.patch.platform,"ps5");
  assert.equal(usage.minute,2);
  assert.equal((await request()).status,429);
  assert.ok(calls.every(c=>c.name.startsWith("@cf/")));
  assert.doesNotMatch(JSON.stringify(calls),/do-not-send|private-session/);
});

test("Artwork is temporary, requires a bounded JPEG and shares the same quota as chat",async()=>{
  const {env,request,calls}=fixture();
  const writes=[];
  env.RPC_KV={put:async(...args)=>writes.push(args)};
  const path="/api/copilot/image";
  const upload=body=>copilot(new Request("https://rpc.test"+path,{method:"POST",body}),env,"1",{},path);
  assert.equal((await upload("<html>")).status,400);
  assert.equal((await upload(new Uint8Array(393217))).status,400);
  const jpeg=new Uint8Array([255,216,255,...new Array(12).fill(0),255,217]);
  const art=await (await upload(jpeg)).json();
  assert.equal(art.usage.daily,1);
  assert.match(art.url,/^https:\/\/rpc\.test\/art\/[a-f0-9-]{36}$/);
  assert.deepEqual(writes[0],["art:"+art.url.split("/").pop(),jpeg,{expirationTtl:2592000,metadata:{owner:"1"}}]);
  assert.equal((await request()).status,200);
  assert.equal((await upload(jpeg)).status,429);
  assert.equal(writes.length,1);
  assert.equal(calls.length,1);
});

test("Bad requests do not use quota and model failures do",async()=>{
  const {env,request}=fixture();
  assert.equal((await request("1","chat",{message:" "})).status,400);
  env.AI.run=async()=>{throw Error("private")};
  const error=await request();
  assert.equal(error.status,502);
  const data=await error.json();
  assert.doesNotMatch(data.error,/private/);
  assert.equal(data.usage.daily,1);
  env.AI.run=async()=>({response:"nonsense"});
  assert.equal((await request()).status,422);
  assert.equal((await request()).status,429);
});

test("Plan parser rejects invented links, unsupported actions and bad platform names",()=>{
  const plan={reply:"Ready",action:"update",patch:{name:"Study",secret:"x"}};
  assert.deepEqual(parsePlan({response:JSON.stringify(plan)}).patch,{name:"Study"});
  assert.throws(()=>parsePlan({response:{...plan,action:"shell"}}));
  assert.throws(()=>parsePlan({response:{...plan,patch:{platform:"console"}}}));
  const url="https://example.com/channel";
  plan.patch={buttons:[{label:"Watch",url}]};
  assert.throws(()=>parsePlan({response:plan}));
  assert.equal(parsePlan({response:plan},new Set([url])).patch.buttons[0].url,url);
  // Model-rewritten links (www / trailing slash) verify as the user's link.
  plan.patch={buttons:[{label:"Watch",url:"https://www.example.com/channel/"}]};
  assert.equal(parsePlan({response:plan},new Set([url])).patch.buttons[0].url,url);
});

test("Button requests parse locally without the AI model (X's exact message)",async()=>{
  const message="add button yt \nhttps://www.youtube.com/@xyzzz-ai\n\ngithub https://github.com/er-sunny-me";
  assert.deepEqual(parseButtonRequest(message,[]).patch.buttons,[
    {label:"YouTube",url:"https://www.youtube.com/@xyzzz-ai"},
    {label:"GitHub",url:"https://github.com/er-sunny-me"}]);
  const {request,calls}=fixture();
  const res=await request("1","chat",{message});
  assert.equal(res.status,200);
  assert.deepEqual((await res.json()).plan.patch.buttons,[
    {label:"YouTube",url:"https://www.youtube.com/@xyzzz-ai"},
    {label:"GitHub",url:"https://github.com/er-sunny-me"}]);
  assert.equal(calls.length,0);
  assert.equal(parseButtonRequest("GTA 5 laga do PS5 par",[]),null);
  assert.equal(parseButtonRequest("add button yt",[]),null);
});

test("GIF requests parse locally without the AI model",async()=>{
  assert.deepEqual(parseGifRequest("gif laga do https://example.com/cat.gif").patch,
    {large_image:"https://example.com/cat.gif"});
  assert.deepEqual(parseGifRequest("badge me gif https://example.com/b.gif").patch,
    {small_image:"https://example.com/b.gif"});
  assert.equal(parseGifRequest("gif laga do",[]),null);
  const {request,calls}=fixture();
  const res=await request("1","chat",{message:"icon hata ke gif laga do https://zero0.in/logo.gif"});
  assert.equal(res.status,200);
  assert.deepEqual((await res.json()).plan.patch,{large_image:"https://zero0.in/logo.gif"});
  assert.equal(calls.length,0);
});

test("Spotify toggles parse locally without the AI model",async()=>{
  const cur={enabled:false,fallback:"keep",show_button:true};
  assert.deepEqual(parseSpotifyRequest("spotify on kar do",cur).patch.spotify,
    {enabled:true,fallback:"keep",show_button:true});
  assert.deepEqual(parseSpotifyRequest("spotify status band karo",
    {enabled:true,fallback:"hide",show_button:false}).patch.spotify,
    {enabled:false,fallback:"hide",show_button:false});
  assert.deepEqual(parseSpotifyRequest("gaana na baje to status hide kar do",cur).patch.spotify,
    {enabled:true,fallback:"hide",show_button:true});
  assert.deepEqual(parseSpotifyRequest("spotify button hata do",
    {enabled:true,fallback:"keep",show_button:true}).patch.spotify,
    {enabled:true,fallback:"keep",show_button:false});
  assert.equal(parseSpotifyRequest("spotify laga do",cur),null); // app status: AI decides
  assert.equal(parseSpotifyRequest("GTA 5 laga do",cur),null);
  const {request,calls}=fixture();
  const res=await request("1","chat",{message:"spotify live status on kar do"});
  assert.equal(res.status,200);
  assert.equal((await res.json()).plan.patch.spotify.enabled,true);
  assert.equal(calls.length,0);
});

test("quick settings parse locally: party, quiet, autostop, countdown, timer",async()=>{
  assert.deepEqual(parseQuickRequest("party 3/5 kar do").patch,
    {party_current:3,party_max:5});
  assert.deepEqual(parseQuickRequest("party size 9 of 4").patch,
    {party_current:4,party_max:4});
  assert.deepEqual(parseQuickRequest("party hata do").patch,
    {party_current:0,party_max:0});
  assert.deepEqual(parseQuickRequest("quiet hours 23:00 se 07:00 kar do",
    {quiet_hours:{days:[1,2]}}).patch.quiet_hours,
    {enabled:true,start:"23:00",end:"07:00",days:[1,2]});
  assert.equal(parseQuickRequest("quiet hours off kar do",
    {quiet_hours:{enabled:true,start:"23:00",end:"07:00"}})
    .patch.quiet_hours.enabled,false);
  assert.deepEqual(parseQuickRequest("2 ghante baad band kar do").patch,
    {autostop_minutes:120});
  assert.deepEqual(parseQuickRequest("autostop 45 minute").patch,
    {autostop_minutes:45});
  assert.deepEqual(parseQuickRequest("autostop off").patch,{autostop_minutes:0});
  assert.deepEqual(parseQuickRequest("countdown 25 minute laga do").patch,
    {countdown_minutes:25});
  assert.deepEqual(parseQuickRequest("timer on kar do").patch,{timer:true});
  assert.deepEqual(parseQuickRequest("timer band kar do").patch,{timer:false});
  // Ambiguous / unrelated text still goes to the AI model.
  assert.equal(parseQuickRequest("GTA 5 laga do PS5 par"),null);
  assert.equal(parseQuickRequest("quiet hours kya hote hain"),null);
  assert.equal(parseQuickRequest("party me maza aaya"),null);
  assert.equal(parseQuickRequest("timer https://example.com"),null);
  const {request,calls}=fixture();
  const res=await request("1","chat",{message:"party 2/4 kar do"});
  assert.equal(res.status,200);
  assert.deepEqual((await res.json()).plan.patch,{party_current:2,party_max:4});
  assert.equal(calls.length,0);
});

test("Transient Workers AI 500 is retried once and chat still answers",async()=>{
  const {env,request}=fixture();
  let tries=0;
  env.AI.run=async()=>{ if(++tries===1)throw Error("500"); return {response:{reply:"Ready",action:"answer",patch:{}}}; };
  const res=await request();
  assert.equal(res.status,200);
  assert.equal((await res.json()).plan.reply,"Ready");
  assert.equal(tries,2);
});
