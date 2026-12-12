# Discord Custom RPC

Set a **custom Discord Rich Presence** activity — your own details, state, images, buttons and elapsed timer — from one simple JSON config file.

No token, no bot, no self-bot. Rich Presence talks to your **local Discord desktop client** and only needs the Application ID of a Discord application you create yourself.

## Features

- Custom `details` / `state` text, large + small images with hover text
- Up to 2 clickable buttons (label + URL)
- Elapsed timer (`start_timestamp`) and optional party size (`1 of 4`)
- Bundled presets: `coding`, `gaming`, `music`
- Auto-reconnect if Discord closes or restarts
- Friendly config validation with clear error messages
- Ctrl+C clears the activity cleanly

## Setup

### 1. Create your Discord application (2 minutes)

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) and click **New Application**. Name it whatever you want your activity to show (e.g. your name or your project).
2. Copy the **Application ID** — this is your `client_id`.
3. (Optional, for images) Open **Rich Presence → Art Assets** and upload your images. Each upload gets a **key** (e.g. `logo`, `code`) — those keys are what you put in `large_image` / `small_image`. Images can take a few minutes to become available.

### 2. Install

Requires Python 3.10+.

```bash
git clone https://github.com/er-sunny-me/discord-custom-rpc.git
cd discord-custom-rpc
pip install -r requirements.txt
```

### 3. Configure

```bash
cp config.example.json config.json   # Windows: copy config.example.json config.json
```

Edit `config.json` and replace `YOUR_APPLICATION_ID_HERE` with your Application ID, then set your text, image keys and buttons.

> `config.json` is git-ignored, so your personal config never gets committed.

### 4. Run

Make sure the **Discord desktop app is running**, then:

```bash
python main.py                  # uses config.json
python main.py --preset coding  # or gaming / music
python main.py --config my.json # custom config path
```

Your profile will show the activity within a few seconds. Press **Ctrl+C** to stop and clear it. If Discord restarts, the tool reconnects automatically.

## Config reference

| Field | Type | Description |
|---|---|---|
| `client_id` | string (digits) | **Required.** Your Discord Application ID |
| `details` | string, max 128 | Top line of the activity |
| `state` | string, max 128 | Second line of the activity |
| `large_image` | string | Art asset key for the big image |
| `large_text` | string, max 128 | Hover text for the big image |
| `small_image` | string | Art asset key for the small badge image |
| `small_text` | string, max 128 | Hover text for the small image |
| `buttons` | list, max 2 | `[{"label": "...", "url": "https://..."}]` — label max 32 chars |
| `start_timestamp` | `true` / `false` / epoch | `true` shows elapsed time from now; a number shows elapsed from that epoch |
| `party` | object | Optional party size: `{"current": 1, "max": 4}` |

## Presets

Ready-made configs in [`presets/`](presets/) — just replace the placeholder `client_id` in the file, then run `python main.py --preset coding` (or `gaming` / `music`).

## FAQ

**Does this need my Discord token?**
Never. It uses Rich Presence IPC with your local Discord client and your own Application ID only. Anyone asking for your token is scamming you.

**Nothing shows on my profile.**
Check three things: (1) the Discord **desktop app** is running (browser Discord does not work), (2) Discord Settings → **Activity Privacy** → "Share your detected activities with others" is on, (3) your `client_id` is correct.

**Images don't appear.**
The image key must exactly match an art asset uploaded to *your* application in the Developer Portal, and new assets can take a few minutes to propagate. Text-only activity works without any images.

**Can I run it 24/7?**
It runs while your PC and Discord are on. Close either and the activity disappears — that is how Rich Presence works.

**Is this against Discord ToS?**
Rich Presence is an official Discord feature built for exactly this. This tool does not automate your account.

## Development

```bash
python -m unittest discover -s tests -v
```

## License

[MIT](LICENSE)
