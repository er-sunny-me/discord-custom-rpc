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

test("Copilot game change replaces name/artwork/lines even when plan drops game",async()=>{
  const source=DASHBOARD_HTML.match(/<script>([\s\S]*)<\/script>/)[1].split("\nboot();")[0];
  const base=normalizeConfig({name:"Grand Theft Auto VI",details:"Exploring Vice City",
    state:"Leonida",platform:"desktop",
    large_image:"https://example.com/gta6.png",large_text:"Grand Theft Auto VI",
    small_image:"https://example.com/rockstar.png",small_text:"Rockstar Games",
    buttons:[{label:"Grand Theft Auto VI",url:"https://www.rockstargames.com/VI"}],
    party_current:0,party_max:0});
  const makeContext=()=>({base,structuredClone,setInterval(){},window:{addEventListener(){}},
    document:{addEventListener(){},querySelectorAll(){return[]},
      getElementById(){return{value:""}}},
    fetch:async(url)=>{
      assert.match(String(url),/^\/api\/games\?q=Minecraft$/);
      return {ok:true,json:async()=>({games:[{id:"1",name:"Minecraft",
        icon:"https://cdn.discordapp.com/app-icons/1/mc.png",source:"discord"}]})};
    }});
  // Live bug: reply said "Minecraft on PS5 ready." but the plan carried
  // only the platform patch, so GTA VI stayed. Message fallback + full
  // game resolve must replace every old-game field.
  const resolved=JSON.parse(JSON.stringify(await vm.runInNewContext(
    source+"\naiResolve(base,{patch:{platform:'ps5'}},'Minecraft PS5 par laga do')",
    makeContext())));
  assert.equal(resolved.name,"Minecraft");
  assert.equal(resolved.platform,"ps5");
  assert.equal(resolved.large_image,"https://cdn.discordapp.com/app-icons/1/mc.png");
  assert.equal(resolved.details,"Playing Survival");
  assert.equal(resolved.state,"Overworld");
  assert.deepEqual(resolved.buttons,[{label:"Minecraft.net",url:"https://www.minecraft.net"}]);
  assert.equal(resolved.party_current,1);
  assert.equal(resolved.party_max,8);
  // Same when the model names the game only in patch.name.
  const byPatch=await vm.runInNewContext(
    source+"\naiResolve(base,{patch:{name:'Minecraft',platform:'ps5'}})",makeContext());
  assert.equal(byPatch.name,"Minecraft");
  assert.equal(byPatch.details,"Playing Survival");
  assert.equal(byPatch.buttons[0].label,"Minecraft.net");
});

test("Dashboard ships PWA hooks, shortcuts and recent games",()=>{
  assert.match(DASHBOARD_HTML,/rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(DASHBOARD_HTML,/name="theme-color"/);
  assert.match(DASHBOARD_HTML,/serviceWorker.*register\("\/sw\.js"\)/);
  assert.match(DASHBOARD_HTML,/Ctrl\+S save/);
  assert.match(DASHBOARD_HTML,/xyz_recent_games/);
  assert.match(DASHBOARD_HTML,/Recently used/);
  assert.match(DASHBOARD_HTML,/adminStats/);
});

test("Theme picker, favorites, quick presets and history ship in dashboard",()=>{
  assert.match(DASHBOARD_HTML,/xyz_accent/);
  assert.match(DASHBOARD_HTML,/data-accent="mint"/);
  assert.match(DASHBOARD_HTML,/aria-label="Dashboard accent color"/);
  assert.match(DASHBOARD_HTML,/xyz_favorite_games/);
  assert.match(DASHBOARD_HTML,/Favorites only/);
  assert.match(DASHBOARD_HTML,/New Year countdown/);
  assert.match(DASHBOARD_HTML,/Focus 25m/);
  assert.match(DASHBOARD_HTML,/Recent activity/);
  assert.match(DASHBOARD_HTML,/Only you can see this/);
});

test("Quick preset math is real and favorites/accent persist locally",()=>{
  const source=DASHBOARD_HTML.match(/<script>([\s\S]*)<\/script>/)[1].split("\nboot();")[0];
  const store=new Map();
  const context={setInterval(){},setTimeout(){return 0},clearTimeout(){},window:{addEventListener(){}},
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    document:{addEventListener(){},querySelectorAll(){return[]},
      querySelector(){return{textContent:"",className:""}},
      documentElement:{dataset:{}},
      getElementById(){return{value:""}}}};
  const out=JSON.parse(vm.runInNewContext(source+`
    applyAccent("rose");
    const accentAfter=localStorage.getItem("xyz_accent");
    applyAccent("not-a-color");
    const accentFallback=localStorage.getItem("xyz_accent");
    const dec14=daysToNewYear(new Date(2026,11,14,12,0,0).getTime());
    const dec31=daysToNewYear(new Date(2026,11,31,12,0,0).getTime());
    const jan1=daysToNewYear(new Date(2027,0,1,0,0,0).getTime());
    toggleFavorite({dataset:{name:"Minecraft",icon:"i.png",id:"1",source:"discord"},
      setAttribute(){},textContent:""});
    const favOn=isFavorite("minecraft");
    toggleFavorite({dataset:{name:"Minecraft",icon:"i.png",id:"1",source:"discord"},
      setAttribute(){},textContent:""});
    JSON.stringify({accentAfter,accentFallback,dec14,dec31,jan1,favOn,
      favOff:isFavorite("Minecraft"),focus:QUICK_PRESETS.focus(),afk:QUICK_PRESETS.afk()})`,context));
  assert.equal(out.accentAfter,"rose");
  assert.equal(out.accentFallback,"mint");
  assert.deepEqual(out.dec14,{days:18,year:2027});
  assert.deepEqual(out.dec31,{days:1,year:2027});
  assert.deepEqual(out.jan1,{days:365,year:2028});
  assert.equal(out.favOn,true);
  assert.equal(out.favOff,false);
  assert.equal(out.focus.countdown,25);
  assert.equal(out.afk.name,"AFK");
});

test("Birthday/exam countdown math is real (local days, invalid rejected)",()=>{
  const source=DASHBOARD_HTML.match(/<script>([\s\S]*)<\/script>/)[1].split("\nboot();")[0];
  const context={setInterval(){},setTimeout(){return 0},clearTimeout(){},window:{addEventListener(){}},location:{origin:"https://zero0.in"},
    localStorage:{getItem:()=>null,setItem(){}},
    document:{addEventListener(){},querySelectorAll(){return[]},
      querySelector(){return{textContent:"",className:""}},
      documentElement:{dataset:{}},
      getElementById(){return{value:""}}}};
  const out=JSON.parse(vm.runInNewContext(source+`
    const now=new Date(2026,11,14,23,50).getTime();
    JSON.stringify({today:daysUntilDate("2026-12-14",now),
      xmas:daysUntilDate("2026-12-25",now),
      bday:daysUntilDate("2027-04-04",now),
      past:daysUntilDate("2026-12-13",now),
      bad:daysUntilDate("2027-02-31",now),
      empty:daysUntilDate("",now)})`,context));
  assert.deepEqual(out,{today:0,xmas:11,bday:111,past:-1,bad:null,empty:null});
  assert.match(DASHBOARD_HTML,/Fill countdown/);
  assert.match(DASHBOARD_HTML,/nothing starts until you Save/);
});

test("slug, webhook, AniList, GitHub and badge ship in dashboard",()=>{
  for(const marker of [/Custom link name/,/Save link name/,/GitHub README badge/,/Webhook/,/Send test/,/Watching anime \(AniList\)/,/Coding on GitHub/,/saveShareSlug/,/searchAniList/,/useGitHubActivity/])
    assert.match(DASHBOARD_HTML,marker);
});

test("weather, Steam, emoji picker, avatar frame, city detect ship",()=>{
  for(const marker of [/Weather status/,/useWeatherStatus/,/Steam now playing/,
    /useSteamNowPlaying/,/Pick an emoji/,/pickEmoji/,/Avatar frame/,
    /applyAvatarFrame/,/Detect my city/,/detectCity/])
    assert.match(DASHBOARD_HTML,marker);
});

test("twitch, calendar, rss, chess, backup-url ship in dashboard",()=>{
  for(const marker of [/Twitch live/,/useTwitchLive/,/Calendar status/,
    /useCalendarStatus/,/RSS latest/,/useRssStatus/,/Chess rating/,
    /useChessStatus/,/Import from URL/,/importBackupUrl/])
    assert.match(DASHBOARD_HTML,marker);
});

test("codeforces, leetcode, letterboxd, books, duolingo ship in dashboard",()=>{
  for(const marker of [/Codeforces rating/,/useCodeforcesStatus/,
    /LeetCode solved/,/useLeetCodeStatus/,/Letterboxd latest film/,
    /useLetterboxdStatus/,/Reading a book/,/searchBooks/,/useBook/,
    /Duolingo streak/,/useDuolingoStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("stackoverflow, npm, bluesky, devto, youtube ship in dashboard",()=>{
  for(const marker of [/Stack Overflow reputation/,/useStackOverflowStatus/,
    /npm downloads/,/useNpmStatus/,/Bluesky latest post/,/useBlueskyStatus/,
    /DEV latest article/,/useDevToStatus/,/YouTube latest video/,
    /useYouTubeStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("hackernews, pypi, crates, docker, wikipedia ship in dashboard",()=>{
  for(const marker of [/Hacker News karma/,/useHackerNewsStatus/,
    /PyPI downloads/,/usePyPiStatus/,/crates\.io downloads/,
    /useCratesStatus/,/Docker Hub pulls/,/useDockerStatus/,
    /Wikipedia edits/,/useWikipediaStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("mastodon, huggingface, firefox, wordpress, rubygems ship in dashboard",()=>{
  for(const marker of [/Mastodon latest post/,/useMastodonStatus/,
    /Hugging Face creator/,/useHuggingFaceStatus/,
    /Firefox add-on users/,/useFirefoxStatus/,
    /WordPress plugin installs/,/useWordPressStatus/,
    /RubyGems downloads/,/useRubyGemsStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("gitlab, packagist, nuget, homebrew, codeberg ship in dashboard",()=>{
  for(const marker of [/GitLab project stars/,/useGitLabStatus/,
    /Packagist downloads/,/usePackagistStatus/,
    /NuGet downloads/,/useNuGetStatus/,
    /Homebrew installs/,/useHomebrewStatus/,
    /Codeberg followers/,/useCodebergStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("discord invite, openvsx, flathub, jetbrains, atcoder ship in dashboard",()=>{
  for(const marker of [/Discord server members/,/useDiscordInviteStatus/,
    /Open VSX downloads/,/useOpenVsxStatus/,
    /Flathub installs/,/useFlathubStatus/,
    /JetBrains plugin downloads/,/useJetBrainsStatus/,
    /AtCoder rating/,/useAtCoderStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("modrinth, minecraft, aur, kick, mixcloud ship in dashboard",()=>{
  for(const marker of [/Modrinth downloads/,/useModrinthStatus/,
    /Minecraft server players/,/useMinecraftStatus/,
    /AUR package votes/,/useAurStatus/,
    /Kick channel/,/useKickStatus/,
    /Mixcloud followers/,/useMixcloudStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("dailymotion, hex, pubdev, terraform, hangar ship in dashboard",()=>{
  for(const marker of [/Dailymotion channel/,/useDailymotionStatus/,
    /Hex\.pm downloads/,/useHexStatus/,
    /pub\.dev package/,/usePubDevStatus/,
    /Terraform module downloads/,/useTerraformStatus/,
    /Hangar plugin downloads/,/useHangarStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("spigot, audius, inaturalist, opencollective, puppet ship",()=>{
  for(const marker of [/SpigotMC plugin downloads/,/useSpigotStatus/,
    /Audius followers/,/useAudiusStatus/,
    /iNaturalist observations/,/useINaturalistStatus/,
    /Open Collective backers/,/useOpenCollectiveStatus/,
    /Puppet Forge downloads/,/usePuppetStatus/])
    assert.match(DASHBOARD_HTML,marker);
});

test("github, tetrio, jsr, wp-theme, ogs ship",()=>{
  for(const marker of [/GitHub followers/,/useGitHubUserStatus/,
    /TETR\.IO XP/,/useTetrioStatus/,
    /JSR package score/,/useJsrStatus/,
    /WordPress theme installs/,/useWpThemeStatus/,
    /OGS Go rating/,/useOgsStatus/])
    assert.match(DASHBOARD_HTML,marker);
});
