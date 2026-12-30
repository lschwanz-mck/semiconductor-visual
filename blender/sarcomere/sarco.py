"""The sarcomere itself, with the membranes that feed and anchor it.

Lengths along x are real (1 unit = 100 nm); widths are stretched five times
(1 unit = 20 nm). The sarcoplasmic reticulum, T-tubules and membrane really sit
further away and are wider; they are drawn smaller and closer so one view can
show the whole chain from signal to force.
"""
import math

from kit import Stop

from .common import (BARE, CROWN, R_THICK, R_THIN, R_TITIN, SL, THICK, THIN, TN, TR,
                     ZWIDTH, ax, lattice, tr)

Z0 = ax(SL / 2)                      # Z-disc centre
TIP = ax(SL / 2 - THIN)              # inner end of the thin filaments
AEND = ax(THICK / 2)                 # end of the thick filaments
HALF_Z = ax(ZWIDTH) / 2
MEM = -6.4                           # sarcolemma height
SIDES = (("L", -1), ("R", 1))


def sarcomere(name):
    s = Stop(name, {
        "sr": (0, 0, 2.6), "ryr": (0, 0, 2.2), "calsequestrin": (0, 0, 2.6), "serca": (0, 0, 2.6),
        "ttubule": (0, 1.6, 0), "dhpr": (0, 1.6, 0), "membrane": (0, 0, -2.4), "dystrophin": (0, 0, -1.2),
        "dgc": (0, 0, -2.4), "basal": (0, 0, -3.4), "mito": (0, -2.4, -0.6), "capillary": (0, 0, -4.6), "glut4": (0, 0, -2.4), "scar": (0, 0, -4.0),
    }, view=(28, 20))

    thick, thin = lattice()
    thick = [(tr(y), tr(z)) for y, z in thick]
    thin = [(tr(y), tr(z)) for y, z in thin]

    # ---- thin filaments, their switches, and the Z-disc they hang from ----
    actin = {side: s.geo("actin", "actin", side) for side, _ in SIDES}
    ends = {side: s.geo("actin", "actin_light", side) for side, _ in SIDES}
    neb = {side: s.geo("nebulin", "nebulin", side) for side, _ in SIDES}
    disc = {side: s.geo("zdisc", "zdisc", side) for side, _ in SIDES}
    cross = {side: s.geo("zdisc", "alpha_actinin", side) for side, _ in SIDES}
    r_thin, r_tm = tr(R_THIN), 0.065
    for side, sg in SIDES:
        for k, (y, z) in enumerate(thin):
            zx = sg * Z0
            actin[side].cyl(((zx + sg * TIP) / 2, y, z), r_thin, abs(zx - sg * TIP), "x", 0.03, 20)
            ends[side].ball((sg * TIP, y, z), r_thin * 0.98, 14)
            # Tropomyosin and troponin turn about this filament's own axis when calcium arrives.
            tm = s.geo("tropomyosin", "tropomyosin", f"tm{side}{k}", origin=(0, y, z))
            tn = s.geo("troponin", "troponin", f"tm{side}{k}", origin=(0, y, z))
            x0, x1 = zx - sg * HALF_Z, sg * TIP
            for turn in (0, math.pi):
                a = turn + 0.6
                r = r_thin + r_tm * 0.6
                tm.rod((x0, y + r * math.cos(a), z + r * math.sin(a)),
                       (x1, y + r * math.cos(a), z + r * math.sin(a)), r_tm, segs=8)
            n = int(abs(x1 - x0) / ax(TN))
            for i in range(n):
                x = x0 - sg * (i + 0.5) * ax(TN)
                for turn in (0, math.pi):
                    a = turn + 0.6
                    r = r_thin + r_tm * 1.3
                    tn.ball((x, y + r * math.cos(a), z + r * math.sin(a)), 0.105, 8)
            # Nebulin: one ruler strand lying along the filament.
            r = r_thin + 0.045
            a = 0.6 + math.pi / 2
            neb[side].rod((zx - sg * HALF_Z, y + r * math.cos(a), z + r * math.sin(a)),
                          (sg * (TIP + ax(40)), y + r * math.cos(a), z + r * math.sin(a)), 0.05, segs=8)
            disc[side].cyl((zx, y, z), r_thin * 1.35, ax(ZWIDTH), "x", 0.05, 20)
        # Alpha-actinin ties neighbouring thin filaments together across the Z-disc.
        for i, p in enumerate(thin):
            for q in thin[i + 1:]:
                if math.dist(p, q) < tr(26):
                    for u in (-0.34, 0.0, 0.34):
                        cross[side].rod((sg * Z0 + u, *p), (sg * Z0 - u, *q), 0.075, segs=8)

    # ---- thick filaments ----
    rod, bare = s.geo("myosin", "myosin"), s.geo("myosin", "myosin_rod")
    r_thick = tr(R_THICK)
    for y, z in thick:
        rod.lathe([(0, -AEND), (r_thick * 0.35, -AEND), (r_thick, -AEND + 0.55), (r_thick, AEND - 0.55),
                   (r_thick * 0.35, AEND), (0, AEND)], (0, y, z), "x", 24)
        bare.cyl((0, y, z), r_thick * 1.04, ax(BARE), "x", 0.03, 24)

    heads = {(side, g): s.geo("head", "head" if g % 2 == 0 else "head_two", f"{side}{g}")
             for side, _ in SIDES for g in range(4)}
    crowns = int((THICK - BARE) / 2 / CROWN)
    for side, sg in SIDES:
        for c in range(crowns):
            x = sg * (ax(BARE / 2) + ax(CROWN) * (c + 0.5))
            g = heads[(side, c % 4)]
            for y, z in thick:
                for j in range(3):
                    a = math.radians(40 * c + 120 * j)
                    out = (math.cos(a), math.sin(a))
                    root = (x, y + r_thick * out[0], z + r_thick * out[1])
                    # Resting heads lean back toward the bare zone, close to the filament.
                    tip = (x - sg * 0.17, y + (r_thick + 0.42) * out[0], z + (r_thick + 0.42) * out[1])
                    g.rod(root, tip, 0.035, 0.05, segs=5)
                    g.ball(tip, 0.115, 7)

    # ---- MyBP-C stripes, on the thick filament only ----
    c_protein = s.geo("mybpc", "mybpc")
    for side, sg in SIDES:
        for k in range(9):
            x = sg * (ax(320) + ax(43) * k)
            for y, z in thick:
                for j in range(3):
                    a = math.radians(60 + 120 * j)
                    c_protein.rod((x, y + r_thick * math.cos(a), z + r_thick * math.sin(a)),
                                  (x + sg * 0.05, y + (r_thick + 0.3) * math.cos(a), z + (r_thick + 0.3) * math.sin(a)),
                                  0.045, segs=6)
                    c_protein.torus((x, y, z), r_thick + 0.035, 0.035, 14, 5)

    # ---- M-line: myomesin bridges between thick filaments ----
    m = s.geo("mline", "mline")
    for x in (-ax(22), 0, ax(22)):
        for i, p in enumerate(thick):
            for q in thick[i + 1:]:
                m.rod((x, *p), (x, *q), 0.07, segs=8)
        for y, z in thick:
            m.torus((x, y, z), r_thick + 0.05, 0.05, 20, 6)

    # ---- titin: spring in the I band, then bound along the thick filament ----
    for side, sg in SIDES:
        spring = s.geo("titin", "titin", f"spring{side}", origin=(sg * Z0, 0, 0))
        bound = s.geo("titin", "titin", f"bound{side}")
        for y, z in thick:
            for j in range(3):
                a = math.radians(30 + 120 * j)
                r = r_thick + tr(R_TITIN) + 0.03
                ty, tz = y + r * math.cos(a), z + r * math.sin(a)
                n, x0, x1 = 34, sg * (Z0 - HALF_Z), sg * AEND
                pts = [(x0, ty, tz)]
                for i in range(1, n):
                    u = i / n
                    w = 0.17 * math.sin(math.pi * u) * (1 if i % 2 else -1)
                    pts.append((x0 + (x1 - x0) * u, ty - w * math.sin(a), tz + w * math.cos(a)))
                pts.append((x1, ty, tz))
                spring.wire(pts, 0.05, 7)
                bound.rod((x1, ty, tz), (sg * 0.02, ty, tz), 0.05, segs=7)

    # ---- triads: T-tubule, sarcoplasmic reticulum and the calcium gates ----
    tube, tube_rim = s.geo("ttubule", "ttubule"), s.geo("ttubule", "ttubule_solid")
    sr, sr_edge = s.geo("sr", "sr"), s.geo("sr", "sr_solid")
    ryr, dhpr = s.geo("ryr", "ryr"), s.geo("dhpr", "dhpr")
    csq, serca = s.geo("calsequestrin", "calsequestrin"), s.geo("serca", "serca")
    ty, top = 3.1, 2.9
    for side, sg in SIDES:
        x = sg * AEND
        # The tubule opens at the surface membrane, climbs beside the filaments and crosses above them.
        path = [(x, ty, MEM), (x, ty, top - 0.5), (x, ty - 0.5, top), (x, -1.9, top)]
        tube.wire(path, 0.36, 18)
        tube_rim.torus((x, ty, MEM + 0.18), 0.42, 0.07, 28, 8)
        for d in (-1, 1):
            # Two terminal cisternae hug each tubule: together they make a triad.
            cx = x + d * 0.95
            sr.box((cx, 0.3, top), (0.9, 4.6, 0.95), 0.3)
            for i in range(9):
                yy = -1.75 + i * 0.5
                ryr.box((x + d * 0.42, yy, top), (0.17, 0.3, 0.34), 0.05)
                if i % 2 == 0:
                    dhpr.ball((x + d * 0.3, yy, top + 0.17), 0.085, 10)
                csq.ball((cx + 0.12 * (-1) ** i, yy + 0.1, top - 0.1 + 0.16 * (i % 3 - 1)), 0.12, 9)
    for j in range(6):
        # Longitudinal tubes carry the pumps that take calcium back.
        y = -1.7 + j * 0.8
        for a0, a1 in ((-AEND + 1.35, AEND - 1.35), (AEND + 1.35, Z0 + 0.3), (-Z0 - 0.3, -AEND - 1.35)):
            n = max(2, int((a1 - a0) / 1.1))
            pts = [(a0 + (a1 - a0) * i / n, y + (0.16 if i % 2 else -0.16), top) for i in range(n + 1)]
            sr.wire(pts, 0.17, 10)
            for i in range(1, n):
                serca.ball((pts[i][0], pts[i][1], top - 0.17), 0.12, 10)
    for a0, a1 in ((-AEND + 1.35, AEND - 1.35),):
        for i in range(5):
            x = a0 + (a1 - a0) * (i + 0.5) / 5
            sr_edge.wire([(x, -1.7, top), (x, 2.3, top)], 0.11, 8)

    # ---- surface membrane, and the dystrophin complex that bolts it to the filaments ----
    lipid, face = s.geo("membrane", "membrane"), s.geo("membrane", "membrane_solid")
    lipid.box((0, 0.4, MEM), (Z0 * 2 + 1.4, 8.4, 0.34), 0.1)
    for i in range(30):
        for j in range(9):
            face.ball((-Z0 - 0.3 + i * 0.98, -3.4 + j * 0.95, MEM + 0.2), 0.12, 5)
    base = s.geo("basal", "basal")
    base.box((0, 0.4, MEM - 1.55), (Z0 * 2 + 1.4, 8.4, 0.2), 0.08)

    dg, sg_, syn, nos, lam = (s.geo("dgc", m) for m in ("dystroglycan", "sarcoglycan", "syntrophin", "nnos", "basal"))
    for side, sg in SIDES:
        for i, y in enumerate((-2.6, 0.2, 3.0)):
            # One object each, so the app can remove, restore or shorten them singly.
            dys = s.geo("dystrophin", "dystrophin", f"dys{side}{i}", origin=(sg * (Z0 - 0.15), y, MEM + 0.62))
            x = sg * (Z0 - 0.15)
            hub = (x, y, MEM + 0.62)
            # 125 nm of dystrophin, folded so that it can stretch: a shock absorber, not a rigid strut.
            pts = [(x, y * 0.42, -1.75)]
            for k in range(1, 12):
                u = k / 12
                pts.append((x + (0.3 if k % 2 else -0.3), y * 0.42 + (y - y * 0.42) * u, -1.75 + (hub[2] + 1.75) * u))
            pts.append(hub)
            dys.wire(pts, 0.1, 9)
            dys.ball(pts[0], 0.2, 12)
            dys.ball(hub, 0.24, 12)
            dg.rod((x, y, MEM + 0.5), (x, y, MEM - 0.45), 0.12, segs=10)
            dg.ball((x, y, MEM - 0.72), 0.3, 14)
            for k in range(4):
                a = math.radians(45 + 90 * k)
                px, py = x + 0.36 * math.cos(a), y + 0.36 * math.sin(a)
                sg_.rod((px, py, MEM + 0.32), (px, py, MEM - 0.5), 0.085, segs=8)
            syn.ball((x - sg * 0.42, y + 0.2, MEM + 0.62), 0.17, 10)
            nos.ball((x - sg * 0.72, y + 0.26, MEM + 0.66), 0.2, 12)
            for t in (-0.55, 0, 0.55):
                lam.rod((x, y, MEM - 0.95), (x + t, y + t * 0.6, MEM - 1.46), 0.07, segs=8)

    # ---- power supply ----
    shell, fold = s.geo("mito", "mito"), s.geo("mito", "mito_inner")
    for x in (-4.2, 4.2):
        shell.lathe([(0, -2.1), (0.5, -2.0), (0.85, -1.5), (0.95, 0), (0.85, 1.5), (0.5, 2.0), (0, 2.1),
                     (0, 1.95), (0.4, 1.86), (0.74, 1.4), (0.83, 0), (0.74, -1.4), (0.4, -1.86), (0, -1.95)],
                    (x, -1.4, -4.2), "x", 30, (300, 540))
        for i in range(9):
            fold.cyl((x - 1.55 + i * 0.39, -1.4, -4.2), 0.72, 0.1, "x", 0.03, 26, (100, 350))

    # ---- supply line: a capillary, its red cells, and the gates that let glucose in ----
    wall, cells = s.geo("capillary", "vessel"), s.geo("capillary", "blood")
    wall.tubewall((0, 0.2, MEM - 3.5), 1.22, 1.36, Z0 * 2 + 1.4, "x", 40)
    for i in range(9):
        cells.lathe([(0, -0.1), (0.35, -0.12), (0.7, -0.27), (0.9, -0.2), (0.95, 0), (0.9, 0.2), (0.7, 0.27), (0.35, 0.12), (0, 0.1)],
                    (-12.4 + i * 3.1, 0.2, MEM - 3.5), "x", 28)
    gate = s.geo("glut4", "glut4")
    for x in (-10.5, -1.0, 1.0, 10.5):
        for d in (-0.17, 0.17):
            gate.cyl((x + d, -1.6, MEM), 0.17, 0.78, "z", 0.08, 14)

    # ---- what replaces muscle in Duchenne. Hidden by the app in the healthy state ----
    scar, fat = s.geo("scar", "fibrosis", "fibrosis"), s.geo("scar", "fat", "fat")
    for i in range(26):
        x, y = s.rng.uniform(-13, 9), s.rng.uniform(-3.4, 4.2)
        pts = [(x + k * 1.0, y + 0.35 * math.sin(k * 1.3 + i), MEM - 0.95 + 0.22 * math.sin(k * 0.9 + i * 2)) for k in range(6)]
        scar.wire(pts, 0.055, 6)
    for i in range(22):
        r = s.rng.uniform(0.3, 0.62)
        fat.ball((s.rng.uniform(-13.5, 13.5), s.rng.choice((-3.5, 4.3)) + s.rng.uniform(-0.3, 0.3), MEM - 1.0 + s.rng.uniform(-0.3, 0.5)), r, 14)

    s.pin = {
        "actin": (-Z0 + 3.6, *thin[0]), "myosin": (2.2, *thick[1]), "titin": (-Z0 + 2.4, thick[0][0] - 0.3, thick[0][1] - 0.35),
        "tropomyosin": (-Z0 + 5.0, thin[1][0], thin[1][1] + 0.27), "troponin": (Z0 - 3.3, thin[2][0], thin[2][1] + 0.3),
        "nebulin": (Z0 - 5.0, thin[1][0] - 0.2, thin[1][1]), "zdisc": (-Z0, thin[0][0], thin[0][1] + 0.4),
        "head": (-4.6, thick[0][0] - 0.5, thick[0][1] - 0.4), "mybpc": (4.9, thick[1][0], thick[1][1] - 0.6),
        "mline": (0, 0, 0.1), "sr": (2.4, -1.7, top + 0.2), "ryr": (-AEND - 0.42, -1.75, top + 0.2),
        "dhpr": (AEND, -1.9, top + 0.38), "ttubule": (-AEND, ty - 0.2, -2.2), "serca": (-2.6, -1.7, top - 0.15),
        "calsequestrin": (AEND + 0.95, -2.0, top), "membrane": (-7.0, -3.8, MEM + 0.2),
        "dystrophin": (Z0 - 0.15, -2.0, -4.2), "dgc": (-Z0 + 0.15, -2.6, MEM - 0.7), "basal": (6.5, -3.8, MEM - 1.5),
        "mito": (4.2, -2.3, -4.0),
        "capillary": (2.0, -1.1, MEM - 3.6), "glut4": (-10.5, -1.6, MEM + 0.4), "scar": (9.5, -3.5, MEM - 0.7),
    }
    return s
