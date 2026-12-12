#!/usr/bin/env bash
# Discord Custom RPC — start automatically on login (systemd user unit).
# Run once:  bash scripts/autostart-linux.sh
# Undo:      systemctl --user disable --now discord-custom-rpc
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
mkdir -p "$UNIT_DIR"
cat > "$UNIT_DIR/discord-custom-rpc.service" <<EOF
[Unit]
Description=Discord Custom RPC
After=graphical-session.target

[Service]
WorkingDirectory=$APP_DIR
ExecStart=$(command -v python3) $APP_DIR/main.py run
Restart=on-failure
RestartSec=10

[Install]
WantedBy=default.target
EOF
systemctl --user daemon-reload
systemctl --user enable --now discord-custom-rpc
echo "Done. Status: systemctl --user status discord-custom-rpc"
