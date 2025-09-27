#!/bin/bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=== Running Vero Intelligence from source (macOS) ==="

if [ -f "package.json" ]; then
    [ ! -d "node_modules" ] && pnpm install
    pnpm run dev 2>/dev/null || pnpm run start 2>/dev/null || pnpm start
fi
