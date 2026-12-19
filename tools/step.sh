#!/usr/bin/env bash
# Record one finished Claude turn with pylon. Run it in a second terminal after
# Claude has answered and before the next prompt. Nothing is uploaded here.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/clean_sessions.py
pylon session diff
pylon record
