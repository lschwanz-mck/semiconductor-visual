"""Zoom track: a computer board down to a single silicon atom."""
import math

from mathutils import Vector

from kit import Stop


def board(name):  # 1 unit = 2 cm
    s = Stop(name, {
        "cpu": (0, 0, 2.2), "ram": (0.6, 0, 2.4), "ssd": (0, -0.6, 1.4), "vrm": (-0.8, 0.3, 1.5),
        "chipset": (0.5, -0.4, 1.3), "slot": (0, 0, 0.8), "ports": (-1.2, 0, 0.6), "clock": (0, 0, 1.1),
    })
    pcb, trace = s.geo("pcb", "pcb"), s.geo("pcb", "trace")
    hole, smd, tin = s.geo("pcb", "gold"), s.geo("pcb", "ceramic"), s.geo("pcb", "nickel")
    pcb.box((0, 0, -0.09), (12, 9.5, 0.18), 0.04)
    for x in (-5.6, 1.6, 5.6):
        for y in (-4.35, 4.35):
            hole.tubewall((x, y, 0.01), 0.11, 0.2, 0.04, segs=24)

    def route(points, width=0.035):
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            d = math.hypot(x1 - x0, y1 - y0)
            trace.box(((x0 + x1) / 2, (y0 + y1) / 2, 0.004), (d + width, width, 0.012), 0,
                      math.atan2(y1 - y0, x1 - x0))

    for i in range(22):  # processor to memory, bent at 45 degrees like real routing
        y = 0.35 + i * 0.115
        end = -0.9 + i * 0.215
        shift = abs(end - y)
        route([(0.3, y), (0.75 + 0.03 * i, y), (0.75 + 0.03 * i + shift, end), (5.0, end)])
    for i in range(16):  # processor to expansion slot
        x = -2.3 + i * 0.13
        end = -3.6 + i * 0.26
        shift = abs(end - x)
        route([(x, 0.3), (x, -0.1 - 0.02 * i), (end, -0.1 - 0.02 * i - shift * 0.6), (end, -1.35)])
    for i in range(12):  # slot and storage to chipset
        y = -2.3 - i * 0.09
        route([(0.4, y), (1.2, y), (1.2 + 0.25, y - 0.25), (2.4, y - 0.25)])
    for i in range(10):
        route([(3.1, -3.4 + i * 0.09), (4.2 + i * 0.05, -3.4 + i * 0.09), (4.2 + i * 0.05, -4.5)])

    keepout = [(-3, 0.5, -0.1, 3.4), (2.2, 4.8, -2, 4.6), (-4.6, 0.7, -3.6, -1.1), (1.7, 3.3, -4, -2.3),
               (-6, -4.6, -1.2, 4.6), (-4.7, -2.9, -0.2, 4.6), (-3, 0.6, 3.3, 4.6), (0.9, 1.7, -3.9, -3.2)]
    placed = 0
    while placed < 130:
        x, y = s.rng.uniform(-5.6, 5.6), s.rng.uniform(-4.4, 4.4)
        if any(a < x < b and c < y < d for a, b, c, d in keepout):
            continue
        w, d = (0.15, 0.08) if s.rng.random() < 0.5 else (0.08, 0.15)
        smd.box((x, y, 0.04), (w, d, 0.07), 0.01)
        off = 0.06
        for k in (-1, 1):
            tin.box((x + (k * off if w > d else 0), y + (0 if w > d else k * off), 0.04),
                    (0.04 if w > d else 0.085, 0.085 if w > d else 0.04, 0.075), 0)
        placed += 1

    cx, cy = -1.2, 1.6
    s.geo("cpu", "plastic").box((cx, cy, 0.11), (3.1, 3.2, 0.22), 0.05)
    s.geo("cpu", "substrate").box((cx, cy, 0.25), (2.5, 2.5, 0.08), 0.02)
    lid = s.geo("cpu", "nickel")
    lid.box((cx, cy, 0.32), (2.3, 2.2, 0.08), 0.03)
    lid.box((cx, cy, 0.41), (1.95, 1.95, 0.14), 0.05)
    lever = s.geo("cpu", "steel")
    lever.wire([(cx + 1.62, cy + 1.45, 0.16), (cx + 1.62, cy - 1.7, 0.16), (cx + 1.4, cy - 1.7, 0.16)], 0.035)

    slots, board_, chip, pin = (s.geo("ram", m) for m in ("plastic", "substrate", "plastic_mid", "gold"))
    for i, x in enumerate((2.6, 3.15, 3.7, 4.25)):
        slots.box((x, 1.35, 0.17), (0.3, 6.3, 0.34), 0.03)
        for k in (-1, 1):
            slots.box((x, 1.35 + k * 3.08, 0.35), (0.2, 0.18, 0.6), 0.03)
        if i % 2 == 0:
            board_.box((x, 1.35, 0.95), (0.07, 5.9, 1.4), 0.015)
            for k in range(8):
                y = 1.35 + (k - 3.5) * 0.69
                for side in (-1, 1):
                    chip.box((x + side * 0.075, y, 1.0), (0.08, 0.5, 0.72), 0.015)
            for k in range(60):
                pin.box((x, 1.35 + (k - 29.5) * 0.094, 0.36), (0.085, 0.05, 0.14), 0)

    s.geo("ssd", "substrate").box((-1.6, -2.8, 0.14), (4.0, 1.1, 0.05), 0.01)
    s.geo("ssd", "plastic").box((0.55, -2.8, 0.13), (0.34, 1.3, 0.26), 0.03)
    flash = s.geo("ssd", "plastic_mid")
    for x in (-2.95, -2.05):
        flash.box((x, -2.8, 0.2), (0.75, 0.9, 0.09), 0.015)
    s.geo("ssd", "nickel").box((-1.05, -2.8, 0.2), (0.62, 0.7, 0.09), 0.015)
    flash.box((-0.35, -2.8, 0.19), (0.42, 0.62, 0.07), 0.015)
    s.geo("ssd", "gold").cyl((-3.75, -2.8, 0.14), 0.16, 0.14, segs=24)

    choke, fet, can, cap = (s.geo("vrm", m) for m in ("graphite", "plastic", "nickel", "plastic_mid"))
    for i in range(6):
        y = 0.25 + i * 0.56
        choke.box((-3.95, y, 0.21), (0.46, 0.46, 0.42), 0.05)
        fet.box((-4.45, y, 0.06), (0.34, 0.34, 0.1), 0.015)
        can.cyl((-3.32, y, 0.27), 0.16, 0.54, segs=24)
        cap.cyl((-3.32, y, 0.55), 0.1, 0.015, segs=20)
    for i in range(5):
        x = -2.4 + i * 0.56
        choke.box((x, 3.95, 0.21), (0.46, 0.46, 0.42), 0.05)
        fet.box((x, 4.42, 0.06), (0.34, 0.34, 0.1), 0.015)

    s.geo("chipset", "substrate").box((2.5, -3.15, 0.05), (1.25, 1.25, 0.1), 0.02)
    s.geo("chipset", "wafer").box((2.5, -3.15, 0.14), (0.62, 0.62, 0.1), 0.015)

    slot, contacts = s.geo("slot", "plastic"), s.geo("slot", "gold")
    slot.box((-1.95, -1.62, 0.24), (4.5, 0.16, 0.48), 0.02)
    slot.box((-1.95, -1.36, 0.24), (4.5, 0.16, 0.48), 0.02)
    slot.box((-1.95, -1.49, 0.08), (4.5, 0.3, 0.16), 0.02)
    slot.box((0.38, -1.49, 0.3), (0.2, 0.34, 0.6), 0.03)
    for i in range(44):
        contacts.box((-4.05 + i * 0.096, -1.49, 0.2), (0.04, 0.09, 0.3), 0)

    shell, dark = s.geo("ports", "steel"), s.geo("ports", "plastic")
    for y, h, w in ((3.7, 0.85, 0.9), (2.55, 0.75, 0.75), (1.55, 0.75, 0.75), (0.5, 0.65, 0.8), (-0.5, 0.35, 0.55)):
        shell.box((-5.45, y, h / 2), (1.05, w, h), 0.03)
        for k in ((0.3, 0.7) if h > 0.7 else (0.5,)):
            dark.box((-5.985, y, h * k), (0.03, w * 0.76, h * (0.26 if h > 0.7 else 0.55)), 0.005)

    s.geo("clock", "nickel").box((1.3, -3.55, 0.09), (0.5, 0.22, 0.18), 0.07)
    return s


def package(name):  # 1 unit = 4.5 mm
    s = Stop(name, {"lands": (0, 0, -1.5), "caps": (0, 0, 0.35), "bumps": (0, 0, 0.9), "die": (0, 0, 1.75),
                    "tim": (0, 0, 2.95), "lid": (0, 0, 4.4)}, view=(32, 18), open=True)
    s.geo("substrate", "substrate").box((0, 0, 0), (10, 10, 0.34), 0.05)
    trace = s.geo("substrate", "trace")
    for i in range(48):
        a = 2 * math.pi * i / 48
        r0, r1 = 2.7, 4.5
        x0, y0 = r0 * math.cos(a), r0 * math.sin(a)
        k = r1 / max(abs(math.cos(a)), abs(math.sin(a)))
        x1, y1 = k * math.cos(a), k * math.sin(a)
        trace.box(((x0 + x1) / 2, (y0 + y1) / 2, 0.172), (math.hypot(x1 - x0, y1 - y0), 0.04, 0.012), 0, a)
    layer = s.geo("substrate", "copper")
    for z in (-0.09, 0, 0.09):
        layer.box((0, 0, z), (10.012, 10.012, 0.018), 0)
    lands = s.geo("lands", "gold")
    for i in range(26):
        for j in range(26):
            if abs(i - 12.5) < 3 and abs(j - 12.5) < 3:
                continue
            lands.box(((i - 12.5) * 0.365, (j - 12.5) * 0.365, -0.19), (0.24, 0.24, 0.04), 0)
    cap, end = s.geo("caps", "ceramic"), s.geo("caps", "nickel")
    for i in range(9):
        for k in (-1, 1):
            for j in (0, 1):
                x, y = (i - 4) * 0.52, k * (2.35 + j * 0.42)
                cap.box((x, y, 0.27), (0.2, 0.2, 0.18), 0.015)
                for e in (-1, 1):
                    end.box((x + e * 0.13, y, 0.27), (0.08, 0.21, 0.19), 0.01)
    bumps = s.geo("bumps", "indium")
    for i in range(22):
        for j in range(16):
            bumps.ball(((i - 10.5) * 0.185, (j - 7.5) * 0.185, 0.235), 0.066, 10)
    s.geo("die", "silicon").box((0, 0, 0.47), (4.4, 3.3, 0.32), 0.02)
    s.geo("die", "die_d").box((0, 0, 0.305), (4.36, 3.26, 0.03), 0)
    s.geo("tim", "indium").box((0, 0, 0.665), (4.5, 3.4, 0.06), 0.02)
    lid = s.geo("lid", "nickel")
    lid.box((0, 0, 0.94), (7.3, 7.3, 0.46), 0.1)
    for k in (-1, 1):
        lid.box((k * 4.05, 0, 0.44), (0.8, 8.9, 0.5), 0.05)
        lid.box((0, k * 4.05, 0.44), (7.3, 0.8, 0.5), 0.05)
    lid.box((0, 0, 0.74), (8.7, 8.7, 0.12), 0.04)
    return s


def die(name):  # 1 unit = 1 mm
    s = Stop(name, {"core": (0, 0, 1.7), "cache": (0, 0, 2.6), "gpu": (0, 0, 1.7), "npu": (0, 0, 2.6),
                    "memctl": (0, 0, 0.9), "io": (0, 0, 0.9)})
    s.geo("body", "silicon").box((0, 0, -0.35), (10.4, 8, 0.7), 0.03)
    s.geo("body", "die_line").box((0, 0, 0.012), (10.1, 7.7, 0.03), 0)
    z = 0.03

    def noise(geo, x0, y0, w, d, n, lo=0.03, hi=0.09):
        """Split a rectangle into irregular blocks, the texture of synthesised logic."""
        rects = [(x0, y0, w, d)]
        while len(rects) < n:
            rects.sort(key=lambda r: -r[2] * r[3])
            x, y, a, b = rects.pop(0)
            t = s.rng.uniform(0.35, 0.65)
            rects += ([(x, y, a * t, b), (x + a * t, y, a * (1 - t), b)] if a > b
                      else [(x, y, a, b * t), (x, y + b * t, a, b * (1 - t))])
        for x, y, a, b in rects:
            h = s.rng.uniform(lo, hi)
            geo.box((x + a / 2, y + b / 2, z + h / 2), (a - 0.022, b - 0.022, h), 0.006)

    def grid(geo, x0, y0, w, d, nx, ny, h=0.07, gap=0.03):
        for i in range(nx):
            for j in range(ny):
                geo.box((x0 + (i + 0.5) * w / nx, y0 + (j + 0.5) * d / ny, z + h / 2),
                        (w / nx - gap, d / ny - gap, h), 0.006)

    core, core2 = s.geo("core", "die_a"), s.geo("core", "die_d")
    for j in range(4):
        for x in (-4.55, -0.85):
            y = -3.4 + j * 1.55
            noise(core, x, y, 1.45, 1.42, 34)
            left = x < -2
            grid(core2, x + (1.48 if left else -0.6), y, 0.57, 1.42, 3, 8)
    cache = s.geo("cache", "die_b")
    for j in range(8):
        grid(cache, -2.45, -3.4 + j * 0.775, 0.95, 0.72, 4, 5, 0.1, 0.025)
    gpu = s.geo("gpu", "die_c")
    for i in range(2):
        for j in range(4):
            noise(gpu, 0.85 + i * 1.75, -3.4 + j * 1.08, 1.66, 1.02, 22, 0.05, 0.08)
    grid(s.geo("npu", "die_f"), 0.85, 1.05, 3.4, 1.65, 12, 7, 0.1)
    grid(s.geo("memctl", "die_e"), -4.55, 2.95, 9.1, 0.62, 30, 2, 0.06)
    grid(s.geo("io", "gold"), 4.4, -3.4, 0.45, 6.1, 1, 26, 0.06)
    grid(s.geo("io", "gold"), -4.95, -3.4, 0.3, 6.1, 1, 26, 0.06)
    return s


def wiring(name):  # 1 unit is roughly 0.2 micrometres; proportions simplified
    s = Stop(name, {"transistors": (0, 0, 0.5), "contacts": (0, 0, 1.0), "local": (0, 0, 1.7), "vias": (0, 0, 2.3),
                    "middle": (0, 0, 2.9), "global": (0, 0, 4.4), "insulator": (0, 2.6, 2.4)})
    w, d = 8.4, 5.6
    s.geo("silicon", "silicon").box((0, 0, -0.45), (w, d, 0.9), 0.03)
    fin, gate, con = s.geo("transistors", "ntype"), s.geo("transistors", "gate"), s.geo("contacts", "tungsten")
    for i in range(14):
        fin.box((0, -2.5 + i * 0.385, 0.09), (w - 0.2, 0.09, 0.18), 0.01)
    for i in range(20):
        gate.box((-3.9 + i * 0.41, 0, 0.15), (0.1, d - 0.2, 0.3), 0.01)
    for i in range(19):
        for j in range(7):
            if s.rng.random() < 0.6:
                con.cyl((-3.695 + i * 0.41, -2.5 + j * 0.77, 0.36), 0.065, 0.44, segs=10)

    def layer(part, mat, z, h, pitch, width, axis, breaks):
        g = s.geo(part, mat)
        span, across = (w, d) if axis == "x" else (d, w)
        n = int(across / pitch)
        for i in range(n):
            c = (i - (n - 1) / 2) * pitch
            cuts = sorted(s.rng.uniform(-span / 2 + 0.8, span / 2 - 0.8) for _ in range(breaks))
            ends = [-span / 2, *cuts, span / 2]
            for a, b in zip(ends, ends[1:]):
                a2, b2 = a + (0.08 if a > -span / 2 else 0), b - (0.08 if b < span / 2 else 0)
                if b2 - a2 < 0.3:
                    continue
                center, size = ((a2 + b2) / 2, c, z + h / 2), (b2 - a2, width, h)
                if axis == "y":
                    center, size = (c, (a2 + b2) / 2, z + h / 2), (width, b2 - a2, h)
                g.box(center, size, 0.018)
        return n

    def vias(z, h, r, px, py, chance):
        g = s.geo("vias", "copper_dark")
        nx, ny = int(w / px), int(d / py)
        for i in range(nx):
            for j in range(ny):
                if s.rng.random() < chance:
                    g.cyl(((i - (nx - 1) / 2) * px, (j - (ny - 1) / 2) * py, z + h / 2), r, h + 0.02, segs=10)

    layer("local", "copper", 0.58, 0.16, 0.385, 0.17, "x", 3)
    vias(0.74, 0.2, 0.055, 0.42, 0.385, 0.3)
    layer("local", "copper", 0.94, 0.18, 0.42, 0.19, "y", 2)
    vias(1.12, 0.24, 0.07, 0.42, 0.56, 0.3)
    layer("middle", "copper", 1.36, 0.28, 0.56, 0.28, "x", 1)
    vias(1.64, 0.3, 0.1, 0.7, 0.56, 0.3)
    layer("middle", "copper", 1.94, 0.34, 0.7, 0.36, "y", 1)
    vias(2.28, 0.4, 0.15, 1.4, 1.4, 0.7)
    layer("global", "copper", 2.68, 0.6, 1.4, 0.75, "x", 0)
    vias(3.28, 0.42, 0.24, 2.1, 1.4, 0.7)
    layer("global", "copper", 3.7, 0.8, 2.1, 1.25, "y", 0)
    glass = s.geo("insulator", "insulator")
    for z0, z1 in ((0, 0.57), (0.58, 1.35), (1.36, 2.67), (2.68, 4.5)):
        glass.box((0, 1.42, (z0 + z1) / 2), (w + 0.04, 2.8, z1 - z0 - 0.01), 0.01)
    return s


def transistor(name):  # 1 unit = 8 nm
    s = Stop(name, {"gate": (0, 0, 2.6), "oxide": (0, 0, 1.4), "source": (-1.7, 0, 0.5), "drain": (1.7, 0, 0.5),
                    "contacts": (0, 0, 3.6), "spacer": (0, 0, 2.0), "isolation": (0, 0, -0.9), "body": (0, 0, -1.7)})
    s.geo("body", "silicon").box((0, 0, -0.5), (9, 6, 1), 0.04)
    s.geo("body", "silicon").box((0, 0, 0.5), (8.9, 0.8, 1.0), 0)
    sti = s.geo("isolation", "oxide_solid")
    for k in (-1, 1):
        sti.box((0, k * 1.7, 0.5), (9, 2.6, 1), 0.03)
    s.geo("channel", "ptype_light").box((0, 0, 2.0), (1.84, 0.8, 2.0), 0.04)
    for part, k in (("source", -1), ("drain", 1)):
        g = s.geo(part, "ntype_glass")
        for off in (0, 1.18):
            x0 = k * (0.95 + off)
            diamond = [(-0.4, 1.0), (0.4, 1.0), (0.98, 1.95), (0.42, 3.05), (-0.42, 3.05), (-0.98, 1.95)]
            g.prism(diamond, *sorted((x0, x0 + k * 1.16)), axis="x")
        g.box((k * 3.75, 0, 2.0), (0.9, 0.8, 2.0), 0.05)
    s.geo("oxide", "oxide_solid").prism(
        [(-0.55, 1.0), (-0.55, 3.15), (0.55, 3.15), (0.55, 1.0), (0.42, 1.0), (0.42, 3.02), (-0.42, 3.02), (-0.42, 1.0)],
        -0.76, 0.76, axis="x")
    s.geo("gate", "gate_glass").prism(
        [(-2.7, 1.01), (-2.7, 4.0), (2.7, 4.0), (2.7, 1.01), (0.57, 1.01), (0.57, 3.17), (-0.57, 3.17), (-0.57, 1.01)],
        -0.72, 0.72, axis="x")
    spacer = s.geo("spacer", "spacer")
    for k in (-1, 1):
        spacer.prism([(-2.7, 1.01), (-2.7, 4.0), (2.7, 4.0), (2.7, 1.01), (1.0, 1.01), (1.0, 3.1), (-1.0, 3.1), (-1.0, 1.01)],
                     *sorted((k * 0.74, k * 0.92)), axis="x")
    con = s.geo("contacts", "tungsten")
    for x, y, z in ((-2.1, 0, 3.05), (2.1, 0, 3.05), (0, 1.9, 4.0)):
        con.lathe([(0, 0), (0.3, 0), (0.42, 5.3 - z), (0, 5.3 - z)], (x, y, z), segs=28)
    return s


def crystal(name):  # 1 unit = 0.17 nm (lattice constant 0.543 nm = 3.2 units)
    s = Stop(name)
    a, n = 3.2, 2
    base = [(0, 0, 0), (0, .5, .5), (.5, 0, .5), (.5, .5, 0),
            (.25, .25, .25), (.25, .75, .75), (.75, .25, .75), (.75, .75, .25)]
    pts = set()
    for i in range(n + 1):
        for j in range(n + 1):
            for k in range(n + 1):
                for x, y, z in base:
                    p = (x + i, y + j, z + k)
                    if max(p) <= n:
                        pts.add(p)
    pos = {p: Vector([(c - n / 2) * a for c in p]) for p in pts}
    pos = {p: Vector((v.x, v.y, v.z + 3.2)) for p, v in pos.items()}
    # Near the camera, yet still bonded to all four neighbours.
    dopant = (1.25, 0.25, 1.25)
    atoms, bonds = s.geo("atoms", "atom"), s.geo("bonds", "bond")
    s.geo("dopant", "atom", "dopant", origin=pos[dopant]).ball(pos[dopant], 0.36, 28)
    length = a * math.sqrt(3) / 4
    corners = {(i, j, k) for i in (0, 1) for j in (0, 1) for k in (1, 2)}
    bonded = {p for p, v in pos.items() if any(abs((u - v).length - length) < 1e-3 for u in pos.values())}
    for p, v in pos.items():
        if p != dopant and p in bonded | corners:
            atoms.ball(v, 0.33, 20)
        for q, u in pos.items():
            if p < q and abs((u - v).length - length) < 1e-3:
                bonds.rod(v, u, 0.075, segs=10)
    cell = s.geo("cell", "line")
    lo = pos[(0, 0, 1)]
    corners = {(i, j, k): lo + Vector((i, j, k)) * a for i in (0, 1) for j in (0, 1) for k in (0, 1)}
    for c, v in corners.items():
        for d, u in corners.items():
            if c < d and sum(abs(m - o) for m, o in zip(c, d)) == 1:
                cell.rod(v, u, 0.028, segs=8)
    return s


def atom(name):  # schematic, not to scale
    s = Stop(name)
    c = Vector((0, 0, 3.4))
    proton, neutron = s.geo("nucleus", "proton"), s.geo("nucleus", "neutron")
    golden = math.pi * (3 - math.sqrt(5))
    count = 0
    for shell, r in ((4, 0.2), (24, 0.46)):
        for i in range(shell):
            z = 1 - 2 * (i + 0.5) / shell
            q = math.sqrt(1 - z * z)
            v = Vector((q * math.cos(i * golden), q * math.sin(i * golden), z)) * r
            (proton if count % 2 == 0 else neutron).ball(c + v, 0.17, 14)
            count += 1
    s.geo("inner", "bond").torus(c, 1.35, 0.018)
    s.geo("inner", "bond").torus(c, 2.35, 0.018)
    s.geo("valence", "ntype_light").torus(c, 3.7, 0.024, segs=128)
    lobe = s.geo("lobes", "lobe")
    profile = [(0, 0.55)] + [(0.95 * math.sin(math.pi * t / 14) ** 1.0 * (0.35 + 0.65 * t / 14), 0.55 + 3.5 * t / 14)
                            for t in range(1, 14)] + [(0, 4.05)]
    for d in ((1, 1, 1), (-1, -1, 1), (-1, 1, -1), (1, -1, -1)):
        turn = Vector(d).to_track_quat("Z", "Y").to_matrix()
        n = len(lobe.verts)
        lobe.lathe(profile, segs=28)
        for i in range(n, len(lobe.verts)):
            lobe.verts[i] = turn @ lobe.verts[i] + c
    return s


STOPS = {f.__name__: f for f in (board, package, die, wiring, transistor, crystal, atom)}
