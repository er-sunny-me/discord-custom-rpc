import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

// Exercise the actual encrypted Worker routes. Only Discord and KV are fakes.
function fixture(t) {
  const db = new Map();
  const posts = [], deletes = [], writes = [];
  const env = {
    SESSION_SECRET: "test-only",
    DISCORD_CLIENT_ID: "123",
    RPC_KV: {
      async get(key) { return db.get(key) ?? null; },
      async put(key, value) { db.set(key, value); writes.push(key); },
      async delete(key) { db.delete(key); },
      async list({prefix, cursor}) {
        const keys = [...db.keys()].filter(k => k.startsWith(prefix));
        const i = Number(cursor || 0);
        return { keys: keys.slice(i,i+1).map(name=>({name})), cursor:String(i+1),
          list_complete:i+1 >= keys.length };
      }
    }
  };
  const state = { deleteStatus:204, postStatuses:[] };
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url.endsWith("/oauth2/token"))
      return Response.json({ access_token:init.body.get("code"), refresh_token:"refresh", expires_in:3600 });
    if (url.endsWith("/users/@me"))
      return Response.json({id:init.headers.Authorization.split(" ")[1], username:"test"});
    const body = JSON.parse(init.body);
    if (url.endsWith("/delete")) {
      deletes.push(body.token);
      if (!state.deleteStatus) throw new Error("offline");
      return new Response(null,{status:state.deleteStatus});
    }
    assert.ok(url.endsWith("/headless-sessions"));
    const forced = state.postStatuses.shift();
    if (forced) return new Response("discord boom",{status:forced});
    posts.push(body);
    return Response.json({activities:body.activities,token:state.rotateToken ? "session-"+posts.length+"-"+Math.random() : body.token || "session-"+posts.length});
  });
  async function login(id) {
    const result = await worker.fetch(new Request("https://rpc.test/auth/callback?code="+id+"&state=abc",
      {headers:{Cookie:"rpc_state=abc"}}),env);
    const Cookie = result.headers.get("Set-Cookie").split(";")[0];
    const call = (path,body,headers={}) => worker.fetch(new Request("https://rpc.test/api/"+path,{
      method:path==="me"||path.startsWith("admin")?"GET":path==="config"?"PUT":"POST", headers:{Cookie,...headers},
      body:typeof body==="string"?body:JSON.stringify(body)
    }),env);
    call.cookie = Cookie;
    return call;
  }
  return { login, db, posts, deletes, writes, state, env, tick:()=>worker.scheduled({},env,{}) };
}

test("Start validates the draft before posting and persists it once",async t=>{
  const {login,posts,writes}=fixture(t);
  const api=await login("1");
  writes.length=0;
  assert.equal((await api("start",{rotator:{enabled:true,entries:[]}})).status,400);
  assert.equal((await api("config","{")).status,400);
  assert.equal(posts.length,0);
  assert.equal(writes.length,0);
  const start=await (await api("start",{name:"Studio"})).json();
  assert.equal(start.config.name,"Studio");
  assert.equal(posts[0].activities[0].name,"Studio");
  assert.deepEqual(writes,["active:1","user:1"]);
});

test("Home gets the signed-in identity and latest confirmed rotation without redundant writes",async t=>{
  const {login,tick,db,writes}=fixture(t);
  const api=await login("77");
  const start=await (await api("start",{name:"Studio",rotator:{
    enabled:true,interval_seconds:60,entries:[{details:"First"},{details:"Second"}]
  }})).json();
  assert.equal(start.echoed.details,"First");
  t.mock.method(Date,"now",()=>start.started_at+61000);
  writes.length=0;
  await tick();
  await tick();
  const me=await (await api("me")).json();
  assert.equal(me.profile.id,"77");
  assert.equal(me.echoed.details,"Second");
  assert.deepEqual(writes,["user:77"]);
  assert.equal(db.has("active:77"),true);
});

test("Stop preserves the handle on network and HTTP errors and accepts already gone",async t=>{
  const {login,state,deletes,db}=fixture(t);
  const api=await login("1");
  assert.equal((await api("start")).status,200);
  for(const status of [503,0,429]){
    state.deleteStatus=status;
    assert.equal((await api("stop")).status,status===429?429:502);
    assert.equal((await (await api("me")).json()).active,true);
    assert.ok(db.has("active:1"));
  }
  state.deleteStatus=404;
  assert.equal((await api("stop")).status,200);
  assert.deepEqual(deletes,Array(5).fill("session-1")); // 503 retried once
  assert.ok(!db.has("active:1"));
  const me=await (await api("me")).json();
  assert.equal(me.last_error,null);
  assert.equal(me.active,false);
});

test("Parallel starts survive pagination and legacy index overlap",async t=>{
  const {login,posts,db,tick}=fixture(t);
  const a=await login("1"),b=await login("2"),c=await login("3");
  await Promise.all([a("start"),b("start"),c("start")]);
  db.delete("active:3");
  db.set("active",'["1","3"]');
  posts.length=0;
  await tick();
  assert.equal(posts.length,3);
  assert.equal(new Set(posts.map(p=>p.token)).size,3);
  await a("stop");
  posts.length=0;
  await tick();
  assert.equal(posts.length,2);
});

test("Failed replacement never posts a second session before successful deletion",async t=>{
  const {login,posts,state,deletes}=fixture(t);
  const api=await login("1");
  await api("start");
  state.deleteStatus=503;
  const result=await (await api("config",{name:"Workspace"})).json();
  assert.equal(result.applied,false);
  assert.match(result.last_error,/503/);
  assert.equal(posts.length,1);
  state.deleteStatus=204;
  assert.equal((await (await api("config",{name:"Workspace"})).json()).applied,true);
  // 503 delete is retried once (5xx), then the successful save deletes again.
  assert.deepEqual(deletes,["session-1","session-1","session-1"]);
  assert.equal(posts.length,2);
});

test("AutoStop clears at the exact deadline", async t=>{
  const {login,tick,deletes,posts}=fixture(t);
  const api=await login("81");
  const start=await (await api("start",{autostop_minutes:2})).json();
  t.mock.method(Date,"now",()=>start.started_at+120000);
  await tick();
  const me=await (await api("me")).json();
  assert.equal(me.active,false);
  assert.equal(me.quiet,false);
  assert.equal(posts.length,1);
  assert.equal(deletes.length,1);
});

test("A manual profile choice survives a pending switch until the next boundary", async t=>{
  const {login,tick}=fixture(t);
  let now=Date.UTC(2026,11,14,8,59);
  t.mock.method(Date,"now",()=>now);
  const api=await login("82");
  for(const name of ["Day","Manual"])
    await api("profiles",{name,config:{name}});
  await api("start",{profile_schedule:[{time:"09:00",profile:"Day"}]});
  now+=60000;
  await api("profiles/apply",{name:"Manual"});
  await tick();
  assert.equal((await (await api("me")).json()).config.name,"Manual");
  now+=86400000;
  await tick();
  assert.equal((await (await api("me")).json()).config.name,"Day");
});

test("Enabling quiet hours with no selected days is rejected, not expanded to all days",async t=>{
  const {login,posts}=fixture(t);
  const api=await login("83");
  const result=await api("start",{quiet_hours:{enabled:true,days:[],start:"22:00",end:"07:00"}});
  assert.equal(result.status,400);
  assert.equal(posts.length,0);
});

test("Custom status can start without a hidden streaming URL",async t=>{
  const {login,posts}=fixture(t);
  const api=await login("84");
  const result=await api("start",{mode:"custom",custom_status:{message:"Focus"},type:"streaming"});
  assert.equal(result.status,200);
  assert.equal(posts[0].activities[0].state,"Focus");
});

test("AutoStop during quiet hours clears the hidden state",async t=>{
  const {login,tick,posts}=fixture(t);
  let now=Date.UTC(2026,11,14,1);
  t.mock.method(Date,"now",()=>now);
  const api=await login("85");
  const start=await (await api("start",{autostop_minutes:1,
    quiet_hours:{enabled:true,start:"23:00",end:"07:00"}})).json();
  assert.equal(start.quiet,true);
  now+=120000;
  await tick();
  const saved=await (await api("config",{name:"Updated"})).json();
  assert.equal(saved.active,false);
  assert.equal(saved.quiet,false);
  assert.equal(posts.length,0);
});

test("Invalid profile requests return a client error",async t=>{
  const {login}=fixture(t);
  const api=await login("86");
  for(const route of ["profiles","profiles/delete","profiles/apply","profiles/duplicate","profiles/rename"]){
    assert.equal((await api(route,"null")).status,400);
  }
});

test("Backup import refuses ambiguous profile names and preserves the saved copy",async t=>{
  const {login}=fixture(t);
  const api=await login("87");
  await api("profiles",{name:"Original"});
  const {makeBackup}=await import("../src/lib.js");
  const data=makeBackup({name:"Example"},{});
  data.profiles={"Work":{name:"A"}," Work ":{name:"B"}};
  assert.equal((await api("backup/import",data)).status,400);
  assert.deepEqual((await (await api("me")).json()).profiles,["Original"]);
});

test("A stale editor cannot write its draft to a different signed-in account",async t=>{
  const {login,posts}=fixture(t);
  const api=await login("88");
  const start=await api("start",{name:"Previous account"},{"X-RPC-Account":"87"});
  assert.equal(start.status,409);
  assert.equal(posts.length,0);
  assert.equal((await api("start",{name:"Current account"},{"X-RPC-Account":"88"})).status,200);
});

test("Copilot previews without posting, applies PS5, rejects stale edits and undoes",async t=>{
  const {login,posts,deletes}=fixture(t);
  const api=await login("90");
  const body={action:"start",version:0,config:{name:"Grand Theft Auto V",platform:"ps5"}};
  const edit=b=>api("copilot/commit",b);
  assert.equal((await edit(body)).status,400);
  const preview=await (await edit({...body,preview:true})).json();
  assert.equal(preview.config.platform,"ps5");
  assert.equal(posts.length,0);
  const saved=await (await edit({...body,confirmed:true})).json();
  assert.equal(posts[0].activities[0].platform,"ps5");
  assert.equal(saved.active,true);
  assert.equal((await edit({...body,confirmed:true})).status,409);
  const undo=await (await edit({action:"undo",previous:saved.previous,version:saved.config_version,confirmed:true})).json();
  assert.equal(undo.active,false);
  assert.equal(undo.config.platform,"desktop");
  assert.equal(deletes.length,1);
});

test("Copilot validates the full routine before creating profiles",async t=>{
  const {login,posts}=fixture(t);
  const api=await login("91");
  const day={name:"Work",config:{name:"VS Code"}};
  const night={name:"Games",config:{name:"Valorant"}};
  const body={version:0,action:"start",confirmed:true,profiles:[day],config:{profile_schedule:[
    {time:"09:00",profile:"Work"},{time:"18:00",profile:"Games"}]}};
  assert.equal((await api("copilot/commit",body)).status,400);
  assert.deepEqual((await (await api("me")).json()).profiles,[]);
  body.profiles.push(night);
  const result=await (await api("copilot/commit",body)).json();
  assert.deepEqual(result.profiles,["Work","Games"]);
  assert.equal(posts.length,1);
});

test("Copilot routes require a session and fail closed without quota storage",async t=>{
  const {env,login}=fixture(t);
  env.AI={run:()=>assert.fail("no inference allowed")};
  const req=new Request("https://rpc.test/api/copilot/chat",{method:"POST"});
  assert.equal((await worker.fetch(req,env)).status,401);
  const api=await login("92");
  assert.equal((await api("copilot/chat",{message:"hello"})).status,503);
});

test("Copilot invalidates stale changes after manual profile edits and limits input size",async t=>{
  const {login}=fixture(t);
  const api=await login("93");
  const preview={action:"update",config:{name:"Test"},version:0,preview:true};
  const saved=await (await api("profiles",{name:"Test"})).json();
  assert.ok(saved.config_version);
  assert.equal((await api("copilot/commit",preview)).status,409);
  preview.version=saved.config_version;
  assert.equal((await api("copilot/commit",preview)).status,200);
  assert.equal((await api("copilot/commit",{...preview,excess:"x".repeat(262144)})).status,400);
});

test("Both mode posts two sessions, heartbeat re-posts both, stop deletes both",async t=>{
  const {login,posts,deletes,tick}=fixture(t);
  const api=await login("90");
  const start=await (await api("start",{name:"ELDEN RING",details:"Boss",
    mode:"both",custom_status:{message:"GG",emoji_name:"🔥"}})).json();
  assert.equal(posts.length,2);
  assert.equal(posts[0].activities[0].name,"ELDEN RING");
  assert.equal(posts[1].activities[0].type,4);
  assert.equal(posts[1].activities[0].state,"GG");
  assert.equal(start.echoed.name,"ELDEN RING");
  assert.equal(start.echoed_custom.state,"GG");
  posts.length=0;
  await tick();
  assert.equal(posts.length,2);
  assert.deepEqual(posts.map(p=>p.token),["session-1","session-2"]);
  assert.equal((await api("stop")).status,200);
  assert.deepEqual(deletes,["session-1","session-2"]);
});

test("Switching from both to rpc deletes the custom session, keeps RPC",async t=>{
  const {login,posts,deletes}=fixture(t);
  const api=await login("91");
  await api("start",{name:"Game",mode:"both",
    custom_status:{message:"hi"}});
  posts.length=0; deletes.length=0;
  const saved=await (await api("config",{name:"Game",mode:"rpc",
    custom_status:{message:"hi"}})).json();
  assert.equal(saved.applied,true);
  // forceReplace clears both old sessions, then only RPC is re-posted.
  assert.deepEqual(deletes,["session-1","session-2"]);
  assert.equal(posts.length,1);
  assert.equal(posts[0].activities[0].type,0);
  const me=await (await api("me")).json();
  assert.equal(me.echoed_custom,null);
});


test("Nexus /rpc + login redirect to zero0, zero0 root is dashboard", async () => {
  for (const p of ["/rpc", "/rpc/anything", "/auth/login"]) {
    const r = await worker.fetch(new Request("https://nexusbot.in" + p), {});
    assert.equal(r.status, 301, p);
    assert.match(r.headers.get("Location"), /^https:\/\/zero0\.in\//);
  }
  const z = await worker.fetch(new Request("https://zero0.in/"), {});
  assert.equal(z.status, 200);
  assert.match(await z.text(), /Xyz RPC/);
});

test("Root is Xtranslate, /rpc is the dashboard, /xtranslate redirects", async () => {
  const root = await worker.fetch(new Request("https://rpc.test/"), {});
  assert.equal(root.status, 200);
  assert.match(await root.text(), /<title>Xtranslate/);
  const rpc = await worker.fetch(new Request("https://rpc.test/rpc"), {});
  assert.equal(rpc.status, 200);
  assert.match(await rpc.text(), /Xyz RPC/);
  const old = await worker.fetch(new Request("https://rpc.test/xtranslate"), {});
  assert.equal(old.status, 301);
  assert.equal(old.headers.get("Location"), "https://rpc.test/");
});

test("Logo SVG is served at /logo.svg and /favicon.svg", async () => {
  for (const path of ["/logo.svg", "/favicon.svg"]) {
    const res = await worker.fetch(new Request("https://rpc.test" + path), {});
    assert.equal(res.status, 200);
    assert.match(res.headers.get("Content-Type"), /image\/svg\+xml/);
    assert.match(await res.text(), /<svg[^>]*viewBox="0 0 64 64"/);
  }
});

test("Animated cat GIF is served at /logo.gif", async () => {
  const res = await worker.fetch(new Request("https://rpc.test/logo.gif"), {});
  assert.equal(res.status, 200);
  assert.match(res.headers.get("Content-Type"), /image\/gif/);
  const bytes = new Uint8Array(await res.arrayBuffer());
  assert.equal(String.fromCharCode(...bytes.slice(0, 6)), "GIF89a");
  assert.ok(bytes.length > 10000 && bytes.length < 300000);
});

test("Share page: opt-in publishes /u/<username>, opt-out 404s, no secrets",async t=>{
  const {login,env,db}=fixture(t);
  const api=await login("123456789");
  await api("start",{name:"ELDEN RING",details:"Boss fight"});
  const get=(p)=>worker.fetch(new Request("https://rpc.test"+p),env);
  // Default OFF: username and id links both 404.
  assert.equal((await get("/u/test")).status,404);
  assert.equal((await get("/u/123456789")).status,404);
  const me=await (await api("me")).json();
  assert.equal(me.share_enabled,false);
  assert.equal(me.share_path,"/u/test");
  // Opt in.
  const on=await (await api("share",{enabled:true})).json();
  assert.equal(on.share_enabled,true);
  assert.equal(db.get("share:test"),"123456789");
  const page=await get("/u/test");
  assert.equal(page.status,200);
  const html=await page.text();
  assert.match(html,/ELDEN RING/);
  assert.match(html,/Make your own free status/);
  assert.ok(!html.includes("access-123456789")&&!html.includes("refresh-123456789"));
  assert.equal((await get("/u/123456789")).status,200);
  assert.equal((await get("/u/someone-else")).status,404);
  // Opt out: index gone, page 404s at once.
  await api("share",{enabled:false});
  assert.equal(db.has("share:test"),false);
  assert.equal((await get("/u/test")).status,404);
  assert.equal((await api("share",{enabled:"yes"})).status,400);
});

test("Policy pages, robots and sitemap serve without login",async t=>{
  const {env}=fixture(t);
  const get=(p)=>worker.fetch(new Request("https://rpc.test"+p),env);
  for(const p of ["/privacy","/terms","/about"]){
    const res=await get(p);
    assert.equal(res.status,200,p);
    assert.match(await res.text(),/Xyz RPC/);
  }
  assert.match(await (await get("/robots.txt")).text(),/Sitemap: https:\/\/rpc\.test\/sitemap\.xml/);
  assert.match(await (await get("/sitemap.xml")).text(),/rpc\.test\/privacy/);
});

test("Delete account erases record, active marker and share index",async t=>{
  const {login,env,db}=fixture(t);
  const api=await login("42");
  await api("start",{name:"ELDEN RING"});
  await api("share",{enabled:true});
  assert.ok(db.has("user:42")&&db.has("active:42")&&db.has("share:test"));
  assert.equal((await api("account/delete",{confirm:"no"})).status,400);
  assert.ok(db.has("user:42"));
  const res=await api("account/delete",{confirm:"DELETE"});
  assert.equal(res.status,200);
  assert.ok(!db.has("user:42")&&!db.has("active:42")&&!db.has("share:test"));
  assert.equal((await worker.fetch(new Request("https://rpc.test/u/test"),env)).status,404);
  assert.equal((await api("me")).status,401);
});

test("health endpoint + spotify unconfigured is honest", async (t) => {
  const { env } = fixture(t);
  const res = await worker.fetch(new Request("https://rpc.test/api/health"), env);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.spotify, false);
  const dash = await (await worker.fetch(new Request("https://rpc.test/rpc"), env)).text();
  assert.match(dash, /Spotify live status/);
  assert.match(dash, /not switched on for this site yet/);
});

test("Admin stats are owner-only with real KV counts",async t=>{
  const {login,env}=fixture(t);
  const owner=await login("1");
  await login("2");
  // No owner configured: endpoint does not exist for anyone.
  assert.equal((await owner("admin/stats")).status,404);
  env.OWNER_DISCORD_ID="1";
  const stats=await (await owner("admin/stats")).json();
  assert.equal(stats.users,2);
  assert.equal(stats.active,0);
  assert.equal((await (await owner("me")).json()).is_owner,true);
  const other=await login("2");
  assert.equal((await other("admin/stats")).status,404);
  assert.equal((await (await other("me")).json()).is_owner,false);
});

test("PWA manifest and network-only service worker are served",async t=>{
  const {env}=fixture(t);
  const man=await worker.fetch(new Request("https://rpc.test/manifest.webmanifest"),env);
  assert.equal(man.status,200);
  const body=await man.json();
  assert.equal(body.name,"Xyz RPC");
  assert.equal(body.display,"standalone");
  assert.ok(body.icons.some(i=>i.src==="/logo.gif"&&i.sizes==="256x256"));
  const sw=await worker.fetch(new Request("https://rpc.test/sw.js"),env);
  assert.equal(sw.status,200);
  assert.match(await sw.text(),/skipWaiting/);
});

test("Embed + OG image follow the share opt-in gate",async t=>{
  const {login,env}=fixture(t);
  const api=await login("123456789");
  await api("start",{name:"ELDEN RING",details:"Boss fight"});
  const get=(p)=>worker.fetch(new Request("https://rpc.test"+p),env);
  // Sharing OFF (default): embed and OG 404, embed stays frameable.
  const off=await get("/embed/test");
  assert.equal(off.status,404);
  assert.equal(off.headers.get("Content-Security-Policy"),"frame-ancestors *");
  assert.equal((await get("/og/test.svg")).status,404);
  assert.equal((await get("/embed/")).status,404);
  assert.equal((await get("/og/")).status,404);
  assert.equal((await get("/og/test")).status,404);
  await api("share",{enabled:true});
  const embed=await get("/embed/test");
  assert.equal(embed.status,200);
  assert.equal(embed.headers.get("Content-Security-Policy"),"frame-ancestors *");
  assert.equal(embed.headers.get("X-Frame-Options"),null);
  const embedHtml=await embed.text();
  assert.match(embedHtml,/ELDEN RING/);
  assert.ok(!embedHtml.includes("access-123456789"));
  const og=await get("/og/test.svg");
  assert.equal(og.status,200);
  assert.match(og.headers.get("Content-Type"),/image\/svg\+xml/);
  assert.match(await og.text(),/Playing ELDEN RING/);
  assert.equal((await get("/embed/someone-else")).status,404);
  assert.equal((await get("/og/someone-else.svg")).status,404);
  // Opt out: both die at once.
  await api("share",{enabled:false});
  assert.equal((await get("/embed/test")).status,404);
  assert.equal((await get("/og/test.svg")).status,404);
});

test("Developer API token: generate once, Bearer status, regenerate, revoke",async t=>{
  const {login,env,db}=fixture(t);
  const api=await login("123456789");
  await api("start",{name:"ELDEN RING",details:"Boss fight"});
  const status=(token)=>worker.fetch(new Request("https://rpc.test/api/v1/status",
    {headers:token?{Authorization:"Bearer "+token}:{}}),env);
  assert.equal((await status()).status,401);
  assert.equal((await status("nonsense")).status,401);
  assert.equal((await status("xyz_"+"a".repeat(43))).status,401);
  const me0=await (await api("me")).json();
  assert.deepEqual(me0.api_token,{exists:false,created_at:null});
  const gen=await (await api("token",{})).json();
  assert.match(gen.token,/^xyz_[A-Za-z0-9_-]{43}$/);
  // Plain token is nowhere in KV; only its hash index exists.
  for(const v of db.values()) assert.ok(!String(v).includes(gen.token));
  assert.ok([...db.keys()].some(k=>k.startsWith("apitoken:")));
  const me1=await (await api("me")).json();
  assert.equal(me1.api_token.exists,true);
  assert.ok(!JSON.stringify(me1).includes(gen.token));
  const ok=await status(gen.token);
  assert.equal(ok.status,200);
  assert.equal(ok.headers.get("Access-Control-Allow-Origin"),"*");
  const body=await ok.json();
  assert.equal(body.active,true);
  assert.equal(body.activity.name,"ELDEN RING");
  assert.equal(body.activity.type,"playing");
  assert.equal(body.profile.username,"test");
  assert.ok(!JSON.stringify(body).includes("access-123456789"));
  // Regenerate kills the old token immediately.
  const gen2=await (await api("token",{})).json();
  assert.notEqual(gen2.token,gen.token);
  assert.equal((await status(gen.token)).status,401);
  assert.equal((await status(gen2.token)).status,200);
  // Revoke kills it too; generating needs login.
  const del=await worker.fetch(new Request("https://rpc.test/api/token",
    {method:"DELETE",headers:{Cookie:api.cookie}}),env);
  assert.equal(del.status,200);
  assert.equal((await status(gen2.token)).status,401);
  assert.ok(![...db.keys()].some(k=>k.startsWith("apitoken:")));
  assert.equal((await worker.fetch(new Request("https://rpc.test/api/token",
    {method:"POST"}),env)).status,401);
  const pre=await worker.fetch(new Request("https://rpc.test/api/v1/status",
    {method:"OPTIONS"}),env);
  assert.equal(pre.status,204);
});

test("MCP endpoint: token auth, initialize, get_status, 405 on GET",async t=>{
  const {login,env}=fixture(t);
  const api=await login("123456789");
  await api("start",{name:"ELDEN RING",details:"Boss fight"});
  const gen=await (await api("token",{})).json();
  const mcp=(body,token)=>worker.fetch(new Request("https://rpc.test/mcp",
    {method:"POST",headers:{"Content-Type":"application/json",
      ...(token?{Authorization:"Bearer "+token}:{})},
     body:JSON.stringify(body)}),env);
  assert.equal((await mcp({jsonrpc:"2.0",id:1,method:"initialize"})).status,401);
  assert.equal((await mcp({jsonrpc:"2.0",id:1,method:"initialize"},"xyz_"+"a".repeat(43))).status,401);
  const init=await (await mcp({jsonrpc:"2.0",id:1,method:"initialize",
    params:{protocolVersion:"2025-03-26"}},gen.token)).json();
  assert.equal(init.result.serverInfo.name,"xyz-rpc");
  const call=await (await mcp({jsonrpc:"2.0",id:2,method:"tools/call",
    params:{name:"get_status",arguments:{}}},gen.token)).json();
  assert.equal(call.result.structuredContent.activity.name,"ELDEN RING");
  assert.ok(!JSON.stringify(call).includes("access-123456789"));
  const note=await mcp({jsonrpc:"2.0",method:"notifications/initialized"},gen.token);
  assert.equal(note.status,202);
  assert.equal((await worker.fetch(new Request("https://rpc.test/mcp"),env)).status,405);
  assert.equal((await worker.fetch(new Request("https://rpc.test/mcp",
    {method:"OPTIONS"}),env)).status,204);
  // Themed share page still requires opt-in; theme never leaks existence.
  const themed=await worker.fetch(new Request(
    "https://rpc.test/u/test?theme=mint"),env);
  assert.equal(themed.status,404);
  await api("share",{enabled:true});
  const themedOn=await worker.fetch(new Request(
    "https://rpc.test/u/test?theme=mint"),env);
  assert.equal(themedOn.status,200);
  assert.match(await themedOn.text(),/--accent:#63e4b1/);
  const ogThemed=await worker.fetch(new Request(
    "https://rpc.test/og/test.svg?theme=rose"),env);
  assert.match(await ogThemed.text(),/#ff9ec4/);
});

test("Twitch/calendar/RSS/chess lookup routes + backup import-url",async t=>{
  const {login,env}=fixture(t);
  const api=await login("7");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("api.ivr.fi"))
      return Response.json([{login:"shroud",displayName:"shroud",
        stream:{title:"Live now",viewersCount:100,game:{displayName:"Valorant"}}}]);
    if(url.includes("lichess.org"))
      return Response.json({username:"tester",perfs:{blitz:{rating:2000,games:50}}});
    if(url.endsWith("/basic.ics"))
      return new Response("BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:Standup\r\n"
        +"DTSTART:20990101T100000Z\r\nDTEND:20990101T110000Z\r\nEND:VEVENT\r\nEND:VCALENDAR");
    if(url.endsWith("/feed.xml"))
      return new Response("<rss version=\"2.0\"><channel><title>Blog</title>"
        +"<item><title>Post</title><link>https://example.com/p</link></item></channel></rss>");
    if(url.endsWith("/backup.json"))
      return Response.json({format:"discord-custom-rpc-backup",version:1,
        config:{name:"Imported"},profiles:{}});
    return new Response("nope",{status:404});
  });
  const tw=await (await get("/api/twitch?channel=shroud")).json();
  assert.equal(tw.twitch.live,true);
  assert.equal(tw.twitch.game,"Valorant");
  assert.equal((await get("/api/twitch?channel=x")).status,400);
  const cal=await (await get("/api/calendar?url="
    +encodeURIComponent("https://example.com/basic.ics"))).json();
  assert.equal(cal.events.next.summary,"Standup");
  assert.equal((await get("/api/calendar?url="
    +encodeURIComponent("https://127.0.0.1/basic.ics"))).status,400);
  const rss=await (await get("/api/rss?url="
    +encodeURIComponent("https://example.com/feed.xml"))).json();
  assert.equal(rss.feed.title,"Post");
  const chess=await (await get("/api/chess?site=lichess&user=tester")).json();
  assert.equal(chess.chess.ratings[0].rating,2000);
  const imp=await worker.fetch(new Request("https://rpc.test/api/backup/import-url",{
    method:"POST",headers:{Cookie:api.cookie,"Content-Type":"application/json"},
    body:JSON.stringify({url:"https://example.com/backup.json"})}),env);
  assert.equal(imp.status,200);
  assert.equal((await imp.json()).config.name,"Imported");
});

test("Codeforces/LeetCode/Letterboxd/books/Duolingo lookup routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("8");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("codeforces.com/api"))
      return url.includes("handles=tourist")
        ? Response.json({status:"OK",result:[{handle:"tourist",rating:3408,
            maxRating:4009,rank:"legendary grandmaster"}]})
        : Response.json({status:"FAILED",comment:"not found"},{status:400});
    if(url.includes("leetcode.com/graphql"))
      return Response.json({data:{matchedUser:{username:"lee215",
        profile:{ranking:95867},submitStatsGlobal:{acSubmissionNum:[
          {difficulty:"All",count:719},{difficulty:"Easy",count:129},
          {difficulty:"Medium",count:432},{difficulty:"Hard",count:158}]}}}});
    if(url.includes("letterboxd.com"))
      return new Response(`<rss version="2.0" xmlns:letterboxd="https://letterboxd.com">`
        +`<channel><item><title>Dune: Part Two, 2024 - ★★★★½</title>`
        +`<link>https://letterboxd.com/someone/film/dune-part-two/</link>`
        +`<letterboxd:filmTitle>Dune: Part Two</letterboxd:filmTitle>`
        +`<letterboxd:filmYear>2024</letterboxd:filmYear>`
        +`<letterboxd:memberRating>4.5</letterboxd:memberRating>`
        +`</item></channel></rss>`);
    if(url.includes("openlibrary.org"))
      return Response.json({docs:[{title:"Atomic Habits",
        author_name:["James Clear"],cover_i:12539702,
        first_publish_year:2016,key:"/works/OL17930368W"}]});
    if(url.includes("duolingo.com"))
      return Response.json({users:[{username:"learner",streak:42,
        totalXp:5000,courses:[{title:"Japanese",xp:3800}]}]});
    return new Response("nope",{status:404});
  });
  const cf=await (await get("/api/codeforces?handle=tourist")).json();
  assert.equal(cf.codeforces.rating,3408);
  assert.equal((await get("/api/codeforces?handle=nobody123")).status,404);
  assert.equal((await get("/api/codeforces?handle=x")).status,400);
  const lc=await (await get("/api/leetcode?user=lee215")).json();
  assert.equal(lc.leetcode.solved.all,719);
  assert.equal((await get("/api/leetcode?user=bad%20name")).status,400);
  const lb=await (await get("/api/letterboxd?user=someone")).json();
  assert.equal(lb.film.title,"Dune: Part Two");
  assert.equal(lb.film.rating,4.5);
  const books=await (await get("/api/books?q=atomic+habits")).json();
  assert.equal(books.results[0].author,"James Clear");
  const duo=await (await get("/api/duolingo?user=learner")).json();
  assert.equal(duo.duolingo.streak,42);
  assert.equal(duo.duolingo.course,"Japanese");
});

test("StackOverflow/npm/Bluesky/DEV/YouTube lookup routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("9");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("api.stackexchange.com"))
      return Response.json({items:[{display_name:"Jon Skeet",reputation:1450000,
        badge_counts:{gold:895,silver:9327,bronze:9366},
        link:"https://stackoverflow.com/users/22656/jon-skeet"}]});
    if(url.includes("api.npmjs.org"))
      return url.includes("last-week/react")
        ? Response.json({downloads:293771700,package:"react",
            start:"2026-12-07",end:"2026-12-13"})
        : Response.json({error:"not found"},{status:404});
    if(url.includes("public.api.bsky.app"))
      return Response.json({feed:[{post:{
        uri:"at://did:plc:y/app.bsky.feed.post/3labc",
        author:{handle:"me.bsky.social",displayName:"Me"},
        record:{text:"hello"},likeCount:7}}]});
    if(url.includes("dev.to/api"))
      return Response.json([{title:"Hello DEV",url:"https://dev.to/me/hello",
        public_reactions_count:61,comments_count:18,user:{username:"me"}}]);
    if(url.includes("youtube.com/feeds"))
      return new Response(`<?xml version="1.0"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">`
        +`<title>My Channel</title><entry><yt:videoId>abcDEF123_-</yt:videoId>`
        +`<title>New Video</title></entry></feed>`);
    return new Response("nope",{status:404});
  });
  const so=await (await get("/api/stackoverflow?id=22656")).json();
  assert.equal(so.stackoverflow.reputation,1450000);
  const soUrl=await (await get("/api/stackoverflow?id="
    +encodeURIComponent("https://stackoverflow.com/users/22656/jon-skeet"))).json();
  assert.equal(soUrl.stackoverflow.badges.gold,895);
  assert.equal((await get("/api/stackoverflow?id=abc")).status,400);
  const npm=await (await get("/api/npm?package=react")).json();
  assert.equal(npm.npm.downloads,293771700);
  assert.equal((await get("/api/npm?package=Nope%20Pkg")).status,400);
  const bsky=await (await get("/api/bluesky?handle=me.bsky.social")).json();
  assert.equal(bsky.bluesky.text,"hello");
  assert.equal((await get("/api/bluesky?handle=bad")).status,400);
  const dev=await (await get("/api/devto?user=me")).json();
  assert.equal(dev.article.title,"Hello DEV");
  const yt=await (await get("/api/youtube?channel=UC"
    +"A".repeat(22))).json();
  assert.equal(yt.video.title,"New Video");
  assert.equal((await get("/api/youtube?channel=@somehandle")).status,400);
});

test("HackerNews/PyPI/crates/Docker/Wikipedia lookup routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("10");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("hacker-news.firebaseio.com"))
      return url.includes("/user/pg.json")
        ? Response.json({id:"pg",karma:157316,submitted:[1,2]})
        : Response.json(null);
    if(url.includes("pypistats.org"))
      return url.includes("/requests/")
        ? Response.json({package:"requests",
            data:{last_day:10,last_week:70,last_month:300}})
        : Response.json({error:"not found"},{status:404});
    if(url.includes("crates.io/api"))
      return url.includes("/serde")
        ? Response.json({crate:{name:"serde",downloads:1000,
            recent_downloads:400,max_version:"1.0.230"}})
        : Response.json({errors:[]},{status:404});
    if(url.includes("hub.docker.com"))
      return url.includes("/library/nginx/")
        ? Response.json({namespace:"library",name:"nginx",
            pull_count:123456,star_count:21448})
        : Response.json({detail:"not found"},{status:404});
    if(url.includes("en.wikipedia.org"))
      return url.includes("Jimbo")
        ? Response.json({query:{users:[{name:"Jimbo Wales",
            editcount:15168,registration:"2001-03-27T20:47:31Z"}]}})
        : Response.json({query:{users:[{name:"Nobody",missing:""}]}});
    return new Response("nope",{status:404});
  });
  const hn=await (await get("/api/hackernews?user=pg")).json();
  assert.equal(hn.hackernews.karma,157316);
  assert.equal((await get("/api/hackernews?user=ghostuser99")).status,404);
  assert.equal((await get("/api/hackernews?user=a")).status,400);
  const py=await (await get("/api/pypi?package=requests")).json();
  assert.equal(py.pypi.last_week,70);
  assert.equal((await get("/api/pypi?package=nope-pkg-xyz")).status,404);
  const cr=await (await get("/api/crates?crate=serde")).json();
  assert.equal(cr.crates.recent_downloads,400);
  assert.equal((await get("/api/crates?crate=bad%20name")).status,400);
  const dk=await (await get("/api/docker?image=nginx")).json();
  assert.equal(dk.docker.pulls,123456);
  assert.equal(dk.docker.url,"https://hub.docker.com/_/nginx");
  assert.equal((await get("/api/docker?image=a/b/c")).status,400);
  const wk=await (await get("/api/wikipedia?user=Jimbo_Wales")).json();
  assert.equal(wk.wikipedia.edits,15168);
  assert.equal((await get("/api/wikipedia?user=Nobody")).status,404);
});

test("Mastodon/HuggingFace/Firefox/WordPress/RubyGems lookup routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("10");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("mastodon.social/api/v1/accounts/lookup"))
      return url.includes("acct=you")
        ? Response.json({id:"42",acct:"you@mastodon.social",
            display_name:"You",url:"https://mastodon.social/@you"})
        : Response.json({error:"Record not found"},{status:404});
    if(url.includes("mastodon.social/api/v1/accounts/42/statuses"))
      return Response.json([{visibility:"public",
        content:"<p>Latest &amp; greatest</p>",favourites_count:3,
        reblogs_count:1,url:"https://mastodon.social/@you/9"}]);
    if(url.includes("huggingface.co/api/users/"))
      return url.includes("/google/")
        ? Response.json({error:"This user does not exist"},{status:404})
        : Response.json({error:"no"},{status:404});
    if(url.includes("huggingface.co/api/organizations/"))
      return url.includes("/google/")
        ? Response.json({fullname:"Google",numFollowers:78932,
            numModels:1140,numDatasets:78,numSpaces:26})
        : Response.json({error:"no"},{status:404});
    if(url.includes("addons.mozilla.org/api"))
      return url.includes("ublock-origin")
        ? Response.json({slug:"ublock-origin",
            name:{"en-US":"uBlock Origin"},
            average_daily_users:11807063,weekly_downloads:233099,
            ratings:{average:4.8}})
        : Response.json({detail:"Not found."},{status:404});
    if(url.includes("api.wordpress.org"))
      return url.includes("akismet")
        ? Response.json({slug:"akismet",name:"Akismet",
            active_installs:5000000,rating:94,version:"5.7.2"})
        : Response.json({error:"Plugin not found."});
    if(url.includes("rubygems.org/api"))
      return url.includes("/rails.json")
        ? Response.json({name:"rails",downloads:832091590,
            version_downloads:9124642,version:"8.1.4.1"})
        : new Response("not found",{status:404});
    return new Response("nope",{status:404});
  });
  const ma=await (await get("/api/mastodon?handle="
    +encodeURIComponent("@you@mastodon.social"))).json();
  assert.equal(ma.mastodon.text,"Latest & greatest");
  assert.equal((await get("/api/mastodon?handle="
    +encodeURIComponent("@you@localhost"))).status,400);
  assert.equal((await get("/api/mastodon?handle=you")).status,400);
  const hf=await (await get("/api/huggingface?name=google")).json();
  assert.equal(hf.huggingface.followers,78932);
  assert.equal((await get("/api/huggingface?name=nope-user-xyz")).status,404);
  const ff=await (await get("/api/firefox?addon="
    +encodeURIComponent("https://addons.mozilla.org/en-US/firefox/addon/ublock-origin/"))).json();
  assert.equal(ff.firefox.daily_users,11807063);
  assert.equal((await get("/api/firefox?addon=nope-addon-xyz")).status,404);
  const wp=await (await get("/api/wordpress?plugin=akismet")).json();
  assert.equal(wp.wordpress.active_installs,5000000);
  assert.equal((await get("/api/wordpress?plugin=nope-plugin-xyz")).status,404);
  const rg=await (await get("/api/rubygems?gem=rails")).json();
  assert.equal(rg.rubygems.downloads,832091590);
  assert.equal((await get("/api/rubygems?gem=nope-gem-xyz")).status,404);
});

test("GitLab/Packagist/NuGet/Homebrew/Codeberg lookup routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("10");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("gitlab.com/api/v4/projects/"))
      return url.includes("gitlab-org%2Fgitlab")
        ? Response.json({name:"GitLab",
            path_with_namespace:"gitlab-org/gitlab",star_count:7200,
            forks_count:3100,
            web_url:"https://gitlab.com/gitlab-org/gitlab"})
        : Response.json({message:"404 Project Not Found"},
            {status:404});
    if(url.includes("packagist.org/packages/"))
      return url.includes("/laravel/framework.json")
        ? Response.json({package:{name:"laravel/framework",
            downloads:{total:400000000,monthly:9000000,
              daily:300000},github_stars:32000}})
        : Response.json({status:"error"},{status:404});
    if(url.includes("azuresearch-usnc.nuget.org/query"))
      return url.includes("packageid:Newtonsoft.Json")
        ? Response.json({data:[{id:"Newtonsoft.Json",
            totalDownloads:5000000000,version:"13.0.3"}]})
        : url.includes("packageid:NearMatch")
          ? Response.json({data:[{id:"NearMatch.Extra",
              totalDownloads:10,version:"1.0.0"}]})
          : Response.json({data:[]});
    if(url.includes("formulae.brew.sh/api/formula/"))
      return url.includes("/wget.json")
        ? Response.json({name:"wget",
            desc:"Internet file retriever",
            analytics:{install:{"30d":{wget:123456,
              "wget --HEAD":789}}}})
        : new Response("not found",{status:404});
    if(url.includes("codeberg.org/api/v1/users/"))
      return url.includes("/forgejo")
        ? Response.json({login:"forgejo",full_name:"Forgejo",
            followers_count:1200,following_count:3,
            html_url:"https://codeberg.org/forgejo"})
        : Response.json({message:"user does not exist"},
            {status:404});
    return new Response("nope",{status:404});
  });
  const gl=await (await get("/api/gitlab?project="
    +encodeURIComponent("https://gitlab.com/gitlab-org/gitlab"))).json();
  assert.equal(gl.gitlab.stars,7200);
  assert.equal((await get("/api/gitlab?project=gitlab")).status,400);
  assert.equal((await get("/api/gitlab?project=nope/nope")).status,404);
  const pk=await (await get("/api/packagist?package="
    +encodeURIComponent("laravel/framework"))).json();
  assert.equal(pk.packagist.downloads,400000000);
  assert.equal((await get("/api/packagist?package=framework")).status,400);
  assert.equal((await get("/api/packagist?package=nope/nope")).status,404);
  const nu=await (await get("/api/nuget?package="
    +encodeURIComponent("https://www.nuget.org/packages/Newtonsoft.Json"))).json();
  assert.equal(nu.nuget.downloads,5000000000);
  assert.equal((await get("/api/nuget?package=NearMatch")).status,404);
  assert.equal((await get("/api/nuget?package=nope-pkg-xyz")).status,404);
  const hb=await (await get("/api/homebrew?formula=wget")).json();
  assert.equal(hb.homebrew.installs30d,123456);
  assert.equal((await get("/api/homebrew?formula=nope-formula-xyz")).status,404);
  const cb=await (await get("/api/codeberg?user=forgejo")).json();
  assert.equal(cb.codeberg.followers,1200);
  assert.equal((await get("/api/codeberg?user=nope-user-xyz")).status,404);
});

test("Discord invite/Open VSX/Flathub/JetBrains/AtCoder lookup routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("11");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("discord.com/api/v10/invites/"))
      return url.includes("/discord-developers?")
        ? Response.json({code:"discord-developers",
            approximate_member_count:314501,
            approximate_presence_count:68739,
            guild:{name:"Discord Developers"}})
        : Response.json({message:"Unknown Invite"},{status:404});
    if(url.includes("open-vsx.org/api/"))
      return url.includes("/eamodio/gitlens")
        ? Response.json({namespace:"eamodio",name:"gitlens",
            displayName:"GitLens",version:"2026.12.1",
            downloadCount:20165185,averageRating:2.9})
        : Response.json({error:"not found"},{status:404});
    if(url.includes("flathub.org/api/v2/stats/"))
      return url.includes("org.mozilla.firefox")
        ? Response.json({installs_total:12820561,
            installs_per_day:{"2026-12-14":7500}})
        : Response.json({detail:"not found"},{status:404});
    if(url.includes("flathub.org/api/v2/appstream/"))
      return Response.json({name:"Firefox"});
    if(url.includes("plugins.jetbrains.com/api/plugins/"))
      return url.endsWith("/164")
        ? Response.json({id:164,name:"IdeaVim",downloads:22761670,
            link:"/plugin/164-ideavim"})
        : Response.json({statusCode:404},{status:404});
    if(url.includes("atcoder.jp/users/"))
      return url.includes("/tourist/")
        ? Response.json([{IsRated:true,NewRating:2720},
            {IsRated:true,NewRating:2851}])
        : Response.json([]);
    return new Response("nope",{status:404});
  });
  const dc=await (await get("/api/discord-invite?invite="
    +encodeURIComponent("https://discord.gg/discord-developers"))).json();
  assert.equal(dc.discord.members,314501);
  assert.equal((await get("/api/discord-invite?invite=nope-invite-xyz")).status,404);
  assert.equal((await get("/api/discord-invite?invite=!!")).status,400);
  const ov=await (await get("/api/openvsx?extension="
    +encodeURIComponent("https://open-vsx.org/extension/eamodio/gitlens"))).json();
  assert.equal(ov.openvsx.downloads,20165185);
  assert.equal((await get("/api/openvsx?extension=gitlens")).status,400);
  assert.equal((await get("/api/openvsx?extension=nope/nope")).status,404);
  const fh=await (await get("/api/flathub?app=org.mozilla.firefox")).json();
  assert.equal(fh.flathub.installs,12820561);
  assert.equal(fh.flathub.name,"Firefox");
  assert.equal((await get("/api/flathub?app=firefox")).status,400);
  assert.equal((await get("/api/flathub?app=org.nope.Nope")).status,404);
  const jb=await (await get("/api/jetbrains?plugin="
    +encodeURIComponent("https://plugins.jetbrains.com/plugin/164-ideavim"))).json();
  assert.equal(jb.jetbrains.downloads,22761670);
  assert.equal((await get("/api/jetbrains?plugin=ideavim")).status,400);
  assert.equal((await get("/api/jetbrains?plugin=999999999")).status,404);
  const ac=await (await get("/api/atcoder?user=tourist")).json();
  assert.equal(ac.atcoder.rating,2851);
  assert.equal((await get("/api/atcoder?user=nobody-xyz")).status,400);
  assert.equal((await get("/api/atcoder?user=nobody_xyz")).status,404);
});

test("Modrinth/Minecraft/AUR/Kick/Mixcloud lookup routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("12");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("api.modrinth.com/v2/project/"))
      return url.endsWith("/sodium")
        ? Response.json({title:"Sodium",slug:"sodium",project_type:"mod",
            downloads:264817475,followers:43704})
        : Response.json({error:"not found"},{status:404});
    if(url.includes("api.mcsrvstat.us/3/"))
      return url.includes("mc.hypixel.net")
        ? Response.json({online:true,players:{online:21602,max:200000},
            version:"1.21",motd:{clean:["Hypixel"]}})
        : Response.json({online:false});
    if(url.includes("aur.archlinux.org/rpc/v5/info/"))
      return url.endsWith("/yay")
        ? Response.json({resultcount:1,results:[{Name:"yay",
            NumVotes:2652,Popularity:9.56,Version:"12.5.0-1"}]})
        : Response.json({resultcount:0,results:[]});
    if(url.includes("kick.com/api/v2/channels/"))
      return url.endsWith("/xqc")
        ? Response.json({slug:"xqc",followers_count:"1995920",
            user:{username:"xQc"},livestream:null})
        : Response.json({message:"not found"},{status:404});
    if(url.includes("api.mixcloud.com/"))
      return url.includes("/spartacus/")
        ? Response.json({name:"Spartacus",username:"spartacus",
            follower_count:774,cloudcast_count:5})
        : Response.json({error:"not found"},{status:404});
    return new Response("nope",{status:404});
  });
  const mr=await (await get("/api/modrinth?project="
    +encodeURIComponent("https://modrinth.com/mod/sodium"))).json();
  assert.equal(mr.modrinth.downloads,264817475);
  assert.equal((await get("/api/modrinth?project=nope-xyz")).status,404);
  assert.equal((await get("/api/modrinth?project=!!")).status,400);
  const mc=await (await get("/api/minecraft?server=mc.hypixel.net")).json();
  assert.equal(mc.minecraft.players,21602);
  const off=await (await get("/api/minecraft?server=play.example.com")).json();
  assert.equal(off.minecraft.online,false);
  assert.equal((await get("/api/minecraft?server=!!bad")).status,400);
  const aur=await (await get("/api/aur?package="
    +encodeURIComponent("https://aur.archlinux.org/packages/yay"))).json();
  assert.equal(aur.aur.votes,2652);
  assert.equal((await get("/api/aur?package=nope-xyz")).status,404);
  const kick=await (await get("/api/kick?channel="
    +encodeURIComponent("https://kick.com/xqc"))).json();
  assert.equal(kick.kick.followers,1995920);
  assert.equal((await get("/api/kick?channel=nope-xyz")).status,404);
  assert.equal((await get("/api/kick?channel=!!")).status,400);
  const mx=await (await get("/api/mixcloud?user="
    +encodeURIComponent("https://www.mixcloud.com/spartacus/"))).json();
  assert.equal(mx.mixcloud.followers,774);
  assert.equal((await get("/api/mixcloud?user=nope-xyz")).status,404);
});

test("Dailymotion/Hex/pub.dev/Terraform/Hangar lookup routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("13");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("api.dailymotion.com/user/"))
      return url.includes("/dailymotion?")
        ? Response.json({username:"dailymotion",screenname:"Dailymotion",
            followers_total:12356,videos_total:145,views_total:22004799})
        : Response.json({error:{code:404}},{status:404});
    if(url.includes("hex.pm/api/packages/"))
      return url.endsWith("/phoenix")
        ? Response.json({name:"phoenix",
            downloads:{all:163178021,week:740179},
            releases:[{version:"1.8.19"}]})
        : Response.json({message:"not found"},{status:404});
    if(url.includes("pub.dev/api/packages/"))
      return url.includes("/http/score")
        ? Response.json({likeCount:8484,downloadCount30Days:16694299,
            grantedPoints:160,maxPoints:160})
        : Response.json({error:"not found"},{status:404});
    if(url.includes("registry.terraform.io/v1/modules/"))
      return url.endsWith("/terraform-aws-modules/vpc/aws")
        ? Response.json({namespace:"terraform-aws-modules",name:"vpc",
            provider:"aws",downloads:242906215,version:"6.9.0"})
        : Response.json({errors:["not found"]},{status:404});
    if(url.includes("hangar.papermc.io/api/v1/projects/"))
      return url.includes("ViaVersion")
        ? Response.json({name:"ViaVersion",
            namespace:{owner:"ViaVersion",slug:"ViaVersion"},
            stats:{downloads:545069,stars:479,views:1256863}})
        : Response.json({message:"not found"},{status:404});
    return new Response("nope",{status:404});
  });
  const dm=await (await get("/api/dailymotion?user="
    +encodeURIComponent("https://www.dailymotion.com/dailymotion"))).json();
  assert.equal(dm.dailymotion.followers,12356);
  assert.equal((await get("/api/dailymotion?user=nope-xyz")).status,404);
  assert.equal((await get("/api/dailymotion?user=!!")).status,400);
  const hex=await (await get("/api/hex?package="
    +encodeURIComponent("https://hex.pm/packages/phoenix"))).json();
  assert.equal(hex.hex.downloads,163178021);
  assert.equal((await get("/api/hex?package=nope_xyz")).status,404);
  const pub=await (await get("/api/pubdev?package=http")).json();
  assert.equal(pub.pubdev.likes,8484);
  assert.equal((await get("/api/pubdev?package=nope_xyz")).status,404);
  assert.equal((await get("/api/pubdev?package=!!")).status,400);
  const tf=await (await get("/api/terraform?module="
    +encodeURIComponent("https://registry.terraform.io/modules/terraform-aws-modules/vpc/aws"))).json();
  assert.equal(tf.terraform.downloads,242906215);
  assert.equal((await get("/api/terraform?module=onlyone")).status,400);
  assert.equal((await get("/api/terraform?module=nope/nope/nope")).status,404);
  const hg=await (await get("/api/hangar?project="
    +encodeURIComponent("https://hangar.papermc.io/ViaVersion/ViaVersion"))).json();
  assert.equal(hg.hangar.downloads,545069);
  assert.equal((await get("/api/hangar?project=nope-xyz")).status,404);
});

test("Spigot/Audius/iNaturalist/OpenCollective/Puppet routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("14");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("api.spiget.org/v2/resources/"))
      return url.endsWith("/2124")
        ? Response.json({name:"SkinsRestorer",downloads:18874454,
            likes:37,rating:{count:1031,average:4.3}})
        : Response.json({error:"not found"},{status:404});
    if(url.includes("api.audius.co/v1/users/handle/"))
      return url.endsWith("/skrillex")
        ? Response.json({data:{handle:"Skrillex",name:"Skrillex",
            follower_count:393019,track_count:1,is_verified:true}})
        : Response.json({error:"not found"},{status:404});
    if(url.includes("api.inaturalist.org/v1/users/"))
      return url.endsWith("/kueda")
        ? Response.json({results:[{login:"kueda",name:"Ken-ichi Ueda",
            observations_count:56436,species_count:11721,
            identifications_count:122248}]})
        : Response.json({results:[]});
    if(url.includes("opencollective.com/"))
      return url.endsWith("/webpack.json")
        ? Response.json({slug:"webpack",currency:"USD",
            balance:8954097,backersCount:3188})
        : Response.json({error:"not found"},{status:404});
    if(url.includes("forgeapi.puppet.com/v3/modules/"))
      return url.endsWith("/puppetlabs-stdlib")
        ? Response.json({slug:"puppetlabs-stdlib",name:"stdlib",
            downloads:120718277,followers_count:19,
            current_release:{version:"9.7.0"}})
        : Response.json({error:"not found"},{status:404});
    return new Response("nope",{status:404});
  });
  const sp=await (await get("/api/spigot?resource="
    +encodeURIComponent("https://www.spigotmc.org/resources/skinsrestorer.2124/"))).json();
  assert.equal(sp.spigot.downloads,18874454);
  assert.equal((await get("/api/spigot?resource=999999999")).status,404);
  assert.equal((await get("/api/spigot?resource=abc")).status,400);
  const au=await (await get("/api/audius?user="
    +encodeURIComponent("https://audius.co/skrillex"))).json();
  assert.equal(au.audius.followers,393019);
  assert.equal((await get("/api/audius?user=nope-xyz")).status,404);
  assert.equal((await get("/api/audius?user=!!")).status,400);
  const ina=await (await get("/api/inaturalist?user="
    +encodeURIComponent("https://www.inaturalist.org/people/kueda"))).json();
  assert.equal(ina.inaturalist.observations,56436);
  assert.equal((await get("/api/inaturalist?user=nope-xyz")).status,404);
  const oc=await (await get("/api/opencollective?collective="
    +encodeURIComponent("https://opencollective.com/webpack"))).json();
  assert.equal(oc.opencollective.backers,3188);
  assert.equal((await get("/api/opencollective?collective=nope-xyz")).status,404);
  const pp=await (await get("/api/puppet?module="
    +encodeURIComponent("https://forge.puppet.com/modules/puppetlabs/stdlib"))).json();
  assert.equal(pp.puppet.downloads,120718277);
  assert.equal((await get("/api/puppet?module=nope-nope")).status,404);
  assert.equal((await get("/api/puppet?module=onlyone")).status,400);
});

test("GitHub/Tetrio/JSR/WpTheme/OGS routes",async t=>{
  const {login,env}=fixture(t);
  const api=await login("15");
  const get=(path)=>worker.fetch(new Request("https://rpc.test"+path,
    {headers:{Cookie:api.cookie}}),env);
  t.mock.method(globalThis,"fetch",async(url)=>{
    url=String(url);
    if(url.includes("api.github.com/users/"))
      return url.endsWith("/er-sunny-me")
        ? Response.json({login:"er-sunny-me",followers:4,following:1,
            public_repos:15})
        : Response.json({message:"Not Found"},{status:404});
    if(url.includes("ch.tetr.io/api/users/"))
      return url.endsWith("/osk")
        ? Response.json({success:true,data:{_id:"abc",username:"osk",
            xp:1525202.49,gamesplayed:1936,gameswon:240,
            avatar_revision:123}})
        : Response.json({success:false},{status:404});
    if(url.includes("api.jsr.io/scopes/"))
      return url.endsWith("/std/packages/path")
        ? Response.json({scope:"std",name:"path",score:92,
            dependentCount:1234,versionCount:50,
            latestVersion:"1.0.0"})
        : Response.json({code:"packageNotFound"},{status:404});
    if(url.includes("api.wordpress.org/themes/"))
      return url.includes("slug%5D=astra")
        ? Response.json({slug:"astra",name:"Astra",
            active_installs:1000000,downloaded:28240343,rating:98})
        : Response.json(false);
    if(url.includes("online-go.com/api/v1/players"))
      return url.includes("username=anoek")
        ? Response.json({results:[{id:1,username:"anoek",
            ratings:{overall:{rating:1191.35,deviation:62.88}}}]})
        : Response.json({results:[]});
    return new Response("nope",{status:404});
  });
  const gh=await (await get("/api/github-user?user="
    +encodeURIComponent("https://github.com/er-sunny-me"))).json();
  assert.equal(gh.github.followers,4);
  assert.equal((await get("/api/github-user?user=nope-xyz")).status,404);
  assert.equal((await get("/api/github-user?user=!!")).status,400);
  const tt=await (await get("/api/tetrio?user="
    +encodeURIComponent("https://ch.tetr.io/u/osk"))).json();
  assert.equal(tt.tetrio.xp,1525202);
  assert.equal((await get("/api/tetrio?user=nope-xyz")).status,404);
  const js=await (await get("/api/jsr?package="
    +encodeURIComponent("https://jsr.io/@std/path"))).json();
  assert.equal(js.jsr.dependents,1234);
  assert.equal((await get("/api/jsr?package="
    +encodeURIComponent("@std/nope-xyz"))).status,404);
  assert.equal((await get("/api/jsr?package=path")).status,400);
  const wp=await (await get("/api/wp-theme?theme="
    +encodeURIComponent("https://wordpress.org/themes/astra/"))).json();
  assert.equal(wp.theme.activeInstalls,1000000);
  assert.equal((await get("/api/wp-theme?theme=nope-xyz")).status,404);
  const og=await (await get("/api/ogs?user=anoek")).json();
  assert.equal(og.ogs.rating,1191);
  assert.equal((await get("/api/ogs?user=nope-xyz")).status,404);
});

test("New status while live restarts the elapsed timer at 00:00",async t=>{
  const {login,posts}=fixture(t);
  let now=Date.UTC(2026,11,16,4,0);
  t.mock.method(Date,"now",()=>now);
  const api=await login("91");
  const start=await (await api("start",{name:"Old Game"})).json();
  now+=15*3600_000+3*60_000; // 15h03 later, like X's ANANTA screenshot
  const saved=await (await api("config",{name:"ANANTA",details:"Action, Adventure, RPG"})).json();
  assert.equal(saved.applied,true);
  assert.equal(saved.started_at,now);
  assert.equal(posts.at(-1).activities[0].timestamps.start,String(now));
  const me=await (await api("me")).json();
  assert.equal(me.started_at,now);
  // Saving the SAME status again must not restart the clock.
  now+=60000;
  const again=await (await api("config",{name:"ANANTA",details:"Action, Adventure, RPG"})).json();
  assert.equal(again.started_at,now-60000);
});

test("Discord 500 on apply is retried once and never surfaces bare",async t=>{
  const {login,state,posts}=fixture(t);
  const api=await login("92");
  await api("start",{name:"Studio"});
  state.postStatuses=[500];
  const saved=await (await api("config",{name:"ANANTA"})).json();
  assert.equal(saved.applied,true);
  assert.equal(saved.last_error,null);
  assert.equal(posts.at(-1).activities[0].name,"ANANTA");
  // Delete 500 also retries.
  state.deleteStatus=500;
  const stopped=await api("stop");
  assert.equal(stopped.status,502); // second 500 still fails, clearly
  state.deleteStatus=204;
  assert.equal((await api("stop")).status,200);
});

test("heartbeat does not burn a KV write on session-token rotation alone",async t=>{
  const {login,state,writes,tick}=fixture(t);
  const api=await login("93");
  await api("start",{name:"Studio"});
  state.rotateToken=true; // Discord hands a fresh token every post
  writes.length=0;
  await tick();
  await tick();
  assert.equal(writes.filter(k=>k.startsWith("user:")).length,0);
});
