#!/usr/bin/env python3
"""Discord Custom RPC — set a custom Discord Rich Presence activity from a config file.

No token is ever needed. Rich Presence talks to your local Discord desktop
client over IPC and only needs the Application ID of a Discord application
you create yourself in the Discord Developer Portal.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

try:
    from pypresence import Presence
    from pypresence.exceptions import DiscordNotFound, InvalidID, PipeClosed
except ImportError:  # pragma: no cover - handled with a friendly message in main()
    Presence = None  # type: ignore[assignment]

RECONNECT_DELAY = 5  # seconds between reconnect attempts
MAX_TEXT = 128  # Discord limit for details/state/image text
MAX_BUTTON_LABEL = 32  # Discord limit for button labels


class ConfigError(ValueError):
    """Raised when the config file is missing or invalid."""


def _check_text(config: dict, field: str) -> None:
    value = config.get(field)
    if value is None:
        return
    if not isinstance(value, str):
        raise ConfigError(f'"{field}" must be a string.')
    if len(value) > MAX_TEXT:
        raise ConfigError(f'"{field}" is too long ({len(value)} chars, max {MAX_TEXT}).')


def validate_config(config: dict) -> dict:
    """Validate a config dict and return it unchanged. Raises ConfigError."""
    if not isinstance(config, dict):
        raise ConfigError("Config must be a JSON object.")

    client_id = config.get("client_id")
    if client_id is None or str(client_id).strip() == "":
        raise ConfigError(
            '"client_id" is required. Create an application at '
            "https://discord.com/developers/applications and copy its Application ID."
        )
    if not str(client_id).strip().isdigit():
        raise ConfigError('"client_id" must contain digits only (your Application ID).')
    config["client_id"] = str(client_id).strip()

    for field in ("details", "state", "large_image", "large_text", "small_image", "small_text"):
        _check_text(config, field)

    buttons = config.get("buttons") or []
    if not isinstance(buttons, list):
        raise ConfigError('"buttons" must be a list of {"label": ..., "url": ...} objects.')
    if len(buttons) > 2:
        raise ConfigError(f"Discord allows at most 2 buttons, you have {len(buttons)}.")
    for i, button in enumerate(buttons, 1):
        if not isinstance(button, dict):
            raise ConfigError(f'Button {i} must be an object with "label" and "url".')
        label = button.get("label")
        url = button.get("url")
        if not label or not isinstance(label, str):
            raise ConfigError(f'Button {i} needs a "label" string.')
        if len(label) > MAX_BUTTON_LABEL:
            raise ConfigError(
                f'Button {i} label is too long ({len(label)} chars, max {MAX_BUTTON_LABEL}).'
            )
        if not url or not isinstance(url, str) or not url.startswith(("http://", "https://")):
            raise ConfigError(f'Button {i} "url" must start with http:// or https://.')

    start = config.get("start_timestamp")
    if start is not None and not isinstance(start, (bool, int)):
        raise ConfigError('"start_timestamp" must be true, false, or an epoch number.')
    if isinstance(start, int) and not isinstance(start, bool) and start <= 0:
        raise ConfigError('"start_timestamp" epoch must be a positive number.')

    party = config.get("party")
    if party is not None:
        if not isinstance(party, dict):
            raise ConfigError('"party" must be an object like {"current": 1, "max": 4}.')
        current, maximum = party.get("current"), party.get("max")
        if not isinstance(current, int) or not isinstance(maximum, int):
            raise ConfigError('"party.current" and "party.max" must be whole numbers.')
        if current < 0 or maximum < 1 or current > maximum:
            raise ConfigError('"party" needs 0 <= current <= max and max >= 1.')

    return config


def load_config(path: Path) -> dict:
    """Load and validate a JSON config file."""
    if not path.exists():
        raise ConfigError(
            f"Config file not found: {path}\n"
            "Copy config.example.json to config.json and fill in your client_id, "
            "or run with --preset coding (or gaming / music)."
        )
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ConfigError(f"{path} is not valid JSON: {exc}") from exc
    return validate_config(data)


def build_activity(config: dict) -> dict:
    """Turn a validated config into pypresence update() keyword arguments."""
    activity: dict = {}
    for field in ("details", "state", "large_image", "large_text", "small_image", "small_text"):
        if config.get(field):
            activity[field] = config[field]

    buttons = config.get("buttons") or []
    if buttons:
        activity["buttons"] = [{"label": b["label"], "url": b["url"]} for b in buttons]

    start = config.get("start_timestamp")
    if start is True:
        activity["start"] = int(time.time())
    elif isinstance(start, int) and not isinstance(start, bool):
        activity["start"] = start

    party = config.get("party")
    if party:
        activity["party_size"] = [party["current"], party["max"]]

    return activity


def run(config: dict) -> int:
    """Connect to Discord, set the activity, and keep it alive with auto-reconnect."""
    if Presence is None:
        print("pypresence is not installed. Run: pip install -r requirements.txt", file=sys.stderr)
        return 1

    activity = build_activity(config)
    rpc = Presence(config["client_id"])

    print("Discord Custom RPC — press Ctrl+C to stop.")
    try:
        while True:
            try:
                rpc.connect()
                print("Connected to Discord.")
                rpc.update(**activity)
                print(f"Activity set: {activity.get('details', '(no details)')} — "
                      f"{activity.get('state', '(no state)')}")
                # Keep the presence alive until Discord closes or Ctrl+C.
                while True:
                    time.sleep(15)
            except InvalidID:
                print("Discord rejected the client_id. Check the Application ID in your config.",
                      file=sys.stderr)
                return 1
            except (DiscordNotFound, PipeClosed, ConnectionError, OSError):
                print(f"Discord not reachable — is the desktop app running? "
                      f"Reconnecting in {RECONNECT_DELAY}s...")
                try:
                    rpc.close()
                except Exception:
                    pass
                rpc = Presence(config["client_id"])
                time.sleep(RECONNECT_DELAY)
    except KeyboardInterrupt:
        print("\nStopping — clearing activity...")
        try:
            rpc.clear()
            rpc.close()
        except Exception:
            pass
        print("Done. Bye!")
        return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Set a custom Discord Rich Presence activity from a config file."
    )
    parser.add_argument("--config", default="config.json",
                        help="path to config file (default: config.json)")
    parser.add_argument("--preset", choices=["coding", "gaming", "music"],
                        help="use a bundled preset from presets/ instead of --config")
    args = parser.parse_args(argv)

    if args.preset:
        path = Path(__file__).parent / "presets" / f"{args.preset}.json"
    else:
        path = Path(args.config)

    try:
        config = load_config(path)
    except ConfigError as exc:
        print(f"Config error: {exc}", file=sys.stderr)
        return 1

    return run(config)


if __name__ == "__main__":
    raise SystemExit(main())
