import {icons, mascot} from "./art.js";

const source="https://github.com/er-sunny-me/xyz-rpc";
const features=[
  ["games","Games & apps","Pick from Discord and Steam libraries, or start from a preset for coding, music or study — artwork included."],
  ["copilot","AI Copilot","Describe the vibe in plain words — \u201cgaming status laga do\u201d — and Copilot builds the activity for you."],
  ["activity","Game + custom status","Show a game activity and a custom status together, with party size, platform and elapsed time."],
  ["rotator","Rotating activities","Cycle through updates in order or shuffle them. Give each one its own duration."],
  ["schedule","Schedules & quiet hours","Switch from work to gaming on a schedule. Quiet hours hide your activity overnight, automatically."],
  ["links","Share page","One clean link that shows your live status to anyone — opt-in, and off the moment you say so."],
];
const steps=[
  ["1","Connect Discord","Sign in with Discord OAuth. No password, no token pasting — ever."],
  ["2","Design your status","Pick a game, write your lines, add buttons. Watch the live preview update as you type."],
  ["3","Start 24/7","Hit Start and close the tab. The cloud keeps your presence alive while your PC sleeps."],
];
const faq=[
  ["Does my PC need to stay on?","No. Once you start your presence, the cloud service refreshes it every two minutes. You can close this tab and shut down your computer."],
  ["How do I get started?","Sign in through Discord, pick an activity and edit the preview. Select Start 24/7 to publish it. You can stop it from the same dashboard."],
  ["What does sign-in share?","Discord asks you to authorize access to your profile and presence. This instance stores your settings and encrypted OAuth tokens. Never paste your Discord password or account token here."],
  ["Can I host my own copy?",`Yes. Xyz RPC is open source. Follow the <a href="${source}/tree/main/cloud">Cloudflare setup guide</a> to deploy your own instance.`],
];
export const header=`<header class="topbar"><div class="topbar-in">
<a class="logo" href="#home" onclick="openHome();return false">${mascot}Xyz RPC</a>
<nav class="siteNav"><a href="#features">Features</a><a href="#how">How it works</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a><a href="${source}">GitHub ↗</a></nav>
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
<a href="#features" class="try">Explore features ↓</a></div>
<ul class="trust"><li><b>Free</b> forever</li><li><b>24/7</b> cloud presence</li><li><b>Official</b> Discord OAuth</li><li><b>Open source</b> GPLv3</li></ul>
</div>
<div id="homeProfile">
  <div class="popout">
    <div class="banner"></div>
    <div class="body">
      <div class="avatar-wrap"><div class="avatar">${mascot}</div></div>
      <h2 class="displayname">Your Discord profile</h2>
      <p class="guestNote">Sign in to see your avatar, display name and cloud activity here.</p>
      <a class="cta small" href="/auth/login">Sign in with Discord →</a>
    </div>
  </div>
</div></div></section>
<section id="features" class="base"><p class="eyebrow">Features</p><h2>Make it yours</h2><div class="featureGrid">
${features.map(([icon,title,body])=>`<article>${icons[icon]}<h3>${title}</h3><p>${body}</p></article>`).join("")}</div></section>
<section id="how" class="base"><p class="eyebrow">How it works</p><h2>Live in under a minute</h2><div class="stepGrid">
${steps.map(([n,title,body])=>`<article class="step"><span class="stepN">${n}</span><h3>${title}</h3><p>${body}</p></article>`).join("")}</div></section>
<section id="pricing" class="base"><div class="priceCard"><div><p class="eyebrow">Pricing</p><h2>Free. Actually free.</h2>
<p>No card, no trial countdown, no locked features. Xyz RPC is open source under GPLv3 — use the hosted version, or deploy your own copy on Cloudflare in minutes.</p>
<ul class="priceList"><li>Unlimited profiles &amp; rotators</li><li>AI Copilot included</li><li>Share page &amp; schedules</li><li>Your data, deletable anytime</li></ul></div>
<div class="priceSide"><span class="priceAmt">₹0</span><span class="pricePer">forever</span><a class="cta" href="/auth/login">Connect Discord</a><a class="try" href="${source}">View source ↗</a></div></div></section>
<section id="faq" class="base"><h2>Common questions</h2><div>${faq.map(([question,answer])=>`<details><summary>${question}</summary><p>${answer}</p></details>`).join("")}</div></section>`;
