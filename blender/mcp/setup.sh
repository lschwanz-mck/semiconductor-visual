#!/usr/bin/env bash
# Optional: lets an assistant work in a live Blender session. Building the models does not need it.
# Usage: blender/mcp/setup.sh path/to/mcp-1.0.3.zip   (the Blender Lab MCP add-on; run scripts/setup.sh first)
set -euo pipefail
zip="$(realpath "${1:?Pass the path to mcp-1.0.3.zip}")"
cd "$(dirname "$0")/../.."
python=blender/.venv/bin/python
uv="$(command -v uv || echo "$PWD/.tools/bin/uv")"
"$uv" pip install --python "$python" "mcp==1.30.0"
"$python" blender/mcp/host.py --install "$zip"
cat > .cursor/mcp.json <<JSON
{ "mcpServers": { "blender": { "command": "$python", "args": ["blender/mcp/server.py"] } } }
JSON
echo "Ready. Start Blender with: $python blender/mcp/host.py"
