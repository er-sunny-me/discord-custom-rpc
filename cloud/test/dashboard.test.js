import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { DASHBOARD_HTML } from "../src/dashboard.js";
import { normalizeConfig } from "../src/lib.js";

// Run the shipped form serializer without starting a server or making requests.
function roundTrip(input) {
  const config=normalizeConfig(input);
  const source=DASHBOARD_HTML.match(/<script>([\s\S]*)<\/script>/)[1].split("\nboot();")[0];
  const context={
    config, setInterval(){},window:{addEventListener(){}},
    document:{
      addEventListener(){},querySelectorAll(){return []},
      getElementById(id){return {value:({f_name:config.name,f_rot_on:"1",f_cs_emoji_id:config.custom_status.emoji_id})[id]||""}}
    }
  };
  return JSON.parse(vm.runInNewContext(source+"\nloadDraft(config);JSON.stringify(collect())",context));
}

test("Editing unrelated fields preserves imported rotation overrides and inherited text",()=>{
  const entries=[
    {name:"Work",large_image:"logo",buttons:[{label:"Docs",url:"https://example.org"}]},
    {details:"Focus",duration_seconds:120,type:"listening",timer:false}
  ];
  assert.deepEqual(roundTrip({rotator:{enabled:true,entries}}).rotator.entries,entries);
});

test("Editing the activity preserves an imported animated custom emoji",()=>{
  const custom_status={emoji_name:"dance",emoji_id:"12345",animated:true};
  assert.equal(roundTrip({custom_status}).custom_status.animated,true);
});
