#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bash ./Mac/build_mac.sh
open ./Heatworks.app
