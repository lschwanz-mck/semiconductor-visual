"""Build and export the sarcomere models with Blender's Python module.

Usage: python blender/build_sarcomere.py [model ...] [--preview]
Needs: pip install bpy (Python 3.13). No Blender window or MCP server is required.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

from sarcomere import STOPS  # noqa: E402

OUT = HERE / "out" / "sarcomere"


def clear():
    for pool in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.collections):
        for item in list(pool):
            pool.remove(item)


def preview(stop, objects):
    """A quick Cycles still from the app's opening camera, to check the geometry."""
    scene = bpy.context.scene
    low = Vector((1e9,) * 3)
    high = -low
    for o in objects:
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            low = Vector(map(min, low, p))
            high = Vector(map(max, high, p))
    centre, radius = (low + high) / 2, (high - low).length / 2
    az, el = map(math.radians, stop.view)
    eye = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.angle = math.radians(30)
    cam.location = centre + eye * radius / math.tan(cam.data.angle / 2) * 1.06
    cam.rotation_euler = (-eye).to_track_quat("-Z", "Y").to_euler()
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3
    sun.rotation_euler = (0.6, 0.3, 0.4)
    for o in (cam, sun):
        scene.collection.objects.link(o)
    world = scene.world or bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.85, 0.88, 1)
    scene.camera = cam
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.render.resolution_x, scene.render.resolution_y = 1500, 850
    scene.render.filepath = str(OUT / f"{stop.name}.png")
    bpy.ops.render.render(write_still=True)
    for o in (cam, sun):
        bpy.data.objects.remove(o)


def main(argv):
    names = [a for a in argv if not a.startswith("--")] or list(STOPS)
    OUT.mkdir(parents=True, exist_ok=True)
    clear()
    gallery = []
    for name in names:
        stop = STOPS[name](name)
        objects = stop.build()
        bpy.context.view_layer.update()
        for o in bpy.context.scene.objects:
            o.select_set(o in objects)
        bpy.ops.export_scene.gltf(
            filepath=str(OUT / f"{name}.glb"), export_format="GLB", use_selection=True,
            export_extras=True, export_apply=True, export_yup=True, export_animations=False,
            export_texcoords=False)
        faces = sum(len(o.data.polygons) for o in objects)
        size = (OUT / f"{name}.glb").stat().st_size / 1e6
        print(f"{name:<12}{len(objects)} objects, {faces} faces, {size:.1f} MB", flush=True)
        if "--preview" in argv:
            preview(stop, objects)
        for o in objects:
            o.hide_render = True
        gallery.append(objects)
    if len(names) == len(STOPS):
        for i, objects in enumerate(gallery):
            for o in objects:
                o.hide_render = False
                o.location.y += i * 24
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "sarcomere-explorer.blend"), compress=True)


main(sys.argv[1:])
