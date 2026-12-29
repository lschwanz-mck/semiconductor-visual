# Visual starter

A starting point for interactive 3D guides. Blender builds the models, and a web page lets people turn them, take them apart, step through a process and read short notes. A small example about pencils shows every feature.

## Start a project

1. Copy this repository. On GitHub, tick **Settings → Template repository** once, then use **Use this template** for each new project.
2. Open the copy with a cloud agent, or run `npm run setup` on your computer.
3. Ask for what you want, for example: *“Replace the pencil example with a guide to how a wind turbine works.”* `AGENTS.md` tells the agent how the pieces fit.

Setup installs Blender 5.2 as a Python module (about 1 GB). You do not need the Blender app. It needs Node 22.18 or later, Python 3 and, for the tests, Chrome. On Windows, run it inside WSL.

## Commands

| Command | What it does |
| --- | --- |
| `npm run setup` | Installs everything |
| `npm run dev` | Live preview |
| `npm run models` | Builds the models in Blender. Add `-- name` to rebuild one |
| `npm run build` | Writes the site to `docs/`, with an offline copy |
| `npm test` | Checks the content, then opens every stop in Chrome |

## Where things are

| File | What to change there |
| --- | --- |
| `site.json` | Title, sections, note tabs and colours |
| `src/content.ts` | All the text: stops, stages and parts |
| `src/concepts.ts` | “Learn more” topics |
| `blender/stops/*.py` | The 3D models |
| `src/sims.ts` | Animations |

The rest is shared machinery and should not need changes.

## Publish

Run `npm run build` and push. In GitHub, open **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/docs`. To share without a website, send `docs/downloads/<slug>.html`: one file that opens in any browser.

## Work in a live Blender session (optional)

With the Blender Lab MCP add-on (`mcp-1.0.3.zip`), an assistant can inspect and edit a running Blender:

```bash
blender/mcp/setup.sh path/to/mcp-1.0.3.zip
blender/.venv/bin/python blender/mcp/host.py    # leave running
```

It runs Python on your computer, so only connect assistants you trust.
