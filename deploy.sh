#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
compose=(docker compose -p maay-browser -f compose.yaml -f deploy/ports.yaml)
"${compose[@]}" up -d --build --no-deps --wait --wait-timeout 90 maay
address=$("${compose[@]}" port maay 3000)
echo "Maay OK — http://<IP-server>:${address##*:}"
