#!/usr/bin/env bash
# Usage: blender/mcp/setup.sh path/to/mcp-1.0.3.zip
# Installs Blender 5.2 LTS (as the official `bpy` module) and the Blender Lab MCP add-on.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
zip="$(realpath "${1:?Pass the path to mcp-1.0.3.zip}")"
command -v uv >/dev/null || { echo "Install uv first: https://docs.astral.sh/uv/"; exit 1; }
uv venv --allow-existing --python 3.13 "$here/.venv"
uv pip install --python "$here/.venv/bin/python" "bpy==5.2.6" "mcp==1.30.0"
"$here/.venv/bin/python" "$here/host.py" --install "$zip"
echo "Ready. Start Blender with: $here/.venv/bin/python $here/host.py"
