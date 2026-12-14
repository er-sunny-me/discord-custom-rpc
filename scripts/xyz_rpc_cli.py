#!/usr/bin/env python3
"""Xyz RPC CLI — read your live Discord status from the terminal.

Uses the developer API token from the dashboard (Profiles -> Developer
API). The token is read from the XYZ_RPC_TOKEN environment variable
(preferred) or --token; it is only ever sent to your Xyz RPC site.

Examples:
    XYZ_RPC_TOKEN=xyz_... python3 scripts/xyz_rpc_cli.py status
    XYZ_RPC_TOKEN=xyz_... python3 scripts/xyz_rpc_cli.py status --json
    python3 scripts/xyz_rpc_cli.py status --base https://zero0.in

Stdlib only — no installs. Exit codes: 0 ok, 2 usage/token missing,
3 request failed (network, HTTP error, bad JSON).
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request

DEFAULT_BASE = "https://zero0.in"
TYPE_LABEL = {
    "playing": "Playing",
    "streaming": "Streaming",
    "listening": "Listening to",
    "watching": "Watching",
    "competing": "Competing in",
}


def fetch_status(base, token, opener=None, timeout=15):
    """GET /api/v1/status. Returns the parsed dict; raises on failure."""
    url = base.rstrip("/") + "/api/v1/status"
    req = urllib.request.Request(
        url,
        headers={"Authorization": "Bearer " + token,
                 "Accept": "application/json",
                 "User-Agent": "xyz-rpc-cli"},
    )
    open_fn = opener or urllib.request.urlopen
    with open_fn(req, timeout=timeout) as res:
        return json.loads(res.read().decode("utf-8"))


def format_status(data):
    """Human one-screen summary. Real fields only — nothing invented."""
    profile = data.get("profile") or {}
    name = profile.get("display_name") or profile.get("username") or "Xyz RPC"
    lines = [f"{name}"]
    if data.get("quiet"):
        lines.append("Status: quiet hours — hidden right now")
    elif data.get("live"):
        lines.append("Status: live on Discord")
    elif data.get("active"):
        lines.append("Status: active (not confirmed live yet)")
    else:
        lines.append("Status: not live")
    activity = data.get("activity")
    if activity:
        label = TYPE_LABEL.get(activity.get("type"), "Playing")
        lines.append(f"{label}: {activity.get('name', '')}".rstrip())
        if activity.get("details"):
            lines.append(f"  {activity['details']}")
        if activity.get("state"):
            lines.append(f"  {activity['state']}")
        if activity.get("platform"):
            lines.append(f"  Platform: {activity['platform']}")
    custom = data.get("custom_status")
    if custom and custom.get("message"):
        emoji = (custom.get("emoji") or "").strip()
        lines.append("Custom: " + (emoji + " " if emoji else "") + custom["message"])
    return "\n".join(lines)


def main(argv=None, opener=None):
    parser = argparse.ArgumentParser(
        prog="xyz-rpc", description="Read your live Xyz RPC Discord status.")
    sub = parser.add_subparsers(dest="command", required=True)
    st = sub.add_parser("status", help="show your current status")
    st.add_argument("--base", default=os.environ.get("XYZ_RPC_BASE", DEFAULT_BASE),
                    help="your Xyz RPC site (default %(default)s)")
    st.add_argument("--token", default=os.environ.get("XYZ_RPC_TOKEN", ""),
                    help="developer API token (or set XYZ_RPC_TOKEN)")
    st.add_argument("--json", action="store_true", help="print raw JSON")
    args = parser.parse_args(argv)

    if not args.token:
        print("No token. Generate one in the dashboard (Profiles -> "
              "Developer API), then set XYZ_RPC_TOKEN.", file=sys.stderr)
        return 2
    if not (args.base.startswith("https://") or args.base.startswith("http://127.0.0.1")
            or args.base.startswith("http://localhost")):
        print("Base must be https:// (http only for localhost).", file=sys.stderr)
        return 2
    try:
        data = fetch_status(args.base, args.token, opener=opener)
    except urllib.error.HTTPError as e:
        print(f"Request failed: HTTP {e.code} "
              + ("(token invalid or revoked)" if e.code == 401 else ""),
              file=sys.stderr)
        return 3
    except (urllib.error.URLError, TimeoutError, ValueError) as e:
        print(f"Request failed: {e}", file=sys.stderr)
        return 3
    print(json.dumps(data, indent=2) if args.json else format_status(data))
    return 0


if __name__ == "__main__":
    sys.exit(main())
