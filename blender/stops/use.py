"""Use track: one device per common application. Sizes are schematic."""
import math

from kit import Stop


def diode(name):
    s = Stop(name, {"p": (-0.9, 0, 0), "n": (0.9, 0, 0), "anode": (-1.7, 0, 0), "cathode": (1.7, 0, 0), "depletion": (0, 0, 1.9)})
    z = 1.5
    s.geo("p", "ptype", "pside").box((-1.95, 0, z), (3.86, 2.4, 2.4), 0.05)
    s.geo("n", "ntype", "nside").box((1.95, 0, z), (3.86, 2.4, 2.4), 0.05)
    s.geo("depletion", "quartz", "depletion", origin=(0, 0, z)).box((0, 0, z), (1.0, 2.62, 2.62), 0.03)
    for part, k in (("anode", -1), ("cathode", 1)):
        s.geo(part, "nickel").box((k * 4.02, 0, z), (0.24, 2.5, 2.5), 0.04)
        s.geo(part, "copper").wire([(k * 4.1, 0, z), (k * 5.6, 0, z)], 0.13, 20)
    return s


def logic(name):
    s = Stop(name, {"input": (0, 0, 2.2), "output": (0, 0, 1.3), "power": (-1.0, 0, 1.3), "ground": (1.0, 0, 1.3), "body": (0, 0, -1.0)})
    s.geo("body", "silicon").box((0, 0, -0.55), (10, 4.4, 1.1), 0.04)
    s.geo("body", "oxide_solid").box((0, 0, 0.005), (0.5, 4.42, 0.5), 0)
    s.geo("pmos", "ntype_light").box((-2.55, 0, -0.18), (4.4, 4.42, 0.42), 0)
    for part, mat, cx in (("pmos", "ptype", -2.55), ("nmos", "ntype", 2.55)):
        g = s.geo(part, mat)
        for k in (-1, 1):
            g.box((cx + k * 1.2, 0, 0.02), (1.3, 3.2, 0.36), 0.04)
        s.geo(part, "oxide_solid").box((cx, 0, 0.1), (1.12, 3.6, 0.12), 0)
        s.geo("input", "gate", "input").box((cx, 0, 0.5), (1.1, 3.6, 0.66), 0.05)
    inp = s.geo("input", "gate", "input")
    inp.box((0, -2.0, 0.62), (6.2, 0.4, 0.4), 0.05)
    inp.box((0, -2.7, 0.62), (0.4, 1.4, 0.4), 0.05)
    out = s.geo("output", "copper", "output")
    for x in (-1.35, 1.35):
        out.box((x, 0.3, 0.95), (0.42, 0.42, 1.6), 0.04)
    out.box((0, 0.3, 1.86), (3.2, 0.6, 0.34), 0.05)
    out.box((0, 1.6, 1.86), (0.6, 2.4, 0.34), 0.05)
    s.geo("output", "glow", "lamp").ball((0, 3.0, 1.95), 0.46, 28)
    for part, mat, k in (("power", "copper", -1), ("ground", "copper_dark", 1)):
        g = s.geo(part, mat)
        g.box((k * 3.75, 0.3, 1.2), (0.42, 0.42, 2.1), 0.04)
        g.box((k * 3.95, 0, 2.4), (1.0, 4.4, 0.36), 0.05)
    return s


def memory(name):
    s = Stop(name, {"capacitor": (0, 0, 1.6), "dielectric": (0, 0, 1.6), "plate": (0, 0, 2.6), "wordline": (-0.6, -1.4, 0.6), "bitline": (-1.6, 0, 0.6), "body": (0, 0, -0.9)})
    s.geo("body", "silicon").box((0, 0, -0.4), (7.4, 4.6, 0.8), 0.04)
    fet = s.geo("transistor", "ntype")
    for x in (-1.95, 1.35):
        fet.box((x, 0, 0.12), (1.8, 1.5, 0.3), 0.04)
    s.geo("transistor", "ptype_light").box((-0.3, 0, 0.1), (1.5, 1.4, 0.24), 0)
    s.geo("transistor", "oxide_solid").box((-0.3, 0, 0.28), (1.3, 1.6, 0.1), 0)
    s.geo("wordline", "gate", "wordline").box((-0.3, 0, 0.66), (1.2, 4.9, 0.66), 0.05)
    b = s.geo("bitline", "copper", "bitline")
    b.box((-2.3, 0, 0.95), (0.4, 0.4, 1.4), 0.04)
    b.box((-2.7, 0, 1.86), (3.4, 0.62, 0.42), 0.05)
    x, arc = 1.6, (-35, 215)
    s.geo("capacitor", "tungsten").cyl((x, 0, 0.75), 0.28, 1.0, segs=24)
    s.geo("capacitor", "nickel").lathe([(0, 1.25), (1.0, 1.25), (1.0, 6.8), (0.84, 6.8), (0.84, 1.42), (0, 1.42)], (x, 0, 0), arc=arc)
    s.geo("dielectric", "nitride").tubewall((x, 0, 4.1), 1.02, 1.13, 5.4, arc=arc)
    s.geo("plate", "steel").tubewall((x, 0, 4.1), 1.15, 1.42, 5.4, arc=arc)
    return s


def storage(name):
    s = Stop(name, {"channel": (0, -1.1, 0), "tunnel": (0, -0.75, 0), "trap": (0, -0.4, 0), "bitline": (0, 0, 1.4), "sourceline": (0, 0, -1.2), "core": (0, -1.5, 0)})
    front = 0.0
    # Plates carry a half-hole so the memory pillar reads as a cross-section.
    def plate(geo, z, h, half=4.3, depth=3.2, r=1.42):
        arc = [(r * math.cos(math.radians(t)), r * math.sin(math.radians(t))) for t in range(0, 181, 6)]
        geo.prism([(-half, front), (-half, depth), (half, depth), (half, front)] + arc, z, z + h)
    amber, sel, ox = s.geo("wordlines", "gate"), s.geo("wordlines", "gate", "selected"), s.geo("insulator", "oxide_solid")
    for i in range(7):
        plate(sel if i == 3 else amber, 0.75 + i * 0.95, 0.6)
        if i < 6:
            plate(ox, 1.36 + i * 0.95, 0.33)
    half, top = (0, 180), 7.4
    zc, h = (0.6 + top) / 2, top - 0.6
    s.geo("insulator", "oxide_solid").tubewall((0, front, zc), 1.24, 1.41, h, arc=half)
    s.geo("trap", "nitride").tubewall((0, front, zc), 1.0, 1.23, h, arc=half)
    s.geo("tunnel", "oxide_solid").tubewall((0, front, zc), 0.84, 0.99, h, arc=half)
    s.geo("channel", "ntype_light").tubewall((0, front, zc), 0.46, 0.83, h, arc=half)
    s.geo("core", "insulator").cyl((0, front, zc), 0.45, h, arc=half, segs=24)
    s.geo("sourceline", "silicon").box((0, 1.6, 0.25), (8.6, 3.2, 0.66), 0.04)
    s.geo("bitline", "copper").box((0, 1.4, 7.95), (0.8, 3.8, 0.4), 0.05)
    s.geo("bitline", "copper").cyl((0, 0.4, 7.6), 0.32, 0.4, segs=24)
    return s


def light(name):
    s = Stop(name, {"contacts": (0, 0, 2.6), "p": (0, 0, 1.7), "wells": (0, 0, 1.0), "n": (0, 0, 0.3), "base": (0, 0, -0.9)})
    s.geo("base", "sapphire").box((0, 0, 0.4), (8, 5.6, 0.8), 0.04)
    s.geo("n", "ntype").box((0, 0, 1.2), (8, 5.6, 0.78), 0.03)
    s.geo("n", "ntype").box((-0.95, 0, 1.75), (6.1, 5.6, 0.32), 0.02)
    well, barrier = s.geo("wells", "glow", "wells"), s.geo("wells", "oxide_solid")
    for i in range(5):
        z = 1.95 + i * 0.16
        well.box((-0.95, 0, z), (6.12, 5.62, 0.085), 0)
        barrier.box((-0.95, 0, z + 0.08), (6.1, 5.6, 0.072), 0)
    s.geo("p", "ptype").box((-0.95, 0, 2.99), (6.1, 5.6, 0.56), 0.03)
    con = s.geo("contacts", "gold")
    con.cyl((-3.2, -2.0, 3.36), 0.5, 0.18, segs=40)
    con.box((-0.7, -2.0, 3.31), (4.4, 0.16, 0.09), 0.02)
    con.box((-3.2, 0.2, 3.31), (0.16, 4.2, 0.09), 0.02)
    con.box((-0.7, 2.2, 3.31), (5.0, 0.16, 0.09), 0.02)
    con.cyl((3.1, -2.0, 1.7), 0.5, 0.22, segs=40)
    con.box((3.1, 0.3, 1.64), (0.16, 4.2, 0.09), 0.02)
    con.wire([(-3.2, -2.0, 3.45), (-3.4, -2.3, 4.1), (-4.4, -3.0, 3.6), (-5.0, -3.4, 2.0)], 0.06)
    con.wire([(3.1, -2.0, 1.8), (3.4, -2.3, 2.5), (4.4, -3.0, 2.2), (5.0, -3.4, 0.9)], 0.06)
    return s


def solar(name):
    s = Stop(name, {"fingers": (0, 0, 2.8), "coating": (0, 0, 2.0), "n": (0, 0, 1.1), "back": (0, 0, -1.0)})
    s.geo("back", "steel").box((0, 0, 0.14), (9, 6, 0.28), 0.03)
    s.geo("p", "ptype_light").box((0, 0, 1.28), (9, 6, 1.98), 0.02)
    s.geo("n", "ntype").box((0, 0, 2.47), (9, 6, 0.36), 0.02)
    s.geo("coating", "ar_coat").box((0, 0, 2.72), (9, 6, 0.12), 0.01)
    f = s.geo("fingers", "nickel")
    for i in range(9):
        f.box((-4.0 + i, 0, 2.85), (0.12, 6, 0.16), 0.03)
    f.box((0, -1.1, 2.88), (9, 0.36, 0.2), 0.03)
    return s


def power(name):
    s = Stop(name, {"source": (0, 0, 2.6), "gate": (0, 0, 1.6), "oxide": (0, 0, 1.1), "body": (0, 0, 0.6), "drain": (0, 0, -1.2)})
    y0, y1 = -2.6, 2.6
    s.geo("drain", "nickel").box((0, 0, 0.15), (9, 5.2, 0.3), 0.03)
    s.geo("drain", "ntype").box((0, 0, 0.7), (9, 5.2, 0.8), 0.01)
    trenches = (-2.25, 2.25)
    outline = [(-4.5, 1.1), (4.5, 1.1), (4.5, 4.2)]
    for t in reversed(trenches):
        outline += [(t + 0.75, 4.2), (t + 0.75, 3.5), (t - 0.75, 3.5), (t - 0.75, 4.2)]
    s.geo("drift", "ntype_light").prism(outline + [(-4.5, 4.2)], y0, y1, axis="y")
    body, src = s.geo("body", "ptype"), s.geo("source", "ntype")
    for a, b in ((-4.5, -3.0), (-1.5, 1.5), (3.0, 4.5)):
        body.box(((a + b) / 2, 0, 4.86), (b - a, 5.2, 1.3), 0)
        if a > -4.5:
            src.box((a + 0.29, 0, 5.76), (0.58, 5.2, 0.5), 0)
        if b < 4.5:
            src.box((b - 0.29, 0, 5.76), (0.58, 5.2, 0.5), 0)
        a2, b2 = a + (0.58 if a > -4.5 else 0), b - (0.58 if b < 4.5 else 0)
        body.box(((a2 + b2) / 2, 0, 5.76), (b2 - a2, 5.2, 0.5), 0)
    ox, gate = s.geo("oxide", "oxide_solid"), s.geo("gate", "gate", "gate")
    for t in trenches:
        ox.prism([(t - 0.75, 6.2), (t - 0.75, 3.5), (t + 0.75, 3.5), (t + 0.75, 6.2), (t + 0.58, 6.2), (t + 0.58, 3.75), (t - 0.58, 3.75), (t - 0.58, 6.2)],
                 y0, y1, axis="y")
        gate.box((t, 0, 4.85), (1.15, 5.2, 2.2), 0)
        ox.box((t, 0, 6.09), (1.15, 5.2, 0.24), 0)
    s.geo("source", "nickel").box((0, 0.9, 6.42), (9, 3.4, 0.4), 0.05)
    return s


STOPS = {f.__name__: f for f in (diode, logic, memory, storage, light, solar, power)}
