"""Run headless Blender with the Blender Lab MCP add-on listening on localhost:9876."""
import argparse
import importlib
import sys

import bpy

ADDON = "bl_ext.user_default.mcp"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--install", metavar="ZIP", help="install the add-on, then exit")
    parser.add_argument("--port", type=int, default=9876)
    args = parser.parse_args()

    # The add-on refuses to open its local socket unless online access is on.
    bpy.context.preferences.system.use_online_access = True
    if args.install:
        bpy.ops.extensions.package_install_files(
            filepath=args.install, repo="user_default", enable_on_install=True, overwrite=True)
        bpy.ops.wm.save_userpref()
        return 0
    if ADDON not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module=ADDON)
    return importlib.import_module(ADDON + ".cli").cli_execute(["--port", str(args.port)])


if __name__ == "__main__":
    sys.exit(main())
