#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -x "./Heatworks.app/Contents/MacOS/Heatworks" ]; then
  echo "Heatworks.app not built yet. Running Build Outdoor Mac.command..."
  bash ./Mac/build_mac.sh
fi
open ./Heatworks.app
