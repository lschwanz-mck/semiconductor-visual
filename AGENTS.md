# Working on this guide

An interactive 3D guide: tracks contain stops, and each stop is one model with a card of text. The pencil content is an example. When starting a new subject, replace it all: `site.json`, `src/content.ts`, `src/concepts.ts`, `src/sims.ts` and `blender/stops/pencil.py`. Set `slug` in `site.json` to the repository's name, and update the README's title and first paragraph.

## Add a stop

1. **Model.** Write a function in `blender/stops/<topic>.py` that returns a `Stop`, and list it in that file's `STOPS`. Blender axes, z up, resting on z = 0, roughly 10 units wide. `kit.py` has the shapes: `box`, `cyl`, `tubewall`, `lathe`, `ball`, `rod`, `wire`, `prism`, `torus`.
2. **Text.** Add an entry to `STOPS` in `src/content.ts` with the same `id`. Part ids must match those passed to `s.geo(part, material, tag, origin)`.
3. **Animation**, if it has a control or stages: add a function with the same name to `src/sims.ts`. It finds pieces by `tag`, and pieces turn and scale about their `origin`.
4. Run `npm run models && npm run build && npm test`, and look at screenshots in light and dark, on a wide window and a phone. The tests cannot judge whether a model reads well.

## Good to know

- Colours come only from `materials` in `site.json`. Models, colour keys and animations use the same names. Give each colour one meaning throughout.
- A `ruler` track places stops on a true scale and zooms through each stop's `portal` part. A `steps` track is numbered and led by a blue button. `band` puts a labelled bracket beside some of the stops.
- A stop with `stages` is a process. Each stage has its own text, notes and colour key. List `stages` on parts that are not always on screen, and hide them in `sims.ts` with `Stages.show`.
- Linked steps should share a `frame`, and start exactly where the last one ended.
- Markers are placed where the opening camera can see them. When parts overlap at different stages, set `s.pin[part]` by hand.
- Import `B` (Blender to three.js axes) from `src/simkit.ts`.
- Commit `src/models`, `public/downloads/*.zip` and `docs/`. They are built files, but the site is served from them.

## Text

Write for someone new to the subject: short sentences, no unexplained terms, and a “Learn more” topic where a term is needed. The introduction says what the stop is and why it matters. Check facts against a source, and say where a model simplifies.
