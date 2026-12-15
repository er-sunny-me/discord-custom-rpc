# Overnight upgrade run — 14/15 Dec 2026

Target: **50 updates**, sirf 10/10 quality. Har update = code + tests +
push + live verify. Count yahan badhta rahega.

## Done

1. **Spotify live status** (v2.37.0) — connect Spotify, playing song =
   Discord Listening status (album art, progress, Listen button),
   fallback keep/hide, disconnect. Owner ko Spotify app secrets lagane
   hain (SPOTIFY_CLIENT_ID/SECRET + redirect
   `https://zero0.in/auth/spotify/callback`).
2. **Health endpoint** `/api/health` (v2.37.0).
3. **Security headers** dashboard par (v2.37.0).
4. **Admin user count** owner-only `/api/admin/stats` (v2.38.0) —
   owner ko `OWNER_DISCORD_ID` var lagana hai.
5. **Copilot Spotify commands** local parser (v2.38.0).
6. **Dashboard keyboard shortcuts** Ctrl+S / Ctrl+Enter / Alt+1-9
   (v2.38.0).
7. **Mobile PWA install** manifest + network-only SW (v2.38.0).
8. **Recently used games** last 8, browser-local (v2.38.0).
9. **Theme picker** accent colors Mint/Lavender/Sky/Rose/Amber,
   browser-local (v2.39.0).
10. **Game library favorites** star toggle + Favorites row/filter,
    browser-local (v2.39.0).
11. **Countdown + focus presets** New Year (real days), Focus 25m,
    Study, AFK, Sleep — fields only, no auto-start (v2.39.0).
12. **Status history** last 20 start/stop/apply, private, /api/me +
    dashboard Recent activity (v2.39.0).
13. **Embed widget** `/embed/<slug>` iframe card (share opt-in gate,
    frame-ancestors * sirf is route par) + dashboard copyable snippet
    (v2.40.0).
14. **OG image SVG** `/og/<slug>.svg` dynamic 1200x630 (naam, activity,
    live dot), share page og:image; share off = 404 (v2.40.0).
15. **Developer API token** dashboard generate/revoke (hash-only store,
    plain ek baar), `GET /api/v1/status` Bearer JSON, rate-limited
    (v2.40.0).
16. **Birthday/Exam countdown preset** date-picker, real days compute,
    fields only (v2.40.0).

17. **Custom share slug** /u/your-name unique+reserved check, username
    link bhi chalta hai (v2.41.0).
18. **Webhook on start/stop** https-only SSRF guard, test ping (v2.41.0).
19. **AniList watching** search + real cover/episodes fill (v2.41.0).
20. **GitHub coding status** latest public activity repo fill (v2.41.0).
21. **README badge markdown** live OG card badge copy (v2.41.0).

22. **Share card themes** ?theme=mint/sky/rose/amber/mono — share,
    embed, OG; dashboard picker, link/embed/badge follow (v2.42.0).
23. **MCP server** POST /mcp stateless JSON-RPC, developer token,
    read-only get_status tool (v2.42.0).
24. **CLI companion** scripts/xyz_rpc_cli.py status (+ --json),
    stdlib only, XYZ_RPC_TOKEN (v2.42.0).
25. **Accessibility pack** skip links, focus-visible, aria-live
    toast, reduced-motion — dashboard + public pages (v2.42.0).
26. **Copilot quick commands** party/quiet/autostop/countdown/timer
    local parser, no AI quota (v2.42.0).

27. **Weather status** real city weather (Open-Meteo) custom status
    live placeholders ke saath (v2.43.0).
28. **Steam now-playing** public profile XML, real in-game game
    status me (v2.43.0).
29. **Emoji picker** custom status emoji grid (v2.43.0).
30. **Avatar frame presets** ?frame=ring/glow/rainbow/gold share +
    embed, dashboard picker (v2.43.0).
31. **City auto-detect** opt-in geolocation -> reverse geocode,
    coordinates store nahi (v2.43.0).

32. **Twitch live status** ivr.fi public API, real title/game/viewers,
    Streaming activity + Twitch button (v2.44.0).
33. **Calendar status** public iCalendar (.ics) URL, current/next real
    event, TZID + RRULE (daily/weekly/monthly/yearly) (v2.44.0).
34. **RSS latest status** RSS/Atom feed URL, newest item + Read
    button, SSRF-guarded fetch (v2.44.0).
35. **Chess rating status** Lichess + Chess.com public APIs, real
    ratings best-first, profile button (v2.44.0).
36. **Profile import from JSON URL** hosted backup restore,
    SSRF-guarded, same validation as file import (v2.44.0).

37. **Codeforces rating status** public API, real rating/rank/max,
    unrated = honest toast, profile button (v2.45.0).
38. **LeetCode solved status** public GraphQL, real Easy/Medium/Hard
    solved + global rank, profile button (v2.45.0).
39. **Letterboxd latest film** diary RSS, real film/year/rating/
    poster, Watching status + Letterboxd button (v2.45.0).
40. **Book reading search** Open Library, real cover/author/year,
    Reading status + Open Library button (v2.45.0).
41. **Duolingo streak status** public profile, real streak + top
    course XP, profile button (v2.45.0).

42. **Stack Overflow reputation** public API, real reputation +
    badges, id or profile URL (v2.46.0).
43. **npm downloads** real last-week count, scoped packages (v2.46.0).
44. **Bluesky latest post** public AppView, reposts skipped,
    post button (v2.46.0).
45. **DEV latest article** dev.to public API, reactions/comments/
    cover (v2.46.0).
46. **YouTube latest video** channel RSS, thumbnail + Watch
    button, channel id or URL (v2.46.0).

47. **Hacker News karma** public Firebase API, real karma +
    submissions, profile button (v2.47.0).
48. **PyPI downloads** PyPI Stats, real last-week count (v2.47.0).
49. **crates.io downloads** real total + 90-day counts + version
    (v2.47.0).
50. **Docker Hub pulls** real pull/star counts, name or user/app
    or URL (v2.47.0).
51. **Wikipedia edits** public API, real edit count + since year
    (v2.47.0).

52. **Mastodon latest post** @user@instance, newest real public post,
    SSRF-guarded instance, post button (v2.48.0).
53. **Hugging Face creator** user/org real followers + models/Spaces
    (v2.48.0).
54. **Firefox add-on users** AMO real daily users + weekly downloads
    + rating, slug or URL (v2.48.0).
55. **WordPress plugin installs** real active installs + rating,
    slug or URL (v2.48.0).
56. **RubyGems downloads** real total + version downloads (v2.48.0).

57. **GitLab project stars** public API, real stars + forks,
    group/project or URL, nested subgroups (v2.49.0).
58. **Packagist downloads** real total + monthly, vendor/package
    or URL (v2.49.0).
59. **NuGet downloads** real total + version, exact id match
    verified, id or URL (v2.49.0).
60. **Homebrew installs** real 30-day install count, formula
    name or URL (v2.49.0).
61. **Codeberg followers** public API, real followers +
    following, username or URL (v2.49.0).

62. **Discord server members** invite link/code, real members +
    online, Join button (v2.50.0).
63. **Open VSX downloads** real downloads + rating, namespace/name
    or URL (v2.50.0).
64. **Flathub installs** real total + last-day installs, app id
    or URL (v2.50.0).
65. **JetBrains plugin downloads** real downloads, id or URL
    (v2.50.0).
66. **AtCoder rating** real current/best rating + rated contests
    (v2.50.0).

**Count: 66/50 live-verified** (v2.50.0 `e2f978b`, 15 Dec 06:35 IST
`useDiscordInviteStatus` marker zero0.in par mila, zero0 + nexusbot
dono 200, /api/health ok. Cloud 187 + python 230 tests pass.)
Target pura; 8 baje tak sirf asli 10/10.

67. **Modrinth downloads** real downloads + followers + icon,
    slug or URL (v2.51.0).
68. **Minecraft server players** real online count, offline
    honest toast (v2.51.0).
69. **AUR package votes** real votes + popularity, name or URL
    (v2.51.0).
70. **Kick channel** real followers, live = stream title +
    viewers (v2.51.0).
71. **Mixcloud followers** real followers + shows, username or
    URL (v2.51.0).

**Count: 71/50 shipped, live verify pending deploy** (v2.51.0,
15 Dec 06:20 IST run; cloud 194 + python 230 tests pass.
Jikan/MyAnimeList API unreachable from VM — skipped, fake nahi.)

72. **Dailymotion channel** real followers/videos/views + avatar,
    username or URL (v2.52.0).
73. **Hex.pm downloads** real total + weekly downloads + version,
    name or URL (v2.52.0).
74. **pub.dev package** real likes + 30-day downloads, name or
    URL (v2.52.0).
75. **Terraform module downloads** real registry download count,
    namespace/name/provider or URL (v2.52.0).
76. **Hangar plugin downloads** real downloads + stars, slug or
    URL (v2.52.0).

**Count: 76/50 live-verified** (v2.52.0 `91df558`, 15 Dec 06:58 IST
`useDailymotionStatus` + v2.51 ka `useModrinthStatus` dono marker
zero0.in par mile, zero0 + nexusbot dono 200, /api/health ok.
Cloud 201 + python 230 tests pass.)

77. **SpigotMC plugin downloads** real downloads + likes + rating,
    resource id or URL (v2.53.0).
78. **Audius followers** real followers + tracks + avatar,
    handle or URL (v2.53.0).
79. **iNaturalist observations** real observations + species +
    identifications, login or URL (v2.53.0).
80. **Open Collective backers** real balance + backers,
    slug or URL (v2.53.0).
81. **Puppet Forge downloads** real downloads + followers,
    owner-module or URL (v2.53.0).

**Count: 81/50 shipped, live verify pending deploy** (v2.53.0,
15 Dec 07:20 IST run. Thunderstore downloads API -1 deta hai —
skipped, fake nahi.)

82. **GitHub followers** real followers + repos, username or URL
    (v2.54.0).
83. **TETR.IO XP** real XP + games played/won, username or URL
    (v2.54.0).
84. **JSR package score** real score + dependents, @scope/name
    or URL (v2.54.0).
85. **WordPress theme installs** real active installs + downloads,
    slug or URL (v2.54.0).
86. **OGS Go rating** real rating + deviation, username or URL
    (v2.54.0).

**Count: 86/50 shipped, live verify pending deploy** (v2.54.0,
15 Dec 07:50 IST final run; cloud 215 + python 230 tests pass.
v2.53.0 markers 07:50 par zero0 par nahi mile the — deploy lag.
OSM display-name lookup API me nahi, Jenkins installations null,
Anaconda/Obsidian payload bahut bade — skipped, fake nahi.)

## Queue (next batches)

6. YouTube now-playing? (browser extension route research)
11. Share page QR code
18. Discord bot companion commands
19. Multi-language dashboard (Hindi)
25. Party join secret support research
35. Coding streak placeholder
38. Xbox / PSN status research
40. Book reading (Goodreads research)
41. Fitness step status research
49. Backup auto-email
50. Premium tier groundwork (billing research)

## DEPLOY NOTE: v2.42.0 zero0.in par bhi live verify ho gaya
(15 Dec 00:50 IST, /mcp 405 + health 200). Deploy lag ~15-30 min ho
sakta hai — push ke baad 5 min tak retry karo, phir agle run me
verify note chhodo.

## BLOCKER UPDATE (15 Dec 00:15 IST): zero0.in par naya deploy pahunch
gaya hai — /api/health, /logo.gif aur Spotify markers live mile.
Neeche wala purana blocker note history ke liye hai; har batch me
zero0 live verify phir bhi zaroor karo.

## BLOCKER (14 Dec 22:55 IST run me mila)
zero0.in alag Cloudflare account par hai (NS lars/michelle; nexusbot
kinsley/simon wale account par hai jahan git deploy jata hai). Isiliye
zero0 par purana worker (v2.35 ke aas-paas) chal raha hai — Spotify
section, /api/health, /logo.gif, v2.38 sab zero0 par NAHI hain, sirf
nexusbot.in wale worker par live hain. Fix X ke haath me hai: ya
zero0.in ko usi Cloudflare account me lao (registrar par NS badlo +
zone + custom domain), ya us account me Workers Builds git connect
karo. Tab tak har naya update zero0 par nahi dikhega.

## DEPLOY NOTE v2.47.0: `useHackerNewsStatus` marker 15 Dec 02:58 IST
zero0.in par mil gaya — 47-51 confirm, count 51/50. v2.46.0 ka
`useYouTubeStatus` marker bhi usi run me verify hua — 42-46 confirm.
