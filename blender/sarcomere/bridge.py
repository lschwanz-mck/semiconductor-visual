"""One myosin head and the thin filament it pulls. 1 unit = 4 nm in every direction.

The two filaments are drawn about 5 nm further apart than in resting muscle, so the heads can be seen.
"""
import math

from kit import Stop

NM = 0.25
GAP = 29 * NM              # thick axis to thin axis
RISE, TWIST = 2.75, math.radians(-166.6)
JOINT = (0.0, 0.0, -5.2)  # where the lever arm meets the tail. Keep in step with src/sarcomere/sims.ts
LEVER = 8.8 * NM
STRAND = math.radians(26.8) / (2 * RISE * NM)  # how fast each actin strand winds, per unit
SITE = 37 * NM             # half a turn: the next place a head below can bind


def blob(g, parts):
    for x, y, z, r in parts:
        g.ball((x, y, z), r, 18)


def head(s, x, tag, motor_part="motor"):
    """Motor domain, lever and tail, drawn upright. The app swings them about the joint."""
    jx, jy, jz = x, 0.0, JOINT[2]
    lever = s.geo("lever", "lever", f"lever{tag}", origin=(jx, jy, jz))
    lever.rod((jx, jy, jz), (jx, jy, jz + LEVER), 0.17, 0.2, 12)
    chain = s.geo("chains", "light_chain", f"lever{tag}", origin=(jx, jy, jz))
    for z, r in ((0.45, 0.4), (0.8, 0.33), (1.25, 0.4), (1.6, 0.32)):
        chain.ball((jx + 0.06, jy + 0.1 * (-1) ** int(z * 4), jz + z), r, 16)
    m = s.geo(motor_part, "head", f"motor{tag}", origin=(jx, jy, jz + LEVER))
    # Upper and lower 50 kDa lobes with the cleft between them, then the converter.
    blob(m, [(jx - 0.42, 0, jz + LEVER + 1.25, 0.66), (jx + 0.42, 0.05, jz + LEVER + 1.2, 0.62), (jx, 0.12, jz + LEVER + 0.75, 0.74),
             (jx - 0.3, -0.12, jz + LEVER + 0.4, 0.5), (jx + 0.1, 0, jz + LEVER + 0.1, 0.36), (jx - 0.75, 0.1, jz + LEVER + 0.95, 0.42)])
    p = s.geo("pocket", "pocket", f"motor{tag}", origin=(jx, jy, jz + LEVER))
    p.ball((jx + 0.32, -0.56, jz + LEVER + 0.7), 0.3, 16)
    tail = s.geo("tail", "tail", f"tail{tag}")
    prev = None
    for i in range(24):  # two strands wound into a coiled coil, running down to the thick filament
        u = i / 23
        a = i * 0.75
        c = (jx + 3.4 * u, 0.2 * math.cos(a), jz - 0.3 * u, 0.2 * math.sin(a))
        now = [(c[0], c[1], c[2] + c[3]), (c[0], -c[1], c[2] - c[3])]
        if prev:
            for p0, p1 in zip(prev, now):
                tail.rod(p0, p1, 0.2, segs=8)
        prev = now


def bridge(name):
    s = Stop(name, {"actin": (0, 0, 1.5), "tropomyosin": (0, 0, 2.6), "troponin": (0, 0, 3.2), "myosin": (0, 0, -1.5)}, view=(14, 10))
    a1, a2 = s.geo("actin", "actin"), s.geo("actin", "actin_light")
    n = 46
    first = -(n - 1) / 2
    phase = -math.pi / 2 + STRAND * first * RISE * NM  # one strand faces straight down at x = 0
    for i in range(n):
        x, a = (first + i) * RISE * NM, phase + i * TWIST
        g = a1 if i % 2 else a2
        r = 2.35 * NM
        g.ball((x, r * math.cos(a), r * math.sin(a)), 0.7, 18)
        g.ball((x + 0.12, 1.75 * r * math.cos(a), 1.75 * r * math.sin(a)), 0.42, 14)
    span = (n - 1) * RISE * NM
    groove = lambda x, turn: STRAND * x + turn  # tropomyosin lies between the strands
    tm, tn = s.geo("tropomyosin", "tropomyosin"), {k: s.geo("troponin", m, k) for k, m in (("tnc", "troponin"), ("tni", "nnos"), ("tnt", "sarcoglycan"))}
    for turn in (0, math.pi):
        pts = []
        steps = 110
        for i in range(steps + 1):
            x = -span / 2 + span * i / steps
            a = groove(x, turn)
            pts.append((x, 1.36 * math.cos(a), 1.36 * math.sin(a)))
        for d in (0, math.pi):
            tm.wire([(x, y + 0.11 * math.cos(i * 0.9 + d), z + 0.11 * math.sin(i * 0.9 + d)) for i, (x, y, z) in enumerate(pts)], 0.13, 8)
        for k in (-1, 0, 1):
            x = (k + 0.18) * 38.5 * NM
            a = groove(x, turn)
            for key, dx, r in (("tnc", 0, 0.42), ("tni", 0.62, 0.34), ("tnt", -0.72, 0.27)):
                b = a + STRAND * dx
                tn[key].ball((x + dx, 1.85 * math.cos(b), 1.85 * math.sin(b)), r, 16)
            tn["tnt"].wire([(x - 0.7 - j * 0.35, 1.7 * math.cos(a - STRAND * (0.7 + j * 0.35)), 1.7 * math.sin(a - STRAND * (0.7 + j * 0.35))) for j in range(8)], 0.12, 8)
    back = s.geo("myosin", "myosin")
    for j in range(12):  # the backbone is a bundle of tails
        a = 2 * math.pi * j / 12
        pts = [(-15.5 + i * 0.62, 1.42 * math.cos(a + i * 0.05), -GAP + 1.42 * math.sin(a + i * 0.05)) for i in range(51)]
        back.wire(pts, 0.42, 8)
    back.cyl((0, 0, -GAP), 1.35, 31, "x", 0.05, 24)
    head(s, 0.0, "0")
    for i, x in enumerate((-SITE, SITE)):
        head(s, x, str(i + 1), "motor")
    drug = s.geo("drug", "drug", "blocker", origin=(0, 0, JOINT[2] + LEVER))
    for x, y, z, r in ((-0.72, -0.62, 0.36, 0.2), (-0.98, -0.6, 0.24, 0.15), (-0.55, -0.7, 0.14, 0.16)):
        drug.ball((x, y, JOINT[2] + LEVER + z), r, 14)
    s.pin = {"motor": (-0.35, -0.7, JOINT[2] + LEVER + 1.1), "pocket": (0.32, -0.88, JOINT[2] + LEVER + 0.7), "lever": (0, -0.3, JOINT[2] + 1.0),
             "chains": (0.1, -0.42, JOINT[2] + 0.45), "tail": (2.2, -0.2, JOINT[2] - 0.1), "myosin": (-3.6, -1.7, -GAP + 0.3),
             "actin": (4.4, -1.0, -0.5), "tropomyosin": (-4.4, -1.2, 0.6), "troponin": (1.73, -1.5, 1.4), "drug": (-0.8, -0.85, JOINT[2] + LEVER + 0.25)}
    return s
