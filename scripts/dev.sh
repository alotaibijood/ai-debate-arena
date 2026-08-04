#!/usr/bin/env bash
# One-command dev launcher: frees port 8080 if a previous run left a process
# behind, installs deps if needed, then starts the Vite dev server.
set -euo pipefail

PORT=8080

# Kill any leftover listener on the dev port (Windows/git-bash).
pid=$(netstat -ano 2>/dev/null | grep ":$PORT" | grep LISTENING | awk '{print $5}' | head -1 || true)
if [ -n "${pid:-}" ]; then
  echo "Port $PORT is in use by PID $pid — stopping it."
  taskkill //F //PID "$pid" >/dev/null 2>&1 || true
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm install
fi

echo "Starting dev server on http://localhost:$PORT/"
exec npm run dev
