import {sky} from "./art.js";
export const theme=`
:root{color-scheme:dark;--bg:#100f20;--panel:#1a192c;--panel-2:#222138;--panel-3:#302e47;
 --text:#f7f6ff;--muted:#b6b4cb;--faint:#a29fb9;--line:#ffffff19;--line-strong:#ffffff36;
 --accent:#bba6ff;--accent-hover:#cfbfff;--accent-soft:#ab92ff22;--live-text:#63e4b1;
 --sky:url("${sky}")}
body{background:var(--bg);font:15px/1.5 "Segoe UI Variable","Segoe UI",system-ui,sans-serif}
a{color:var(--accent)}button,input,select{min-width:0;font-family:inherit}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
section,#homeProfile{scroll-margin-top:88px}
.topbar{backdrop-filter:none;background:#100f20}
.topbar-in,.base,.heroInner,.footer-in{max-width:1240px;margin:auto;padding-inline:5%;box-sizing:content-box}
.topbar-in{height:74px;padding-block:0;flex-wrap:nowrap;gap:24px}
.logo{font-size:21px;letter-spacing:-.8px;margin-right:auto;white-space:nowrap}
.logo svg{width:37px}
.siteNav,.heroActions,.cta,.try,.kicker,#mobileNav,.preview-label,.type-pill,.tab{display:flex;align-items:center;gap:9px}
.siteNav{gap:32px;margin-right:15px}
.siteNav a,.try{color:#e7e3fb;font-size:15px;font-weight:550}
.siteNav a:hover,.try:hover{color:white}
.cta,button.primary,button.live-btn{color:#160e30;background:var(--accent);border-radius:11px;cursor:pointer;font-weight:700}
.cta{padding:15px 24px;font-size:16px;justify-content:center}
.cta.small{font-size:14px;background:#ffffff0c;border:1px solid var(--line-strong);color:white;padding:8px 22px}
.cta:hover,button.primary:hover,button.live-btn:hover{background:var(--accent-hover);text-decoration:none;color:#17122b}
.hero{background:linear-gradient(90deg,#100f20ed,transparent 65%),var(--sky) center/100% 100%;position:relative}
.hero:after{content:"";position:absolute;inset:auto 0 0;height:10%;background:linear-gradient(transparent,var(--bg));pointer-events:none}
.heroInner{min-height:clamp(560px,66vh,720px);display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:36px;padding-block:36px 56px}
.kicker{font-size:14px;color:#dbceff;font-weight:600;gap:12px}
.kicker i{width:9px;height:9px;background:#77eac3;border-radius:100%;box-shadow:0 0 0 5px #77eac320}
h1,h2,h3,p{margin:0}
.pitch h1{font-size:clamp(64px,6.65vw,105px);letter-spacing:-.035em;line-height:1.03;margin:19px 0 24px;font-weight:700}
.pitch em{font-style:normal;color:#ceb8ff}
.pitch p{font-size:clamp(17px,1.35vw,21px);max-width:495px;color:#e0daf4;line-height:1.6;text-wrap:pretty}
.heroActions{margin-top:33px;gap:26px;flex-wrap:wrap}
#homeProfile{width:min(100%,370px);margin:auto;position:relative;z-index:1}
.popout{border-radius:20px;background:#19191f;border:1px solid #ffffff26;box-shadow:0 18px 50px #06051f42;overflow-wrap:anywhere}
.popout .banner{background:var(--sky) center bottom/100% 170%;height:108px}
.avatar{background:#44376e;border-color:#19191f}
.avatar svg{width:73%}
.presence{border-color:#19191f}
.popout .body{padding:0 18px 18px}
.popout .displayname{margin-top:4px;font-size:21px}
.act{background:#292930;border:none;border-radius:12px;padding:15px;margin-top:16px}
.act-top{font-size:13px}
#homeProfile .guestNote{color:var(--muted);margin:10px 0 20px}
#homeProfile .pill{float:right;margin-top:12px}
#homeProfile .banner.accountBanner{background-size:cover;background-position:center}
#homeProfile .act-img{flex:none}
#homeProfile .line{overflow-wrap:anywhere}
#homeProfile .act-main{align-items:center}
.base{padding-block:58px}
.base h2{font-size:clamp(30px,3vw,44px);letter-spacing:-.045em}
.featureGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:30px}
article{background:linear-gradient(135deg,#211e36,#171628);border:1px solid var(--line);padding:28px;border-radius:18px}
article svg{width:30px;height:30px;color:#bba6ff}
article:nth-child(2) svg{color:#87e7d0}article:last-child svg{color:#ffaacb}
article h3{font-size:20px;margin:20px 0 8px;letter-spacing:-.5px}
.base p{color:var(--muted);line-height:1.65}
#faq{display:grid;grid-template-columns:2fr 3fr;gap:25px}
#faq details{border-bottom:1px solid var(--line);padding:19px 0}
#faq summary{list-style:none;cursor:pointer;font-size:17px;font-weight:600}
#faq summary:after{content:"+";color:var(--accent);float:right}
#faq details[open] summary:after{content:"−"}
#faq p{margin-top:12px}
#mobileNav,.studio .siteNav,.studio footer,.studio #nav_dash{display:none}
.studio .topbar-in,.studio .wrap{max-width:1440px;padding-inline:3%;box-sizing:border-box}
.studio .topbar-in{gap:15px}
.studio .wrap{padding-block:34px 70px}
.studio .logo{margin-right:0}
#top_status{margin-right:auto}
.user-pill{background:transparent;border:0;margin-left:10px;padding:0}
.user-pill>span{max-width:110px;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.user-pill img,.user-pill .u-init{width:32px;height:32px}
.top-actions button{justify-content:center;padding:9px 17px;font-size:14px}
.grid{display:grid;grid-template-columns:200px minmax(0,1fr) minmax(300px,27%);align-items:start;gap:clamp(20px,2.6vw,42px)}
#sections,.preview-col{position:sticky;top:105px;min-width:0}
#sections{max-height:calc(100dvh - 110px);overflow:auto}
.group{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;color:var(--faint);margin:26px 14px 10px}
.group:first-child{margin-top:7px}
.tab{border:none;gap:13px;width:100%;font:inherit;font-weight:550;color:var(--muted);background:none;border-radius:10px;cursor:pointer;padding:12px 14px;margin-bottom:3px}
.tab:hover{background:var(--panel);color:white}
.tab.active{background:var(--accent-soft);color:#d0c0ff}
.tab svg{flex:none;width:19px;height:19px}
.panel{min-width:0}
.panel h1{font-size:32px;letter-spacing:-1.1px;line-height:1.22}
#subtitle{color:var(--muted);font-size:14px;margin:7px 0 24px}
.subcard,#custom_workspace{background:var(--panel);border-radius:16px;border:1px solid var(--line);padding:clamp(16px,1.8vw,28px);margin:0 0 18px}
.subcard-head{margin-bottom:19px;gap:5px}
.subcard-title{font-size:17px;letter-spacing:-.35px}
.subcard-hint,.lib-status{font-size:13px;line-height:1.65}
.toolbar{border:0;padding:0;margin:0 0 18px}
.seg{background:#08081680;padding:4px;border-radius:12px}
.seg button{font-size:14px;padding:9px 16px}
.seg button.active{background:#393054;color:#e0d5ff}
.field,.field-row{margin-top:19px;min-width:0}
.field-row{gap:16px;grid-template-columns:repeat(2,minmax(0,1fr))}
.field-row>.field,.field-row>div{margin:0;min-width:0}
.field-row:has(#f_quiet_on){grid-template-columns:repeat(3,minmax(0,1fr))}
.field-row:has(#countdown_wrap.hidden){grid-template-columns:1fr}
label{color:#dedbee;font-size:13.5px;margin-bottom:7px}
input,select{background-color:#121121;border:1px solid #39374e;padding-block:11px}
input::placeholder{color:#9390aa}
input[type=checkbox]{width:auto;accent-color:var(--accent)}
input[type=time]{min-width:0}
.clear-btn{right:7px}.input-wrap:has(.img-thumb) .clear-btn{right:53px}
.type-pills{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.type-pill{padding:12px 2px;flex-direction:column;font-size:12px;font-weight:550;gap:5px;background:#121121}
.type-pill svg{width:21px;height:21px}
.type-pill.active{background:var(--accent-soft);color:#d2c1ff}
.chip{border-radius:8px;padding:7px 10px;background:var(--panel-2);overflow-wrap:anywhere}
.chip:hover,.lib-card:hover{border-color:#9d89ef;background:#32294f}
.chip .live-val{color:#cdbaff}
#ph_live_chips{margin-top:15px}
details.tools{margin-top:20px;border-top:1px solid var(--line);padding-top:16px}
.tools summary{color:#ccbbff;cursor:pointer;font-weight:600;font-size:14px}
.lib-grid{max-height:410px;grid-template-columns:repeat(auto-fill,minmax(110px,1fr))}
.lib-card{background:#121121;gap:9px;padding:14px 5px}
.lib-card img{width:48px;height:48px}
#profile_chips{display:grid;gap:9px;margin-bottom:18px}
#profile_chips>.chips{border-radius:12px;padding:9px;background:var(--bg)}
#profile_chips button:first-child{flex:1}
#profile_chips button{font-size:15px;justify-content:center}
.err{margin:0 0 20px;overflow-wrap:anywhere}
.preview-col{max-height:calc(100dvh - 112px);overflow:auto;scrollbar-width:thin} .preview-head{margin:6px 0 18px}
.preview-label{text-transform:none;letter-spacing:0;font-size:15px;color:var(--text)}
.preview-label svg{color:var(--accent)}
.rt-bar{margin:17px 0 0;background:var(--panel);border-color:var(--line);padding:15px}
.rt-vals{display:grid;grid-template-columns:1fr 1fr;width:100%;gap:10px;overflow-wrap:anywhere}
.rt-vals b{display:block;font-size:14px}
#rt_sync{width:100%;border-top:1px solid var(--line);padding-top:9px}
.pv-summary{margin-bottom:20px}
#mobilePreview{display:none}
#chk_auto{appearance:none;width:32px;height:19px;padding:2px;border-radius:12px;background:var(--panel-3);cursor:pointer}
#chk_auto:checked{background:#8064dc}
#chk_auto:before{content:"";display:block;border-radius:100%;width:13px;height:13px;background:white;transition:transform .18s}
#chk_auto:checked:before{transform:translateX(13px)}
#sec_schedule .subcard-hint,#autostop_next,#quiet_next{margin:12px 0 0!important;display:block}
.subcard-hint:empty{display:none!important}
#sec_backup .chips{gap:16px}
#sec_backup .subcard-hint{width:100%}
@media(max-width:1140px){
 .grid{grid-template-columns:minmax(0,1fr) 310px}
 #mobileNav{display:flex}.studio .logo{margin-right:auto}
 #sections{display:none;position:fixed;top:75px;left:0;z-index:20;width:260px;background:#151426;padding:12px;box-shadow:12px 14px 30px #0006;max-height:calc(100dvh - 75px)}
 #sections.open{display:block}
 .rot-item{grid-template-columns:1fr 1fr!important}
 .user-pill>span:not(.u-init){display:none}
}
@media(max-width:900px){
 .siteNav{gap:14px;margin:0}
 .heroInner{grid-template-columns:1fr;text-align:center;gap:48px;padding-block:54px 82px}
 .hero{background:linear-gradient(#100f20a6,transparent),var(--sky) 94% bottom/1250px 630px no-repeat}
 .pitch p{margin:auto}
 .heroActions,.kicker{justify-content:center}
 .grid{grid-template-columns:minmax(0,1fr)}
 .preview-col{position:static;max-height:none;max-width:440px;width:100%;margin:auto}
 #mobilePreview{display:flex;float:right;align-items:center;gap:6px}
 .featureGrid,#faq{grid-template-columns:1fr}
 .studio .logo{font-size:0;gap:0} .studio #top_status{margin-right:0}
 .studio .topbar-in{gap:8px}
 .user-pill img,.user-pill .u-init{display:none}
 .user-pill a{padding:0;border:0;margin:0}
 .top-actions button{padding:9px}
 .studio .wrap{padding-inline:5%}
}
@media(max-width:650px){
 .siteNav a:last-child,.siteNav a:first-child{display:none}
 .logo{font-size:18px}.topbar-in{gap:15px;height:64px}
 .heroActions{gap:18px;flex-direction:column}
 .pitch h1{font-size:clamp(48px,14vw,72px)}
 .base{padding-block:32px}
 .studio .topbar-in{height:58px}
 .studio .topbar-in{justify-content:space-between} .studio #top_status{margin-right:0} .top-actions{position:fixed;bottom:0;left:0;right:0;padding:10px 4% max(10px,env(safe-area-inset-bottom));background:#151426;border-top:1px solid var(--line)}
 .top-actions button{flex:1;white-space:nowrap;font-size:13px;min-height:44px}
 .user-pill{margin-left:0}
 #sections{top:58px;max-height:calc(100dvh - 125px)}
 .studio .wrap{padding-block:23px 94px;padding-inline:4%}
 .panel h1{font-size:25px}
 #subtitle{clear:both;margin-top:12px}
 #mobilePreview{font-size:12px;padding:7px}
 .field-row,.field-row:has(#f_quiet_on),.rot-item{grid-template-columns:1fr!important}
 .type-pills{grid-template-columns:repeat(3,minmax(0,1fr))}
 .seg{width:100%}.seg button{flex:1;padding-inline:3px}
 input,select{font-size:16px}
 #toast{bottom:85px;width:90%}
 .chip,.icon-btn{min-height:38px}
}
#question{width:min(420px,92vw);background:var(--panel);color:var(--text);border:1px solid var(--line-strong);border-radius:20px;padding:26px;box-shadow:0 30px 80px #0008}
#question::backdrop{background:#080617bc;backdrop-filter:blur(5px)}
#question h2{font-size:20px;line-height:1.4;overflow-wrap:anywhere;letter-spacing:-.4px}
#question input{margin-top:18px}
.dialog-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:24px}
#homeProfile{text-align:left}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
/* ===== premium polish (v2.34) ===== */
.topbar{background:#100f20cc;backdrop-filter:blur(16px) saturate(1.4);border-bottom:1px solid var(--line)}
.logo{font-weight:800}.logo svg{filter:drop-shadow(0 4px 14px #bba6ff55)}
.cta{box-shadow:0 10px 30px -8px #bba6ff88;transition:transform .18s,box-shadow .18s,background .18s}
.cta:hover{transform:translateY(-2px);box-shadow:0 16px 38px -8px #bba6ffaa}
.cta.small{box-shadow:none}.cta.small:hover{transform:none}
.pitch h1 em{background:linear-gradient(92deg,#ceb8ff,#ffaacb 55%,#87e7d0);-webkit-background-clip:text;background-clip:text;color:transparent}
.kicker{border:1px solid var(--line-strong);background:#ffffff0a;border-radius:999px;padding:7px 14px;width:fit-content;backdrop-filter:blur(8px)}
.trust{display:flex;flex-wrap:wrap;gap:10px 22px;list-style:none;margin:30px 0 0;padding:0;color:var(--muted);font-size:14px}
.trust b{color:#fff}
#homeProfile .popout{box-shadow:0 30px 80px -20px #000a,0 0 0 1px #ffffff14,0 0 90px -30px #bba6ff88;transform:rotate(1.2deg);transition:transform .35s}
#homeProfile .popout:hover{transform:rotate(0) translateY(-4px)}
.eyebrow{text-transform:uppercase;letter-spacing:.22em;font-size:12px;font-weight:800;color:var(--accent);margin-bottom:12px}
.featureGrid article,.step{transition:transform .25s,border-color .25s,box-shadow .25s}
.featureGrid article:hover,.step:hover{transform:translateY(-5px);border-color:#bba6ff66;box-shadow:0 22px 44px -18px #000a}
.featureGrid article svg{background:#bba6ff1a;border:1px solid #bba6ff33;border-radius:12px;padding:9px;width:48px;height:48px;box-sizing:border-box}
.stepGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:30px}
.step{background:linear-gradient(160deg,#211e36,#141225);border:1px solid var(--line);padding:28px;border-radius:18px}
.stepN{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;font-weight:800;font-size:18px;color:#160e30;background:linear-gradient(135deg,#ceb8ff,#ffaacb);box-shadow:0 8px 22px -6px #ffaacb88}
.step h3{font-size:20px;margin:18px 0 8px}
.priceCard{display:grid;grid-template-columns:1.6fr 1fr;gap:36px;align-items:center;border:1px solid #bba6ff44;border-radius:24px;padding:clamp(28px,4vw,48px);background:radial-gradient(600px 300px at 85% 0,#bba6ff26,transparent),linear-gradient(150deg,#221e3a,#141225);box-shadow:0 30px 70px -30px #000c}
.priceList{list-style:none;padding:0;margin:20px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:10px 18px;color:#e7e3fb;font-size:15px}
.priceList li:before{content:"✓ ";color:#63e4b1;font-weight:800}
.priceSide{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.priceAmt{font-size:76px;font-weight:800;letter-spacing:-.04em;line-height:1;background:linear-gradient(92deg,#fff,#ceb8ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.pricePer{color:var(--muted);margin-bottom:14px}
#faq details{transition:border-color .2s}#faq summary:hover{color:#fff}
@keyframes rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
.pitch>*{animation:rise .7s both}.pitch>*:nth-child(2){animation-delay:.08s}.pitch>*:nth-child(3){animation-delay:.16s}.pitch>*:nth-child(4){animation-delay:.24s}.pitch>*:nth-child(5){animation-delay:.32s}
#homeProfile{animation:rise .8s .2s both}
@media(max-width:900px){.stepGrid,.priceCard{grid-template-columns:1fr}.trust{justify-content:center}.kicker{margin-inline:auto}#homeProfile .popout{transform:none}}
@media(max-width:650px){.priceList{grid-template-columns:1fr}.priceAmt{font-size:60px}}
@media(prefers-reduced-motion:reduce){.pitch>*,#homeProfile{animation:none}.cta:hover,.featureGrid article:hover,.step:hover,#homeProfile .popout:hover{transform:none}}

`;
