"""Make track: sand to finished chip. Sizes are schematic."""
import math

from mathutils import Vector

from kit import Stop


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


# Steps 3 to 6 all show the same speck of silicon, so each starts where the last one ended. Slice zooms in to it and
# pack zooms back out. The tool for each step sits above it, up to CEILING, which keeps the framing identical.
FINS, FIN, EDGE, DEEP = (-3.6, -1.8, 0, 1.8, 3.6), 0.8, 4.5, 2.8
FLOOR, TOP, GLASS, CEILING = 1.4, 3.4, 2.4, 8.4
GAPS = [(-EDGE, FINS[0] - FIN / 2)] + [(x + FIN / 2, x + 1.8 - FIN / 2) for x in FINS[:-1]] + [(FINS[-1] + FIN / 2, EDGE)]

# The whole wafer, used before and after the close-up. MARK is the chip the story follows.
HOME, WAFER_R, PITCH, POLE, MARK, FAILED = 2.2, 4.3, 0.7, 1.1, (0, -1), ((-3, 2), (2, 3), (4, -1), (-2, -4), (1, -3))


def slab(geo, x0, x1, z0, z1, y0=-DEEP, y1=DEEP, bevel=0):
    return geo.box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), bevel)


def sites():
    """Grid positions of every whole chip that fits on the wafer."""
    n = int(WAFER_R / PITCH) + 1
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            if math.hypot((abs(i) + 0.5) * PITCH, (abs(j) + 0.5) * PITCH) < WAFER_R * 0.97:
                yield i, j


def tile(geo, i, j, z=HOME + 0.06, h=0.03, gap=0.07):
    return geo.box((i * PITCH, j * PITCH, z + h / 2), (PITCH - gap, PITCH - gap, h), 0)


def flag(geo):
    """The followed chip, with a pole that holds its marker clear of it."""
    tile(geo, *MARK, h=0.04, gap=0.0)
    geo.rod((0, MARK[1] * PITCH, HOME), (0, MARK[1] * PITCH, HOME + POLE), 0.028, segs=12)


def slice_(name):
    s = Stop(name, {"saw": (0, 0, 0.8), "ingot": (-0.5, 0, 0)})
    r, z, thick, start = 2.2, 2.5, 0.2, -0.2
    s.geo("ingot", "silicon").cyl(((start - 4.2) / 2, 0, z), r, start + 4.2, "x", 0.01, 96)
    for i in range(9):
        x = start + (i + 0.5) * thick
        s.geo("blanks", "silicon", "blank", (x, 0, z)).cyl((x, 0, z), r, thick, "x", 0.005, 96)
    roller, wire = s.geo("saw", "steel", "saw"), s.geo("saw", "gold", "saw")
    for y in (-2.7, 2.7):
        roller.cyl((start + 4.5 * thick, y, 5.35), 0.26, 2.6, "x", 0.04, 32)
    for i in range(10):
        wire.rod((start + i * thick, -2.7, 5.09), (start + i * thick, 2.7, 5.09), 0.022, segs=8)
    o = (0, 0, HOME)
    s.geo("wafer", "wafer", "disc", o).cyl(o, WAFER_R, 0.12, bevel=0.03, segs=128)
    s.geo("notch", "line", "disc", o).prism([(-0.16, -WAFER_R - 0.01), (0.16, -WAFER_R - 0.01), (0, -WAFER_R + 0.24)], HOME - 0.065, HOME + 0.066)
    grid = s.geo("sites", "silicon_dark", "sites", o)
    for i, j in sites():
        if (i, j) != MARK:
            tile(grid, i, j, h=0.012)
    flag(s.geo("chip", "mark", "sites", o))
    top = (0, 0, HOME + 0.06)
    s.geo("pad", "graphite", "pad", top).cyl((0, 0, top[2] + 0.13), 1.6, 0.22, segs=64)
    head = s.geo("pad", "steel", "pad", top)
    head.cyl((0, 0, top[2] + 0.45), 1.5, 0.42, segs=64)
    head.cyl((0, 0, top[2] + 1.6), 0.24, 2.0, segs=32)
    slab(s.geo("speck", "silicon", "speck"), -EDGE, EDGE, 0, TOP)
    s.pin.update(blanks=(start + 9 * thick, -0.5, z), notch=(0, -WAFER_R + 0.1, HOME + 0.07), wafer=(-2.2, -2.4, HOME + 0.07), pad=(0, -1.5, top[2] + 0.45),
                 sites=(2 * PITCH, -PITCH, HOME + 0.08), chip=(0, -PITCH, HOME + POLE), speck=(0.9, -DEEP, 1.6))
    return s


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


FRONT, RIGHT, LOW, HIGH, LINES = -1.5, 2.8, 4.7, 6.0, FINS[:4]


def wired(s, below, ins, lin, cu, via):
    """Doped transistors with one finished layer of wiring. The insulator stops short at the front and right to keep them in view."""
    ends = transistors(s, dict.fromkeys(("body", "isolation", "oxide", "gate", "regions"), below) | {"doped": "ntype"})
    for x in FINS:
        for y0, y1 in ((-DEEP - 0.01, -0.81), (0.81, DEEP + 0.01)):
            slab(ends, x - FIN / 2 - 0.01, x + FIN / 2 + 0.01, GLASS, TOP + 0.01, y0, y1)
    t, half = 0.09, 0.5
    outline = [(-EDGE, GLASS), (-EDGE, HIGH)]
    for x in LINES:
        outline += [(x - half, HIGH), (x - half, LOW), (x + half, LOW), (x + half, HIGH)]
        lin.prism([(x - half, HIGH), (x - half, LOW), (x + half, LOW), (x + half, HIGH), (x + half - t, HIGH), (x + half - t, LOW + t),
                   (x - half + t, LOW + t), (x - half + t, HIGH)], FRONT - 0.005, DEEP, axis="y")
        slab(cu, x - half + t, x + half - t, LOW + t, HIGH, FRONT - 0.005, DEEP)
        slab(via, x - 0.2, x + 0.2, TOP + 0.02, LOW, FRONT - 0.03, FRONT + 0.4)
    ins.prism(outline + [(RIGHT, HIGH), (RIGHT, GLASS)], FRONT, DEEP, axis="y")


def wire(name):
    s = Stop(name, {"pad": (0, 0, 1.0), "stencil": (0, 0, 1.6), "copper": (0, 0, 1.4), "liner": (0, 0, 0.7), "below": (0, 0, -0.6)})
    # Everything that rises with the insulator is scaled from the same height.
    base, half = (0, 0, GLASS), 0.5
    ins = s.geo("insulator", "glass", "cover", base)
    wired(s, "below", ins, s.geo("liner", "nitride", "liner"), s.geo("copper", "copper", "lines", (0, 0, LOW + 0.09)), s.geo("vias", "tungsten", "via"))
    plug, hole, over = s.geo("insulator", "glass", "plug", base), s.geo("insulator", "line", "hole"), s.geo("copper", "copper", "over", (0, 0, HIGH))
    mask, edge = s.geo("stencil", "resist", "stencil", (0, 0, HIGH)), -EDGE
    for x in LINES:
        slab(plug, x - half, x + half, LOW, HIGH, FRONT, DEEP)
        slab(hole, x - 0.2, x + 0.2, TOP + 0.02, LOW, FRONT - 0.015, FRONT + 0.4)
        slab(mask, edge, x - half, HIGH, HIGH + 0.35, FRONT, DEEP)
        edge = x + half
    slab(mask, edge, RIGHT, HIGH, HIGH + 0.35, FRONT, DEEP)
    slab(over, -EDGE, RIGHT, HIGH, HIGH + 0.45, FRONT, DEEP, 0.05)
    c = (-0.85, 0.65, HIGH)
    s.geo("pad", "graphite", "pad", c).cyl((c[0], c[1], HIGH + 0.13), 1.15, 0.22, segs=64)
    head = s.geo("pad", "steel", "pad", c)
    head.cyl((c[0], c[1], HIGH + 0.45), 1.1, 0.42, segs=64)
    head.cyl((c[0], c[1], (HIGH + 0.6 + CEILING) / 2), 0.22, CEILING - HIGH - 0.6, segs=32)
    s.pin.update(insulator=(-0.9, FRONT, 5.3), liner=(-1.35, FRONT, 5.4), copper=(0, FRONT, 5.4), vias=(0, FRONT, 4.1), stencil=(0.9, -1.0, HIGH + 0.35),
                 below=(1.8, -2.1, TOP), pad=(c[0], c[1] - 1.1, HIGH + 0.45))
    return s


def pack(name):
    s = Stop(name, {"layers": (0, 0, 0.7), "lid": (0, 0, 0.6), "die": (0, 0, 0.5)})
    # The close-up exactly as the last step left it, then three more wiring layers, thicker toward the top.
    wired(s, "speck", *(s.geo("speck", m) for m in ("glass", "nitride", "copper", "tungsten")))
    for n, (z0, z1, across, width, spots) in enumerate((
            (HIGH, 6.7, True, 0.45, (-1.275, -0.4, 0.5, 1.4, 2.3)), (6.7, 7.5, False, 0.9, (-3.6, -1.6, 0.4, 2.1)), (7.5, CEILING, True, 1.3, (-0.85, 1.5)))):
        o = (0, 0, z0)
        slab(s.geo("layers", "glass", f"layer{n}", o), -EDGE, RIGHT, z0, z1, FRONT, DEEP)
        cu, deep = s.geo("layers", "copper", f"layer{n}", o), z0 + (z1 - z0) * 0.4
        for c in spots:
            if across:
                slab(cu, -EDGE - 0.01, RIGHT + 0.01, deep, z1 + 0.01, c - width / 2 - 0.01, c + width / 2)
            else:
                slab(cu, c - width / 2, c + width / 2, deep, z1 + 0.01, FRONT - 0.01, DEEP + 0.01)
        for x in (-2.7, 0.9):
            slab(cu, x - 0.14, x + 0.14, z0, deep, FRONT - 0.01, FRONT + 0.3)

    o = (0, 0, HOME)
    s.geo("wafer", "wafer", "disc", o).cyl(o, WAFER_R, 0.12, bevel=0.03, segs=128)
    good = s.geo("wafer", "die_a", "disc", o)
    for i, j in sites():
        if (i, j) != MARK and (i, j) not in FAILED:
            tile(good, i, j)
    for i, j in FAILED:
        tile(s.geo("bad", "die_a", "bad", o), i, j)
    flag(s.geo("chip", "mark", "mark", o))
    s.geo("tape", "steel", "tape", o).tubewall((0, 0, HOME - 0.06), WAFER_R + 0.25, WAFER_R + 0.65, 0.16, segs=96)
    s.geo("tape", "tape", "tape", o).cyl((0, 0, HOME - 0.1), WAFER_R + 0.26, 0.05, segs=96)

    top = (0, 0, HOME + 0.1)
    probe = s.geo("probe", "steel", "probe", top)
    for k in range(5):
        for y in (-0.22, 0.22):
            x = (k - 2) * 0.11
            probe.rod((x, y, top[2]), (x * 1.6, y * 1.6, top[2] + 0.5), 0.012, 0.03, 8)
    s.geo("probe", "pcb", "probe", top).cyl((0, 0, top[2] + 0.58), 0.85, 0.16, segs=48)
    probe.cyl((0, 0, top[2] + 0.95), 0.4, 0.6, segs=40)
    blade = s.geo("blade", "steel", "blade", top)
    blade.cyl((0, 0, top[2] + 0.95), 1.0, 0.03, "x", 0.005, 72)
    blade.cyl((0, 0, top[2] + 0.95), 0.36, 0.22, "x", 0.04, 32)
    blade.cyl((0.6, 0, top[2] + 0.95), 0.15, 1.2, "x", 0.03, 24)

    # The package, drawn much larger than the wafer above it.
    s.geo("base", "substrate", "base").box((0, 0, 0.55), (6.4, 5.2, 0.3), 0.04)
    ball = s.geo("base", "indium", "base")
    for i in range(12):
        for j in range(10):
            ball.ball(((i - 5.5) * 0.5, (j - 4.5) * 0.48, 0.2), 0.2, 12)
    d = (0, 0, 1.12)
    s.geo("die", "wafer", "die", d).box((0, 0, 1.17), (2.8, 2.8, 0.26), 0.02)
    s.geo("die", "mark", "die", d).box((0, 0, 1.02), (2.76, 2.76, 0.05), 0)
    bumps = s.geo("die", "indium", "die", d)
    for i in range(9):
        for j in range(9):
            bumps.ball(((i - 4) * 0.29, (j - 4) * 0.29, 0.85), 0.13, 10)
    s.geo("lid", "nickel", "lid").prism([(-2.6, 3.4), (2.6, 3.4), (2.6, 3.75), (2.1, 3.75), (2.1, 3.95), (-2.1, 3.95), (-2.1, 3.75), (-2.6, 3.75)], -2.1, 2.1, axis="y")
    s.pin.update(speck=(1.8, -2.1, TOP), layers=(0.4, FRONT, 7.2), wafer=(-3 * PITCH, -2 * PITCH, HOME + 0.1), bad=(4 * PITCH, -PITCH, HOME + 0.1), chip=(0, -PITCH, HOME + POLE),
                 tape=(-2.6, -3.95, HOME + 0.02), probe=(0, -0.85, top[2] + 0.58), blade=(0, -0.9, top[2] + 1.2), base=(-1.8, -2.6, 0.55), die=(0.6, -1.4, 1.17), lid=(0, -2.1, 3.6))
    return s


STOPS = {"grow": grow, "slice": slice_, "print": print_, "etch": etch, "dope": dope, "wire": wire, "pack": pack}
