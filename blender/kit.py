"""Small modelling kit: accumulate primitives into one mesh per (part, material)."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

# name: (hex colour, metallic, roughness, alpha, emission strength)
# Colour is a teaching device, so it means the same thing in every model:
# blue = n-type / electrons, red = p-type / positive, amber = control, copper = wiring.
MATERIALS = {
    "silicon": ("#76838f", 0.55, 0.34, 1, 0),
    "silicon_dark": ("#4d5963", 0.55, 0.38, 1, 0),
    "wafer": ("#8d9bab", 0.95, 0.12, 1, 0),
    "ntype": ("#7398f3", 0.1, 0.42, 1, 0),
    "ntype_glass": ("#7398f3", 0, 0.3, 0.5, 0),
    "ntype_light": ("#b4c7f6", 0.15, 0.45, 1, 0),
    "ptype": ("#ee8a70", 0.1, 0.42, 1, 0),
    "ptype_light": ("#f3c4b6", 0.15, 0.45, 1, 0),
    "gate": ("#eba51f", 0.35, 0.34, 1, 0),
    "gate_glass": ("#eba51f", 0.1, 0.25, 0.66, 0),
    "copper": ("#cf7440", 1, 0.3, 1, 0),
    "copper_dark": ("#a9592e", 1, 0.38, 1, 0),
    "gold": ("#dcae52", 1, 0.3, 1, 0),
    "nickel": ("#c3c8cb", 1, 0.3, 1, 0),
    "steel": ("#8b9398", 1, 0.36, 1, 0),
    "tungsten": ("#767d86", 1, 0.34, 1, 0),
    "indium": ("#dfe3e6", 0.9, 0.42, 1, 0),
    "oxide": ("#a9d3d6", 0, 0.12, 0.42, 0),
    "oxide_solid": ("#b4c8c6", 0, 0.35, 1, 0),
    "spacer": ("#7d5bbe", 0, 0.3, 0.38, 0),
    "insulator": ("#cfe0df", 0, 0.2, 0.26, 0),
    "glass": ("#d3e1df", 0, 0.35, 1, 0),
    "spacer_solid": ("#7d5bbe", 0, 0.35, 1, 0),
    "nitride": ("#7d5bbe", 0.05, 0.4, 1, 0),
    "resist": ("#b0487f", 0.05, 0.42, 1, 0),
    "pcb": ("#15463d", 0.1, 0.5, 1, 0),
    "trace": ("#2c6d5e", 0.3, 0.42, 1, 0),
    "substrate": ("#2a6a58", 0.1, 0.48, 1, 0),
    "plastic": ("#23292d", 0.05, 0.52, 1, 0),
    "plastic_mid": ("#4a5359", 0.05, 0.5, 1, 0),
    "ceramic": ("#c9b79c", 0.05, 0.5, 1, 0),
    "quartz": ("#dfe8e8", 0, 0.12, 0.45, 0),
    "graphite": ("#363c40", 0.3, 0.55, 1, 0),
    "melt": ("#ff6a1c", 0, 0.35, 1, 0.45),
    "beam": ("#8a5cf0", 0, 0.5, 0.3, 0.5),
    "beam_soft": ("#8a5cf0", 0, 0.5, 0.17, 0.5),
    "ions": ("#0f9d9d", 0, 0.5, 0.25, 0.4),
    "plasma": ("#b48cf5", 0, 0.5, 0.22, 0.5),
    "plasma_core": ("#c9a9ff", 0, 0.4, 1, 2.0),
    "glow": ("#4f8dff", 0, 0.4, 1, 1.0),
    "sapphire": ("#cfe3f2", 0, 0.08, 0.5, 0),
    "lobe": ("#3468f0", 0, 0.3, 0.15, 0),
    "mark": ("#1f55f5", 0, 0.4, 1, 0.25),
    "line": ("#1b2a27", 0, 0.7, 1, 0),
    "proton": ("#e8573a", 0, 0.35, 1, 0),
    "neutron": ("#a7afb3", 0, 0.35, 1, 0),
    "atom": ("#7f8f9e", 0.3, 0.26, 1, 0),
    "bond": ("#b9c3c9", 0.2, 0.4, 1, 0),
    "tape": ("#7fb3e0", 0, 0.35, 0.6, 0),
    "ar_coat": ("#27408f", 0.2, 0.15, 0.6, 0),
    "die_a": ("#4f8a94", 0.75, 0.3, 1, 0),
    "die_b": ("#8a6a9c", 0.75, 0.3, 1, 0),
    "die_c": ("#c09a52", 0.75, 0.3, 1, 0),
    "die_d": ("#58719f", 0.75, 0.3, 1, 0),
    "die_e": ("#7f9a68", 0.75, 0.3, 1, 0),
    "die_f": ("#a8695c", 0.75, 0.3, 1, 0),
    "die_line": ("#2d383f", 0.6, 0.4, 1, 0),
}


def srgb(hexcode):
    out = []
    for i in (1, 3, 5):
        c = int(hexcode[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def material(name):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    color, metallic, rough, alpha, glow = MATERIALS[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    node = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    node.inputs["Base Color"].default_value = srgb(color)
    node.inputs["Metallic"].default_value = metallic
    node.inputs["Roughness"].default_value = rough
    node.inputs["Alpha"].default_value = alpha
    if glow:
        node.inputs["Emission Color"].default_value = srgb(color)
        node.inputs["Emission Strength"].default_value = glow
    if alpha < 1:
        mat.surface_render_method = "BLENDED"
    mat.diffuse_color = (*srgb(color)[:3], alpha)
    return mat


def material_alpha(obj):
    return MATERIALS[obj.data.materials[0].name][3]


AXES = {
    "z": Matrix.Identity(4),
    "x": Matrix.Rotation(math.radians(90), 4, "Y"),
    "y": Matrix.Rotation(math.radians(-90), 4, "X"),
}


class Geo:
    def __init__(self, part, mat, tag=None, origin=(0, 0, 0)):
        self.part, self.mat, self.tag = part, mat, tag
        self.origin = Vector(origin)
        self.verts, self.faces = [], []

    def add(self, verts, faces):
        n = len(self.verts)
        self.verts += [Vector(v) for v in verts]
        self.faces += [[i + n for i in f] for f in faces]
        return self

    def box(self, center, size, bevel=0.03, rot=0.0):
        hx, hy, hz = (s / 2 for s in size)
        b = min(bevel, hx * 0.9, hy * 0.9, hz * 0.9)
        turn = Matrix.Rotation(rot, 3, "Z")
        c = Vector(center)
        signs = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        if b <= 0:
            verts = [(x * hx, y * hy, z * hz) for x, y, z in signs]
            faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        else:
            verts = []
            for x, y, z in signs:
                verts += [(x * hx, y * (hy - b), z * (hz - b)),
                          (x * (hx - b), y * hy, z * (hz - b)),
                          (x * (hx - b), y * (hy - b), z * hz)]
            at = {s: i * 3 for i, s in enumerate(signs)}
            faces = [(at[s], at[s] + 1, at[s] + 2) for s in signs]
            loop = ((-1, -1), (1, -1), (1, 1), (-1, 1))
            for side in (-1, 1):
                faces.append([at[(side, p, q)] for p, q in loop])
                faces.append([at[(p, side, q)] + 1 for p, q in loop])
                faces.append([at[(p, q, side)] + 2 for p, q in loop])
            for p in (-1, 1):
                for q in (-1, 1):
                    a, d = at[(-1, p, q)], at[(1, p, q)]
                    faces.append((a + 1, d + 1, d + 2, a + 2))
                    a, d = at[(p, -1, q)], at[(p, 1, q)]
                    faces.append((a, d, d + 2, a + 2))
                    a, d = at[(p, q, -1)], at[(p, q, 1)]
                    faces.append((a, d, d + 1, a + 1))
        return self.add([turn @ Vector(v) + c for v in verts], faces)

    def lathe(self, profile, center=(0, 0, 0), axis="z", segs=48, arc=(0, 360)):
        """Sweep a closed (radius, height) profile. A partial arc gives a cutaway."""
        full = arc[1] - arc[0] >= 360
        steps = segs if full else segs + 1
        m, c = AXES[axis].to_3x3(), Vector(center)
        verts, rings = [], []
        for r, h in profile:
            if r < 1e-6:
                verts.append(m @ Vector((0, 0, h)) + c)
                rings.append([len(verts) - 1] * steps)
                continue
            ring = []
            for i in range(steps):
                a = math.radians(arc[0] + (arc[1] - arc[0]) * i / segs)
                verts.append(m @ Vector((r * math.cos(a), r * math.sin(a), h)) + c)
                ring.append(len(verts) - 1)
            rings.append(ring)
        faces = []
        for k in range(len(rings)):
            a, b = rings[k], rings[(k + 1) % len(rings)]
            for i in range(steps if full else segs):
                j = (i + 1) % steps
                face = list(dict.fromkeys((a[i], a[j], b[j], b[i])))
                if len(face) > 2:
                    faces.append(face)
        if not full:
            faces.append([r[0] for r in rings])
            faces.append([r[-1] for r in rings])
        return self.add(verts, faces)

    def cyl(self, center, r, h, axis="z", bevel=0.02, segs=40, arc=(0, 360)):
        b = min(bevel, r * 0.4, h * 0.4)
        z = h / 2
        return self.lathe([(0, -z), (r - b, -z), (r, -z + b), (r, z - b), (r - b, z), (0, z)],
                          center, axis, segs, arc)

    def tubewall(self, center, r0, r1, h, axis="z", segs=48, arc=(0, 360)):
        z = h / 2
        return self.lathe([(r0, -z), (r1, -z), (r1, z), (r0, z)], center, axis, segs, arc)

    def ball(self, center, r, segs=20, squash=1.0):
        rows = max(6, segs // 2)
        profile = [(r * math.sin(math.pi * i / rows), -r * squash * math.cos(math.pi * i / rows))
                   for i in range(rows + 1)]
        profile[0], profile[-1] = (0, profile[0][1]), (0, profile[-1][1])
        c = Vector(center)
        verts, rings = [], []
        for pr, h in profile:
            if pr == 0:
                verts.append(c + Vector((0, 0, h)))
                rings.append([len(verts) - 1] * segs)
            else:
                rings.append(list(range(len(verts), len(verts) + segs)))
                verts += [c + Vector((pr * math.cos(2 * math.pi * i / segs),
                                      pr * math.sin(2 * math.pi * i / segs), h)) for i in range(segs)]
        faces = []
        for a, b in zip(rings, rings[1:]):
            for i in range(segs):
                j = (i + 1) % segs
                faces.append(list(dict.fromkeys((a[i], a[j], b[j], b[i]))))
        return self.add(verts, faces)

    def rod(self, p, q, r0, r1=None, segs=16):
        p, q = Vector(p), Vector(q)
        d = q - p
        basis = d.to_track_quat("Z", "Y").to_matrix()
        r1 = r0 if r1 is None else r1
        ring = [Vector((math.cos(2 * math.pi * i / segs), math.sin(2 * math.pi * i / segs), 0))
                for i in range(segs)]
        verts = [basis @ (v * r0) + p for v in ring] + [basis @ (v * r1) + q for v in ring]
        faces = [(i, (i + 1) % segs, (i + 1) % segs + segs, i + segs) for i in range(segs)]
        faces += [list(range(segs)), list(range(segs, 2 * segs))]
        return self.add(verts, faces)

    def wire(self, points, r, segs=12):
        for p, q in zip(points, points[1:]):
            self.rod(p, q, r, segs=segs)
        for p in points[1:-1]:
            self.ball(p, r, segs=segs)
        return self

    def prism(self, points, lo, hi, axis="z"):
        """Extrude a 2D outline. axis='y' reads points as (x, z); axis='x' as (y, z)."""
        def at(p, t):
            return {"z": (p[0], p[1], t), "y": (p[0], t, p[1]), "x": (t, p[0], p[1])}[axis]
        n = len(points)
        verts = [at(p, lo) for p in points] + [at(p, hi) for p in points]
        faces = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
        return self.add(verts, faces + [list(range(n)), list(range(n, 2 * n))])

    def torus(self, center, r, t, segs=96, sides=10, tilt=None):
        tilt = tilt or Matrix.Identity(3)
        c, verts, faces = Vector(center), [], []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            for j in range(sides):
                b = 2 * math.pi * j / sides
                rr = r + t * math.cos(b)
                verts.append(tilt @ Vector((rr * math.cos(a), rr * math.sin(a), t * math.sin(b))) + c)
                k, m = (i + 1) % segs, (j + 1) % sides
                faces.append((i * sides + j, k * sides + j, k * sides + m, i * sides + m))
        return self.add(verts, faces)


class Stop:
    """One model. `explode` maps part id to its offset when taken apart."""

    # Opening camera (azimuth, elevation in degrees). Keep in step with `view` in src/content.ts.
    def __init__(self, name, explode=None, view=(32, 26), open=False):
        self.name, self.explode, self.geos = name, explode or {}, []
        self.view, self.open = view, open
        # Marker positions set by hand, for parts that share a space at different stages.
        self.pin = {}
        self.rng = random.Random(name)

    def geo(self, part, mat, tag=None, origin=(0, 0, 0)):
        g = Geo(part, mat, tag, origin)
        self.geos.append(g)
        return g

    def build(self):
        coll = bpy.data.collections.new(self.name)
        bpy.context.scene.collection.children.link(coll)
        objects = []
        for g in self.geos:
            if not g.verts:
                continue
            label = f"{self.name}.{g.part}.{g.tag or g.mat}"
            mesh = bpy.data.meshes.new(label)
            mesh.from_pydata([v - g.origin for v in g.verts], [], g.faces)
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            for f in bm.faces:
                f.smooth = True
            bm.to_mesh(mesh)
            bm.free()
            mesh.set_sharp_from_angle(angle=math.radians(32))
            mesh.materials.append(material(g.mat))
            obj = bpy.data.objects.new(label, mesh)
            obj.location = g.origin
            obj["part"] = g.part
            obj["ex"] = list(map(float, self.explode.get(g.part, (0, 0, 0))))
            obj["origin"] = list(g.origin)
            if g.tag:
                obj["tag"] = g.tag
            coll.objects.link(obj)
            objects.append(obj)
        self.place_markers(objects)
        return objects

    def place_markers(self, objects):
        """Store a point per part that the app's opening camera can actually see."""
        shift = {o: Vector(o["ex"]) if self.open else Vector() for o in objects}
        trees = [(o, BVHTree.FromPolygons([v.co + o.location + shift[o] for v in o.data.vertices],
                                          [tuple(f.vertices) for f in o.data.polygons]))
                 for o in objects if material_alpha(o) > 0.5]
        az, el = math.radians(self.view[0]), math.radians(self.view[1])
        eye = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
        for part in dict.fromkeys(o["part"] for o in objects):
            mine = [o for o in objects if o["part"] == part]
            if part in self.pin:
                mine[0]["marker"] = list(map(float, self.pin[part]))
                continue
            faces = [(f.center + o.location + shift[o], f.area) for o in mine for f in o.data.polygons]
            self.rng.shuffle(faces)
            faces = sorted(faces[:1500], key=lambda f: -f[1])[:400]
            seen = [p for p, _ in faces if not any(t.ray_cast(p + eye * 0.02, eye)[0] for _, t in trees)]
            pool = seen or [p for p, _ in faces]
            middle = sum(pool, Vector()) / len(pool)
            best = min(pool, key=lambda p: (p - middle).length)
            mine[0]["marker"] = list(best - shift[mine[0]])
