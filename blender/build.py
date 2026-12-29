"""Build and export the models. Usage: python blender/build.py [stop ...]

Every module in blender/stops is picked up, and each lists its models in STOPS.
"""
import importlib
import json
import pkgutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy

import stops
from kit import SITE

OUT = Path(__file__).resolve().parent / "out"


def builders():
    found = {}
    for module in pkgutil.iter_modules(stops.__path__):
        found.update(importlib.import_module(f"stops.{module.name}").STOPS)
    return found


def run(names=()):
    known = builders()
    unknown = [n for n in names if n not in known]
    if unknown:
        raise SystemExit(f"No such model: {', '.join(unknown)}. Choose from: {', '.join(known)}")
    OUT.mkdir(exist_ok=True)
    for pool in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.collections):
        for item in list(pool):
            pool.remove(item)
    if not names:
        for old in OUT.glob("*.glb"):
            old.unlink()
    report, gallery = {}, []
    for name in names or known:
        objects = known[name](name).build()
        bpy.context.view_layer.update()
        for obj in bpy.context.scene.objects:
            obj.select_set(obj in objects)
        bpy.ops.export_scene.gltf(
            filepath=str(OUT / f"{name}.glb"), export_format="GLB", use_selection=True,
            export_extras=True, export_apply=True, export_yup=True, export_animations=False,
            export_texcoords=False)
        report[name] = f"{len(objects)} objects, {sum(len(o.data.polygons) for o in objects)} faces"
        gallery.append(objects)
    if not names:
        # Lay the models out in a grid so the .blend opens as a readable gallery.
        for i, objects in enumerate(gallery):
            for obj in objects:
                obj.location.x += (i % 7) * 16
                obj.location.y -= (i // 7) * 16
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT / f"{SITE['slug']}.blend"), compress=True)
    return report


if __name__ == "__main__":
    print(json.dumps(run(sys.argv[1:]), indent=2))
