"""Shared scale, palette and lattice for the sarcomere models.

Scale
-----
Along the fibre axis (x) the models are true to scale: 1 Blender unit = 100 nm,
so a 2,800 nm resting sarcomere is 28 units long and every band, filament and
repeat keeps its real length.

Across the fibre (y, z) the models are stretched five times: 1 unit = 20 nm.
A real thin filament is 8 nm wide and 1,270 nm long, which on screen would be
thinner than a hair. Everything across the fibre is stretched by the same five,
so filament widths, lattice spacings and protein sizes stay in proportion to
one another. `src/sarcomere/content.ts` says so on screen, and every number
quoted in the app is the real one, not the drawn one.
"""
from kit import MATERIALS

AX = 0.01   # units per nm along the fibre axis
TR = 0.05   # units per nm across it (5x)

SL = 2800        # resting sarcomere length, nm (human plateau is 2,640-2,810)
THIN = 1270      # thin filament length from the Z-disc, nm
THICK = 1600     # thick filament (A band) length, nm
BARE = 160       # central bare zone with no myosin heads, nm
ZWIDTH = 100     # Z-disc width, nm
CROWN = 14.3     # myosin crown repeat, nm
TN = 38.5        # troponin repeat along the thin filament, nm
SPACING = 42     # thick-to-thick lattice spacing, nm

R_THIN = 4.0     # radii, nm
R_THICK = 7.5
R_TITIN = 1.6

MATERIALS.update({
    "actin": ("#9fb8d4", 0.1, 0.38, 1, 0),
    "actin_light": ("#c2d4e8", 0.1, 0.4, 1, 0),
    "tropomyosin": ("#3fa37c", 0.05, 0.4, 1, 0),
    "troponin": ("#c2408f", 0.05, 0.38, 1, 0),
    "myosin": ("#8f3b2f", 0.1, 0.42, 1, 0),
    "myosin_rod": ("#73302a", 0.1, 0.45, 1, 0),
    "head": ("#d4553a", 0.08, 0.36, 1, 0),
    "head_two": ("#c04a33", 0.08, 0.36, 1, 0),
    "titin": ("#8a5cf0", 0.05, 0.4, 1, 0),
    "nebulin": ("#3d6fb8", 0.05, 0.4, 1, 0),
    "zdisc": ("#46565f", 0.3, 0.42, 1, 0),
    "alpha_actinin": ("#5d7380", 0.2, 0.4, 1, 0),
    "mline": ("#6b7a83", 0.25, 0.42, 1, 0),
    "mybpc": ("#d0a06a", 0.05, 0.4, 1, 0),
    "sr": ("#79c9a8", 0, 0.3, 0.34, 0),
    "sr_solid": ("#4fae89", 0.05, 0.4, 1, 0),
    "ttubule": ("#6fa8dc", 0, 0.3, 0.36, 0),
    "ttubule_solid": ("#3f7fc1", 0.05, 0.4, 1, 0),
    "ryr": ("#7d5bbe", 0.05, 0.38, 1, 0),
    "dhpr": ("#b58adf", 0.05, 0.38, 1, 0),
    "serca": ("#f08a3c", 0.05, 0.38, 1, 0),
    "calsequestrin": ("#2f8f73", 0.05, 0.45, 1, 0),
    "membrane": ("#e2c391", 0, 0.35, 0.44, 0),
    "membrane_solid": ("#cfa868", 0.05, 0.42, 1, 0),
    "basal": ("#b8c7a8", 0, 0.4, 0.42, 0),
    "dystrophin": ("#2fbf71", 0.05, 0.36, 1, 0),
    "dystroglycan": ("#3f8fd4", 0.05, 0.38, 1, 0),
    "sarcoglycan": ("#9d7fd4", 0.05, 0.38, 1, 0),
    "syntrophin": ("#e07a5f", 0.05, 0.38, 1, 0),
    "nnos": ("#f2d06b", 0.05, 0.36, 1, 0.15),
    "trpc": ("#d4495e", 0.05, 0.38, 1, 0),
    "mito": ("#b5793c", 0.15, 0.42, 1, 0),
    "mito_inner": ("#8d5a28", 0.15, 0.45, 1, 0),
    "nucleus": ("#7f8fb5", 0.05, 0.45, 1, 0),
    "blood": ("#c0392b", 0.05, 0.4, 1, 0),
    "vessel": ("#e3a9a1", 0, 0.4, 0.4, 0),
    "glut4": ("#5b8c3a", 0.05, 0.4, 1, 0),
    "tail": ("#a85a48", 0.05, 0.42, 1, 0),
    "lever": ("#e8a13a", 0.05, 0.38, 1, 0),
    "light_chain": ("#f0c98a", 0.05, 0.4, 1, 0),
    "pocket": ("#5a1f18", 0.05, 0.5, 1, 0),
    "drug": ("#1f55f5", 0.05, 0.35, 1, 0.25),
    "capsid": ("#4a78f0", 0.05, 0.4, 1, 0.1),
    "exon": ("#5f7fb8", 0.05, 0.42, 1, 0),
    "exon_next": ("#8fa8d4", 0.05, 0.42, 1, 0),
    "rna": ("#33475f", 0.05, 0.5, 1, 0),
    "ribosome": ("#a8937a", 0.05, 0.5, 1, 0),
    "hdac": ("#d9822b", 0.05, 0.4, 1, 0),
    "envelope": ("#8fa0c8", 0, 0.35, 0.3, 0),
    "immune": ("#e6b8c8", 0.02, 0.5, 1, 0),
    "fibrosis": ("#b9b2a0", 0.05, 0.55, 1, 0),
    "fat": ("#f0e2b0", 0.05, 0.5, 1, 0),
})


def ax(nm):
    """Along the fibre: nanometres to Blender units, true to scale."""
    return nm * AX


def tr(nm):
    """Across the fibre: nanometres to Blender units, stretched five times."""
    return nm * TR


def lattice():
    """Three thick filaments and the thin filaments they share, in nanometres.

    Thick filaments sit on a hexagonal lattice 42 nm apart. Thin filaments sit
    in the trigonal holes, so each thick filament is surrounded by six thin ones
    and each thin filament is shared by three thick ones.
    """
    import math
    a = (SPACING, 0.0)
    b = (SPACING / 2, SPACING * math.sqrt(3) / 2)
    thick = [(0.0, 0.0), a, b]
    cx = sum(p[0] for p in thick) / 3
    cy = sum(p[1] for p in thick) / 3
    holes = []
    for i in range(-2, 3):
        for j in range(-2, 3):
            base = (i * a[0] + j * b[0], i * a[1] + j * b[1])
            for f in (1 / 3, 2 / 3):
                holes.append((base[0] + f * (a[0] + b[0]), base[1] + f * (a[1] + b[1])))
    near = sorted(holes, key=lambda p: math.hypot(p[0] - cx, p[1] - cy))[:7]
    return ([(x - cx, y - cy) for x, y in thick],
            [(x - cx, y - cy) for x, y in near])
