"""Make track: sand to finished chip. Sizes are schematic."""
import math

from mathutils import Vector

from kit import Stop


def dies(geo, center, r, pitch, z, h=0.012, gap=0.04, skip=()):
    n = int(r / pitch) + 1
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            x, y = i * pitch, j * pitch
            if math.hypot(abs(x) + pitch / 2, abs(y) + pitch / 2) < r * 0.97 and (i, j) not in skip:
                geo.box((center[0] + x, center[1] + y, z), (pitch - gap, pitch - gap, h), 0)


def grow(name):
    s = Stop(name, {"seed": (0, 0, 1.6), "ingot": (0, 0, 1.0), "heater": (0, 0, -0.7), "melt": (0, 0, -0.1)})
    cut = (-20, 200)
    s.geo("crucible", "quartz").lathe(
        [(0, 0), (2.3, 0), (2.9, 0.5), (2.9, 2.7), (2.7, 2.7), (2.7, 0.6), (2.2, 0.2), (0, 0.2)], arc=cut)
    s.geo("melt", "melt").lathe([(0, 0.21), (2.19, 0.21), (2.69, 0.61), (2.69, 1.75), (0, 1.75)], arc=cut)
    heater = s.geo("heater", "graphite")
    for i in range(19):
        a = math.radians(-20 + i * 12.2)
        heater.box((3.3 * math.cos(a), 3.3 * math.sin(a), 1.2), (0.22, 0.5, 3.0), 0.04, a)
    heater.tubewall((0, 0, -0.35), 3.15, 3.5, 0.2, arc=cut)
    s.geo("ingot", "wafer", "spin").lathe(
        [(0, 1.7), (1.38, 1.7), (1.4, 1.8), (1.4, 5.0), (1.32, 5.35), (1.0, 5.75), (0.5, 6.1), (0.17, 6.35), (0.12, 6.8), (0, 6.8)], segs=64)
    seed = s.geo("seed", "silicon_dark", "spin")
    seed.box((0, 0, 7.15), (0.22, 0.22, 0.75), 0.02)
    s.geo("seed", "steel", "spin").cyl((0, 0, 7.75), 0.24, 0.6, segs=24)
    s.geo("seed", "steel", "spin").cyl((0, 0, 8.3), 0.05, 0.7, segs=12)
    return s


def slice_(name):
    s = Stop(name, {"saw": (0, 0, 2.0), "ingot": (-1.4, 0, 0), "blanks": (0.8, 0, 0), "wafer": (0, -1.2, 0.8)})
    r, y, z = 1.7, 1.2, 1.9
    s.geo("ingot", "silicon").cyl((-3.2, y, z), r, 3.4, "x", 0.05, 72)
    blanks = s.geo("blanks", "wafer")
    for i in range(9):
        blanks.cyl((-1.25 + i * 0.32 + 0.012 * i * i, y, z), r, 0.09, "x", 0.02, 72)
    roller, wire = s.geo("saw", "steel"), s.geo("saw", "gold")
    for ry in (y - 2.5, y + 2.5):
        roller.cyl((-0.1, ry, z + 1.95), 0.26, 3.2, "x", 0.04, 32)
    for i in range(9):
        x = -1.41 + i * 0.32 + 0.012 * i * i
        wire.rod((x, y - 2.5, z + 1.7), (x, y + 2.5, z + 1.7), 0.022, segs=8)
    c = (2.6, -1.9)
    s.geo("wafer", "wafer").cyl((*c, 0.05), 2.1, 0.09, bevel=0.03, segs=96)
    s.geo("notch", "line").prism([(c[0] - 0.12, c[1] - 2.11), (c[0] + 0.12, c[1] - 2.11), (c[0], c[1] - 1.93)], 0, 0.105)
    return s


def print_(name):
    s = Stop(name, {"mask": (0, 0, 1.2), "wafer": (0, 0, -0.8), "source": (-1.4, 0, 0)}, view=(18, 16))
    src, m1, mask = Vector((-4.6, 0, 2.6)), Vector((-2.4, 0, 0.9)), Vector((-0.6, 0, 6.6))
    m2, m3, spot = Vector((1.2, 0, 2.6)), Vector((2.2, 0, 5.2)), Vector((3.0, 0, 0.34))

    s.geo("source", "plasma_core").ball(src, 0.3, 24)
    bowl = s.geo("source", "steel")
    n = len(bowl.verts)
    bowl.lathe([(0, -0.95)] + [(1.05 * math.sin(math.radians(t)), -0.95 * math.cos(math.radians(t))) for t in range(10, 81, 10)]
               + [(1.15 * math.sin(math.radians(t)), -1.05 * math.cos(math.radians(t))) for t in range(80, 9, -10)] + [(0, -1.05)], segs=40)
    turn = (m1 - src).to_track_quat("Z", "Y").to_matrix()
    for i in range(n, len(bowl.verts)):
        bowl.verts[i] = turn @ bowl.verts[i] + src

    mirrors, backs = s.geo("mirrors", "wafer"), s.geo("mirrors", "graphite")
    for a, p, b, r in ((src, m1, mask, 0.62), (mask, m2, m3, 0.7), (m2, m3, spot, 0.6)):
        normal = ((a - p).normalized() + (b - p).normalized()).normalized()
        mirrors.rod(p - normal * 0.1, p - normal * 0.02, r, segs=40)
        backs.rod(p - normal * 0.3, p - normal * 0.1, r * 0.9, segs=40)

    s.geo("mask", "graphite").box((mask.x, 0, mask.z + 0.2), (2.6, 2.6, 0.26), 0.04)
    s.geo("mask", "wafer").box((mask.x, 0, mask.z + 0.04), (2.2, 2.2, 0.06), 0.01)
    pattern = s.geo("mask", "line")
    for i in range(8):
        for j in range(8):
            if s.rng.random() < 0.55:
                pattern.box((mask.x - 0.88 + i * 0.25, -0.88 + j * 0.25, mask.z), (0.23, 0.12, 0.03), 0)
    beam = s.geo("beam", "beam")
    for p, q, r0, r1 in ((src, m1, 0.2, 0.42), (m1, mask, 0.42, 0.5), (mask, m2, 0.5, 0.42), (m2, m3, 0.42, 0.34), (m3, spot, 0.34, 0.12)):
        beam.rod(p, q, r0, r1, 28)
    s.geo("wafer", "graphite").box((3.0, 0, -0.05), (4.4, 4.4, 0.4), 0.06)
    s.geo("wafer", "wafer").cyl((3.0, 0, 0.21), 2.0, 0.08, segs=96)
    dies(s.geo("wafer", "resist"), (3.0, 0), 2.0, 0.42, 0.258)
    return s


def etch(name):
    s = Stop(name, {"mask": (0, 0, 1.4), "plasma": (0, 0, 1.2)})
    s.geo("silicon", "silicon").box((0, 0, 0.7), (9, 5.6, 1.4), 0.03)
    ridge, mask = s.geo("ridges", "silicon"), s.geo("mask", "resist")
    pitch, w = 1.72, 0.8
    for i in range(6):
        x = (i - 2.5) * pitch
        w2 = w if 0 < i < 5 else 0.4
        x2 = x if 0 < i < 5 else math.copysign(4.3, x)
        ridge.box((x2, 0, 2.4), (w2, 5.6, 2.0), 0)
        mask.box((x2, 0, 3.65), (w2, 5.6, 0.5), 0.03)
        if i < 5:
            a = x + w / 2 if i else -4.1
            b = x + pitch - w / 2 if i < 4 else 4.1
            s.geo("trench", "silicon_dark", "trench", origin=((a + b) / 2, 0, 1.4)).box(((a + b) / 2, 0, 2.4), (b - a - 0.01, 5.58, 2.0), 0)
    s.geo("plasma", "plasma").box((0, 0, 7.1), (9, 5.6, 1.3), 0.3)
    return s


def dope(name):
    s = Stop(name, {"gate": (0, 0, 1.7), "oxide": (0, 0, 0.8), "regions": (0, 0, 0.0), "isolation": (0, 0, -0.8), "body": (0, 0, -1.6)})
    s.geo("body", "ptype_light").prism(
        [(-3.6, 0), (3.6, 0), (3.6, 2.2), (3.4, 2.2), (3.4, 1.35), (3.1, 1.0), (1.4, 1.0), (1.05, 1.35), (1.05, 2.2),
         (-1.05, 2.2), (-1.05, 1.35), (-1.4, 1.0), (-3.1, 1.0), (-3.4, 1.35), (-3.4, 2.2), (-3.6, 2.2)], -2.6, 2.6, axis="y")
    for k in (-1, 1):
        s.geo("regions", "ntype", "dose").prism(
            [(k * x, z) for x, z in ((3.4, 2.2), (3.4, 1.35), (3.1, 1.0), (1.4, 1.0), (1.05, 1.35), (1.05, 2.2))], -2.6, 2.6, axis="y")
        s.geo("isolation", "oxide_solid").box((k * 4.1, 0, 1.1), (0.98, 5.2, 2.24), 0.03)
    s.geo("oxide", "oxide_solid").box((0, 0, 2.27), (2.1, 5.2, 0.13), 0)
    s.geo("gate", "gate").box((0, 0, 3.05), (2.1, 5.2, 1.4), 0.05)
    return s


def wire(name):
    s = Stop(name, {"pad": (0, 0, 1.6), "copper": (0, 0, 1.6), "liner": (0, 0, 0.8), "below": (0, 0, -1.2)})
    ins, lin, cu = s.geo("insulator", "oxide_solid"), s.geo("liner", "nitride", "liner"), s.geo("copper", "copper", "lines")
    t, half = 0.09, 0.55
    outline, tops = [(-4.5, 0)], []
    for i in range(4):
        c = (i - 1.5) * 2.1
        deep = i in (0, 2)
        z = 1.2
        outline += [(c - half, 2.8), (c - half, z), (c + half, z), (c + half, 2.8)]
        lin.prism([(c - half, 2.8), (c - half, z), (c + half, z), (c + half, 2.8), (c + half - t, 2.8), (c + half - t, z + t),
                   (c - half + t, z + t), (c - half + t, 2.8)], -2.6, 2.6, axis="y")
        cu.box((c, 0, (z + t + 2.8) / 2), (2 * (half - t), 5.2, 2.8 - z - t), 0)
        tops.append(c)
        if deep:
            s.geo("below", "copper_dark").cyl((c, -1.6, 0.1), 0.3, 2.18, segs=24)
    outline = [(-4.5, 0), (-4.5, 2.8)] + outline[1:] + [(4.5, 2.8), (4.5, 0)]
    ins.prism(outline, -2.6, 2.6, axis="y")
    s.geo("below", "silicon").box((0, 0, -0.5), (9, 5.2, 0.98), 0.03)
    s.geo("copper", "copper", "over").box((0, 0, 3.12), (9, 5.2, 0.62), 0.08)
    s.geo("pad", "steel", "pad").cyl((0, 0, 5.5), 2.9, 0.5, segs=64)
    s.geo("pad", "graphite", "pad").cyl((0, 0, 5.1), 3.0, 0.3, segs=64)
    s.geo("pad", "steel", "pad").cyl((0, 0, 6.2), 0.4, 1.0, segs=32)
    return s


def pack(name):
    s = Stop(name, {"blade": (0, 0, 1.4), "die": (0, 0, 1.0), "base": (0.6, 0, 0)})
    c = (-2.1, 0)
    s.geo("tape", "steel").tubewall((*c, 0), 3.35, 3.8, 0.14, segs=72)
    s.geo("tape", "tape").cyl((*c, -0.02), 3.36, 0.05, segs=72)
    tiles = s.geo("wafer", "wafer")
    n, p = 5, 0.62
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            x, y = i * p, j * p
            if math.hypot(abs(x) + p / 2, abs(y) + p / 2) < 2.95 and (i, j) != (3, 0):
                tiles.box((c[0] + x, c[1] + y, 0.09), (p - 0.05, p - 0.05, 0.13), 0.01)
    dies(s.geo("wafer", "die_d"), c, 2.95 / 0.97, p, 0.16, 0.012, 0.16, {(3, 0)})
    blade = s.geo("blade", "steel")
    blade.cyl((c[0] - p / 2, -0.6, 1.62), 1.5, 0.035, "x", 0.005, 72)
    blade.cyl((c[0] - p / 2, -0.6, 1.62), 0.5, 0.3, "x", 0.04, 32)
    blade.cyl((c[0] + 0.6, -0.6, 1.62), 0.2, 1.7, "x", 0.03, 24)
    x = 4.1
    s.geo("base", "substrate").box((x, 0, 0), (2.9, 2.9, 0.2), 0.03)
    ball = s.geo("base", "indium")
    for i in range(8):
        for j in range(8):
            ball.ball((x + (i - 3.5) * 0.34, (j - 3.5) * 0.34, -0.17), 0.11, 12)
    s.geo("die", "wafer").box((x, 0, 1.75), (1.5, 1.5, 0.2), 0.02)
    s.geo("die", "die_d").box((x, 0, 1.64), (1.44, 1.44, 0.03), 0)
    bumps = s.geo("die", "indium")
    for i in range(7):
        for j in range(7):
            bumps.ball((x + (i - 3) * 0.2, (j - 3) * 0.2, 1.57), 0.065, 10)
    return s


STOPS = {"grow": grow, "slice": slice_, "print": print_, "etch": etch, "dope": dope, "wire": wire, "pack": pack}
