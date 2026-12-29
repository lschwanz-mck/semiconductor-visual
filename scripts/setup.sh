#!/usr/bin/env bash
# Installs everything: the page's packages, and Blender as a Python module in blender/.venv.
# Safe to run again. Cloud agents run it through .cursor/environment.json.
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
uv="$(command -v uv || true)"
if [ -z "$uv" ]; then
  python3 -m pip install --quiet --target .tools "uv==0.14.0"
  uv="$PWD/.tools/bin/uv"
fi
"$uv" venv --allow-existing --python 3.13 blender/.venv
"$uv" pip install --python blender/.venv/bin/python "bpy==5.2.6"
blender/.venv/bin/python -c 'import bpy; print("Ready: Blender", bpy.app.version_string)'
