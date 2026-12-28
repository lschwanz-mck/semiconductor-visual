"""Build every model by calling Blender through the MCP server.

Usage: build_models.py [stop ...]
"""
import asyncio
import json
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

HERE = Path(__file__).resolve().parent


async def main() -> None:
    code = (
        "import sys, importlib\n"
        f"sys.path.insert(0, {str(HERE.parent)!r}) if {str(HERE.parent)!r} not in sys.path else None\n"
        "[sys.modules.pop(m) for m in list(sys.modules) if m in ('build', 'kit') or m.split('.')[0] == 'stops']\n"
        "import build\n"
        f"result = build.run({sys.argv[1:]!r})\n"
    )
    params = StdioServerParameters(command=sys.executable, args=[str(HERE / "server.py")])
    async with stdio_client(params) as streams, ClientSession(*streams) as session:
        await session.initialize()
        reply = await session.call_tool("execute_blender_code", {"code": code})
        text = "\n".join(c.text for c in reply.content)
        if reply.isError:
            sys.exit(text)
        for name, stats in json.loads(text)["result"].items():
            print(f"{name:<14}{stats}")


asyncio.run(main())
