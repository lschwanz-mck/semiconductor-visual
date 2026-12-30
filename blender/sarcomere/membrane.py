"""Where Duchenne starts, and where most drugs act. Proteins at true shape: 1 unit = 10 nm.

The nucleus, immune cell and scar are far bigger in life and are drawn as small insets.
"""
import math

from kit import Stop

EXONS = (48, 49, 50, 51, 52, 53)


def membrane(name):
    s = Stop(name, {"dystrophin": (0, 0, 1.2), "actin": (0, 0, 2.2), "laminin": (0, 0, -1.6), "dystroglycan": (0, 0, -0.5)}, view=(16, 12))
    lipid, face = s.geo("membrane", "membrane"), s.geo("membrane", "membrane_solid")
    lipid.box((0, 0, 0), (27, 7, 0.62), 0.08)
    for side in (-1, 1):
        for i in range(32):
            for j in range(9):
                if side < 0 and 0 < j < 8:
                    continue  # nobody sees the middle of the underside
                face.ball((-13.1 + i * 0.845, -3.2 + j * 0.8, side * 0.36), 0.2, 6)

    # ---- the filament end: a costamere actin filament tied to the nearest Z-disc ----
    act = s.geo("actin", "actin", "pull")
    for i in range(44):
        a = i * math.radians(-166.6)
        act.ball((-12.2 + i * 0.275, 0.22 * math.cos(a), 3.7 + 0.22 * math.sin(a)), 0.29, 12)

    # ---- dystrophin: head on actin, 24-repeat rod, tail at the membrane ----
    start, end = (-3.6, 0, 3.15), (4.6, 0, 0.95)
    def at(u):
        x = start[0] + (end[0] - start[0]) * u
        return (x, 0.28 * math.sin(u * 13), start[2] + (end[2] - start[2]) * u - 0.55 * math.sin(math.pi * u))
    O = (4.6, 0, 0.95)
    full, cut = s.geo("dystrophin", "dystrophin", "full", O), s.geo("dystrophin", "dystrophin", "exon", O)
    for i in range(24):
        g = cut if i == 19 else full  # exon 51 codes for part of repeat 20
        g.rod(at((i + 0.05) / 24), at((i + 0.95) / 24), 0.17, 0.17, 10)
        g.ball(at((i + 0.5) / 24), 0.215, 12)
    full.ball((-3.75, 0.12, 3.25), 0.36, 14)
    full.ball((-4.2, -0.05, 3.3), 0.32, 14)
    full.ball((4.75, 0, 0.85), 0.42, 16)
    micro = s.geo("dystrophin", "dystroglycan", "micro", O)
    for i in range(5):  # keeps both ends and a few repeats: small enough for a virus
        u0, u1 = i / 5, (i + 1) / 5
        p = lambda u: (1.5 + 3.1 * u, 0, 3.15 - 2.2 * u)
        micro.rod(p(u0), p(u1), 0.2, 0.2, 10)
        micro.ball(p((u0 + u1) / 2), 0.27, 12)
    micro.ball((1.35, 0.1, 3.25), 0.36, 14)
    micro.ball((4.7, 0, 0.88), 0.42, 16)
    grip = s.geo("actin", "actin_light", "pull")
    for i in range(18):
        a = i * math.radians(-166.6)
        grip.ball((-0.1 + i * 0.275, 0.22 * math.cos(a), 3.7 + 0.22 * math.sin(a)), 0.29, 12)

    # ---- the complex in the membrane ----
    b = s.geo("dystroglycan", "dystroglycan")
    b.rod((4.8, 0, 0.75), (4.8, 0, -0.8), 0.2, segs=14)
    b.ball((4.8, 0, -0.95), 0.36, 16)
    b.wire([(4.8, 0, -1.2), (4.7, 0, -1.7), (4.85, 0, -2.2)], 0.24, 12)
    b.ball((4.7, 0, -1.5), 0.42, 16)
    b.ball((4.85, 0, -2.3), 0.4, 16)
    sg = s.geo("sarcoglycan", "sarcoglycan")
    for k in range(4):
        x, y = 5.5 + 0.42 * (k % 2), -0.5 + 0.42 * (k // 2)
        sg.rod((x, y, 0.55), (x, y, -0.7), 0.15, segs=12)
        sg.ball((x, y, -0.95 - 0.12 * k), 0.3, 14)
    syn, no = s.geo("syntrophin", "syntrophin"), s.geo("nnos", "nnos")
    syn.ball((5.6, -0.1, 0.95), 0.32, 14)
    syn.ball((5.95, -0.2, 1.25), 0.26, 14)
    no.ball((3.35, -0.55, 1.65), 0.36, 16)
    no.ball((3.8, -0.65, 1.45), 0.32, 16)
    lam = s.geo("laminin", "basal", "lam")
    foot = (4.85, 0, -2.75)
    lam.wire([foot, (4.6, 0, -3.5), (4.9, 0, -4.4)], 0.17, 12)
    for d in (-1, 1):
        lam.wire([(4.7, 0, -3.6), (4.7 + d * 1.2, 0.1, -3.9), (4.7 + d * 2.3, 0, -4.3)], 0.12, 10)
        lam.ball((4.7 + d * 2.4, 0, -4.35), 0.24, 12)
    net = s.geo("laminin", "basal", "net")
    for i in range(15):
        y = -3.2 + i * 0.46
        net.wire([(-13 + k * 2.0, y + 0.25 * math.sin(k + i), -4.6 + 0.12 * math.sin(k * 2 + i)) for k in range(14)], 0.06, 6)
    ch = s.geo("channel", "trpc")
    for k in range(4):
        a = math.radians(45 + 90 * k)
        ch.cyl((-1.6 + 0.3 * math.cos(a), -2.2 + 0.3 * math.sin(a), 0), 0.24, 1.15, "z", 0.1, 16)

    # ---- nucleus inset: the gene, its message, and the switches on it ----
    env, dna, hist = s.geo("nucleus", "envelope"), s.geo("nucleus", "nucleus"), s.geo("nucleus", "exon_next")
    c = (-8.6, 0.6, 7.6)
    env.ball(c, 3.0, 40, 0.82)
    for d in (0, math.pi):
        dna.wire([(c[0] - 2.2 + i * 0.1, c[1] + 0.3 * math.cos(i * 0.55 + d), c[2] + 0.75 + 0.3 * math.sin(i * 0.55 + d)) for i in range(45)], 0.07, 8)
    hd = s.geo("hdac", "hdac")
    for i in range(3):
        hist.cyl((c[0] - 1.5 + i * 1.5, c[1], c[2] + 0.75), 0.33, 0.36, "x", 0.08, 20)
        hd.ball((c[0] - 1.5 + i * 1.5, c[1] - 0.52, c[2] + 0.95), 0.24, 14)
    line = s.geo("message", "rna", "strand")
    line.rod((c[0] - 2.35, c[1] - 0.6, c[2] - 0.65), (c[0] + 2.35, c[1] - 0.6, c[2] - 0.65), 0.05, segs=8)
    for i, e in enumerate(EXONS):
        x = c[0] - 1.9 + i * 0.76
        g = s.geo("message", "exon" if i % 2 else "exon_next", f"e{e}", (x, c[1] - 0.6, c[2] - 0.65))
        g.box((x, c[1] - 0.6, c[2] - 0.65), (0.64, 0.34, 0.46), 0.06)
    patch = s.geo("patch", "drug", "patch", (c[0] - 1.9 + 3 * 0.76, c[1] - 0.6, c[2] - 0.2))
    for i in range(7):
        patch.box((c[0] - 1.9 + 3 * 0.76 - 0.27 + i * 0.09, c[1] - 0.72, c[2] - 0.22), (0.06, 0.2, 0.34), 0.02)
    patch.rod((c[0] - 1.9 + 3 * 0.76 - 0.33, c[1] - 0.72, c[2] - 0.04), (c[0] - 1.9 + 3 * 0.76 + 0.33, c[1] - 0.72, c[2] - 0.04), 0.06, segs=8)
    rib = s.geo("ribosome", "ribosome")
    rib.ball((-3.6, 0.6, 6.5), 0.85, 20, 0.8)
    rib.ball((-3.6, 0.6, 5.8), 0.65, 20, 0.7)

    # ---- drugs and damage, each shown only when its scenario calls for it ----
    seat = (-13.2, -1.2, 6.2)
    aav = s.geo("vector", "capsid", "aav", seat)
    g = (1 + 5 ** 0.5) / 2
    v = [(0, 1, g), (0, -1, g), (0, 1, -g), (0, -1, -g), (1, g, 0), (-1, g, 0), (1, -g, 0), (-1, -g, 0), (g, 0, 1), (-g, 0, 1), (g, 0, -1), (-g, 0, -1)]
    k = 1.0 / math.hypot(1, g)
    v = [tuple(q * k for q in p) for p in v]
    tri = [(a, b, d) for a in range(12) for b in range(a + 1, 12) for d in range(b + 1, 12)
           if all(math.dist(v[p], v[q]) < 1.2 for p, q in ((a, b), (b, d), (a, d)))]
    v = [tuple(o + 1.5 * q for o, q in zip(seat, p)) for p in v]
    aav.add(v, tri)
    for p in v:
        aav.ball(p, 0.26, 10)
    imm = s.geo("immune", "immune", "immune", (-6.6, -0.4, -3.2))
    imm.ball((-6.6, -0.4, -3.2), 1.15, 28, 0.85)
    for i in range(26):
        a, t = i * 2.4, math.acos(1 - 2 * (i + 0.5) / 26)
        d = (math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t) * 0.85)
        imm.rod(tuple(o + 1.1 * q for o, q in zip((-6.6, -0.4, -3.2), d)), tuple(o + 1.5 * q for o, q in zip((-6.6, -0.4, -3.2), d)), 0.13, 0.05, 8)
    scar, fat = s.geo("scar", "fibrosis", "fibrosis"), s.geo("scar", "fat", "fat")
    for i in range(20):
        y, z = -3.2 + 0.33 * i, -5.3 - 0.35 * (i % 3)
        scar.wire([(-12.5 + j * 1.7, y + 0.3 * math.sin(j * 1.1 + i), z + 0.16 * math.sin(j + i)) for j in range(15)], 0.12, 7)
    for x, y, r in ((-11, -1.5, 1.0), (-1.5, -1.8, 0.85), (1.2, -1.0, 1.1), (10.2, -1.6, 1.05), (-4.0, 1.5, 0.9)):
        fat.ball((x, y, -6.9), r, 22)
    s.pin = {"membrane": (-10.6, -3.4, 0.4), "actin": (-8.2, -0.3, 3.8), "dystrophin": (0.9, -0.2, 1.6), "dystroglycan": (4.7, -0.45, -1.5),
             "sarcoglycan": (5.95, -0.8, -1.1), "syntrophin": (5.95, -0.45, 1.25), "nnos": (3.35, -0.9, 1.65), "laminin": (4.8, -0.2, -3.9),
             "channel": (-1.6, -2.7, 0.55), "nucleus": (-10.6, -0.8, 8.9), "hdac": (-7.1, -0.2, 8.55), "message": (-10.5, -0.2, 6.95),
             "patch": (-8.2, -0.4, 7.5), "ribosome": (-3.6, -0.3, 6.5), "vector": (-13.2, -2.6, 6.2), "immune": (-6.6, -1.6, -3.0), "scar": (2.0, -3.3, -5.4)}
    return s
