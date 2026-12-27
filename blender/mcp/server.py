"""Stdio MCP server that forwards tool calls to the Blender Lab MCP add-on.

The add-on zip contains only the Blender side: a socket that accepts
null-terminated JSON. This is the client-facing half.
"""
import json
import os
import socket

from mcp.server.fastmcp import FastMCP

HOST = os.environ.get("BLENDER_MCP_HOST", "localhost")
PORT = int(os.environ.get("BLENDER_MCP_PORT", "9876"))
TIMEOUT = float(os.environ.get("BLENDER_MCP_TIMEOUT", "900"))

mcp = FastMCP("blender")


def send(code: str, strict_json: bool) -> dict:
    request = json.dumps({"type": "execute", "code": code, "strict_json": strict_json})
    with socket.create_connection((HOST, PORT), timeout=TIMEOUT) as conn:
        conn.sendall(request.encode() + b"\0")
        data = bytearray()
        while b"\0" not in data:
            chunk = conn.recv(65536)
            if not chunk:
                raise ConnectionError("Blender closed the connection before replying")
            data.extend(chunk)
    reply = json.loads(data[: data.index(b"\0")])
    if reply.get("status") != "ok":
        raise RuntimeError(reply.get("message", "Unknown Blender error") + reply.get("stdout", ""))
    return reply


@mcp.tool()
def execute_blender_code(code: str) -> dict:
    """Run Python inside Blender. Assign a dict to `result` to return data."""
    return send(code, strict_json=False)


@mcp.tool()
def get_scene_info() -> dict:
    """Return the Blender version and the objects in the current scene."""
    return send(
        "import bpy\n"
        "result = {'blender': bpy.app.version_string, 'objects': ["
        "{'name': o.name, 'type': o.type, 'location': list(o.location)}"
        " for o in bpy.context.scene.objects]}",
        strict_json=True,
    )


if __name__ == "__main__":
    mcp.run()
