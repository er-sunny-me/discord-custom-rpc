import {icons, mascot} from "./art.js";

const source="https://github.com/er-sunny-me/discord-custom-rpc";
const examples=[
  ["games","Gaming","Playing a game","Stardew Valley","Year 2 • Spring","Tending the farm"],
  ["code","Coding","Playing","Visual Studio Code","Editing index.ts","Building a portfolio"],
  ["listening","Music","Listening to","Spotify","Late night playlist","On repeat"],
];
const features=[
  ["games","Games & apps","Pick a game from Discord or Steam, or start with a preset for coding, music or study."],
  ["rotator","Rotating activities","Cycle through updates in order or shuffle them. Give each one its own duration."],
  ["schedule","Profile schedules","Switch from work to gaming at sunset. Set quiet hours to hide your activity overnight."],
];
const faq=[
  ["Does my PC need to stay on?","No. Once you start your presence, the cloud service refreshes it every two minutes. You can close this tab and shut down your computer."],
  ["How do I get started?","Sign in through Discord, pick an activity and edit the preview. Select Start 24/7 to publish it. You can stop it from the same dashboard."],
  ["What does sign-in share?","Discord asks you to authorize access to your profile and presence. This instance stores your settings and encrypted OAuth tokens. Never paste your Discord password or account token here."],
  ["Can I host my own copy?",`Yes. Custom RPC is open source. Follow the <a href="${source}/tree/main/cloud">Cloudflare setup guide</a> to deploy your own instance.`],
];
export const header=`<header class="topbar"><div class="topbar-in">
<a class="logo" href="#home" onclick="openHome();return false">${mascot}Custom RPC</a>
<nav class="siteNav"><a href="#features">Features</a><a href="#faq">FAQ</a><a href="${source}">GitHub ↗</a></nav>
<a id="top_guest" class="cta small" href="/auth/login">Sign in</a>
<button id="nav_dash" class="btn primary hidden" onclick="openDashboard()">Dashboard →</button>
<button id="mobileNav" class="icon-btn" aria-expanded="false" aria-controls="sections" onclick="toggleMenu()">${icons.menu} Menu</button>
<span id="top_status" class="pill hidden"><span class="dot"></span><span id="top_status_txt"></span></span>
<div id="top_actions" class="top-actions hidden">
<button id="btn_save" class="btn ghost" onclick="save()">Save changes</button>
<button id="btn_power" class="btn live-btn" onclick="togglePower()">Start 24/7</button>
<span id="top_user" class="user-pill"></span></div></div></header>`;

export const landing=`<section class="hero">
<div class="heroInner"><div class="pitch">
<div class="kicker"><i></i> 24/7 Discord Rich Presence</div>
<h1>Your status,<br><em>your world.</em></h1>
<p>Show what you’re playing, watching or working on. Customize your Discord profile and keep it live, even when your PC is off.</p>
<div class="heroActions"><a class="cta" href="/auth/login" id="login"><svg aria-hidden="true" width="23" height="20" viewBox="0 0 24 20" fill="currentColor"><path fill-rule="evenodd" d="M5 2L9 1l1 2h4l1-2 4 1q4 5 4 13l-5 3-1.5-2 2-1.5q-6.5 3-13 0l2 1.5L6 18l-5-3Q1 7 5 2M10 10a2 2.4 0 1 0-4 0 2 2.4 0 1 0 4 0m8 0a2 2.4 0 1 0-4 0 2 2.4 0 1 0 4 0"/></svg>Connect Discord</a>
<a href="#demo" onclick="pickDemo((demoIdx+1)%3)" class="try">Try a preview ↓</a></div>
</div>
<div id="demo"><div class="popout"><div class="banner"></div><div class="body">
<div class="avatar-wrap"><div class="avatar">${mascot}</div><span class="presence on"></span></div>
<div class="displayname">Luna</div><div class="username">luna.exe</div>
<div class="act"><div class="act-top"><strong id="demoType"></strong>•••</div>
<div class="act-main"><div id="demoArt"></div><div class="act-text">
<div id="demoName" class="name"></div>
<input id="demoText" aria-label="Edit example activity details" maxlength="60">
<div class="line" id="demoState"></div><div class="time">${icons.games}<span id="demoTime"></span></div>
</div></div></div></div></div>
<div class="examples">${examples.map(([icon,label],i)=>`<button onclick="pickDemo(${i})">${icons[icon]}${label}</button>`).join("")}</div>
</div></div></section>
<section id="features" class="base"><h2>Make it yours</h2><div class="featureGrid">
${features.map(([icon,title,body])=>`<article>${icons[icon]}<h3>${title}</h3><p>${body}</p></article>`).join("")}</div></section>
<section id="faq" class="base"><h2>Common questions</h2><div>${faq.map(([question,answer])=>`<details><summary>${question}</summary><p>${answer}</p></details>`).join("")}</div></section>`;
export const demoData=examples;
