const limit=(value,fallback)=>Number.isInteger(+value)&&+value>0&&+value<=10000?+value:fallback;

// One transactional counter per Discord identity, shared across tabs and edges.
export class CopilotQuota {
  constructor(state,env){this.storage=state.storage;this.env=env;}
  async fetch(request){
    const rpm=limit(this.env.AI_RPM,6),rpd=limit(this.env.AI_RPD,60);
    const result=await this.storage.transaction(async txn=>{
      const now=Date.now(), day=Math.floor(now/86400000);
      const old=await txn.get("usage")||{};
      const times=(old.times||[]).filter(t=>t>now-60000);
      let daily=old.day===day?old.daily:0;
      const reset=(day+1)*86400000;
      const wait=daily>=rpd?reset:times.length>=rpm?times[0]+60000:0;
      if(request.method==="POST"&&!wait){
        times.push(now);
        await txn.put("usage",{day,daily:++daily,times});
      }
      return {rpm,rpd,minute:times.length,daily,reset,minuteReset:times.length?times[0]+60000:null,
        retry:wait?Math.ceil((wait-now)/1000):0};
    });
    return Response.json(result);
  }
}
