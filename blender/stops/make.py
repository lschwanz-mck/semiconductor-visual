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


# Print, etch, dope and wire all show the same speck of silicon, so each step starts where the last one ended.
# The tool for each step sits above it, up to CEILING, which keeps the framing identical.
FINS, FIN, EDGE, DEEP = (-3.6, -1.8, 0, 1.8, 3.6), 0.8, 4.5, 2.8
FLOOR, TOP, GLASS, CEILING = 1.4, 3.4, 2.4, 8.4
GAPS = [(-EDGE, FINS[0] - FIN / 2)] + [(x + FIN / 2, x + 1.8 - FIN / 2) for x in FINS[:-1]] + [(FINS[-1] + FIN / 2, EDGE)]


def slab(geo, x0, x1, z0, z1, y0=-DEEP, y1=DEEP, bevel=0):
    return geo.box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), bevel)


def print_(name):
    s = Stop(name, {"mask": (0, 0, 0.8), "source": (-0.8, 0, 0), "stencil": (0, 0, 0.5), "exposed": (0, 0, 0.5), "silicon": (0, 0, -0.6)})
    slab(s.geo("silicon", "silicon"), -EDGE, EDGE, 0, TOP)
    keep = s.geo("stencil", "resist", "film", (0, 0, TOP))
    for x in FINS:
        slab(keep, x - FIN / 2, x + FIN / 2, TOP, TOP + 0.5)
    lit = s.geo("exposed", "resist", "film", (0, 0, TOP))
    for x0, x1 in GAPS:
        slab(lit, x0, x1, TOP, TOP + 0.5)

    src, m1, mask = Vector((-4.2, 0, 6.7)), Vector((-3.1, 0, 5.2)), Vector((-2.4, 0, 8.1))
    m2, m3 = Vector((-1.2, 0, 5.9)), Vector((2.4, 0, 7.7))
    s.geo("source", "plasma_core", "optics").ball(src, 0.18, 24)
    bowl = s.geo("source", "steel", "optics")
    n = len(bowl.verts)
    ring = [math.radians(t) for t in range(10, 81, 10)]
    bowl.lathe([(0, -0.57)] + [(0.63 * math.sin(t), -0.57 * math.cos(t)) for t in ring]
               + [(0.69 * math.sin(t), -0.63 * math.cos(t)) for t in reversed(ring)] + [(0, -0.63)], segs=40)
    turn = (m1 - src).to_track_quat("Z", "Y").to_matrix()
    for i in range(n, len(bowl.verts)):
        bowl.verts[i] = turn @ bowl.verts[i] + src
    mirrors, backs = s.geo("mirrors", "wafer", "optics"), s.geo("mirrors", "graphite", "optics")
    for a, p, b, r in ((src, m1, mask, 0.42), (mask, m2, m3, 0.42), (m2, m3, Vector((0, 0, TOP)), 0.55)):
        normal = ((a - p).normalized() + (b - p).normalized()).normalized()
        mirrors.rod(p - normal * 0.07, p, r, segs=40)
        backs.rod(p - normal * 0.2, p - normal * 0.07, r * 0.9, segs=40)
    # Dark bars run right through the plate so the pattern can be read from above.
    slab(s.geo("mask", "glass", "optics"), mask.x - 0.95, mask.x + 0.95, mask.z, mask.z + 0.18, -0.8, 0.8, 0.02)
    bars = s.geo("mask", "line", "optics")
    for x in FINS:
        slab(bars, mask.x + x * 0.2 - 0.08, mask.x + x * 0.2 + 0.08, mask.z - 0.03, CEILING - 0.08, -0.7, 0.7)
    beam = s.geo("beam", "beam", "optics")
    for p, q, r0, r1 in ((src, m1, 0.12, 0.26), (m1, mask, 0.26, 0.34), (mask, m2, 0.34, 0.26), (m2, m3, 0.26, 0.3)):
        beam.rod(p, q, r0, r1, 28)
    sheets = s.geo("beam", "beam_soft", "optics")
    for x0, x1 in GAPS:
        c, w, z = m3.x + (x0 + x1) * 0.03, 0.03, m3.z - 0.05
        sheets.add([(c - w, -0.3, z), (c + w, -0.3, z), (c + w, 0.3, z), (c - w, 0.3, z),
                    (x0, -DEEP, TOP + 0.5), (x1, -DEEP, TOP + 0.5), (x1, DEEP, TOP + 0.5), (x0, DEEP, TOP + 0.5)],
                   [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    s.pin.update(stencil=(0, -1.6, TOP + 0.5), exposed=(2.7, -1.6, TOP + 0.5), silicon=(0.9, -DEEP, 1.6), beam=(1.7, -0.5, 6.1))
    return s


def etch(name):
    s = Stop(name, {"mask": (0, 0, 0.9), "plasma": (0, 0, 0.6), "silicon": (0, 0, -0.6)})
    slab(s.geo("silicon", "silicon"), -EDGE, EDGE, 0, FLOOR)
    ridge, mask, trench = s.geo("ridges", "silicon"), s.geo("mask", "resist", "stencil", (0, 0, TOP)), s.geo("trench", "silicon", "trench", (0, 0, FLOOR))
    for x in FINS:
        slab(ridge, x - FIN / 2, x + FIN / 2, FLOOR, TOP)
        slab(mask, x - FIN / 2, x + FIN / 2, TOP, TOP + 0.5)
    for x0, x1 in GAPS:
        slab(trench, x0, x1, FLOOR, TOP)
    slab(s.geo("plasma", "plasma", "plasma"), -EDGE, EDGE, 7.2, CEILING, bevel=0.3)
    s.pin.update(mask=(0, -1.6, TOP + 0.5), ridges=(1.8, -DEEP, 2.7), trench=(-0.9, -DEEP, 2.2), silicon=(0.9, -DEEP, 0.7), plasma=(0, -DEEP, 7.8))
    return s


def transistors(s, parts):
    """Fins, insulation and gate. `parts` names the part each belongs to."""
    body = s.geo(parts["body"], "silicon", "body")
    slab(body, -EDGE, EDGE, 0, FLOOR)
    fill = s.geo(parts["isolation"], "oxide_solid", "fill", (0, 0, FLOOR))
    film = s.geo(parts["oxide"], "spacer_solid", "film", (0, 0, GLASS))
    for x in FINS:
        slab(body, x - FIN / 2, x + FIN / 2, FLOOR, TOP)
        slab(film, x - FIN / 2 - 0.09, x + FIN / 2 + 0.09, GLASS, TOP + 0.09, -0.8, 0.8)
    for x0, x1 in GAPS:
        slab(fill, x0, x1, FLOOR, GLASS)
    slab(s.geo(parts["gate"], "gate", "gate", (0, 0, GLASS)), -EDGE, EDGE, GLASS + 0.01, 4.2, -0.65, 0.65, 0.03)
    return s.geo(parts["regions"], parts["doped"], "dose")


def dope(name):
    s = Stop(name, {"gate": (0, 0, 1.6), "oxide": (0, 0, 0.9), "ions": (0, 0, 0.6), "isolation": (0, -1.4, 0), "body": (0, 0, -0.6)})
    ends = transistors(s, dict(body="body", isolation="isolation", oxide="oxide", gate="gate", regions="regions", doped="silicon"))
    for x in FINS:
        for y0, y1 in ((-DEEP - 0.01, -0.81), (0.81, DEEP + 0.01)):
            slab(ends, x - FIN / 2 - 0.01, x + FIN / 2 + 0.01, GLASS, TOP + 0.01, y0, y1)
    slab(s.geo("ions", "ions", "ions"), -EDGE, EDGE, 7.8, CEILING, bevel=0.2)
    s.pin.update(gate=(0, -0.3, 4.2), oxide=(1.8, -0.78, TOP + 0.08), regions=(0, -1.9, TOP), isolation=(0.9, -DEEP, 1.9), body=(-0.9, -DEEP, 0.7), ions=(0, -DEEP, 8.1))
    return s


def wire(name):
    s = Stop(name, {"pad": (0, 0, 1.0), "stencil": (0, 0, 1.6), "copper": (0, 0, 1.4), "liner": (0, 0, 0.7), "below": (0, 0, -0.6)})
    ends = transistors(s, dict.fromkeys(("body", "isolation", "oxide", "gate", "regions"), "below") | {"doped": "ntype"})
    for x in FINS:
        for y0, y1 in ((-DEEP - 0.01, -0.81), (0.81, DEEP + 0.01)):
            slab(ends, x - FIN / 2 - 0.01, x + FIN / 2 + 0.01, GLASS, TOP + 0.01, y0, y1)
    # The insulator stops short at the front and right, so the transistors stay in view.
    front, right, t, half, low, high = -1.5, 2.8, 0.09, 0.5, 4.7, 6.0
    lines = FINS[:4]
    # Everything that rises with the insulator is scaled from the same height.
    base = (0, 0, GLASS)
    ins, plug = s.geo("insulator", "glass", "cover", base), s.geo("insulator", "glass", "plug", base)
    lin, cu = s.geo("liner", "nitride", "liner"), s.geo("copper", "copper", "lines", (0, 0, low + t))
    hole, via, over = s.geo("insulator", "line", "hole"), s.geo("vias", "tungsten", "via"), s.geo("copper", "copper", "over", (0, 0, high))
    mask = s.geo("stencil", "resist", "stencil", (0, 0, high))
    outline, edge = [(-EDGE, GLASS), (-EDGE, high)], -EDGE
    for x in lines:
        outline += [(x - half, high), (x - half, low), (x + half, low), (x + half, high)]
        slab(plug, x - half, x + half, low, high, front, DEEP)
        lin.prism([(x - half, high), (x - half, low), (x + half, low), (x + half, high), (x + half - t, high), (x + half - t, low + t),
                   (x - half + t, low + t), (x - half + t, high)], front - 0.005, DEEP, axis="y")
        slab(cu, x - half + t, x + half - t, low + t, high, front - 0.005, DEEP)
        slab(hole, x - 0.2, x + 0.2, TOP + 0.02, low, front - 0.015, front + 0.4)
        slab(via, x - 0.2, x + 0.2, TOP + 0.02, low, front - 0.03, front + 0.4)
        slab(mask, edge, x - half, high, high + 0.35, front, DEEP)
        edge = x + half
    slab(mask, edge, right, high, high + 0.35, front, DEEP)
    ins.prism(outline + [(right, high), (right, GLASS)], front, DEEP, axis="y")
    slab(over, -EDGE, right, high, high + 0.45, front, DEEP, 0.05)
    c = (-0.85, 0.65, high)
    s.geo("pad", "graphite", "pad", c).cyl((c[0], c[1], high + 0.13), 1.15, 0.22, segs=64)
    head = s.geo("pad", "steel", "pad", c)
    head.cyl((c[0], c[1], high + 0.45), 1.1, 0.42, segs=64)
    head.cyl((c[0], c[1], (high + 0.6 + CEILING) / 2), 0.22, CEILING - high - 0.6, segs=32)
    s.pin.update(insulator=(-0.9, front, 5.3), liner=(-1.35, front, 5.4), copper=(0, front, 5.4), vias=(0, front, 4.1), stencil=(0.9, -1.0, high + 0.35),
                 below=(1.8, -2.1, TOP), pad=(c[0], c[1] - 1.1, high + 0.45))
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
