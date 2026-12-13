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
  const state = { deleteStatus:204 };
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
    posts.push(body);
    return Response.json({activities:body.activities,token:body.token || "session-"+posts.length});
  });
  async function login(id) {
    const result = await worker.fetch(new Request("https://rpc.test/auth/callback?code="+id+"&state=abc",
      {headers:{Cookie:"rpc_state=abc"}}),env);
    const Cookie = result.headers.get("Set-Cookie").split(";")[0];
    return (path,body) => worker.fetch(new Request("https://rpc.test/api/"+path,{
      method:path==="me"?"GET":path==="config"?"PUT":"POST", headers:{Cookie},
      body:typeof body==="string"?body:JSON.stringify(body)
    }),env);
  }
  return { login, db, posts, deletes, writes, state, tick:()=>worker.scheduled({},env,{}) };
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
  assert.deepEqual(deletes,Array(4).fill("session-1"));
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
  assert.deepEqual(deletes,["session-1","session-1"]);
  assert.equal(posts.length,2);
});
