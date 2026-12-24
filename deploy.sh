#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ -e .git && ${MAAY_PULL_DONE:-} != 1 ]]; then
  git_cmd=(git)
  # Keep Git credentials and file ownership with the user who cloned the repo.
  if [[ $EUID == 0 && -n ${SUDO_USER:-} && ! -O .git ]]; then
    git_cmd=(sudo -H -u "$SUDO_USER" git)
  fi
  if [[ $("${git_cmd[@]}" branch --show-current) != main ]]; then
    echo "Maay: hãy chuyển sang nhánh main trước khi deploy." >&2
    exit 1
  fi
  before=$("${git_cmd[@]}" rev-parse HEAD)
  "${git_cmd[@]}" pull --ff-only origin main
  if [[ $("${git_cmd[@]}" rev-parse HEAD) != "$before" ]]; then
    # Restart from the updated file before running Compose.
    export MAAY_PULL_DONE=1
    exec bash ./deploy.sh
  fi
fi

compose=(docker compose -p maay-browser -f compose.yaml -f deploy/ports.yaml)
"${compose[@]}" up -d --build --no-deps --wait --wait-timeout 90 maay
"${compose[@]}" exec -T maay node --input-type=module -e '
  import {readFileSync} from "node:fs"
  const response = await fetch("http://127.0.0.1:3000/", {signal: AbortSignal.timeout(5000)})
  const html = Buffer.from(await response.arrayBuffer())
  if (!response.ok || !html.equals(readFileSync(0))) {
    throw Error("Giao diện trong container khác với public/index.html vừa build.")
  }
  console.log("Đã xác minh giao diện:", html.toString().match(/<footer class="version">([^<]+)/)?.[1])
' < public/index.html
address=$("${compose[@]}" port maay 3000)
echo "Maay OK — http://<IP-server>:${address##*:}"
