"""Example models: a pencil, its point on paper, and the slats it is made from."""
import math

from kit import Stop

CORE = 0.25


def hexagon(r, start, end):
    """Corners of a hexagon from one angle to another, in degrees."""
    return [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in range(start, end + 1, 60)]


def arc(r, start, end, y=0.0, z=0.0, steps=12):
    return [(y + r * math.cos(math.radians(start + (end - start) * i / steps)),
             z + r * math.sin(math.radians(start + (end - start) * i / steps))) for i in range(steps + 1)]


def pencil(name):  # 1 unit = 1.5 cm along its length; drawn thicker than life
    s = Stop(name, {
        "paint": (0, 0, 3.0), "upper": (0, 0, 2.1), "lead": (0, 0, 1.1),
        "ferrule": (-1.1, 0, 0), "eraser": (-2.0, 0, 0),
    }, view=(28, 24))
    mid, r, skin = 0.8, 0.8, 0.86
    lift = lambda points: [(y, z + mid) for y, z in points]
    for part, start, turn in (("upper", 0, (90, 270)), ("lower", 180, (-90, 90))):
        wood = s.geo(part, "wood")
        wood.prism(lift(hexagon(r, start, start + 180) + arc(CORE, start + 180, start)), -4.3, 3.4, "x")
        # The sharpened end, wrapped around the lead.
        wood.lathe([(CORE, 0), (0.72, 0), (CORE + 0.01, 1.9)], (3.4, 0, mid), "x", 32, turn)
        s.geo("paint" if part == "upper" else part, "paint").prism(
            lift(hexagon(skin, start, start + 180) + hexagon(r + 0.005, start, start + 180)[::-1]), -4.3, 3.4, "x")
    lead = s.geo("lead", "graphite")
    lead.cyl((0.5, 0, mid), CORE - 0.01, 9.6, "x")
    lead.lathe([(0, 0), (CORE - 0.01, 0), (0.04, 0.8), (0, 0.84)], (5.3, 0, mid), "x", 32)
    ferrule = s.geo("ferrule", "metal")
    ferrule.tubewall((-4.6, 0, mid), 0.78, 0.9, 1.1, "x")
    for x in (-4.95, -4.6, -4.25):
        ferrule.tubewall((x, 0, mid), 0.88, 0.95, 0.12, "x")
    s.geo("eraser", "rubber").cyl((-5.35, 0, mid), 0.77, 1.3, "x", 0.16)
    return s


def point(name):  # 1 unit = 0.4 mm
    s = Stop(name, {"wood": (0.9, 0, 2.4), "lead": (0.35, 0, 1.0)}, view=(24, 20))
    s.geo("paper", "paper").box((0, 0, 0.1), (10, 6.4, 0.2), 0.04)
    s.geo("line", "graphite", "line", (-2.4, 0, 0.21)).box((-2.4, 0, 0.215), (4.6, 0.62, 0.03), 0)
    tilt = lambda t: (t * 0.36, 0, 0.23 + t)
    s.geo("lead", "graphite").rod(tilt(0), tilt(2.4), 0.24, 0.9, 40)
    s.geo("wood", "wood").rod(tilt(2.4), tilt(5.4), 0.92, 1.8, 40)
    s.geo("lead", "graphite").rod(tilt(5.4), tilt(5.43), 0.9, 0.9, 40)
    return s


ROWS, PITCH, HALF, THICK = range(5), 1.15, 4.5, 0.6  # shared with src/sims.ts


def slats(name):
    s = Stop(name, {"lid": (0, 0, 1.6), "leads": (0, 0, 0.8)}, view=(32, 30), frame=(10.5, 8, 4.6))
    ys = [(i - 2) * PITCH for i in ROWS]
    edge = 2.5 * PITCH + 0.1

    def grooved(geo, up):
        """A slat with half-round grooves in the face at z = THICK."""
        far = THICK - up * THICK
        points = [(-edge, far), (-edge, THICK)]
        for y in ys:
            points += arc(CORE, 180, 360 if up > 0 else 0, y, THICK)
        geo.prism(points + [(edge, THICK), (edge, far)], -HALF, HALF, "x")

    grooved(s.geo("slat", "wood", "slat"), 1)
    grooved(s.geo("lid", "wood_light", "lid"), -1)
    # Wood that the cutter will remove. It shrinks away toward the far end.
    plugs = s.geo("slat", "wood", "plugs", (HALF, 0, 0))
    leads, glue = s.geo("leads", "graphite", "leads"), s.geo("glue", "glue", "glue", (0, 0, THICK))
    for y in ys:
        plugs.prism(arc(CORE - 0.002, 180, 360, y, THICK), -HALF, HALF, "x")
        leads.cyl((0, y, THICK), CORE - 0.02, 2 * HALF, "x")
    for i in range(6):
        glue.box((0, (i - 2.5) * PITCH, THICK + 0.02), (2 * HALF, PITCH - 2 * CORE - 0.08, 0.04), 0)
    cutter = s.geo("cutter", "steel", "cutter", (-HALF, 0, 1.45))
    cutter.cyl((-HALF, 0, 1.45), 0.2, 7.4, "y")
    for y in ys:
        cutter.cyl((-HALF, y, 1.45), 1.05, 0.34, "y", 0.12)
        for k in range(8):
            a = math.tau * k / 8
            cutter.rod((-HALF + 0.62 * math.cos(a), y - 0.2, 1.45 + 0.62 * math.sin(a)),
                       (-HALF + 0.62 * math.cos(a), y + 0.2, 1.45 + 0.62 * math.sin(a)), 0.1)
    for i, y in enumerate(ys):
        wood = s.geo("pencils", "wood", f"pencil{i}")
        for start in (0, 180):
            wood.prism([(y + a, THICK + b) for a, b in hexagon(0.56, start, start + 180) + arc(CORE, start + 180, start)],
                       -HALF, HALF, "x")
        s.geo("pencils", "graphite", f"pencil{i}").cyl((0, y, THICK), CORE - 0.01, 2 * HALF + 0.02, "x")
    s.pin = {"slat": (2.5, -edge, 0.3), "lid": (1.5, -1.6, 2 * THICK), "leads": (-HALF, -PITCH, THICK),
             "glue": (-2.0, -0.5 * PITCH, THICK + 0.04), "pencils": (1.5, -2 * PITCH - 0.4, THICK + 0.3)}
    return s


STOPS = {"pencil": pencil, "point": point, "slats": slats}
