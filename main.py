#!/usr/bin/env python3
"""Xyz RPC — custom Discord Rich Presence, local and open source.

No token, no login, no cloud. Rich Presence talks to your local Discord
desktop client over IPC and only needs the Application ID of a Discord
application you create yourself in the Discord Developer Portal.

Features: activity rotator, profiles, all activity types, dynamic
placeholders, countdowns, game presets, a local web dashboard, hot-reload
and autostart helpers. v1 configs and CLI flags keep working unchanged.
"""

from __future__ import annotations

import argparse
import difflib
import json
import math
import os
import platform as _platform
import re
import sys
import threading
import time
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    from pypresence import Presence
    from pypresence.exceptions import DiscordNotFound, InvalidID, PipeClosed
except ImportError:  # pragma: no cover - friendly message at runtime
    Presence = None  # type: ignore[assignment]
    DiscordNotFound = PipeClosed = ConnectionError  # type: ignore
    InvalidID = ()  # type: ignore[assignment]  # never matches; real class needs pypresence

try:  # pypresence >= 4.3 exposes the enum; older versions accept the int.
    from pypresence.types import ActivityType as _ActivityType
except Exception:  # pragma: no cover
    _ActivityType = None

VERSION = "2.29.0"
RECONNECT_DELAY = 5  # seconds between reconnect attempts
MAX_TEXT = 128  # Discord limit for details/state/image text
MAX_IMAGE = 300  # image fields: art-asset key or https URL (same cap as cloud)
MAX_BUTTON_LABEL = 32  # Discord limit for button labels
ROOT = Path(__file__).parent
PRESETS_DIR = ROOT / "presets"
PROFILES_DIR = ROOT / "profiles"

ACTIVITY_TYPES = {
    "playing": 0,
    "streaming": 1,
    "listening": 2,
    "watching": 3,
    "competing": 5,
}
PLATFORMS = ("PC", "Xbox", "PlayStation", "Nintendo Switch", "Mobile", "Web")


class ConfigError(ValueError):
    """Raised when the config file is missing or invalid."""


# ---------------------------------------------------------------- validation

# Every key the config format understands. Unknown keys are rejected, not
# ignored: a typo ("detail" for "details") used to validate fine and then
# silently drop that part of the status, with nothing telling the user why.
ACTIVITY_KEYS = frozenset({
    "activity_type", "stream_url", "platform", "details", "state",
    "large_image", "large_text", "small_image", "small_text", "buttons",
    "party", "party_id", "join_secret", "spectate_secret", "match_secret",
    "start_timestamp", "end_timestamp",
})
CONFIG_KEYS = ACTIVITY_KEYS | {"client_id", "rotator", "autostop_minutes", "place",
                               "quiet_hours", "profile_schedule"}
SCHEDULE_KEYS = frozenset({"time", "profile", "days"})
MAX_SCHEDULE = 20  # same cap as cloud mode
QUIET_KEYS = frozenset({"enabled", "start", "end", "days"})
ROTATOR_KEYS = frozenset({"enabled", "interval_seconds", "entries", "shuffle"})
# Same shape as cloud mode's place (dashboard city search fills it).
# "timezone" is stored for config portability; local placeholders already
# run in the PC's own timezone, so it is not used here.
PLACE_KEYS = frozenset({"city", "country", "timezone", "latitude", "longitude"})


def _check_unknown_keys(obj: dict, known: frozenset, where: str = "") -> None:
    for key in obj:
        if key not in known:
            close = difflib.get_close_matches(str(key), sorted(known), n=1)
            hint = f' Did you mean "{close[0]}"?' if close else ""
            raise ConfigError(f'{where}Unknown key "{key}".{hint}')


# Placeholder names render_placeholders understands (same set as cloud).
SIMPLE_PLACEHOLDERS = frozenset({
    "time", "date", "day", "greeting", "elapsed", "uptime", "session",
    "city", "country", "weather", "temp",
})
ARG_PLACEHOLDERS = frozenset({"random", "countdown", "countup", "age"})
_PLACEHOLDER_RE = re.compile(
    r"\{\s*([A-Za-z][A-Za-z0-9_]*)\s*(?::([^{}]*))?\}")


def _check_placeholders(value: str, field: str, where: str = "") -> None:
    """Refuse placeholder typos instead of showing them literally.

    "{tim}", "{Time}", "{ time }", "{countdown}" (no date),
    "{countdown:2027-02-30}" and "{random:}" all used to validate fine
    and then either appear verbatim on Discord or silently render
    empty. Only near-misses of a known name are refused: unrelated
    braces ("{hello}", "{code}") stay literal text, so a status that
    means its braces keeps working.
    """
    for match in _PLACEHOLDER_RE.finditer(value):
        name, arg = match.group(1), match.group(2)
        token = match.group(0)
        lower = name.lower()
        if lower in SIMPLE_PLACEHOLDERS:
            if name != lower or (arg is None and token != f"{{{name}}}"):
                raise ConfigError(
                    f'{where}"{field}" placeholder {token} will not expand '
                    f'— write it exactly as {{{lower}}}.')
            if arg is not None:
                raise ConfigError(
                    f'{where}"{field}" placeholder {{{lower}}} takes no '
                    f'argument — write {{{lower}}}, not {token}.')
        elif lower in ARG_PLACEHOLDERS:
            if name != lower or not token.startswith(f"{{{name}") \
                    or token[len(name) + 1] not in ":}":
                raise ConfigError(
                    f'{where}"{field}" placeholder {token} will not expand '
                    f'— placeholder names are lowercase, no spaces: '
                    f'{{{lower}:...}}.')
            if arg is None:
                example = ("{random:a,b,c}" if lower == "random"
                           else f"{{{lower}:2027-01-01}}")
                raise ConfigError(
                    f'{where}"{field}" placeholder {{{lower}}} needs '
                    f'{"options" if lower == "random" else "a date"} — '
                    f'write {example}.')
            if lower == "random":
                if not [s for s in arg.split(",") if s.strip()]:
                    raise ConfigError(
                        f'{where}"{field}" placeholder {token} has no '
                        'options — write {random:a,b,c}.')
            elif not re.fullmatch(r"\d{4}-\d{2}-\d{2}", arg) \
                    or _valid_date(arg) is None:
                raise ConfigError(
                    f'{where}"{field}" placeholder {token} is not a real '
                    'date — use YYYY-MM-DD, e.g. '
                    f'{{{lower}:2027-01-01}}.')
        else:
            close = difflib.get_close_matches(
                lower, sorted(SIMPLE_PLACEHOLDERS | ARG_PLACEHOLDERS),
                n=1, cutoff=0.6)
            if close:
                raise ConfigError(
                    f'{where}"{field}" has unknown placeholder {token} — '
                    f'did you mean {{{close[0]}}}? (Unrelated braces are '
                    'left as literal text; this one looks like a typo.)')


def _valid_date(value: str) -> date | None:
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None


def _check_text(config: dict, field: str, where: str = "") -> None:
    value = config.get(field)
    if value is None:
        return
    if not isinstance(value, str):
        raise ConfigError(f'{where}"{field}" must be a string.')
    if len(value) > MAX_TEXT:
        raise ConfigError(f'{where}"{field}" is too long ({len(value)} chars, max {MAX_TEXT}).')


def _validate_activity_fields(config: dict, where: str = "") -> None:
    """Validate the activity fields shared by the base config and rotator entries."""
    for field in ("details", "state", "large_text",
                  "small_text", "platform", "party_id",
                  "join_secret", "spectate_secret", "match_secret"):
        _check_text(config, field, where)
    # Fields build_activity runs through render_placeholders (platform
    # rides along inside details). Secrets/party_id are never rendered.
    for field in ("details", "state", "large_text", "small_text", "platform"):
        value = config.get(field)
        if isinstance(value, str):
            _check_placeholders(value, field, where)
    for field in ("large_image", "small_image"):
        value = config.get(field)
        if value is None:
            continue
        if not isinstance(value, str):
            raise ConfigError(f'{where}"{field}" must be a string.')
        if len(value) > MAX_IMAGE:
            raise ConfigError(
                f'{where}"{field}" is too long ({len(value)} chars, max {MAX_IMAGE}).')

    activity_type = config.get("activity_type", "playing")
    if activity_type not in ACTIVITY_TYPES:
        raise ConfigError(
            f'{where}"activity_type" must be one of: {", ".join(ACTIVITY_TYPES)}.'
        )
    if activity_type == "streaming":
        url = config.get("stream_url")
        if not url or not isinstance(url, str) or not url.startswith(("http://", "https://")):
            raise ConfigError(
                f'{where}"stream_url" (http/https) is required when activity_type is "streaming".'
            )
    elif config.get("stream_url") is not None:
        url = config["stream_url"]
        if not isinstance(url, str) or not url.startswith(("http://", "https://")):
            raise ConfigError(f'{where}"stream_url" must start with http:// or https://.')

    buttons = config.get("buttons") or []
    if not isinstance(buttons, list):
        raise ConfigError(f'{where}"buttons" must be a list of {{"label": ..., "url": ...}} objects.')
    if len(buttons) > 2:
        raise ConfigError(f"{where}Discord allows at most 2 buttons, you have {len(buttons)}.")
    for i, button in enumerate(buttons, 1):
        if not isinstance(button, dict):
            raise ConfigError(f'{where}Button {i} must be an object with "label" and "url".')
        _check_unknown_keys(button, frozenset({"label", "url"}),
                            where=f"{where}Button {i}: ")
        label, url = button.get("label"), button.get("url")
        if not label or not isinstance(label, str):
            raise ConfigError(f'{where}Button {i} needs a "label" string.')
        if len(label) > MAX_BUTTON_LABEL:
            raise ConfigError(
                f'{where}Button {i} label is too long ({len(label)} chars, max {MAX_BUTTON_LABEL}).'
            )
        if not url or not isinstance(url, str) or not url.startswith(("http://", "https://")):
            raise ConfigError(f'{where}Button {i} "url" must start with http:// or https://.')

    start = config.get("start_timestamp")
    if start is not None and not isinstance(start, (bool, int)):
        raise ConfigError(f'{where}"start_timestamp" must be true, false, or an epoch number.')
    if isinstance(start, int) and not isinstance(start, bool) and start <= 0:
        raise ConfigError(f'{where}"start_timestamp" epoch must be a positive number.')

    end = config.get("end_timestamp")
    if end is not None:
        if isinstance(end, dict):
            _check_unknown_keys(end, frozenset({"minutes_from_now"}),
                                where=f'{where}"end_timestamp": ')
            minutes = end.get("minutes_from_now")
            if not isinstance(minutes, (int, float)) or isinstance(minutes, bool) or minutes <= 0:
                raise ConfigError(
                    f'{where}"end_timestamp.minutes_from_now" must be a positive number.'
                )
        elif isinstance(end, int) and not isinstance(end, bool):
            if end <= 0:
                raise ConfigError(f'{where}"end_timestamp" epoch must be a positive number.')
        else:
            raise ConfigError(
                f'{where}"end_timestamp" must be an epoch number or '
                '{"minutes_from_now": 30}.'
            )

    party = config.get("party")
    if party is not None:
        if not isinstance(party, dict):
            raise ConfigError(f'{where}"party" must be an object like {{"current": 1, "max": 4}}.')
        _check_unknown_keys(party, frozenset({"current", "max"}),
                            where=f'{where}"party": ')
        current, maximum = party.get("current"), party.get("max")
        if not isinstance(current, int) or not isinstance(maximum, int):
            raise ConfigError(f'{where}"party.current" and "party.max" must be whole numbers.')
        if current < 0 or maximum < 1 or current > maximum:
            raise ConfigError(f'{where}"party" needs 0 <= current <= max and max >= 1.')


def validate_config(config: dict) -> dict:
    """Validate a config dict and return it (client_id normalised to str)."""
    if not isinstance(config, dict):
        raise ConfigError("Config must be a JSON object.")
    _check_unknown_keys(config, CONFIG_KEYS)

    client_id = config.get("client_id")
    if client_id is None or str(client_id).strip() == "":
        raise ConfigError(
            '"client_id" is required. Create an application at '
            "https://discord.com/developers/applications and copy its Application ID."
        )
    if not str(client_id).strip().isdigit():
        raise ConfigError('"client_id" must contain digits only (your Application ID).')
    config["client_id"] = str(client_id).strip()

    _validate_activity_fields(config)

    autostop = config.get("autostop_minutes")
    if autostop is not None:
        if (not isinstance(autostop, (int, float)) or isinstance(autostop, bool)
                or not 0 <= autostop <= 43200):
            raise ConfigError(
                '"autostop_minutes" must be a number 0-43200 '
                "(0 or absent = never auto-stop)."
            )

    quiet = config.get("quiet_hours")
    if quiet is not None:
        if not isinstance(quiet, dict):
            raise ConfigError(
                '"quiet_hours" must be an object like {"enabled": true, '
                '"start": "23:00", "end": "07:00"}.')
        _check_unknown_keys(quiet, QUIET_KEYS, where='"quiet_hours": ')
        days = quiet.get("days")
        if days is not None:
            if (not isinstance(days, list) or not days or any(
                    isinstance(d, bool) or not isinstance(d, int)
                    or not 0 <= d <= 6 for d in days)):
                raise ConfigError(
                    '"quiet_hours.days" must be a non-empty list of weekday '
                    "numbers 0-6 (0=Sunday … 6=Saturday; omit it for every "
                    "day). The day is the day the window starts, so a "
                    "Friday 23:00-07:00 window covers Saturday morning.")
            quiet["days"] = sorted(set(days))
        if quiet.get("enabled"):
            start, end = parse_hhmm(quiet.get("start")), parse_hhmm(quiet.get("end"))
            if start is None or end is None:
                raise ConfigError(
                    '"quiet_hours" start/end must be 24-hour "HH:MM" '
                    '(e.g. "23:00" to "07:00").')
            if start == end:
                raise ConfigError(
                    '"quiet_hours" start and end must differ (equal = never '
                    "quiet; set enabled to false instead).")

    schedule = config.get("profile_schedule")
    if schedule is not None:
        if not isinstance(schedule, list) or len(schedule) > MAX_SCHEDULE:
            raise ConfigError(
                f'"profile_schedule" must be a list of at most {MAX_SCHEDULE} '
                'entries like {"time": "09:00", "profile": "work", '
                '"days": [1, 2, 3, 4, 5]}.')
        for i, entry in enumerate(schedule, 1):
            if not isinstance(entry, dict):
                raise ConfigError(f"Profile schedule entry {i} must be an object.")
            _check_unknown_keys(entry, SCHEDULE_KEYS,
                                where=f"Profile schedule entry {i}: ")
            if parse_hhmm(entry.get("time")) is None:
                raise ConfigError(
                    f'Profile schedule entry {i}: "time" must be 24-hour '
                    '"HH:MM" (e.g. "09:00").')
            entry["time"] = str(entry["time"]).strip()
            try:
                entry["profile"] = validate_profile_name(entry.get("profile"))
            except ConfigError as exc:
                raise ConfigError(
                    f'Profile schedule entry {i}: "profile" — {exc}') from exc
            days = entry.get("days")
            if days is not None:
                if (not isinstance(days, list) or not days or any(
                        isinstance(d, bool) or not isinstance(d, int)
                        or not 0 <= d <= 6 for d in days)):
                    raise ConfigError(
                        f'Profile schedule entry {i}: "days" must be a '
                        "non-empty list of weekday numbers 0-6 "
                        "(0=Sunday … 6=Saturday; omit it for every day).")
                entry["days"] = sorted(set(days))

    place = config.get("place")
    if place is not None:
        if not isinstance(place, dict):
            raise ConfigError(
                '"place" must be an object like {"city": "Delhi", '
                '"country": "India", "latitude": 28.61, "longitude": 77.21} '
                "(the dashboard city search fills it for you)."
            )
        _check_unknown_keys(place, PLACE_KEYS, where='"place": ')
        for field, limit in (("city", 80), ("country", 80), ("timezone", 64)):
            value = place.get(field)
            if value is not None and (not isinstance(value, str) or len(value) > limit):
                raise ConfigError(
                    f'"place.{field}" must be a string of at most {limit} characters.'
                )
        lat, lon = place.get("latitude"), place.get("longitude")
        if (lat is None) != (lon is None):
            raise ConfigError(
                '"place" needs both "latitude" and "longitude" '
                "(or neither) for {weather}/{temp}."
            )
        for field, value, bound in (("latitude", lat, 90), ("longitude", lon, 180)):
            if value is not None and (
                    isinstance(value, bool)
                    or not isinstance(value, (int, float))
                    or not -bound <= value <= bound):
                raise ConfigError(
                    f'"place.{field}" must be a number between {-bound} and {bound}.'
                )

    rotator = config.get("rotator")
    if rotator is not None:
        if not isinstance(rotator, dict):
            raise ConfigError('"rotator" must be an object with enabled/interval_seconds/entries.')
        _check_unknown_keys(rotator, ROTATOR_KEYS, where='"rotator": ')
        if "shuffle" in rotator and not isinstance(rotator["shuffle"], bool):
            raise ConfigError(
                '"rotator.shuffle" must be true or false (true = entries '
                "play in a fresh random order every cycle, each entry "
                "once per cycle).")
        interval = rotator.get("interval_seconds", 30)
        if not isinstance(interval, (int, float)) or isinstance(interval, bool) or interval < 5:
            raise ConfigError('"rotator.interval_seconds" must be a number >= 5 '
                              "(Discord rate-limits faster updates).")
        entries = rotator.get("entries") or []
        if rotator.get("enabled") and not entries:
            raise ConfigError('"rotator.entries" needs at least one entry when enabled.')
        if not isinstance(entries, list):
            raise ConfigError('"rotator.entries" must be a list of activity objects.')
        for i, entry in enumerate(entries, 1):
            if not isinstance(entry, dict):
                raise ConfigError(f"Rotator entry {i} must be an object.")
            if "client_id" in entry or "rotator" in entry:
                raise ConfigError(f'Rotator entry {i} cannot set "client_id" or "rotator".')
            _check_unknown_keys(entry, ACTIVITY_KEYS | {"duration_seconds"},
                                where=f"Rotator entry {i}: ")
            duration = entry.get("duration_seconds")
            if duration is not None and (
                    not isinstance(duration, (int, float))
                    or isinstance(duration, bool)
                    or not 5 <= duration <= 86400):
                raise ConfigError(
                    f'Rotator entry {i}: "duration_seconds" must be a number '
                    "5-86400 (how long this entry stays up; absent = "
                    "interval_seconds).")
            _validate_activity_fields(merge_entry(config, entry), where=f"Rotator entry {i}: ")

    return config


def merge_entry(base: dict, entry: dict) -> dict:
    """A rotator entry overrides the base config field-by-field."""
    merged = {k: v for k, v in base.items() if k != "rotator"}
    merged.update({k: v for k, v in entry.items() if k != "duration_seconds"})
    return merged


def load_config(path: Path) -> dict:
    """Load and validate a JSON config file."""
    if not path.exists():
        raise ConfigError(
            f"Config file not found: {path}\n"
            "Copy config.example.json to config.json and fill in your client_id, "
            "or run with --preset coding, --profile <name>, or the dashboard."
        )
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ConfigError(f"{path} is not valid JSON: {exc}") from exc
    return validate_config(data)


def save_config(path: Path, config: dict) -> None:
    """Atomically write config JSON (dashboard saves)."""
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(config, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


# ------------------------------------------------------------------ profiles

def _safe_name(name: str) -> str:
    name = Path(name).name.strip()
    if not name or name in (".", ".."):
        raise ConfigError(f"Invalid name: {name!r}")
    return name[:-5] if name.endswith(".json") else name


def list_profiles(profiles_dir: Path = PROFILES_DIR) -> list[str]:
    if not profiles_dir.exists():
        return []
    return sorted(p.stem for p in profiles_dir.glob("*.json"))


def load_profile(name: str, profiles_dir: Path = PROFILES_DIR) -> dict:
    return load_config(profiles_dir / f"{_safe_name(name)}.json")


MAX_PROFILE_NAME = 40  # same cap as cloud mode
_PROFILE_NAME_FORBIDDEN = set('/\\:*?"<>|')


def validate_profile_name(name) -> str:
    """Clean profile name for saving, or raise ConfigError saying why not.

    Mirrors cloud mode's 1-40 chars, plus what a filename cannot hold:
    path separators and Windows-reserved characters. A trailing ".json"
    is dropped so "work.json" and "work" are the same profile.
    """
    cleaned = str(name or "").strip()
    if cleaned.lower().endswith(".json"):
        cleaned = cleaned[:-5].strip()
    if not cleaned:
        raise ConfigError("Profile name is required.")
    if len(cleaned) > MAX_PROFILE_NAME:
        raise ConfigError(
            f"Profile name must be at most {MAX_PROFILE_NAME} characters.")
    if cleaned in (".", "..") or cleaned.startswith("."):
        raise ConfigError("Profile name cannot start with a dot.")
    bad = sorted({c for c in cleaned
                  if c in _PROFILE_NAME_FORBIDDEN or ord(c) < 32})
    if bad:
        raise ConfigError(
            "Profile name cannot contain: " + " ".join(repr(c) for c in bad))
    return cleaned


def save_profile(name: str, config: dict,
                 profiles_dir: Path = PROFILES_DIR) -> tuple[str, bool]:
    """Write `config` as profiles/<name>.json. Returns (name, created).

    Saving over an existing profile updates it in place — that is how a
    setup evolves. The config is validated first, so a profile on disk
    always loads.
    """
    cleaned = validate_profile_name(name)
    # The schedule is global automation, not part of a status snapshot:
    # it lives in the main config and survives every profile switch.
    config = {k: v for k, v in config.items() if k != "profile_schedule"}
    validated = validate_config(config)
    profiles_dir.mkdir(parents=True, exist_ok=True)
    path = profiles_dir / f"{cleaned}.json"
    created = not path.exists()
    save_config(path, validated)
    return cleaned, created


def delete_profile(name: str, profiles_dir: Path = PROFILES_DIR) -> str:
    """Remove profiles/<name>.json; ConfigError when it does not exist."""
    cleaned = validate_profile_name(name)
    path = profiles_dir / f"{cleaned}.json"
    if not path.exists():
        raise ConfigError(f"Profile not found: {cleaned}")
    path.unlink()
    return cleaned


def rename_profile(old_name: str, new_name: str,
                   profiles_dir: Path = PROFILES_DIR) -> tuple[str, str]:
    """Rename profiles/<old>.json to profiles/<new>.json.

    Refuses a missing source and an existing target — renaming must
    never silently overwrite another profile (save-under-same-name is
    the update path). A case-only rename (Work -> work) works even on
    case-insensitive filesystems via a temporary name.
    Returns (old, new) cleaned names.
    """
    old = validate_profile_name(old_name)
    new = validate_profile_name(new_name)
    if old == new:
        raise ConfigError(f'Profile is already named "{new}".')
    src = profiles_dir / f"{old}.json"
    dst = profiles_dir / f"{new}.json"
    if not src.exists():
        raise ConfigError(f"Profile not found: {old}")
    if dst.exists() and old.lower() != new.lower():
        raise ConfigError(
            f'Profile "{new}" already exists — pick another name '
            "(renaming never overwrites).")
    if old.lower() == new.lower():
        tmp = profiles_dir / f".rename-{old}.tmp.json"
        src.rename(tmp)
        try:
            tmp.rename(dst)
        except OSError:
            tmp.rename(src)  # put it back; never lose the profile
            raise
    else:
        src.rename(dst)
    return old, new


def duplicate_profile(old_name: str, new_name: str,
                      profiles_dir: Path = PROFILES_DIR) -> tuple[str, str]:
    """Copy profiles/<old>.json to profiles/<new>.json; both stay.

    Making a variant (Work -> Work2 to tweak) used to mean switching to
    it — changing the live status — editing, then saving under a new
    name. Duplicating touches neither the live status nor the profile
    schedule: scheduled switches keep pointing at the original, since a
    copy is a new setup, not a moved one. Refuses a missing source and
    an existing target — duplicating never overwrites another profile.
    The copy goes through load + save, so it is validated and carries no
    profile_schedule, like every saved profile. Returns (old, new).
    """
    old = validate_profile_name(old_name)
    new = validate_profile_name(new_name)
    if old == new:
        raise ConfigError(f'Profile is already named "{new}".')
    if not (profiles_dir / f"{old}.json").exists():
        raise ConfigError(f"Profile not found: {old}")
    if (profiles_dir / f"{new}.json").exists():
        raise ConfigError(
            f'Profile "{new}" already exists — pick another name '
            "(duplicating never overwrites).")
    save_profile(new, load_profile(old, profiles_dir), profiles_dir)
    return old, new


def renamed_schedule(schedule, old: str, new: str) -> tuple[list, int]:
    """Profile schedule with every reference to `old` pointing at `new`.

    Pure: returns (new_schedule, references_updated). Without this a
    rename would leave the schedule switching to a profile that no
    longer exists. Same semantics as cloud mode's renameProfile.
    """
    out, refs = [], 0
    for entry in schedule or []:
        entry = dict(entry) if isinstance(entry, dict) else entry
        if isinstance(entry, dict) and entry.get("profile") == old:
            entry["profile"] = new
            refs += 1
        out.append(entry)
    return out, refs


def renamed_boundary_key(key, old: str, new: str):
    """Rewrite a fired-boundary key ("2026-12-13 09:00 Work") for a rename.

    The key embeds the profile name; leaving it stale would make the
    same boundary look unfired and switch again right after a rename,
    breaking a manual switch that should stick until the next boundary.
    """
    if isinstance(key, str) and key.endswith(" " + old):
        return key[: -len(old)] + new
    return key


def schedule_without_profile(schedule, name: str) -> tuple[list, int]:
    """Profile schedule with every switch to `name` removed.

    Pure: returns (new_schedule, switches_removed). Deleting a profile
    must not leave the clock switching to a setup that no longer exists
    (reported as an error at every boundary, forever). Same semantics
    as cloud mode's deleteProfile.
    """
    kept, removed = [], 0
    for entry in schedule or []:
        if isinstance(entry, dict) and entry.get("profile") == name:
            removed += 1
        else:
            kept.append(entry)
    return kept, removed


def list_presets(presets_dir: Path = PRESETS_DIR) -> list[str]:
    if not presets_dir.exists():
        return []
    return sorted(p.stem for p in presets_dir.glob("*.json"))


def load_preset(name: str, presets_dir: Path = PRESETS_DIR) -> dict:
    """Raw preset dict (placeholder client_id; caller merges a real one in)."""
    path = presets_dir / f"{_safe_name(name)}.json"
    if not path.exists():
        raise ConfigError(f"Preset not found: {name}. Available: {', '.join(list_presets(presets_dir))}")
    return json.loads(path.read_text(encoding="utf-8"))



# ------------------------------------------------- backup (local <-> cloud)
#
# Cloud mode exports one JSON backup (config + profiles) in its own config
# schema; local mode uses a different schema for the same ideas. This bridge
# converts between them, so the SAME backup file moves a setup local -> cloud
# (import it in the cloud dashboard) and cloud -> local (import it here).
# Conversion is whitelist-based: unknown keys are dropped, never stored, and
# local-only secrets (join/spectate/match) and the client_id never enter a
# backup — importing keeps the Application ID already configured locally.
# Anything that cannot cross over exactly is reported as a warning instead
# of being silently changed or dropped.
BACKUP_FORMAT = "discord-custom-rpc-backup"  # same format cloud mode uses
BACKUP_VERSION = 1
MAX_BACKUP_PROFILES = 20  # cloud mode's profile cap
MAX_BACKUP_BYTES = 256 * 1024  # same cap cloud import enforces

_LOCAL_TO_CLOUD_PLATFORM = {
    "pc": "desktop", "desktop": "desktop", "xbox": "xbox",
    "playstation": "ps5", "ps5": "ps5", "ps4": "ps4",
    "nintendo switch": "embedded", "mobile": "android",
    "android": "android", "ios": "ios", "web": "desktop",
}
_CLOUD_TO_LOCAL_PLATFORM = {
    "desktop": None,  # local platform is a label; desktop adds no label
    "xbox": "Xbox", "ps5": "PlayStation", "ps4": "PlayStation",
    "meta_quest": "Meta Quest (VR)", "android": "Mobile", "ios": "Mobile",
    "samsung": "Samsung", "embedded": "Console",
}
_CLOUD_DEFAULT_NAME = "Xyz RPC"


def _warn(warnings: list[str], message: str) -> None:
    if message not in warnings:
        warnings.append(message)


def _activity_local_to_cloud(cfg: dict, warnings: list[str],
                             where: str) -> dict:
    """Convert the activity fields present in `cfg` to cloud schema.

    Only fields actually present are converted, so rotator entries keep
    their override-only meaning. The base config gets defaults filled in
    by the caller.
    """
    out: dict = {}
    if "activity_type" in cfg:
        out["type"] = cfg["activity_type"]
    if cfg.get("platform"):
        key = str(cfg["platform"]).strip().lower()
        mapped = _LOCAL_TO_CLOUD_PLATFORM.get(key)
        if mapped is None:
            mapped = "desktop"
            _warn(warnings, f'{where}platform label "{cfg["platform"]}" has '
                            "no cloud equivalent; exported as desktop.")
        elif key in ("nintendo switch", "web"):
            _warn(warnings, f'{where}platform "{cfg["platform"]}" is '
                            f"exported as {mapped} (cloud has no exact match).")
        out["platform"] = mapped
    for field in ("details", "state", "large_image", "large_text",
                  "small_image", "small_text", "stream_url"):
        if cfg.get(field):
            out[field] = cfg[field]
    if cfg.get("buttons"):
        out["buttons"] = [{"label": b["label"], "url": b["url"]}
                          for b in cfg["buttons"]]
    party = cfg.get("party")
    if party:
        out["party_current"] = party["current"]
        out["party_max"] = party["max"]
    if any(cfg.get(f) for f in ("party_id", "join_secret",
                                "spectate_secret", "match_secret")):
        _warn(warnings, f"{where}party_id / join / spectate / match secrets "
                        "are not exported (cloud has no equivalent, and "
                        "secrets never go in a backup file).")
    start = cfg.get("start_timestamp")
    if "start_timestamp" in cfg:
        out["timer"] = start is True or (
            isinstance(start, int) and not isinstance(start, bool))
        if isinstance(start, int) and not isinstance(start, bool):
            _warn(warnings, f"{where}elapsed timer restarts from zero in "
                            "cloud mode (a fixed start time cannot cross over).")
    end = cfg.get("end_timestamp")
    if isinstance(end, dict):
        minutes = float(end["minutes_from_now"])
        if minutes > 10080:
            _warn(warnings, f"{where}countdown clamped to 10080 minutes "
                            "(cloud maximum).")
            minutes = 10080
        out["countdown_minutes"] = int(minutes) if minutes == int(minutes) else minutes
    elif isinstance(end, int) and not isinstance(end, bool):
        remaining = end - time.time()
        if remaining > 0:
            out["countdown_minutes"] = max(1, math.ceil(remaining / 60))
            _warn(warnings, f"{where}fixed countdown end time exported as "
                            f"{out['countdown_minutes']} minutes from import.")
        else:
            _warn(warnings, f"{where}countdown end time is already past; "
                            "not exported.")
    return out


def _rotator_local_to_cloud(rotator: dict, warnings: list[str],
                            where: str) -> dict:
    entries = rotator.get("entries") or []
    if len(entries) > 20:
        raise ConfigError(
            f"{where}rotator has {len(entries)} entries; cloud mode keeps "
            "at most 20. Trim it before exporting a backup.")
    interval = rotator.get("interval_seconds", 30)
    if interval < 15:
        _warn(warnings, f"{where}rotator interval raised to 15s "
                        "(cloud minimum; changes land on its 2-minute heartbeat).")
        interval = 15
    out_entries = []
    for i, entry in enumerate(entries, 1):
        converted = _activity_local_to_cloud(
            entry, warnings, f"{where}rotator entry {i}: ")
        duration = entry.get("duration_seconds")
        if duration is not None:
            if duration < 15:
                _warn(warnings, f"{where}rotator entry {i}: duration raised "
                                "to 15s (cloud minimum).")
                duration = 15
            converted["duration_seconds"] = duration
        out_entries.append(converted)
    return {"enabled": bool(rotator.get("enabled")),
            "interval_seconds": interval,
            "entries": out_entries,
            "shuffle": bool(rotator.get("shuffle"))}


def local_to_cloud_config(config: dict, warnings: list[str],
                          where: str = "") -> dict:
    """One local config -> cloud-schema config (full, defaults filled)."""
    out = _activity_local_to_cloud(config, warnings, where)
    _warn(warnings, f'{where}activity name exported as "{_CLOUD_DEFAULT_NAME}" '
                    "— locally the name comes from your Discord app; rename "
                    "it in the cloud dashboard if needed.")
    cloud = {
        "name": _CLOUD_DEFAULT_NAME,
        "details": "", "state": "", "type": "playing", "platform": "desktop",
        "large_image": "", "large_text": "", "small_image": "",
        "small_text": "", "buttons": [], "timer": False,
        "countdown_minutes": 0, "stream_url": "",
        "rotator": {"enabled": False, "interval_seconds": 60,
                    "entries": [], "shuffle": False},
        "mode": "rpc",
        "custom_status": {"message": "", "emoji_name": "",
                          "emoji_id": "", "animated": False},
        "party_current": 0, "party_max": 0,
        "autostop_minutes": config.get("autostop_minutes") or 0,
        "quiet_hours": {"enabled": False, "start": "23:00", "end": "07:00",
                        "days": [0, 1, 2, 3, 4, 5, 6]},
        "place": {"city": "", "country": "", "timezone": "",
                  "latitude": None, "longitude": None},
        "profile_schedule": [],
    }
    cloud.update(out)
    quiet = config.get("quiet_hours")
    if quiet:
        cloud["quiet_hours"] = {
            "enabled": bool(quiet.get("enabled")),
            "start": quiet.get("start") or "23:00",
            "end": quiet.get("end") or "07:00",
            "days": quiet.get("days") or [0, 1, 2, 3, 4, 5, 6],
        }
    place = config.get("place")
    if place:
        cloud["place"] = {
            "city": place.get("city") or "",
            "country": place.get("country") or "",
            "timezone": place.get("timezone") or "",
            "latitude": place.get("latitude"),
            "longitude": place.get("longitude"),
        }
    if config.get("rotator"):
        cloud["rotator"] = _rotator_local_to_cloud(
            config["rotator"], warnings, where)
    if config.get("profile_schedule"):
        # Same shape in both modes; profile names travel as-is, so the
        # schedule fires only where a profile with that name exists.
        cloud["profile_schedule"] = json.loads(
            json.dumps(config["profile_schedule"]))
    return cloud


def _activity_cloud_to_local(cfg: dict, warnings: list[str],
                             where: str) -> dict:
    """Convert the activity fields present in a cloud config/entry."""
    out: dict = {}
    if cfg.get("mode") in ("custom", "both"):
        custom = cfg.get("custom_status") or {}
        message = str(custom.get("message") or "").strip()
        if cfg.get("mode") == "both":
            # Multi status is cloud-only: local IPC carries one activity,
            # so the game activity imports and the custom status cannot.
            _warn(warnings, f"{where}multi status (\"both\") imported as "
                            "the game activity only — local IPC shows one "
                            "activity, so the custom status"
                            + (f' "{message}"' if message else "")
                            + " was dropped"
                            + (", emoji included" if custom.get("emoji_name")
                               else "") + ".")
        else:
            if message:
                out["details"] = message[:MAX_TEXT]
            _warn(warnings, f"{where}custom status imported as a normal "
                            "activity (local IPC has no custom-status mode"
                            + (", emoji dropped" if custom.get("emoji_name")
                               else "") + ").")
    if "type" in cfg:
        out["activity_type"] = cfg["type"]
    if "platform" in cfg:
        label = _CLOUD_TO_LOCAL_PLATFORM.get(str(cfg["platform"]))
        if label:
            out["platform"] = label
    for field in ("details", "state", "large_image", "large_text",
                  "small_image", "small_text", "stream_url"):
        if cfg.get(field):
            # A custom-status message already claimed details; keep it.
            if field == "details" and "details" in out:
                continue
            out[field] = cfg[field]
    for field in ("large_image", "small_image"):
        if str(out.get(field) or "").startswith(("http://", "https://")):
            _warn(warnings, f"{where}{field} is an image URL — Discord "
                            "desktop may not render it locally; an art-asset "
                            "key from your app works best.")
    if cfg.get("buttons"):
        out["buttons"] = [{"label": b.get("label", ""), "url": b.get("url", "")}
                          for b in cfg["buttons"] if isinstance(b, dict)]
    party_max = cfg.get("party_max") or 0
    if isinstance(party_max, (int, float)) and party_max > 0:
        out["party"] = {"current": int(cfg.get("party_current") or 0),
                        "max": int(party_max)}
    if "timer" in cfg:
        out["start_timestamp"] = bool(cfg["timer"])
    countdown = cfg.get("countdown_minutes") or 0
    if isinstance(countdown, (int, float)) and countdown > 0:
        out["end_timestamp"] = {"minutes_from_now": countdown}
    return out


def cloud_to_local_config(cfg: dict, client_id: str, warnings: list[str],
                          where: str = "") -> dict:
    """One cloud-schema config -> validated local config.

    `client_id` is the Application ID already configured locally; a backup
    never carries one.
    """
    if not isinstance(cfg, dict):
        raise ConfigError(f"{where}config must be a JSON object.")
    name = str(cfg.get("name") or "").strip()
    if name and name != _CLOUD_DEFAULT_NAME:
        _warn(warnings, f'{where}activity name "{name}" is not imported — '
                        "locally the name comes from your Discord app.")
    out = _activity_cloud_to_local(cfg, warnings, where)
    out["client_id"] = client_id
    if cfg.get("autostop_minutes"):
        out["autostop_minutes"] = cfg["autostop_minutes"]
    quiet = cfg.get("quiet_hours") or {}
    if quiet.get("enabled"):
        converted = {"enabled": True,
                     "start": quiet.get("start") or "23:00",
                     "end": quiet.get("end") or "07:00"}
        days = quiet.get("days")
        if isinstance(days, list) and 0 < len(days) < 7:
            converted["days"] = days
        out["quiet_hours"] = converted
    place = cfg.get("place") or {}
    if any(place.get(f) for f in ("city", "country", "timezone")) or \
            place.get("latitude") is not None or place.get("longitude") is not None:
        converted = {f: place[f] for f in ("city", "country", "timezone")
                     if place.get(f)}
        lat, lon = place.get("latitude"), place.get("longitude")
        if lat is not None and lon is not None:
            converted["latitude"], converted["longitude"] = lat, lon
        elif lat is not None or lon is not None:
            _warn(warnings, f"{where}place has only one coordinate; "
                            "weather location dropped.")
        if converted:
            out["place"] = converted
    rotator = cfg.get("rotator") or {}
    if rotator.get("enabled") or rotator.get("entries"):
        entries = []
        for i, entry in enumerate(rotator.get("entries") or [], 1):
            if not isinstance(entry, dict):
                raise ConfigError(f"{where}rotator entry {i} must be an object.")
            converted = _activity_cloud_to_local(
                entry, warnings, f"{where}rotator entry {i}: ")
            if entry.get("duration_seconds") is not None:
                converted["duration_seconds"] = entry["duration_seconds"]
            entries.append(converted)
        converted_rotator = {
            "enabled": bool(rotator.get("enabled")),
            "interval_seconds": rotator.get("interval_seconds") or 60,
            "entries": entries,
        }
        if rotator.get("shuffle"):
            converted_rotator["shuffle"] = True
        out["rotator"] = converted_rotator
    if cfg.get("profile_schedule"):
        out["profile_schedule"] = cfg["profile_schedule"]
    return validate_config(out)


def make_backup(config: dict, profiles: dict[str, dict]) -> tuple[dict, list[str]]:
    """Backup dict (cloud schema) + conversion warnings.

    Raises ConfigError when the setup cannot cross over whole (more than
    20 profiles, a profile name cloud would refuse, an over-long rotator)
    rather than silently exporting a partial setup.
    """
    if len(profiles) > MAX_BACKUP_PROFILES:
        raise ConfigError(
            f"You have {len(profiles)} profiles; cloud mode keeps at most "
            f"{MAX_BACKUP_PROFILES}. Delete some before exporting a backup.")
    warnings: list[str] = []
    exported_profiles = {}
    for name, profile in sorted(profiles.items()):
        cleaned = validate_profile_name(name)
        exported_profiles[cleaned] = local_to_cloud_config(
            profile, warnings, where=f'Profile "{cleaned}": ')
    backup = {
        "format": BACKUP_FORMAT,
        "version": BACKUP_VERSION,
        "exported_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "config": local_to_cloud_config(config, warnings),
        "profiles": exported_profiles,
    }
    return backup, warnings


def parse_backup(data, client_id: str) -> tuple[dict, dict[str, dict], list[str]]:
    """Validate a backup (from cloud or local export) for local import.

    Returns (config, profiles, warnings) in local schema. All-or-nothing:
    any bad piece refuses the whole file with every reason listed.
    """
    if not isinstance(data, dict):
        raise ConfigError("Backup must be a JSON object.")
    if data.get("format") != BACKUP_FORMAT:
        raise ConfigError("Not an Xyz RPC backup file.")
    version = data.get("version")
    if not isinstance(version, int) or isinstance(version, bool) \
            or not 1 <= version <= BACKUP_VERSION:
        raise ConfigError(f"Unsupported backup version: {version}")
    if not isinstance(data.get("config"), dict):
        raise ConfigError("Backup has no config.")
    raw_profiles = data.get("profiles") or {}
    if not isinstance(raw_profiles, dict):
        raise ConfigError("Backup profiles must be an object.")
    if len(raw_profiles) > MAX_BACKUP_PROFILES:
        raise ConfigError(
            f"Backup has {len(raw_profiles)} profiles, max is "
            f"{MAX_BACKUP_PROFILES}.")
    warnings: list[str] = []
    errors: list[str] = []
    config = None
    try:
        config = cloud_to_local_config(data["config"], client_id, warnings)
    except ConfigError as exc:
        errors.append(f"config: {exc}")
    profiles: dict[str, dict] = {}
    for name, raw in raw_profiles.items():
        try:
            cleaned = validate_profile_name(name)
        except ConfigError as exc:
            errors.append(f'profile "{name}": {exc}')
            continue
        if cleaned in profiles:
            errors.append(f'profile "{cleaned}": duplicate name in backup.')
            continue
        try:
            profiles[cleaned] = cloud_to_local_config(
                raw, client_id, warnings, where=f'Profile "{cleaned}": ')
        except ConfigError as exc:
            errors.append(f'profile "{cleaned}": {exc}')
    if errors:
        raise ConfigError("Backup not imported — " + "; ".join(errors))
    return config, profiles, warnings


def collect_backup(config: dict,
                   profiles_dir: Path = PROFILES_DIR) -> tuple[dict, list[str]]:
    """Export the live config + every profile file as one backup."""
    profiles = {}
    for name in list_profiles(profiles_dir):
        try:
            profiles[name] = load_profile(name, profiles_dir)
        except ConfigError as exc:
            raise ConfigError(
                f'Profile "{name}" cannot be exported: {exc}') from exc
    return make_backup(config, profiles)


def apply_backup(data, client_id: str, config_path: Path,
                 profiles_dir: Path = PROFILES_DIR) -> tuple[dict, list[str]]:
    """Import a backup: replace config file + all profiles. Returns
    (config, warnings). Nothing is written unless the whole backup
    validates first."""
    config, profiles, warnings = parse_backup(data, client_id)
    profiles_dir.mkdir(parents=True, exist_ok=True)
    for old in profiles_dir.glob("*.json"):
        old.unlink()
    for name, profile in profiles.items():
        save_config(profiles_dir / f"{name}.json", profile)
    save_config(config_path, config)
    return config, warnings


# --------------------------------------------------------------- placeholders

def format_elapsed(seconds: float) -> str:
    seconds = max(0, int(seconds))
    h, rem = divmod(seconds, 3600)
    m, s = divmod(rem, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


def format_duration(seconds: float) -> str:
    """Compact duration like cloud mode: '5m', '1h 5m', '2d 3h'."""
    minutes = max(0, int(seconds // 60))
    if minutes < 60:
        return f"{minutes}m"
    hours = minutes // 60
    if hours < 24:
        return f"{hours}h {minutes % 60}m"
    return f"{hours // 24}d {hours % 24}h"


def parse_hhmm(value) -> int | None:
    """'23:00' -> minutes since midnight, or None when not 24h HH:MM."""
    match = re.fullmatch(r"(\d{1,2}):(\d{2})", str(value or "").strip())
    if not match:
        return None
    hour, minute = int(match.group(1)), int(match.group(2))
    return hour * 60 + minute if hour <= 23 and minute <= 59 else None


def in_quiet_hours(config: dict, now: float) -> bool:
    """True inside the quiet window (local time, same shape as cloud).

    start > end wraps midnight (23:00-07:00). Start inclusive, end
    exclusive, so the status returns exactly at `end`. Optional `days`
    (0=Sunday … 6=Saturday, absent = every day) picks which days the
    window *starts* on — a Friday 23:00-07:00 window covers Saturday
    morning, and Saturday night stays visible unless Saturday is listed.
    """
    quiet = config.get("quiet_hours") or {}
    if not quiet.get("enabled"):
        return False
    start, end = parse_hhmm(quiet.get("start")), parse_hhmm(quiet.get("end"))
    if start is None or end is None or start == end:
        return False
    moment = datetime.fromtimestamp(now)
    current = moment.hour * 60 + moment.minute
    if start < end:
        if not start <= current < end:
            return False
        start_day = (moment.weekday() + 1) % 7
    elif current >= start:
        start_day = (moment.weekday() + 1) % 7
    elif current < end:  # after midnight: the window started yesterday
        start_day = moment.weekday() % 7
    else:
        return False
    days = quiet.get("days")
    if days is None:
        return True
    valid = {d for d in days if isinstance(d, int) and not isinstance(d, bool)
             and 0 <= d <= 6} if isinstance(days, list) else set()
    return start_day in valid


def next_quiet_transition(config: dict, now: float) -> tuple[float, bool] | None:
    """Next quiet-hours boundary strictly after `now` (local time).

    Returns (epoch, hides) — hides=True when the status is about to
    disappear, False when it comes back — or None when quiet hours are
    off/invalid. The exact mirror of in_quiet_hours: at the start
    minute the status is already hidden, so the next boundary is the
    return; `days` names the day the window *starts*, so a weekdays-only
    window previews Friday night -> Saturday morning return, then
    Monday night for the next hide. Same semantics as cloud mode's
    nextQuietTransition.
    """
    quiet = config.get("quiet_hours") or {}
    if not quiet.get("enabled"):
        return None
    start, end = parse_hhmm(quiet.get("start")), parse_hhmm(quiet.get("end"))
    if start is None or end is None or start == end:
        return None
    days = quiet.get("days")
    valid = None
    if days is not None:
        valid = {d for d in days if isinstance(d, int)
                 and not isinstance(d, bool) and 0 <= d <= 6} \
            if isinstance(days, list) else set()
        if not valid:
            return None  # no start day ever matches: never quiet
    duration = (end - start) % 1440
    moment = datetime.fromtimestamp(now)
    best = None  # (epoch, hides)
    for offset in range(-1, 9):  # yesterday's window may still be open
        day = moment.date() + timedelta(days=offset)
        if valid is not None and (day.weekday() + 1) % 7 not in valid:
            continue
        hide = datetime(day.year, day.month, day.day,
                        start // 60, start % 60)
        show = hide + timedelta(minutes=duration)
        for boundary, hides in ((hide, True), (show, False)):
            epoch = boundary.timestamp()
            if epoch > now and (best is None or epoch < best[0]):
                best = (epoch, hides)
    return best


def due_schedule_entry(config: dict, now: float) -> tuple[str, str] | None:
    """Latest profile-schedule boundary at or before `now` (local time).

    Returns (boundary_key, profile_name) or None. The key names one
    concrete boundary ("2026-12-13 09:00 work"), so the engine can fire
    each boundary exactly once: a manual profile switch then sticks
    until the next boundary, while starting the app after a boundary
    catches up to the profile that should be live. Looks back 8 days,
    so a weekdays-only schedule still resolves on Sunday.
    """
    schedule = config.get("profile_schedule") or []
    if not schedule:
        return None
    moment = datetime.fromtimestamp(now)
    best = None  # (boundary datetime, profile)
    for entry in schedule:
        minutes = parse_hhmm(entry.get("time"))
        profile = entry.get("profile")
        if minutes is None or not profile:
            continue
        days = entry.get("days")
        valid = ({d for d in days if isinstance(d, int)
                  and not isinstance(d, bool) and 0 <= d <= 6}
                 if isinstance(days, list) else None)
        for back in range(8):
            day = moment.date().fromordinal(moment.date().toordinal() - back)
            weekday = (day.weekday() + 1) % 7  # 0=Sunday … 6=Saturday
            if valid is not None and weekday not in valid:
                continue
            boundary = datetime(day.year, day.month, day.day,
                                minutes // 60, minutes % 60)
            if boundary > moment:
                continue  # today's slot is still ahead; try yesterday
            if best is None or boundary >= best[0]:  # last listed wins ties
                best = (boundary, str(profile))
            break  # only this entry's most recent boundary can win
    if best is None:
        return None
    return f"{best[0]:%Y-%m-%d %H:%M} {best[1]}", best[1]


def next_schedule_entry(config: dict, now: float) -> tuple[float, str] | None:
    """Earliest profile-schedule boundary strictly after `now` (local).

    Returns (epoch, profile_name) or None — the mirror of
    due_schedule_entry, for showing when the next switch will land.
    A boundary exactly at `now` is already due, so it is not "next".
    Ties resolve like due_schedule_entry: the last listed entry wins,
    because that is the profile the engine will actually switch to.
    Looks ahead 8 days, so a weekdays-only schedule still resolves
    on Friday evening.
    """
    schedule = config.get("profile_schedule") or []
    if not schedule:
        return None
    moment = datetime.fromtimestamp(now)
    best = None  # (boundary datetime, profile)
    for entry in schedule:
        minutes = parse_hhmm(entry.get("time"))
        profile = entry.get("profile")
        if minutes is None or not profile:
            continue
        days = entry.get("days")
        valid = ({d for d in days if isinstance(d, int)
                  and not isinstance(d, bool) and 0 <= d <= 6}
                 if isinstance(days, list) else None)
        for ahead in range(8):
            day = moment.date().fromordinal(moment.date().toordinal() + ahead)
            weekday = (day.weekday() + 1) % 7  # 0=Sunday … 6=Saturday
            if valid is not None and weekday not in valid:
                continue
            boundary = datetime(day.year, day.month, day.day,
                                minutes // 60, minutes % 60)
            if boundary <= moment:
                continue  # already due/past; try the next matching day
            if best is None or boundary <= best[0]:  # last listed wins ties
                best = (boundary, str(profile))
            break  # only this entry's soonest boundary can win
    if best is None:
        return None
    return best[0].timestamp(), best[1]


def _day_label(epoch: float, now: float) -> str:
    """'today' / 'tomorrow' / weekday name for a boundary epoch."""
    moment = datetime.fromtimestamp(now)
    boundary = datetime.fromtimestamp(epoch)
    delta_days = (boundary.date() - moment.date()).days
    return ("today" if delta_days == 0 else
            "tomorrow" if delta_days == 1 else
            boundary.strftime("%A"))


def _wait_label(seconds: float) -> str:
    """Compact wait: '3h 12m', '45m', '2d 3h', 'under a minute'."""
    seconds = max(0, int(seconds))
    hours, minutes = seconds // 3600, (seconds % 3600) // 60
    return (f"{hours // 24}d {hours % 24}h" if hours >= 24 else
            f"{hours}h {minutes}m" if hours else
            f"{minutes}m" if minutes else "under a minute")


def format_next_switch(epoch: float, profile: str, now: float) -> str:
    """One-line preview: 'chill at 18:00 today (in 3h 12m)'."""
    boundary = datetime.fromtimestamp(epoch)
    return (f"{profile} at {boundary:%H:%M} {_day_label(epoch, now)} "
            f"(in {_wait_label(epoch - now)})")


def format_quiet_transition(epoch: float, hides: bool, now: float) -> str:
    """One-line preview: 'status hides at 23:00 today (in 5h 10m)'."""
    boundary = datetime.fromtimestamp(epoch)
    verb = "hides" if hides else "returns"
    return (f"status {verb} at {boundary:%H:%M} {_day_label(epoch, now)} "
            f"(in {_wait_label(epoch - now)})")


def autostop_deadline(config: dict, session_start: float) -> float | None:
    """Epoch when AutoStop fires, or None when it is off/invalid.

    The clock runs from the session start (engine start locally,
    started_at in cloud mode) — editing autostop_minutes mid-session
    moves the deadline against that same start, so lowering it below
    the time already elapsed makes the deadline already past. Same
    semantics as cloud mode's autostopDeadline.
    """
    minutes = config.get("autostop_minutes")
    if (not isinstance(minutes, (int, float))
            or isinstance(minutes, bool)
            or not 0 < minutes <= 43200):
        return None
    return session_start + minutes * 60


def format_autostop(deadline: float, now: float) -> str:
    """One-line preview: 'status stops at 14:30 today (in 1h 5m)'.

    A deadline already past (autostop lowered mid-session) says so
    instead of counting negative minutes: the engine stops on its
    next check. Beyond a week the date is named, since a weekday
    alone would be ambiguous at the 30-day maximum.
    """
    if deadline <= now:
        return ("AutoStop time has passed — "
                "status stops on the next check")
    boundary = datetime.fromtimestamp(deadline)
    delta_days = (boundary.date() - datetime.fromtimestamp(now).date()).days
    when = (_day_label(deadline, now) if delta_days <= 6
            else f"on {boundary:%Y-%m-%d}")
    return (f"status stops at {boundary:%H:%M} {when} "
            f"(in {_wait_label(deadline - now)})")


def _parse_date(value: str) -> date | None:
    return _valid_date(value)


def weather_label(code) -> str:
    """WMO weather code (Open-Meteo) -> short human label, same as cloud."""
    try:
        c = int(code)
    except (TypeError, ValueError):
        return ""
    if c == 0:
        return "Clear sky"
    if c in (1, 2):
        return "Partly cloudy"
    if c == 3:
        return "Overcast"
    if c in (45, 48):
        return "Fog"
    if c in (51, 53, 55, 56, 57):
        return "Drizzle"
    if c in (61, 63, 65, 66, 67, 80, 81, 82):
        return "Rain"
    if c in (71, 73, 75, 77, 85, 86):
        return "Snow"
    if c in (95, 96, 99):
        return "Thunderstorm"
    return ""


def fetch_weather(latitude: float, longitude: float, opener=None) -> dict:
    """Live weather from Open-Meteo (free, no key), same call as cloud mode.

    Returns {"weather": label, "temp": "31°C"}; either may be empty when
    the API omits it — never a fake value. Raises on network/HTTP errors;
    the cache turns that into empty placeholders.
    """
    query = urllib.parse.urlencode({
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m,weather_code",
    })
    request = urllib.request.Request(
        f"https://api.open-meteo.com/v1/forecast?{query}",
        headers={"User-Agent": f"xyz-rpc/{VERSION}"},
    )
    open_url = opener or urllib.request.urlopen
    with open_url(request, timeout=5) as response:
        current = (json.loads(response.read().decode("utf-8")) or {}).get("current") or {}
    temp = current.get("temperature_2m")
    return {
        "weather": weather_label(current.get("weather_code")),
        # floor(x + 0.5) matches cloud's Math.round, incl. negative temps.
        "temp": f"{math.floor(temp + 0.5)}°C"
                if isinstance(temp, (int, float)) and not isinstance(temp, bool) else "",
    }


class WeatherCache:
    """30-minute weather cache that never blocks the engine tick.

    get() returns the cached value immediately (empty on first use) and
    refreshes in a background thread when stale, so a slow network can
    never stall presence updates or the dashboard. A failed fetch caches
    empty for 5 minutes instead of hammering the API while offline.
    The fetcher and clock are injectable for tests.
    """

    TTL = 30 * 60        # seconds a successful fetch stays fresh
    RETRY_TTL = 5 * 60   # seconds before retrying after a failure

    def __init__(self, fetcher=None, clock=time.time):
        self._fetcher = fetcher or fetch_weather
        self._clock = clock
        self._lock = threading.Lock()
        self._entries: dict[tuple, dict] = {}   # (lat, lon) -> {at, data, ok}
        self._refreshing: set[tuple] = set()

    def get(self, latitude: float, longitude: float) -> dict:
        key = (latitude, longitude)
        now = self._clock()
        with self._lock:
            entry = self._entries.get(key)
            fresh = entry is not None and now - entry["at"] < (
                self.TTL if entry["ok"] else self.RETRY_TTL)
            if not fresh and key not in self._refreshing:
                self._refreshing.add(key)
                threading.Thread(target=self._refresh, args=key, daemon=True,
                                 name="weather-refresh").start()
            return dict(entry["data"]) if entry else {"weather": "", "temp": ""}

    def _refresh(self, latitude: float, longitude: float) -> None:
        try:
            data, ok = self._fetcher(latitude, longitude), True
        except Exception:
            data, ok = {"weather": "", "temp": ""}, False
        with self._lock:
            self._entries[(latitude, longitude)] = {
                "at": self._clock(), "data": data, "ok": ok}
            self._refreshing.discard((latitude, longitude))


def placeholder_ctx(config: dict, weather_cache: WeatherCache | None = None,
                    extra_texts=()) -> dict:
    """City/country/weather/temp values for render_placeholders.

    Weather is only fetched when a rendered field actually uses
    {weather}/{temp} and the config place has coordinates — same rule
    as cloud mode. extra_texts (rotator entries) also count, so the
    cache is warm before an entry that needs weather rotates in.
    Anything unavailable stays empty, never faked.
    """
    place = config.get("place") or {}
    ctx = {"city": place.get("city") or "", "country": place.get("country") or "",
           "weather": "", "temp": ""}
    if weather_cache is None:
        return ctx
    lat, lon = place.get("latitude"), place.get("longitude")
    if lat is None or lon is None:
        return ctx
    text = " ".join([str(config.get(f) or "") for f in
                     ("details", "state", "large_text", "small_text")]
                    + [str(t or "") for t in extra_texts])
    if "{weather}" in text or "{temp}" in text:
        ctx.update(weather_cache.get(lat, lon))
    return ctx


def render_placeholders(text: str, now: float, session_start: float,
                        ctx: dict | None = None) -> str:
    """Replace dynamic placeholders in a details/state string.

    Same set and wording as cloud mode, in local time: {time} {date}
    {day} {greeting} {elapsed} {uptime} {session}
    {countdown:YYYY-MM-DD} {countup:YYYY-MM-DD} {age:YYYY-MM-DD}
    {random:a,b,c} {city} {country} {weather} {temp}. {elapsed} keeps
    its clock format ("1:05:00"); {uptime}/{session} use the compact
    cloud format ("1h 5m"). {random:...} is deterministic per 2-minute
    bucket (same hash as cloud) so the status does not flicker between
    re-posts. ctx carries city/country/weather/temp (see
    placeholder_ctx); anything missing renders empty, never a fake
    value — same for an invalid date.
    """
    if "{" not in text:
        return text
    moment = datetime.fromtimestamp(now)
    today = moment.date()
    hour = moment.hour
    greeting = ("Good night" if hour < 5 else "Good morning" if hour < 12
                else "Good afternoon" if hour < 17
                else "Good evening" if hour < 21 else "Good night")
    bucket = int(now // 120)

    def random_pick(match: re.Match) -> str:
        options = [s.strip() for s in match.group(1).split(",") if s.strip()]
        if not options:
            return ""
        h = bucket
        for ch in match.group(1):
            h = (h * 31 + ord(ch)) & 0xFFFFFFFF
        return options[h % len(options)]

    def countdown(match: re.Match) -> str:
        target = _parse_date(match.group(1))
        if target is None:
            return ""
        days = (target - today).days
        return f"{days} days left" if days > 0 else "today" if days == 0 \
            else f"{-days} days ago"

    def countup(match: re.Match) -> str:
        target = _parse_date(match.group(1))
        if target is None:
            return ""
        days = (today - target).days
        return f"{days} days" if days > 0 else "0 days"

    def age(match: re.Match) -> str:
        birth = _parse_date(match.group(1))
        if birth is None:
            return ""
        years = today.year - birth.year - (
            (today.month, today.day) < (birth.month, birth.day))
        return str(max(0, years))

    text = re.sub(r"\{random:([^}]*)\}", random_pick, text)
    text = re.sub(r"\{countdown:(\d{4}-\d{2}-\d{2})\}", countdown, text)
    text = re.sub(r"\{countup:(\d{4}-\d{2}-\d{2})\}", countup, text)
    text = re.sub(r"\{age:(\d{4}-\d{2}-\d{2})\}", age, text)
    uptime = format_duration(now - session_start)
    text = (text
            .replace("{time}", moment.strftime("%H:%M"))
            .replace("{date}", moment.strftime("%Y-%m-%d"))
            .replace("{day}", moment.strftime("%A"))
            .replace("{greeting}", greeting)
            .replace("{elapsed}", format_elapsed(now - session_start))
            .replace("{uptime}", uptime)
            .replace("{session}", uptime))
    # Place/weather last, so braces inside a city name can't expand.
    ctx = ctx or {}
    text = (text
            .replace("{city}", ctx.get("city") or "")
            .replace("{country}", ctx.get("country") or "")
            .replace("{weather}", ctx.get("weather") or "")
            .replace("{temp}", ctx.get("temp") or ""))
    # An empty render (bad date) must not leave double spaces behind.
    return re.sub(r"\s{2,}", " ", text).strip()


def with_platform(details: str | None, platform: str | None) -> str | None:
    """Append a platform label to details, e.g. 'In a match · Xbox'."""
    if not platform:
        return details
    if not details:
        return platform
    if platform.lower() in details.lower():
        return details
    return f"{details} · {platform}"[:MAX_TEXT]


# ------------------------------------------------------------------ activity

def build_activity(config: dict, now: float | None = None,
                   session_start: float | None = None,
                   ctx: dict | None = None) -> dict:
    """Turn a validated config into pypresence update() keyword arguments.

    ctx carries {city}/{country}/{weather}/{temp} values; without one,
    city/country come from the config place and weather/temp stay empty
    (the engine passes a live ctx from its WeatherCache).
    """
    now = time.time() if now is None else now
    session_start = now if session_start is None else session_start
    if ctx is None:
        ctx = placeholder_ctx(config)
    activity: dict = {}

    # Cap AFTER placeholder rendering: a valid 128-char config can expand
    # past Discord's limit ("{date}" is 6 chars, "2026-12-12" is 10), and
    # an over-long update is rejected, which would loop the reconnect.
    details = with_platform(config.get("details"), config.get("platform"))
    if details:
        rendered = render_placeholders(details, now, session_start, ctx)[:MAX_TEXT]
        if rendered:  # a placeholder-only line can render empty; omit it
            activity["details"] = rendered
    for field in ("state", "large_image", "large_text", "small_image", "small_text"):
        if config.get(field):
            value = config[field]
            if field in ("state", "large_text", "small_text"):
                value = render_placeholders(value, now, session_start, ctx)[:MAX_TEXT]
                if not value:
                    continue
            activity[field] = value

    activity_type = config.get("activity_type", "playing")
    if activity_type != "playing":
        code = ACTIVITY_TYPES[activity_type]
        activity["activity_type"] = _ActivityType(code) if _ActivityType else code
    if activity_type == "streaming" and config.get("stream_url"):
        activity["url"] = config["stream_url"]

    buttons = config.get("buttons") or []
    if buttons:
        activity["buttons"] = [{"label": b["label"], "url": b["url"]} for b in buttons]

    start = config.get("start_timestamp")
    if start is True:
        activity["start"] = int(session_start)
    elif isinstance(start, int) and not isinstance(start, bool):
        activity["start"] = start

    end = config.get("end_timestamp")
    if isinstance(end, dict):
        activity["end"] = int(session_start + float(end["minutes_from_now"]) * 60)
    elif isinstance(end, int) and not isinstance(end, bool):
        activity["end"] = end

    party = config.get("party")
    if party:
        activity["party_size"] = [party["current"], party["max"]]
    if config.get("party_id"):
        activity["party_id"] = config["party_id"]
    for field, key in (("join_secret", "join"), ("spectate_secret", "spectate"),
                       ("match_secret", "match")):
        if config.get(field):
            activity[key] = config[field]

    return activity


def _mulberry32(seed: int):
    """Tiny deterministic PRNG. The cloud worker and both dashboards run
    the identical algorithm, so a shuffled cycle's order is a pure
    function of (seed, cycle number) everywhere — no stored state, and
    the stateless cloud heartbeat agrees with the dashboard preview."""
    state = seed & 0xFFFFFFFF

    def next_float() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return next_float


def shuffle_order(count: int, cycle_index: int, seed: int = 0) -> list[int]:
    """Entry order for one shuffled cycle: a permutation of range(count),
    different every cycle, each entry exactly once. The first entry is
    never the previous cycle's last (that would look like the rotator
    got stuck on one status for double its duration)."""
    if count <= 1:
        return list(range(count))

    def raw(cycle: int) -> list[int]:
        rng = _mulberry32((seed & 0xFFFFFFFF)
                          ^ ((cycle * 0x9E3779B1) & 0xFFFFFFFF))
        order = list(range(count))
        for i in range(count - 1, 0, -1):
            j = int(rng() * (i + 1))
            order[i], order[j] = order[j], order[i]
        return order

    order = raw(cycle_index)
    if cycle_index > 0:
        # Previous cycle's last entry. Its boundary swap only ever
        # touched the first two slots, so for count > 2 the raw last
        # stands; for count == 2 the adjusted order is always cycle 0's
        # (plain alternation — shuffling two entries can do no more).
        prev_last = raw(cycle_index - 1)[-1] if count > 2 else raw(0)[-1]
        if order[0] == prev_last:
            order[0], order[1] = order[1], order[0]
    return order


class Rotator:
    """Cycles through activity entries. Pure logic.

    Each entry stays up for its own "duration_seconds" when set, else the
    rotator's interval_seconds — so one status can flash for 10s and the
    next hold for 5 minutes in the same cycle. With "shuffle": true the
    entries play in a fresh random order every cycle (each entry once
    per cycle, durations follow their entry); the seed is the session
    start, so a restart deals a new shuffle.
    """

    def __init__(self, base_config: dict, seed: int = 0):
        rotator = base_config.get("rotator") or {}
        self.enabled = bool(rotator.get("enabled")) and bool(rotator.get("entries"))
        self.shuffle = bool(rotator.get("shuffle"))
        self.seed = int(seed)
        self.interval = float(rotator.get("interval_seconds", 30))
        raw = rotator.get("entries") or []
        self.entries = [merge_entry(base_config, e) for e in raw]
        self.durations = [float(e.get("duration_seconds") or self.interval)
                          for e in raw]
        self.cycle = sum(self.durations)

    def order_at(self, elapsed: float) -> list[int]:
        """Entry indices in play order for the cycle containing `elapsed`."""
        if not self.shuffle or len(self.entries) <= 1 or self.cycle <= 0:
            return list(range(len(self.entries)))
        return shuffle_order(len(self.entries),
                             int(max(0.0, elapsed) // self.cycle), self.seed)

    def index_at(self, elapsed: float) -> int:
        if not self.entries or self.cycle <= 0:
            return 0
        position = max(0.0, elapsed) % self.cycle
        order = self.order_at(elapsed)
        for i in order:
            if position < self.durations[i]:
                return i
            position -= self.durations[i]
        return order[-1]  # float dust at the cycle boundary

    def config_at(self, base_config: dict, elapsed: float) -> dict:
        if not self.enabled:
            return base_config
        return self.entries[self.index_at(elapsed)]

    def seconds_until_next(self, elapsed: float) -> float:
        if not self.entries or self.cycle <= 0:
            return self.interval
        position = max(0.0, elapsed) % self.cycle
        for i in self.order_at(elapsed):
            if position < self.durations[i]:
                return self.durations[i] - position
            position -= self.durations[i]
        return self.durations[self.order_at(elapsed)[-1]]


# -------------------------------------------------------------------- engine

class PresenceEngine:
    """Owns the Discord connection; shared by the CLI loop and the dashboard.

    Thread-safe. The presence factory and clock are injectable for tests.
    Updates are only sent when the rendered activity actually changes, so
    placeholders refresh each tick without spamming Discord.
    """

    def __init__(self, config: dict, presence_factory=None, clock=time.time,
                 weather_cache: WeatherCache | None = None,
                 profile_loader=None, on_schedule_switch=None):
        self._lock = threading.Lock()
        self._factory = presence_factory or (lambda cid: Presence(cid))
        self._clock = clock
        # Profile schedule: loader(name) -> config dict; the switch
        # callback persists the new config (must not call the engine).
        self._profile_loader = profile_loader
        self._on_schedule_switch = on_schedule_switch
        self._schedule_fired: str | None = None
        self.scheduled_profile: str | None = None
        self.schedule_error: str | None = None
        self._weather = weather_cache or WeatherCache(clock=clock)
        self.config = validate_config(json.loads(json.dumps(config)))
        self.rpc = None
        self.connected = False
        self.running = False
        self.auto_stopped = False
        self.quiet = False
        self.last_error: str | None = None
        self.session_start = clock()
        self._last_sent: dict | None = None
        self._next_retry = 0.0
        self._thread: threading.Thread | None = None

    # -- state ---------------------------------------------------------
    def status(self) -> dict:
        with self._lock:
            now = self._clock()
            activity = self._current_activity(now)
            rotator = Rotator(self.config, seed=int(self.session_start))
            return {
                "version": VERSION,
                "running": self.running,
                "connected": self.connected,
                "auto_stopped": self.auto_stopped,
                "autostop_minutes": self.config.get("autostop_minutes") or 0,
                "autostop_next": (
                    {"at": deadline,
                     "in_seconds": round(deadline - now, 1),
                     "overdue": deadline <= now,
                     "label": format_autostop(deadline, now)}
                    if self.running and (deadline := autostop_deadline(
                        self.config, self.session_start)) is not None
                    else None),
                "quiet": self.running and in_quiet_hours(self.config, now),
                "quiet_hours": self.config.get("quiet_hours") or
                    {"enabled": False, "start": "23:00", "end": "07:00"},
                "quiet_next": (
                    {"hides": qn[1], "at": qn[0],
                     "in_seconds": round(qn[0] - now, 1),
                     "label": format_quiet_transition(qn[0], qn[1], now)}
                    if (qn := next_quiet_transition(self.config, now))
                    else None),
                "profile_schedule": self.config.get("profile_schedule") or [],
                "scheduled_profile": self.scheduled_profile,
                "next_scheduled_switch": (
                    {"profile": nxt[1], "at": nxt[0],
                     "in_seconds": round(nxt[0] - now, 1),
                     "label": format_next_switch(nxt[0], nxt[1], now)}
                    if (nxt := next_schedule_entry(self.config, now))
                    else None),
                "schedule_error": self.schedule_error,
                "last_error": self.schedule_error or self.last_error,
                "activity": {k: (v.name.lower() if hasattr(v, "name") else v)
                             for k, v in activity.items()},
                "rotator": {
                    "enabled": rotator.enabled,
                    "shuffle": rotator.shuffle,
                    "order": (rotator.order_at(now - self.session_start)
                              if rotator.enabled else None),
                    "interval_seconds": rotator.interval,
                    "entries": len(rotator.entries),
                    "durations": rotator.durations,
                    "cycle_seconds": rotator.cycle,
                    "index": rotator.index_at(now - self.session_start) if rotator.enabled else None,
                    "next_in_seconds": (round(rotator.seconds_until_next(
                        now - self.session_start), 1) if rotator.enabled else None),
                },
            }

    def _current_activity(self, now: float) -> dict:
        rotator = Rotator(self.config, seed=int(self.session_start))
        effective = rotator.config_at(self.config, now - self.session_start)
        entry_texts = [e.get(f) for e in rotator.entries
                       for f in ("details", "state", "large_text", "small_text")]
        ctx = placeholder_ctx(effective, self._weather, entry_texts)
        return build_activity(effective, now=now,
                              session_start=self.session_start, ctx=ctx)

    # -- control -------------------------------------------------------
    def apply_config(self, config: dict) -> None:
        config = validate_config(json.loads(json.dumps(config)))
        with self._lock:
            if config["client_id"] != self.config["client_id"]:
                self._close_locked()
            if (config.get("profile_schedule")
                    != self.config.get("profile_schedule")):
                # Edited schedule: re-evaluate from scratch, so the
                # profile that should be live now catches up at once.
                # An unchanged schedule keeps its fired boundary, which
                # is what lets a manual switch stick until the next one.
                self._schedule_fired = None
            self.config = config
            self._last_sent = None  # force resend on next tick

    def note_profile_renamed(self, old: str, new: str) -> int:
        """Follow a profile rename in the live schedule; returns refs fixed.

        Deliberately NOT apply_config: the activity did not change (no
        resend), and the fired boundary must stay fired under its new
        name so a manual switch keeps sticking until the next boundary.
        """
        with self._lock:
            schedule, refs = renamed_schedule(
                self.config.get("profile_schedule"), old, new)
            if refs:
                self.config["profile_schedule"] = schedule
            self._schedule_fired = renamed_boundary_key(
                self._schedule_fired, old, new)
            if self.scheduled_profile == old:
                self.scheduled_profile = new
            return refs

    def note_profile_deleted(self, name: str,
                             now: float | None = None) -> int:
        """Drop a deleted profile's scheduled switches; returns count.

        Deliberately NOT apply_config: the live status is untouched (no
        resend), and the current boundary of the remaining schedule is
        marked fired — otherwise removing the latest boundary would make
        the previous one look unfired and the status would jump to that
        profile the moment you delete this one. Deleting is a manual
        action: the current status sticks until the next boundary.
        """
        with self._lock:
            schedule, removed = schedule_without_profile(
                self.config.get("profile_schedule"), name)
            if removed:
                if schedule:
                    self.config["profile_schedule"] = schedule
                else:
                    self.config.pop("profile_schedule", None)
                due = due_schedule_entry(
                    self.config, self._clock() if now is None else now)
                self._schedule_fired = due[0] if due else None
            if self.scheduled_profile == name:
                self.scheduled_profile = None
            return removed

    def _apply_due_schedule(self, now: float) -> None:
        """Switch to the scheduled profile when a boundary passes.

        Caller holds the lock. Runs before the quiet-hours check, so a
        switch inside quiet hours still lands (hidden) and the status
        returns wearing the new profile. A missing/broken profile is
        reported once per boundary and the current status stays.
        """
        due = due_schedule_entry(self.config, now)
        if due is None or due[0] == self._schedule_fired:
            return
        self._schedule_fired = due[0]  # fire once, even on failure
        name = due[1]
        if self._profile_loader is None:
            self.schedule_error = (f'Profile schedule: cannot switch to '
                                   f'"{name}" (no profile loader).')
            return
        try:
            profile = self._profile_loader(name)
            merged = dict(profile)
            schedule = self.config.get("profile_schedule")
            if schedule:
                merged["profile_schedule"] = schedule
            else:
                merged.pop("profile_schedule", None)
            merged = validate_config(json.loads(json.dumps(merged)))
        except Exception as exc:  # missing file, bad JSON, invalid config
            self.schedule_error = f"Profile schedule: {exc}"
            return
        if merged["client_id"] != self.config["client_id"]:
            self._close_locked()
        self.config = merged
        self.scheduled_profile = name
        self.schedule_error = None
        self._last_sent = None  # force resend on next tick
        if self._on_schedule_switch is not None:
            try:
                self._on_schedule_switch(merged, name)
            except Exception:
                pass  # persistence must never kill the presence loop

    def start(self, background: bool = True) -> None:
        with self._lock:
            if self.running:
                return
            self.running = True
            self.auto_stopped = False
            self.session_start = self._clock()
            self._last_sent = None
        if background and (self._thread is None or not self._thread.is_alive()):
            self._thread = threading.Thread(target=self._loop, daemon=True,
                                            name="presence-engine")
            self._thread.start()

    def stop(self) -> None:
        with self._lock:
            self._stop_locked()

    def _stop_locked(self) -> None:
        self.running = False
        self.quiet = False
        if self.rpc is not None:
            try:
                self.rpc.clear()
            except Exception:
                pass
        self._close_locked()

    def _close_locked(self) -> None:
        if self.rpc is not None:
            try:
                self.rpc.close()
            except Exception:
                pass
        self.rpc = None
        self.connected = False
        self._last_sent = None

    # -- loop ----------------------------------------------------------
    def _loop(self) -> None:
        while True:
            with self._lock:
                running = self.running
            if not running:
                return
            self.tick()
            time.sleep(1)

    def tick(self, now: float | None = None) -> None:
        """One engine step: connect if needed, send activity if changed."""
        now = self._clock() if now is None else now
        with self._lock:
            if not self.running:
                return
            autostop = self.config.get("autostop_minutes") or 0
            if autostop and now - self.session_start >= autostop * 60:
                # AutoStop (cloud parity): clear the status and stop, even
                # mid-retry — the limit is on wall time since start.
                self.auto_stopped = True
                self._stop_locked()
                return
            self._apply_due_schedule(now)
            if in_quiet_hours(self.config, now):
                # Quiet hours: hide the status, keep running — it comes
                # back by itself when the window ends.
                if not self.quiet:
                    self.quiet = True
                    if self.rpc is not None and self._last_sent is not None:
                        try:
                            self.rpc.clear()
                        except Exception:
                            pass
                    self._last_sent = None
                return
            self.quiet = False
            if now < self._next_retry:
                return
            try:
                if self.rpc is None:
                    self.rpc = self._factory(self.config["client_id"])
                    self.rpc.connect()
                    self.connected = True
                    self.last_error = None
                    self._last_sent = None
                activity = self._current_activity(now)
                if activity != self._last_sent:
                    self.rpc.update(**activity)
                    self._last_sent = activity
            except InvalidID:
                self.last_error = ("Discord rejected the client_id. "
                                   "Check the Application ID in your config.")
                self.running = False
                self._close_locked()
            except Exception as exc:  # Discord closed / not started yet
                self.last_error = f"Discord not reachable ({type(exc).__name__}). Retrying…"
                self._close_locked()
                self._next_retry = now + RECONNECT_DELAY


def run(config: dict, config_path: Path | None = None) -> int:
    """CLI loop with hot-reload: edit the config file, activity updates live."""
    if Presence is None:
        print("pypresence is not installed. Run: pip install -r requirements.txt",
              file=sys.stderr)
        return 1
    persist = config_path is not None and config_path.resolve().parent not in (
        PROFILES_DIR.resolve(), PRESETS_DIR.resolve())
    mtime = config_path.stat().st_mtime if config_path and config_path.exists() else None

    def _persist_switch(new_config, _name):
        nonlocal mtime
        if persist:
            save_config(config_path, new_config)
            mtime = config_path.stat().st_mtime  # our own write, not an edit

    engine = PresenceEngine(config, profile_loader=load_profile,
                            on_schedule_switch=_persist_switch)
    engine.start(background=False)
    print(f"Xyz RPC v{VERSION} — press Ctrl+C to stop.")
    deadline = autostop_deadline(engine.config, engine.session_start)
    if deadline is not None:
        print(f"AutoStop: {format_autostop(deadline, time.time())}.")
    if config_path:
        print(f"Watching {config_path} — edits apply automatically.")
    last_status = None
    try:
        while engine.running:
            engine.tick()
            status = (engine.connected,
                      engine.schedule_error or engine.last_error,
                      engine.quiet, engine.scheduled_profile)
            if status != last_status:
                previous = last_status[3] if last_status else None
                last_status = status
                if engine.scheduled_profile != previous:
                    print(f"Profile schedule: switched to "
                          f'"{engine.scheduled_profile}".')
                elif engine.quiet:
                    quiet = engine.config.get("quiet_hours") or {}
                    print(f"Quiet hours — status hidden until {quiet.get('end')}.")
                elif engine.connected:
                    print("Connected to Discord — activity set.")
                elif engine.schedule_error or engine.last_error:
                    print(engine.schedule_error or engine.last_error)
            if config_path and config_path.exists():
                current = config_path.stat().st_mtime
                if mtime is not None and current != mtime:
                    mtime = current
                    try:
                        engine.apply_config(load_config(config_path))
                        print("Config reloaded.")
                    except ConfigError as exc:
                        print(f"Config reload failed (keeping previous): {exc}",
                              file=sys.stderr)
            time.sleep(1)
    except KeyboardInterrupt:
        print("\nStopping — clearing activity...")
    if engine.auto_stopped:
        print(f"AutoStop: {engine.config.get('autostop_minutes')} minutes reached — "
              "activity cleared.")
    engine.stop()
    if engine.last_error and not engine.connected:
        print(engine.last_error, file=sys.stderr)
        return 1
    print("Done. Bye!")
    return 0


# ----------------------------------------------------------------- dashboard

class DashboardContext:
    def __init__(self, engine: PresenceEngine, config_path: Path,
                 profiles_dir: Path = PROFILES_DIR, presets_dir: Path = PRESETS_DIR):
        self.engine = engine
        self.config_path = config_path
        self.profiles_dir = profiles_dir
        self.presets_dir = presets_dir


def handle_api(method: str, path: str, body: dict | None,
               ctx: DashboardContext) -> tuple[int, dict]:
    """Dashboard JSON API, separated from the socket layer for testing."""
    body = body or {}
    try:
        if method == "GET" and path == "/api/status":
            return 200, ctx.engine.status()
        if method == "GET" and path == "/api/config":
            return 200, {"config": ctx.engine.config}
        if method == "GET" and path == "/api/profiles":
            return 200, {"profiles": list_profiles(ctx.profiles_dir)}
        if method == "GET" and path == "/api/presets":
            return 200, {"presets": list_presets(ctx.presets_dir)}
        if method == "POST" and path == "/api/config":
            config = validate_config(body.get("config") or {})
            save_config(ctx.config_path, config)
            ctx.engine.apply_config(config)
            return 200, {"ok": True, "status": ctx.engine.status()}
        if method == "POST" and path == "/api/start":
            ctx.engine.start()
            return 200, {"ok": True, "status": ctx.engine.status()}
        if method == "POST" and path == "/api/stop":
            ctx.engine.stop()
            return 200, {"ok": True, "status": ctx.engine.status()}
        if method == "POST" and path == "/api/profile":
            config = load_profile(str(body.get("name", "")), ctx.profiles_dir)
            # The schedule is global automation: switching profiles by
            # hand must not delete it (it fires again at the next
            # boundary; until then the manual choice sticks).
            schedule = ctx.engine.config.get("profile_schedule")
            if schedule:
                config["profile_schedule"] = schedule
            else:
                config.pop("profile_schedule", None)
            config = validate_config(config)
            save_config(ctx.config_path, config)
            ctx.engine.apply_config(config)
            return 200, {"ok": True, "config": config, "status": ctx.engine.status()}
        if method == "POST" and path == "/api/profile/save":
            # The dashboard sends the form as-is (like cloud mode), so a
            # setup can be saved as a profile before Save & apply; without
            # a config, the running one is captured. Saving a profile
            # never changes the live status or config.json.
            config = body.get("config") or ctx.engine.config
            name, created = save_profile(str(body.get("name", "")), config,
                                         ctx.profiles_dir)
            return 200, {"ok": True, "name": name, "created": created,
                         "profiles": list_profiles(ctx.profiles_dir)}
        if method == "POST" and path == "/api/profile/delete":
            name = delete_profile(str(body.get("name", "")), ctx.profiles_dir)
            # Its scheduled switches go with it (persisted), so the
            # clock never switches to a profile that no longer exists.
            removed = ctx.engine.note_profile_deleted(name)
            if removed:
                save_config(ctx.config_path, ctx.engine.config)
            return 200, {"ok": True, "name": name,
                         "schedule_removed": removed,
                         "profiles": list_profiles(ctx.profiles_dir)}
        if method == "POST" and path == "/api/profile/rename":
            old, new = rename_profile(str(body.get("name", "")),
                                      str(body.get("new_name", "")),
                                      ctx.profiles_dir)
            # Schedule references follow the rename (persisted), so the
            # clock keeps switching to the same setup under its new name.
            refs = ctx.engine.note_profile_renamed(old, new)
            if refs:
                save_config(ctx.config_path, ctx.engine.config)
            return 200, {"ok": True, "name": new, "old_name": old,
                         "schedule_refs": refs,
                         "profiles": list_profiles(ctx.profiles_dir)}
        if method == "POST" and path == "/api/profile/duplicate":
            # A copy is a new setup, not a moved one: the live status
            # and the profile schedule stay exactly as they are, and
            # scheduled switches keep pointing at the original.
            old, new = duplicate_profile(str(body.get("name", "")),
                                         str(body.get("new_name", "")),
                                         ctx.profiles_dir)
            return 200, {"ok": True, "name": new, "source_name": old,
                         "profiles": list_profiles(ctx.profiles_dir)}
        if method == "GET" and path == "/api/backup":
            # Same backup file cloud mode exports/imports, so a setup can
            # move local -> cloud and back. Warnings name anything that
            # could not cross over exactly (secrets are never exported).
            backup, warnings = collect_backup(ctx.engine.config,
                                              ctx.profiles_dir)
            return 200, {"backup": backup, "warnings": warnings}
        if method == "POST" and path == "/api/backup/import":
            # Replaces config + every profile (all-or-nothing), keeps the
            # Application ID already configured here, applies live.
            config, warnings = apply_backup(
                body.get("backup"), ctx.engine.config.get("client_id", ""),
                ctx.config_path, ctx.profiles_dir)
            ctx.engine.apply_config(config)
            return 200, {"ok": True, "config": config,
                         "profiles": list_profiles(ctx.profiles_dir),
                         "warnings": warnings,
                         "status": ctx.engine.status()}
        if method == "POST" and path == "/api/preset":
            preset = load_preset(str(body.get("name", "")), ctx.presets_dir)
            merged = dict(ctx.engine.config)
            merged.update({k: v for k, v in preset.items() if k != "client_id"})
            config = validate_config(merged)
            save_config(ctx.config_path, config)
            ctx.engine.apply_config(config)
            return 200, {"ok": True, "config": config, "status": ctx.engine.status()}
        return 404, {"error": f"No such endpoint: {method} {path}"}
    except ConfigError as exc:
        return 400, {"error": str(exc)}



# Localhost bind alone does not stop other websites: any page you visit can
# blind-POST to 127.0.0.1 (CSRF: change your status/buttons, start/stop),
# and DNS rebinding can make a hostile domain resolve here and read the API.
# The dashboard therefore checks Host on every request, and on POST also
# requires a JSON content type plus a same-origin Origin when one is sent
# (browsers always send Origin on POST; curl/scripts may omit it).
MAX_BODY_BYTES = MAX_BACKUP_BYTES + 64 * 1024  # a full backup import fits
_LOCAL_HOSTS = ("127.0.0.1", "localhost", "[::1]")


def _header(headers, name: str) -> str:
    value = headers.get(name) or headers.get(name.lower()) or ""
    return str(value).strip()


def _is_local_host(host: str) -> bool:
    host = host.strip().lower()
    for local in _LOCAL_HOSTS:
        if host == local:
            return True
        if host.startswith(local + ":") and host[len(local) + 1:].isdigit():
            return True
    return False


def dashboard_request_error(method: str, headers) -> str | None:
    """None if the request may proceed, else why it is rejected (403)."""
    host = _header(headers, "Host")
    if not _is_local_host(host):
        return "Dashboard only answers to localhost."
    if method == "POST":
        content_type = _header(headers, "Content-Type").split(";")[0].strip().lower()
        if content_type != "application/json":
            return "Dashboard API requires Content-Type: application/json."
        origin = _header(headers, "Origin")
        if origin and origin.lower() != f"http://{host.lower()}":
            return "Cross-origin dashboard requests are not allowed."
    return None


def make_handler(ctx: DashboardContext):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):  # keep the console clean
            pass

        def _send(self, code: int, payload: bytes, content_type: str) -> None:
            self.send_response(code)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def _guard(self, method: str) -> bool:
            error = dashboard_request_error(method, self.headers)
            if error:
                self._send(403, json.dumps({"error": error}).encode(),
                           "application/json")
                return False
            return True

        def do_GET(self):
            if not self._guard("GET"):
                return
            if self.path in ("/", "/index.html"):
                self._send(200, DASHBOARD_HTML.encode(), "text/html; charset=utf-8")
                return
            code, data = handle_api("GET", self.path.split("?")[0], None, ctx)
            self._send(code, json.dumps(data).encode(), "application/json")

        def do_POST(self):
            if not self._guard("POST"):
                return
            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                length = -1
            if length < 0 or length > MAX_BODY_BYTES:
                self._send(413, json.dumps(
                    {"error": "Request body too large."}).encode(),
                    "application/json")
                return
            raw = self.rfile.read(length) if length else b"{}"
            try:
                body = json.loads(raw or b"{}")
            except json.JSONDecodeError:
                body = {}
            code, data = handle_api("POST", self.path.split("?")[0], body, ctx)
            self._send(code, json.dumps(data).encode(), "application/json")

    return Handler


def serve_dashboard(config: dict, config_path: Path, port: int = 8767) -> int:
    if Presence is None:
        print("pypresence is not installed. Run: pip install -r requirements.txt",
              file=sys.stderr)
        return 1
    engine = PresenceEngine(
        config, profile_loader=load_profile,
        on_schedule_switch=lambda cfg, _name: save_config(config_path, cfg))
    engine.start()
    ctx = DashboardContext(engine, config_path)
    server = ThreadingHTTPServer(("127.0.0.1", port), make_handler(ctx))
    print(f"Xyz RPC v{VERSION} dashboard: http://127.0.0.1:{port}")
    print("Localhost only. Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping...")
    finally:
        engine.stop()
        server.server_close()
    return 0


try:
    from dashboard_ui import DASHBOARD_HTML
except ImportError:  # running as a package / different cwd
    sys.path.insert(0, str(ROOT))
    from dashboard_ui import DASHBOARD_HTML


# -------------------------------------------------------------------- doctor

def discord_ipc_pipes() -> list[str]:
    """Existing Discord IPC pipe paths (empty = Discord desktop not running)."""
    found = []
    if os.name == "nt":
        for i in range(10):
            path = rf"\\.\pipe\discord-ipc-{i}"
            if os.path.exists(path):
                found.append(path)
    else:
        bases = [os.environ.get("XDG_RUNTIME_DIR"), os.environ.get("TMPDIR"), "/tmp"]
        for base in bases:
            if not base:
                continue
            for i in range(10):
                path = os.path.join(base, f"discord-ipc-{i}")
                if os.path.exists(path):
                    found.append(path)
    return sorted(set(found))


def doctor(config_path: Path) -> int:
    print(f"Xyz RPC v{VERSION} — doctor")
    print(f"  Python:      {_platform.python_version()} ({sys.executable})")
    print(f"  Platform:    {_platform.system()} {_platform.release()}")
    print(f"  pypresence:  {'installed' if Presence else 'MISSING — pip install -r requirements.txt'}")
    pipes = discord_ipc_pipes()
    print(f"  Discord IPC: {', '.join(pipes) if pipes else 'not found — start the Discord desktop app'}")
    try:
        load_config(config_path)
        print(f"  Config:      {config_path} is valid")
    except ConfigError as exc:
        print(f"  Config:      {exc}")
    print(f"  Presets:     {', '.join(list_presets()) or 'none'}")
    print(f"  Profiles:    {', '.join(list_profiles()) or 'none'}")
    return 0 if Presence and pipes else 1


# ----------------------------------------------------------------------- CLI

def _resolve_config(args) -> tuple[dict, Path]:
    if getattr(args, "profile", None):
        path = PROFILES_DIR / f"{_safe_name(args.profile)}.json"
        return load_config(path), path
    if getattr(args, "preset", None):
        path = PRESETS_DIR / f"{_safe_name(args.preset)}.json"
        return load_config(path), path
    path = Path(getattr(args, "config", None) or "config.json")
    return load_config(path), path


def main(argv: list[str] | None = None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    # v1 compatibility: flags without a subcommand mean "run".
    if not argv or argv[0] in ("--config", "--preset", "--profile",
                               "--dashboard", "--port"):
        argv = ["run", *argv]

    parser = argparse.ArgumentParser(
        prog="xyz-rpc",
        description="Custom Discord Rich Presence — local, open source, no token.")
    parser.add_argument("--version", action="version", version=f"%(prog)s {VERSION}")
    sub = parser.add_subparsers(dest="command")

    def add_source(p):
        p.add_argument("--config", default="config.json",
                       help="path to config file (default: config.json)")
        p.add_argument("--preset", help="bundled preset name (see: presets)")
        p.add_argument("--profile", help="profile name from profiles/ (see: profiles)")

    p_run = sub.add_parser("run", help="set the activity and keep it alive (default)")
    add_source(p_run)
    p_run.add_argument("--dashboard", action="store_true",
                       help="also serve the local web dashboard")
    p_run.add_argument("--port", type=int, default=8767, help="dashboard port")

    p_dash = sub.add_parser("dashboard", help="local web dashboard at 127.0.0.1")
    add_source(p_dash)
    p_dash.add_argument("--port", type=int, default=8767, help="dashboard port")

    p_profiles = sub.add_parser(
        "profiles", help="list profiles in profiles/ (+ next scheduled switch)")
    p_profiles.add_argument("--config", default="config.json",
                            help="config whose profile_schedule is previewed "
                                 "(default: config.json)")
    p_ren = sub.add_parser(
        "rename-profile",
        help="rename a profile; profile_schedule references follow")
    p_ren.add_argument("old", help="current profile name")
    p_ren.add_argument("new", help="new profile name")
    p_ren.add_argument("--config", default="config.json",
                       help="config whose profile_schedule is updated "
                            "(default: config.json)")
    p_dup = sub.add_parser(
        "duplicate-profile",
        help="copy a profile under a new name (schedule stays on the "
             "original)")
    p_dup.add_argument("old", help="profile to copy")
    p_dup.add_argument("new", help="name for the copy")
    p_del = sub.add_parser(
        "delete-profile",
        help="delete a profile and its profile_schedule switches")
    p_del.add_argument("name", help="profile name to delete")
    p_del.add_argument("--config", default="config.json",
                       help="config whose profile_schedule is cleaned "
                            "(default: config.json)")
    sub.add_parser("presets", help="list bundled game/activity presets")

    p_val = sub.add_parser("validate", help="check a config file without running")
    add_source(p_val)

    p_doc = sub.add_parser("doctor", help="check Python, pypresence, Discord IPC, config")
    p_doc.add_argument("--config", default="config.json")

    p_exp = sub.add_parser(
        "export-backup",
        help="write config + profiles as one backup file (cloud-compatible)")
    p_exp.add_argument("--config", default="config.json")
    p_exp.add_argument("--output", default="xyz-rpc-backup.json",
                       help="file to write (default: xyz-rpc-backup.json)")

    p_imp = sub.add_parser(
        "import-backup",
        help="restore a backup file (replaces config + profiles, keeps "
             "your Application ID)")
    p_imp.add_argument("file", help="backup JSON exported by local or cloud mode")
    p_imp.add_argument("--config", default="config.json")
    p_imp.add_argument("--client-id",
                       help="Application ID to keep (default: from --config)")

    args = parser.parse_args(argv)

    if args.command == "profiles":
        names = list_profiles()
        print("\n".join(names) if names else "No profiles yet — add JSON files to profiles/.")
        config_path = Path(args.config)
        if config_path.exists():
            try:
                nxt = next_schedule_entry(load_config(config_path),
                                          time.time())
            except (ConfigError, OSError):
                nxt = None  # listing profiles must not fail on a bad config
            if nxt:
                print("Next scheduled switch: "
                      + format_next_switch(nxt[0], nxt[1], time.time()))
        return 0
    if args.command == "rename-profile":
        try:
            old, new = rename_profile(args.old, args.new, PROFILES_DIR)
            refs = 0
            config_path = Path(args.config)
            if config_path.exists():
                config = load_config(config_path)
                schedule, refs = renamed_schedule(
                    config.get("profile_schedule"), old, new)
                if refs:
                    config["profile_schedule"] = schedule
                    save_config(config_path, validate_config(config))
            print(f'Profile "{old}" renamed to "{new}"'
                  + (f"; {refs} scheduled switch(es) updated."
                     if refs else "."))
            return 0
        except (ConfigError, OSError) as exc:
            print(f"Rename error: {exc}", file=sys.stderr)
            return 1
    if args.command == "duplicate-profile":
        try:
            old, new = duplicate_profile(args.old, args.new, PROFILES_DIR)
            print(f'Profile "{old}" duplicated as "{new}".')
            return 0
        except (ConfigError, OSError) as exc:
            print(f"Duplicate error: {exc}", file=sys.stderr)
            return 1
    if args.command == "delete-profile":
        try:
            name = delete_profile(args.name, PROFILES_DIR)
            removed = 0
            config_path = Path(args.config)
            if config_path.exists():
                config = load_config(config_path)
                schedule, removed = schedule_without_profile(
                    config.get("profile_schedule"), name)
                if removed:
                    if schedule:
                        config["profile_schedule"] = schedule
                    else:
                        config.pop("profile_schedule", None)
                    save_config(config_path, validate_config(config))
            print(f'Profile "{name}" deleted'
                  + (f"; {removed} scheduled switch(es) removed."
                     if removed else "."))
            return 0
        except (ConfigError, OSError) as exc:
            print(f"Delete error: {exc}", file=sys.stderr)
            return 1
    if args.command == "presets":
        print("\n".join(list_presets()))
        return 0
    if args.command == "doctor":
        return doctor(Path(args.config))
    if args.command in ("export-backup", "import-backup"):
        try:
            if args.command == "export-backup":
                backup, warnings = collect_backup(
                    load_config(Path(args.config)), PROFILES_DIR)
                Path(args.output).write_text(
                    json.dumps(backup, indent=2) + "\n", encoding="utf-8")
                print(f"Backup written to {args.output} "
                      f"({len(backup['profiles'])} profile(s)). Import it "
                      "in the cloud dashboard to move this setup there.")
            else:
                raw = Path(args.file).read_bytes()
                if len(raw) > MAX_BACKUP_BYTES:
                    raise ConfigError("Backup file too large (max 256 KB).")
                try:
                    data = json.loads(raw)
                except json.JSONDecodeError as exc:
                    raise ConfigError(f"Backup file is not valid JSON: {exc}")
                client_id = args.client_id
                if not client_id:
                    client_id = load_config(Path(args.config))["client_id"]
                _, warnings = apply_backup(data, str(client_id),
                                           Path(args.config), PROFILES_DIR)
                print("Backup imported — config and profiles replaced, "
                      "your Application ID kept.")
            for warning in warnings:
                print(f"Note: {warning}", file=sys.stderr)
            return 0
        except (ConfigError, OSError) as exc:
            print(f"Backup error: {exc}", file=sys.stderr)
            return 1

    try:
        config, path = _resolve_config(args)
    except ConfigError as exc:
        print(f"Config error: {exc}", file=sys.stderr)
        return 1

    if args.command == "validate":
        print(f"{path} is valid.")
        return 0
    if args.command == "dashboard" or getattr(args, "dashboard", False):
        # Dashboard edits always persist to config.json, not a preset/profile.
        save_path = Path(args.config) if not (args.preset or args.profile) else Path("config.json")
        return serve_dashboard(config, save_path, port=args.port)
    return run(config, config_path=path)


if __name__ == "__main__":
    raise SystemExit(main())
