"""Build and export every stop. Called inside Blender by mcp/build_models.py."""
from pathlib import Path

import bpy

from stops import make, use, zoom

OUT = Path(__file__).resolve().parent / "out"
BUILDERS = {**zoom.STOPS, **make.STOPS, **use.STOPS}


def run(names=()):
    OUT.mkdir(exist_ok=True)
    for pool in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.collections):
        for item in list(pool):
            pool.remove(item)
    report, gallery = {}, []
    for name in names or BUILDERS:
        objects = BUILDERS[name](name).build()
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
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "semiconductor-explorer.blend"), compress=True)
    return report
