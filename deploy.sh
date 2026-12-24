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
address=$("${compose[@]}" port maay 3000)
echo "Maay OK — http://<IP-server>:${address##*:}"
