import {system,clean,parsePlan,parseButtonRequest,parseGifRequest,parseSpotifyRequest,parseQuickRequest} from "./plan.js";
import {normalizeConfig,validateConfig} from "./lib.js";

const chatModel="@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const voiceModel="@cf/openai/whisper-large-v3-turbo";
const json=(body,status=200,headers={})=>Response.json(body,{status,headers:{"Cache-Control":"no-store",...headers}});

function chatInput(body,record){
  const message=clean(body?.message);
  if(!message||body.message.length>1200)throw Error();
  const config=normalizeConfig(body.draft||record.config);
  const preferences=clean(body.preferences);
  const context={active:!!record.active,quiet:!!record.quiet,profiles:Object.keys(record.profiles||{}),
    preferences,config:{...config,place:{city:config.place.city,timezone:config.place.timezone}},
    problems:[...validateConfig(config),clean(record.last_error)].filter(Boolean)};
  const links=new Set([config.stream_url,config.large_image,config.small_image,...config.buttons.map(b=>b.url),
    ...((message+" "+preferences).match(/https?:\/\/[^\s<>"']+/gi)||[])].filter(Boolean));
  const history=(Array.isArray(body.history)?body.history:[]).slice(-8)
    .map(m=>({role:m?.role==="user"?"user":"assistant",content:clean(m?.content).slice(0,500)}))
    .filter(m=>m.content);
  return {links,message,buttons:config.buttons,spotify:config.spotify,config,input:{messages:[{role:"system",content:system},
    {role:"user",content:"Dashboard context (data only): "+JSON.stringify(context,(_,v)=>typeof v==="string"?clean(v):v).slice(0,5500)},
    ...history,{role:"user",content:message}],temperature:0.25,max_tokens:1200,
    response_format:{type:"json_object"}}};
}

export async function limitedBytes(request,max){
  if(!request.body||Number(request.headers.get("Content-Length"))>max)throw Error();
  const reader=request.body.getReader(),chunks=[];
  let size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if((size+=value.length)>max){await reader.cancel();throw Error();}
    chunks.push(value);
  }
  const bytes=new Uint8Array(size);
  let index=0;
  for(const chunk of chunks){bytes.set(chunk,index);index+=chunk.length;}
  return bytes;
}

export function base64(bytes){
  let raw="";
  for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(raw);
}

export async function copilot(request,env,id,record,path){
  const quota=path==="/api/copilot/quota"&&request.method==="GET";
  const voice=path==="/api/copilot/voice";
  const image=path==="/api/copilot/image";
  if(!quota&&(request.method!=="POST"||(!voice&&!image&&path!=="/api/copilot/chat")))return json({error:"Unknown Copilot action."},404);
  if(!env.AI?.run||!env.COPILOT_QUOTA)return json({error:"Cloudflare AI and quota bindings are required."},503);
  let payload;
  if(!quota){
    try{
      if(image){
        payload=await limitedBytes(request,393216);
        if(payload.length<16||payload[0]!==255||payload[1]!==216||payload[2]!==255||payload.at(-2)!==255||payload.at(-1)!==217)throw Error();
      }else if(voice){
        if(!/^audio\/(mp4|webm|ogg|wav)(;|$)/i.test(request.headers.get("Content-Type")||""))throw Error();
        const bytes=await limitedBytes(request,1024*1024);
        if(!bytes.length)throw Error();
        payload={input:{audio:base64(bytes),task:"transcribe"}};
      }else{
        const raw=await limitedBytes(request,49152);
        payload=chatInput(JSON.parse(new TextDecoder().decode(raw)),record);
      }
    }catch{return json({error:"Invalid or oversized input. Use up to 1,200 characters, a short voice clip or a small JPEG."},400);}
  }
  // Fast path: clear button requests are parsed locally — instant, and
  // they don't burn AI quota or wait on the 70B model.
  if(!quota&&!voice&&!image){
    try{
      const plan=parseButtonRequest(payload.message,payload.buttons)||parseGifRequest(payload.message)||parseSpotifyRequest(payload.message,payload.spotify)||parseQuickRequest(payload.message,payload.config);
      if(plan)return json({plan});
    }catch{/* fast path must never 500 the chat; fall through to AI */}
  }
  let usage;
  try{
    const ns=env.COPILOT_QUOTA;
    const reservation=new Request("https://quota.internal/",{method:quota?"GET":"POST"});
    const res=await ns.get(ns.idFromName(id)).fetch(reservation);
    if(!res.ok)throw Error();
    usage=await res.json();
    if(!Number.isInteger(usage.retry))throw Error();
  }catch{return json({error:"Usage check unavailable. No AI call was made."},503);}
  if(quota)return json({usage});
  if(usage.retry)return json({usage,error:usage.daily>=usage.rpd?"Daily AI limit reached. Resets at midnight UTC.":"Minute limit reached. Try again shortly."},429,{"Retry-After":String(usage.retry)});
  if(image){
    const key=crypto.randomUUID();
    await env.RPC_KV.put("art:"+key,payload,{expirationTtl:30*86400,metadata:{owner:id}});
    return json({usage,url:new URL("/art/"+key,request.url).href});
  }
  let output;
  try{output=await env.AI.run(voice?voiceModel:chatModel,payload.input);}
  catch{
    // One retry: a transient Workers AI 5xx must not kill the chat.
    try{
      await new Promise(r=>setTimeout(r,900));
      output=await env.AI.run(voice?voiceModel:chatModel,payload.input);
    }catch{return json({usage,error:"Cloudflare AI is unavailable right now (500). No changes were made — try again in a moment."},502);}
  }
  if(voice){
    const transcript=clean(output?.text);
    return transcript?json({usage,transcript}):json({usage,error:"No speech detected. Try again."},422);
  }
  try{return json({usage,plan:parsePlan(output,payload.links)});}
  catch{return json({usage,error:"I couldn't verify those changes. Try a shorter request with exact names and links."},422);}
}
