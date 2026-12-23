"""The Land Cruiser 78 Troop Carrier itself, modelled from its real dimensions and from photographs.

Each panel is a flat outline bent by a function that gives the shape of the car: `side`, `wing`, `hood`, `back`...
The left side is built, the right one is its mirror.
"""
import numpy as np
from kit import (Soup, bezier, box, curve, grid, inset, join, lathe, panel, pill, prism, raw, rounded, smooth, spread, tube, turn, unit)

X, Y, Z = np.eye(3)
HUB, TRACK, AXLE = 0.41, 0.765, 1.49  # wheel height (its radius too), half track, distance of the axles from the middle

parts = {}


def add(group, *soups):
    parts.setdefault(group, []).extend(soups)


def xyz(x, y, z):
    return np.stack(np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float)), -1)


def steps(a, b, by):
    return np.linspace(a, b, max(2, int(np.ceil(abs(b - a) / by)) + 1))


class Track:
    """A line seen from above, from the middle of the car to its left side. Lengths are counted along it, negative to the right."""

    def __init__(self, points, rear=False):
        p = bezier(points, 24)
        self.s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        self.x, self.z, self.rear = p[:, 0], p[:, 1], rear
        t = unit(np.gradient(p, self.s, axis=0))
        self.out = np.stack([t[:, 1], -t[:, 0]], -1) if rear else np.stack([-t[:, 1], t[:, 0]], -1)

    def at(self, s, off=0.0):
        a, sign = np.abs(s), np.where(np.asarray(s) < 0, -1, 1)
        x, z = np.interp(a, self.s, self.x), np.interp(a, self.s, self.z)
        ox, oz = np.interp(a, self.s, self.out[:, 0]), np.interp(a, self.s, self.out[:, 1])
        return sign * (x + ox * off), z + oz * off

    def along(self, x):
        return np.interp(x, self.x, self.s)

    def back_to(self, z):
        order = np.argsort(self.z)
        return np.interp(z, self.z[order], self.s[order])


class Profile:
    """The upright shape of a bumper: how far out and how high, followed from top to bottom."""

    def __init__(self, points, radius):
        p = rounded(points, radius, 4, closed=False)
        self.v = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        self.off, self.y = p.T

    def at(self, v):
        return np.interp(v, self.v, self.off), np.interp(v, self.v, self.y)

    def down_to(self, y):
        return np.interp(-y, -self.y, self.v)


# ---------------------------------------------------------------- the shape of the car
flank = curve((0.44, 0.815), (0.49, 0.838), (0.56, 0.852), (0.80, 0.862), (1.00, 0.863), (1.035, 0.862), (1.062, 0.846), (1.09, 0.840), (1.160, 0.835), (1.170, 0.829), (1.30, 0.824), (1.36, 0.818), (1.97, 0.710))
tail = curve((0.45, -2.640), (1.03, -2.662), (1.07, -2.646), (1.34, -2.630), (1.90, -2.500), (2.00, -2.475))
ROWS = np.array([0.50, 0.53, 0.56, 0.62, 0.70, 0.80, 0.90, 0.98, 1.01, 1.03, 1.041, 1.052, 1.063, 1.075, 1.09, 1.12, 1.15, 1.160, 1.165, 1.170, 1.18, 1.22, 1.28, 1.33, 1.37, 1.45, 1.55, 1.65, 1.75, 1.85, 1.90, 1.95])
CORNER, BEND = 0.085, -2.33  # radius of the rear corners, and where the side starts to turn

nose = Track([(0, 2.185), (0.2, 2.183), (0.4, 2.168), (0.53, 2.142), (0.66, 2.092), (0.75, 2.030), (0.81, 1.950), (0.842, 1.85), (0.857, 1.73), (0.862, 1.55), (0.863, 1.2)])


def taper(z, y):
    """The cabin gets narrower towards the windscreen."""
    return 0.045 * smooth(-0.25, 0.6, z) * smooth(1.28, 1.95, y)


def side(u, v):
    """The left side: u goes along the car, then around the rear corner."""
    u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
    t = np.maximum(BEND - u, 0)
    middle = tail(v) + CORNER
    a = np.clip((t - 0.16) / CORNER, 0, np.pi / 2)
    z = np.where(t <= 0, u, np.where(t < 0.16, BEND + t / 0.16 * (middle - BEND), middle - CORNER * np.sin(a)))
    return xyz(flank(v) - taper(u, v) - CORNER * (1 - np.cos(a)) - np.maximum(t - 0.16 - CORNER * np.pi / 2, 0), v, z)


SIDE_END = BEND - 0.16 - CORNER * np.pi / 2 - 0.03  # where the rear doors begin


def door_edge(y):
    return flank(y) - CORNER - 0.034


spine = curve((0.70, 1.348), (0.90, 1.342), (1.2, 1.325), (1.6, 1.286), (1.9, 1.238), (2.03, 1.209), (2.10, 1.187), (2.145, 1.166), (2.168, 1.143))
gap = curve((0.70, 0.724), (1.6, 0.712), (2.0, 0.698), (2.17, 0.685))
fall = curve((0.7, 0.046), (1.9, 0.046), (2.17, 0.034))


def hood(x, w):
    a = np.abs(x)
    y = spine(w) - 0.004 * np.minimum(a / 0.4, 1) ** 2 - fall(w) * smooth(0.34, 0.72, a) + 0.014 * (1 - smooth(0.36, 0.43, a)) * smooth(2.02, 1.55, w)
    return xyz(x, y, w - (2.185 - np.interp(a, nose.x, nose.z)) * smooth(1.1, 2.1, w))


_w = np.linspace(0.70, 2.168, 200)
_edge = hood(gap(_w) + 0.004, _w)


def wing(u, v):
    """The left front wing: up the side, then over the shoulder to the bonnet."""
    u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
    ex, ey = np.interp(u, _edge[:, 2], _edge[:, 0]), np.interp(u, _edge[:, 2], _edge[:, 1])
    ys = ey - 0.07
    thin = np.where(u > 1.2, 0.863 - np.interp(-u, -nose.z, nose.x), 0)
    slope = 0.012 * smooth(0.8, 1.3, u) + 0.038 * smooth(1.3, 2.0, u)
    x = flank(np.minimum(v, ys) + slope) - thin
    a = np.clip((v - ys) / 0.17, 0, 1) * np.pi / 2
    up = v > ys
    return xyz(np.where(up, ex + (x - ex) * np.cos(a) ** 0.87, x), np.where(up, ys + 0.07 * np.sin(a) ** 0.87, v), u)


def shoulder(z):
    """Highest place of the wing, against the bonnet."""
    return np.interp(z, _edge[:, 2], _edge[:, 1]) - 0.07 + 0.17


TALL = 0.702  # of the windscreen, along the glass


def screen(x, t):
    s = np.asarray(t) / TALL
    return xyz(x, 1.325 + 0.555 * s, 0.812 - 0.430 * s + 0.04 * (1 - (np.asarray(x) / 0.75) ** 2))


gutter = curve((-2.50, 1.952), (-0.5, 1.932), (0.10, 1.862), (0.385, 1.812))
crown = curve((-2.505, 1.972), (-2.46, 2.02), (-2.38, 2.06), (-2.2, 2.08), (-1.0, 2.085), (-0.45, 2.068), (0.0, 2.0), (0.25, 1.945), (0.34, 1.915), (0.372, 1.893))


def back(x, y):
    return xyz(x, y, tail(y) - 0.004 + 0.015 * (np.asarray(x) / 0.7) ** 2)


def front(s, y):
    x, z = nose.at(s)
    return xyz(x, y, z - 0.022 * smooth(0.95, 1.14, y))


# ---------------------------------------------------------------- outlines, seen from the left
ARCH_REAR = rounded([(-0.965, 0.50), (-1.015, 0.73), (-1.155, 0.915), (-1.800, 0.915), (-1.935, 0.770), (-2.055, 0.505)], 0.12, 6, closed=False)
ARCH_FRONT = rounded([(0.985, 0.50), (1.035, 0.73), (1.175, 0.915), (1.745, 0.915), (1.855, 0.83), (1.880, 0.797)], 0.12, 6, closed=False)
DOOR = rounded([(-0.245, 0.50), (0.712, 0.50), (0.800, 0.85), (0.800, 1.06), (0.782, 1.20), (0.752, 1.305), (0.372, 1.784), (-0.245, 1.80)], [0.02, 0.03, 0.1, 0.1, 0.1, 0.05, 0.05, 0.04])
DOOR_GLASS = [(-0.182, 1.278), (0.668, 1.288), (0.312, 1.736), (-0.182, 1.752)]
GLASS_1 = [(-1.335, 1.425), (-0.448, 1.425), (-0.448, 1.893), (-1.335, 1.893)]
GLASS_2 = [(-2.338, 1.425), (-1.425, 1.425), (-1.425, 1.893), (-2.285, 1.893)]
QUARTER = np.concatenate([
    [(-0.252, 0.50), (-0.252, 1.807), (0.372, 1.791)], [(z, gutter(z) - 0.002) for z in (0.385, 0.2, 0.0, -0.25, -0.5, -1.0, -1.7, -2.33)],
    [(SIDE_END, 1.952), (SIDE_END, 0.70), (-2.315, 0.70), (-2.300, 0.535)], ARCH_REAR[::-1][1:]])
LAMP = [(0.533, 0.858), (0.533, 1.100), (0.72, 1.104), (nose.back_to(1.90), 1.100), (nose.back_to(1.775), 1.082), (nose.back_to(1.86), 0.96), (nose.back_to(1.945), 0.866)]
WING = np.concatenate([
    [(0.719, 0.50), (0.807, 0.85), (0.807, 1.06), (0.789, 1.20), (0.76, 1.305), (0.80, shoulder(0.80))],
    [(z, shoulder(z)) for z in (1.0, 1.2, 1.4, 1.6, 1.8, 1.95)], [(2.045, shoulder(2.045)), (2.045, 1.110)],
    [(1.905, 1.107), (1.768, 1.088), (1.853, 0.958), (1.938, 0.860), (1.955, 0.857), (1.955, 0.797)], ARCH_FRONT[::-1]])


def build_body():
    white = 'white'
    along = np.concatenate([steps(BEND, 0.40, 0.085), BEND - np.linspace(0.02, 0.33, 22)])
    add('body',
        panel(QUARTER, [rounded(GLASS_1, 0.065, 5), rounded(GLASS_2, 0.065, 5)], side, along, ROWS, white, lambda p: p * (1, 0, 1)).both(),
        panel(DOOR, [rounded(DOOR_GLASS, 0.03)], side, steps(-0.24, 0.80, 0.085), ROWS, white, X).both(),
        panel(WING, [], wing, steps(0.72, 2.045, 0.045), np.concatenate([ROWS[ROWS < 1.05], np.linspace(1.06, 1.45, 32)]), white, lambda p: p * (1, 0, 0) + (0, 0.6, 0)).both())

    # Bonnet, with its raised middle.
    w = np.array([0.905, 1.1, 1.3, 1.5, 1.7, 1.9, 2.0, 2.06, 2.10, 2.13, 2.15, 2.16, 2.167])
    edge = gap(w)
    outline = np.concatenate([np.stack([edge, w], -1), np.stack([-edge, w], -1)[::-1]])
    add('body', panel(outline, [], hood, np.linspace(-0.67, 0.67, 37), np.concatenate([steps(0.95, 2.0, 0.08), [2.04, 2.07, 2.10, 2.12, 2.135, 2.148, 2.157, 2.163]]), white, Y, flange=0.02, bevel=0.004))
    cowl = np.stack([hood(np.linspace(-0.74, 0.74, 25), z) - (0, 0.02 + 0.06 * (0.93 - z), 0) for z in (0.95, 0.90, 0.86, 0.82, 0.78)])
    add('gear', grid(cowl, 'plastic', out=Y), box((0.745, 1.262, 0.805), (0.125, 0.060, 0.150), 'plastic', 0.010).both())
    # Rubber seals behind the gaps of the doors, so that no daylight comes through.
    add('gear', panel(inset(DOOR, -0.016), [inset(DOOR, 0.014)], side, [], [], 'dark', X, flange=0, shift=-0.018, step=0.08).both())
    for low, high in ((0.135, 0.175), (0.700, 0.745), (-0.745, -0.700)):
        slope = 0 if low == 0.135 else np.sign(low) * float(door_edge(1.0) - door_edge(1.9))
        add('gear', panel([(low, 0.765), (high, 0.765), (high, 1.03), (high - slope, 1.9), (low - slope, 1.9), (low, 1.03)], [], back, [], steps(0.8, 1.88, 0.12), 'dark', -Z, flange=0, shift=-0.020))

    # Windscreen frame and pillars.
    low, high = float(flank(1.325) - taper(0.8, 1.325) - 0.05), float(flank(1.88) - taper(0.385, 1.88) - 0.05)
    hole = rounded([(-0.700, 0.035), (0.700, 0.035), (0.608, 0.655), (-0.608, 0.655)], 0.04, 5)
    add('body', panel([(-low, 0), (low, 0), (high, TALL), (-high, TALL)], [hole], screen, np.linspace(-0.75, 0.75, 13), np.linspace(0.02, 0.68, 6), white, Z, flange=0.02))
    rows = []
    for s in np.linspace(0, 1, 13):
        y = 1.325 + 0.555 * s
        a = screen(low + (high - low) * s, s * TALL)
        z = np.interp(y, (1.305, 1.784), (0.756, 0.376))
        c = side(z, y)
        b = np.array([c[0], y, a[2] - 0.045])
        corner = np.array([c[0], y, a[2] + 0.004])
        rows.append([a] + [(1 - t) ** 2 * a + 2 * t * (1 - t) * corner + t * t * b for t in np.linspace(0.2, 1, 6)] + [c, c - (0.002, 0, 0.002), c - (0.016, 0, 0.002)])
    add('body', grid(rows, white, out=(1, 0, 1), angle=50).both())

    # Roof, from the gutter up. The rear corners are round.
    sections = []
    for z in np.concatenate([np.linspace(0.372, 0.25, 6), steps(0.2, -2.3, 0.16), np.linspace(-2.34, -2.505, 9)]):
        g, top = float(gutter(z)), float(crown(z))
        half = float(flank(g) - taper(z, g)) + 0.006 - 0.09 * (1 - np.sqrt(1 - np.clip((-2.41 - z) / 0.0951, 0, 1) ** 2))
        t = np.linspace(0, np.pi, 33)
        c, s = np.cos(t), np.sin(t)
        x = np.sign(c) * np.abs(c) ** 0.42 * half
        sections.append(np.stack([x, g + (top - g) * np.abs(s) ** 0.5, z + 0.04 * (1 - (x / 0.75) ** 2) * smooth(-0.2, 0.37, z)], -1))
    add('body', grid(sections, white, out=Y))
    add('body', tube([side(z, float(gutter(z))) + (0.009, 0.001, 0) for z in np.concatenate([[0.385], steps(0.3, -2.33, 0.15), BEND - np.linspace(0.04, 0.32, 14)])], 0.0075, white, steps=8).both())

    # Rear doors, the header over them and the sill under them.
    heights = np.array([0.765, 0.85, 0.95, 1.03, 1.07, 1.2, 1.34, 1.5, 1.7, 1.895])
    for sign, inner in ((1, 0.158), (-1, -0.152)):  # the left one is the narrow one
        outer = np.stack([door_edge(heights), heights], -1)
        outline = np.concatenate([outer, [(inner, 1.895), (inner, 0.765)]]) * (sign, 1)
        glass = [(inner + 0.032, 1.238), (door_edge(1.238) - 0.040, 1.238), (door_edge(1.868) - 0.034, 1.868), (inner + 0.032, 1.868)]
        add('body', panel(outline, [rounded(glass, 0.03) * (sign, 1)], back, steps(-0.72, 0.72, 0.08), ROWS, white, -Z))
        glazing(rounded(glass, 0.03) * (sign, 1), back, -Z, 'tint')
    x = float(door_edge(1.9))
    add('body', panel([(-x - 0.02, 1.903), (x + 0.02, 1.903), (x, 1.965), (-x, 1.965)], [], back, steps(-0.7, 0.7, 0.1), [1.92, 1.94], white, -Z),
        panel([(-0.75, 0.70), (0.75, 0.70), (0.75, 0.757), (-0.75, 0.757)], [], back, steps(-0.7, 0.7, 0.1), [0.73], white, -Z))
    add('gear', box((0, 0.735, -2.60), (1.46, 0.06, 0.03), 'dark'))
    for y in (0.86, 1.13, 1.62):  # hinges
        add('gear', box(back(float(door_edge(y)) + 0.004, y) - (0, 0, 0.012), (0.045, 0.075, 0.022), 'plastic', 0.006).both())
    add('gear', box(back(0.262, 1.215) - (0, 0, 0.008), (0.125, 0.045, 0.02), 'plastic', 0.007),
        box(back(0.43, 1.045) - (0, 0, 0.022), (0.30, 0.075, 0.05), 'plastic', 0.015), lathe([(0.013, 0), (0.013, 0.008), (0.009, 0.010), (0, 0.010)], back(0.235, 1.14), -Z, 'alu', 14))


def glazing(outline, lift, out, group, bar=None):
    """A window: the rubber around it and the glass, a little inside."""
    middle = outline.mean(0)
    small = middle + (outline - middle) * (1 - 0.021 / np.abs(outline - middle).max(0))
    us, vs = steps(outline[:, 0].min(), outline[:, 0].max(), 0.12), steps(outline[:, 1].min(), outline[:, 1].max(), 0.12)
    grown = middle + (outline - middle) * (1 + 0.006 / np.abs(outline - middle).max(0))
    side_ = -1 if group == 'inner' else 1
    add('gear', panel(grown, [small], lift, [], [], 'rubber', out, flange=0.012, bevel=0.003, shift=0.0035))
    add(group, panel(middle + (outline - middle) * 0.995, [], lift, us, vs, 'glass', out, flange=0, shift=-0.007 * side_))
    if bar is not None:
        y0, y1 = outline[:, 1].min(), outline[:, 1].max()
        add('gear', panel([(bar - 0.013, y0 + 0.005), (bar + 0.013, y0 + 0.005), (bar + 0.013, y1 - 0.005), (bar - 0.013, y1 - 0.005)], [], lift, [], steps(y0, y1, 0.1), 'rubber', out, flange=0.006, shift=0.001))


def build_glass():
    before = {k: len(v) for k, v in parts.items()}
    glazing(rounded(DOOR_GLASS, 0.03), side, X, 'panes')
    glazing(rounded(GLASS_1, 0.065, 5), side, X, 'tint', -0.905)
    glazing(rounded(GLASS_2, 0.065, 5), side, X, 'tint', -1.90)
    for k in ('gear', 'panes', 'tint'):  # the same on the right
        fresh = parts[k][before.get(k, 0):]
        add(k, *[s.mirrored() for s in fresh])
    glazing(rounded([(-0.700, 0.035), (0.700, 0.035), (0.608, 0.655), (-0.608, 0.655)], 0.04, 5), screen, Z, 'panes')
    # Wipers, resting on the glass.
    for x0, x1 in ((0.52, 0.0), (-0.06, -0.58)):
        a, b = screen(x0, 0.02) + (0, 0.012, 0.03), screen((x0 + x1) / 2, 0.095) + (0, 0.018, 0.012)
        add('gear', tube(np.linspace(a, b, 5), pill(0.016, 0.010, 4, 8), 'plastic'), lathe([(0.017, 0), (0.017, 0.02), (0.010, 0.026), (0, 0.026)], a - (0, 0.012, 0.004), (0, 0.8, 0.6), 'plastic', 12),
            tube([screen(x, 0.095 + 0.03 * np.cos((x - x1) / (x0 - x1) * np.pi)) + (0, 0.006, 0.006) for x in np.linspace(x0, x1, 10)], pill(0.010, 0.014, 4, 8), 'rubber'))


def build_front():
    def bar(s0, s1, y0, y1, shift, depth, kind='gloss', r=0.004):
        return panel(rounded([(s0, y0), (s1, y0), (s1, y1), (s0, y1)], r, 2), [], front, steps(s0, s1, 0.09), [], kind, Z, flange=depth, bevel=0.003, shift=shift)

    # The white strip under the lamps, down to the bumper.
    end = float(nose.back_to(1.962))
    add('body', panel([(-end, 0.797), (end, 0.797), (end, 0.852), (0.53, 0.852), (0.525, 0.838), (-0.525, 0.838), (-0.53, 0.852), (-end, 0.852)], [], front, steps(-end, end, 0.05), [0.82], 'white', Z))
    # Behind everything, black.
    add('gear', panel([(-1.05, 0.80), (1.05, 0.80), (1.05, 1.10), (0.5, 1.13), (-0.5, 1.13), (-1.05, 1.10)], [], front, steps(-1, 1, 0.08), [0.9, 1.0, 1.05], 'dark', Z, flange=0, shift=-0.085))

    # Grille: a frame, two pairs of thin bars with their fins, the wide bar with the badge.
    frame = [(-0.527, 0.842), (0.527, 0.842), (0.527, 1.082), (0.472, 1.139), (-0.472, 1.139), (-0.527, 1.082)]
    add('gear', panel(rounded(frame, 0.012, 3), [rounded(inset(frame, 0.036), 0.010, 3)], front, steps(-0.5, 0.5, 0.09), [], 'gloss', Z, flange=0.06, bevel=0.005, shift=0.012, step=0.09),
        bar(-0.50, 0.50, 0.954, 1.010, 0.010, 0.05), bar(-0.50, 0.50, 1.022, 1.037, 0.002, 0.05), bar(-0.50, 0.50, 0.927, 0.942, 0.002, 0.05))
    for y in (1.062, 1.086, 0.902, 0.880):
        add('gear', bar(-0.50, 0.50, y - 0.0045, y + 0.0045, -0.014, 0.03, r=0.002))
    for s in np.linspace(-0.45, 0.45, 9):
        for y0, y1 in ((1.036, 1.105), (0.875, 0.93)):
            if abs(s) < 0.46:
                add('gear', bar(s - 0.004, s + 0.004, y0, y1, -0.010, 0.04, r=0.001))
    middle = front(0, 0.982) + (0, 0, 0.012)
    add('gear', lathe([(0.092, 0), (0.092, 0.012), (0.086, 0.017), (0, 0.017)], (0, 0, 0), Z, 'gloss', 36).turned(np.diag([1, 0.78, 1])).moved(middle))
    middle = middle + (0, 0, 0.019)

    def ring(center, a, b, thick):
        t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
        n = unit(np.stack([np.cos(t) / a, np.sin(t) / b], -1))
        c = np.stack([np.cos(t) * a, np.sin(t) * b], -1)
        rows = [np.concatenate([c + n * r, np.full((40, 1), h)], -1) + center for r, h in ((thick, -0.004), (thick * 0.6, 0.004), (-thick * 0.6, 0.004), (-thick, -0.004))]
        return grid(rows, 'alu', True, 60, Z)
    add('chrome', ring(middle, 0.074, 0.050, 0.0065), ring(middle, 0.021, 0.046, 0.0055), ring(middle + (0, 0.021, 0.001), 0.050, 0.022, 0.0055))

    # Headlamps: a bright housing, the bowl cut in small mirrors, the amber side, the clear cover.
    cut = nose.along(0.728)
    lamp = rounded(LAMP, [0.012, 0.012, 0, 0.02, 0.015, 0.05, 0.03], 3)
    grown = rounded(inset(LAMP, -0.004), [0.012, 0.012, 0, 0.02, 0.015, 0.05, 0.03], 3)
    add('cover', panel(lamp, [], front, steps(0.55, 1.05, 0.03), steps(0.88, 1.08, 0.05), 'glass', X + Z, flange=0, shift=0.003).both())
    add('gear', panel(grown, [inset(lamp, 0.006)], front, [], [], 'dark', X + Z, flange=0.03, bevel=0.002, shift=0.001).both())
    s0 = float(nose.along(0.632))
    facing = unit(front(s0 + 0.001, 0.98) - front(s0 - 0.001, 0.98))
    ahead = unit(np.cross(facing, Y))
    ahead = ahead * np.sign(ahead[2])
    ahead = unit(ahead * 0.5 + Z * 0.5)
    middle = front(s0, 0.98)
    inner = [(0.541, 0.868), (0.541, 1.090), (cut - 0.004, 1.092), (cut - 0.004, 0.868)]
    circle = np.stack([s0 + 0.100 * np.cos(np.linspace(0, 2 * np.pi, 32, endpoint=False)), 0.980 + 0.100 * np.sin(np.linspace(0, 2 * np.pi, 32, endpoint=False))], -1)
    add('optics', panel(inner, [circle], front, steps(0.55, 0.75, 0.03), steps(0.88, 1.08, 0.03), 'glass', X + Z, flange=0.012, shift=-0.022).both(),
        lathe([(r, -0.024 - 0.072 * (1 - (r / 0.102) ** 2)) for r in (0.103, 0.088, 0.070, 0.050, 0.030)], middle, ahead, 'glass', 16, 5, out=ahead).both())
    add('bulbs', lathe([(0.031, -0.090), (0.031, -0.060), (0.024, -0.046), (0.012, -0.040), (0, -0.039)], middle, ahead, 'glass', 16).both())
    tip = nose.back_to(1.80)
    amber = [(cut + 0.004, 0.905), (cut + 0.004, 1.070), (tip - 0.03, 1.066), (nose.back_to(1.88), 0.96), (nose.back_to(1.93), 0.905)]
    add('amber', panel(rounded(amber, 0.012, 3), [], lambda s, y: front(s, y) - xyz(0.0022, 0, 0.0022) * (np.sin(np.asarray(y) * 2 * np.pi / 0.016) > 0)[..., None], steps(0.75, 1.1, 0.03), np.arange(0.909, 1.07, 0.004), 'glass', X + Z, flange=0.012, shift=-0.012).both())
    whole = [(cut + 0.001, 0.868), (cut + 0.001, 1.092), (nose.back_to(1.90), 1.090), (nose.back_to(1.795), 1.078), (nose.back_to(1.87), 0.96), (nose.back_to(1.945), 0.876)]
    add('optics', panel(whole, [], front, steps(0.75, 1.1, 0.03), steps(0.88, 1.08, 0.04), 'glass', X + Z, flange=0, shift=-0.030).both())

    # Bumper: one skin with its openings, dark boxes behind them.
    track = Track([(0, 2.385), (0.3, 2.382), (0.55, 2.360), (0.72, 2.312), (0.83, 2.225), (0.893, 2.10), (0.912, 1.98), (0.912, 1.885)])
    shape = Profile([(-0.16, 0.808), (-0.010, 0.802), (0.004, 0.785), (0.006, 0.70), (0.0, 0.585), (-0.045, 0.500), (-0.17, 0.468)], 0.03)

    def bumper(s, v):
        off, y = shape.at(v)
        x, z = track.at(s, off)
        return xyz(x, y, z)
    end, v0, v1 = float(track.s[-1]), float(shape.down_to(0.708)), float(shape.down_to(0.578))
    intake = rounded([(-0.555, v0), (0.555, v0), (0.535, v1), (-0.535, v1)], 0.022, 4)
    fog = [(0.615, v0 + 0.008), (0.86, v0 + 0.008), (0.835, v1 - 0.004), (0.605, v1 - 0.004)]
    fogs = [rounded(np.array(fog) * (s, 1), 0.030, 5) for s in (1, -1)]
    add('gear', panel([(-end, 0.0), (end, 0.0), (end, shape.v[-1]), (-end, shape.v[-1])], [intake, *fogs], bumper, steps(-end, end, 0.045), shape.v[1:-1], 'plastic', lambda p: p * (1, 0, 0) + (0, 0, 1.2), flange=0.045, bevel=0.006, step=0.045))
    add('gear', *[panel(f * (1, 1), [], bumper, steps(-0.9, 0.9, 0.05), [0.2], 'plastic', lambda p: p * (1, 0, 0) + (0, 0, 1.2), flange=0, shift=-0.042) for f in fogs])
    add('gear', panel(intake, [], bumper, steps(-0.6, 0.6, 0.08), [], 'dark', Z, flange=0, shift=-0.075))
    for s in (1, -1):
        for y in (0.672, 0.636, 0.602):
            v = float(shape.down_to(y))
            q = np.array([(0.385, v - 0.006), (0.55, v - 0.006), (0.55, v + 0.006), (0.385, v + 0.006)]) * (s, 1)
            add('gear', panel(q, [], bumper, [], [], 'plastic', Z, flange=0.03, shift=-0.016))
        v = float(shape.down_to(0.64))
        q = np.array([(0.375, v0 - 0.002), (0.392, v0 - 0.002), (0.392, v1 + 0.002), (0.375, v1 + 0.002)]) * (s, 1)
        add('gear', panel(q, [], bumper, [], [v], 'plastic', Z, flange=0.05, shift=-0.010))
        # Blank of the fog lamp: a disc with its fin.
        c = bumper(s * 0.735, v)
        o = unit(np.array([s * 0.30, 0, 0.95]))
        add('gear', lathe([(0.062, -0.045), (0.062, -0.022), (0.056, -0.016), (0.050, -0.020), (0, -0.024)], c, o, 'plastic', 28), box(c - o * 0.014, (0.105, 0.012, 0.024), 'plastic', 0.004, turn(Y, s * 0.30)))
        add('gear', tube(bezier([(s * 0.40, 0.505, 2.28), (s * 0.40, 0.49, 2.36), (s * 0.40, 0.455, 2.385), (s * 0.40, 0.43, 2.35), (s * 0.40, 0.45, 2.29)], 6), 0.010, 'alu', up=X))  # towing eyes
    # The winch in the middle opening.
    add('gear', lathe([(0.0, -0.20), (0.036, -0.20), (0.036, 0.20), (0, 0.20)], (0, 0.648, 2.318), X, 'steel', 20), *[lathe([(0.05, 0), (0.055, 0.004), (0.055, 0.03), (0.05, 0.034), (0, 0.034)], (s * 0.20, 0.648, 2.318), s * X, 'steel', 20) for s in (1, -1)],
        *[lathe([(0.041, -0.005), (0.043, 0), (0.041, 0.005)], (x, 0.648, 2.318), X, 'rope', 18) for x in np.linspace(-0.17, 0.17, 30)])


def build_rear():
    """Tail lamps and the steel bumper with its returns along the sides."""
    for s in (1, -1):
        def corner(h, y, d):
            c = side(BEND - 0.16 - CORNER * np.pi / 4, y)
            o = unit(np.array([0.55, 0, -0.84]))
            a = np.cross(Y, o)
            return (c + a * h + o * d) * (s, 1, 1)
        shell = rounded([(-0.075, 0.722), (0.062, 0.722), (0.068, 0.76), (0.068, 1.035), (0.058, 1.072), (-0.062, 1.072), (-0.075, 1.04)], 0.012, 3)
        part = prism(shell, lambda p, q, h: corner(p, q, h), -0.04, 0.036, 'gloss', 0.008)
        add('gear', part)
        for y0, y1, group in ((0.735, 0.785, 'clear'), (0.792, 0.905, 'red'), (0.912, 0.985, 'smoked'), (0.992, 1.055, 'stop')):
            lens = rounded([(-0.060, y0), (0.054, y0), (0.054, y1), (-0.060, y1)], 0.008, 3)
            add(group, prism(lens, lambda p, q, h: corner(p, q, h), 0.030, 0.043, 'glass', 0.004))

    track = Track([(0, -2.800), (0.30, -2.800), (0.56, -2.798), (0.76, -2.775), (0.86, -2.715), (0.900, -2.62), (0.905, -2.48), (0.902, -2.290)], rear=True)
    shape = Profile([(-0.17, 0.742), (-0.008, 0.742), (0.0, 0.732), (0.0, 0.565), (-0.040, 0.505), (-0.16, 0.490)], 0.008)

    def bumper(s, v):
        off, y = shape.at(v)
        x, z = track.at(s, off)
        return xyz(x, y, z)
    end, low, high = float(track.s[-1]), float(shape.down_to(0.61)), float(shape.down_to(0.675))
    bottom = float(shape.v[-1])
    outline = [(-end, 0), (end, 0), (end, bottom * 0.66), (end - 0.16, bottom), (-end + 0.16, bottom), (-end, bottom * 0.66)]
    lamps = [np.array([(0.50, high), (0.68, high), (0.68, low), (0.50, low)]) * (s, 1) for s in (1, -1)]
    add('gear', panel(outline, lamps, bumper, steps(-end, end, 0.06), shape.v[1:-1], 'steel', lambda p: p * (1, 0, 0) - (0, 0, 1.2), flange=0.02, bevel=0.004))
    for p in lamps:
        a, b = (0, 1) if p[0, 0] > 0 else (1, 0)
        half = (p[0, 0] + p[1, 0]) / 2
        for group, x0, x1 in (('stop', p[a, 0], half), ('amber', half, p[b, 0])):
            q = np.array([(x0, high), (x1, high), (x1, low), (x0, low)])
            add(group, panel(inset(q, 0.003), [], bumper, [], [], 'glass', -Z, flange=0.012, shift=-0.004))
    # Hitch, recovery points, the pivots of the two carriers.
    add('gear', box((0, 0.53, -2.78), (0.40, 0.13, 0.10), 'steel', 0.008), box((0, 0.475, -2.84), (0.075, 0.075, 0.16), 'steel', 0.006), box((0, 0.445, -2.955), (0.06, 0.02, 0.12), 'steel', 0.006),
        lathe([(0.012, 0), (0.012, 0.03), (0.025, 0.045), (0.025, 0.06), (0.016, 0.075), (0, 0.078)], (0, 0.452, -2.985), Y, 'alu', 16))
    for s in (1, -1):
        add('gear', box((s * 0.30, 0.555, -2.83), (0.022, 0.08, 0.075), 'steel', 0.006), tube(bezier([(s * 0.325, 0.55, -2.84), (s * 0.327, 0.53, -2.875), (s * 0.30, 0.505, -2.90), (s * 0.273, 0.53, -2.875), (s * 0.275, 0.55, -2.84)], 6), 0.009, 'red_steel', up=Z),
            lathe([(0.032, 0), (0.032, 0.09), (0.024, 0.098), (0.014, 0.10), (0.014, 0.125), (0, 0.127)], (s * 0.815, 0.742, -2.70), Y, 'steel', 18))


def build_sides():
    """Everything screwed on the flanks: handles, mirrors, louvres, side lamps, steps, mud flaps."""
    one = []
    handle = side(-0.10, 1.118)
    one += [panel(rounded([(-0.185, 1.092), (-0.015, 1.092), (-0.015, 1.143), (-0.185, 1.143)], 0.012, 3), [], side, [], [], 'plastic', X, flange=0.004, shift=0.0025),
            box(handle + (0.014, 0.004, 0), (0.014, 0.024, 0.135), 'alu', 0.006), lathe([(0.011, 0), (0.011, 0.005), (0.007, 0.007), (0, 0.007)], side(-0.205, 1.205), X, 'alu', 12)]
    # Louvres behind the rear windows.
    frame = [(-2.315, 1.078), (-2.055, 1.078), (-2.055, 1.160), (-2.315, 1.160)]
    one.append(panel(rounded(frame, 0.008, 2), [rounded(inset(np.array([(a, 1.090), (a + 0.072, 1.090), (a + 0.072, 1.148), (a, 1.148)]), 0), 0.004, 2) for a in (-2.303, -2.221, -2.139)], side, [], [], 'plastic', X, flange=0.016, shift=0.012))
    one.append(panel(inset(frame, 0.004), [], side, [], [], 'dark', X, flange=0, shift=0.002))
    for a in (-2.303, -2.221, -2.139):
        for k in range(4):
            y = 1.097 + 0.0145 * k
            one.append(panel([(a, y), (a + 0.072, y), (a + 0.072, y + 0.006), (a, y + 0.006)], [], side, [], [], 'plastic', X, flange=0.006, shift=0.009))
    add('gear', *[s for k in one for s in (k, k.mirrored())])
    marker = [(0.905, 1.018), (0.965, 1.018), (0.965, 1.050), (0.905, 1.050)]
    add('gear', panel(rounded(inset(marker, -0.006), 0.010, 3), [], wing, [], [], 'dark', X, flange=0.006, shift=0.004).both())
    add('amber', panel(rounded(marker, 0.008, 3), [], wing, [], [], 'glass', X, flange=0.008, shift=0.011).both())

    # Mirrors on their two arms.
    c = np.array([0.985, 1.435, 0.500])
    tilt = turn(Y, 0.16)
    shell = [box(c, (0.158, 0.205, 0.070), 'plastic', 0.028, tilt, 4), box((0.905, 1.265, 0.545), (0.055, 0.15, 0.05), 'plastic', 0.012, turn(Z, -0.5)), box((0.848, 1.225, 0.560), (0.03, 0.10, 0.085), 'plastic', 0.012)]
    add('gear', *[s for k in shell for s in (k, k.mirrored())])
    add('mirror', *[s for k in [box(c - tilt @ np.array([0, 0, 0.0350]), (0.132, 0.178, 0.004), 'glass', 0.0015, tilt)] for s in (k, k.mirrored())])

    # Steps between the wheels, mud flaps behind them.
    step = [box((0.880, 0.468, 0.02), (0.150, 0.050, 1.70), 'steel', 0.016), box((0.885, 0.4945, 0.02), (0.110, 0.006, 1.60), 'grip', 0.002)]
    step += [box((0.72, 0.485, z), (0.26, 0.035, 0.05), 'steel', 0.006) for z in (-0.65, 0.05, 0.70)]
    step += [box((0.795, 0.40, z), (0.235, 0.34, 0.010), 'rubber', 0.003, turn(X, a)) for z, a in ((0.955, 0.08), (-2.085, -0.10))]
    add('gear', *[s for k in step for s in (k, k.mirrored())])


def build_under():
    """What is seen under the car: frame, axles, springs, exhaust, the inside of the arches."""
    for arch in (ARCH_FRONT, ARCH_REAR):
        p = arch
        a, b = xyz(flank(p[:, 1]) - 0.010, p[:, 1], p[:, 0]), xyz(0.50, p[:, 1], p[:, 0])
        middle = np.array([0.6, 0.45, p[:, 0].mean()])
        add('under', grid([a, b], 'dark', out=lambda q, m=middle: m - q).both())
        n = len(p)
        fan = np.concatenate([b, [(0.50, 0.45, p[:, 0].mean())]])
        add('under', raw(fan, [(i, i + 1, n) for i in range(n - 1)], 'dark', out=X).both())
    for center, size in (((0, 0.605, 0.0), (1.60, 0.19, 1.90)), ((0, 0.62, -1.49), (0.98, 0.20, 1.10)), ((0, 0.62, -2.30), (1.58, 0.17, 0.60)), ((0, 0.78, 1.48), (0.98, 0.52, 1.00)), ((0, 0.62, 2.10), (1.30, 0.20, 0.30)),
                         ((-0.12, 0.47, 0.62), (0.34, 0.26, 0.80)), ((0.10, 0.45, -0.25), (0.28, 0.20, 0.45)), ((0.28, 0.49, -2.25), (0.62, 0.20, 0.62)), ((0, 0.93, 1.80), (1.0, 0.35, 0.10))):
        add('under', box(center, size, 'dark', 0.02))
    for s in (1, -1):
        add('under', box((s * 0.43, 0.505, -0.25), (0.075, 0.115, 4.95), 'dark', 0.008))
        for z in (AXLE, -AXLE):
            add('under', tube(bezier([(s * 0.56, 0.49, z + 0.60), (s * 0.56, 0.42, z + 0.3), (s * 0.56, 0.385, z), (s * 0.56, 0.42, z - 0.3), (s * 0.56, 0.49, z - 0.60)], 4), pill(0.065, 0.030, 6, 8), 'dark'))
            add('under', tube([(s * 0.47, 0.42, z - 0.10), (s * 0.45, 0.80, z - 0.16)], 0.026, 'dark', up=Z))
            add('under', lathe([(0.17, 0), (0.17, 0.02), (0.12, 0.03), (0.07, 0.035)], (s * 0.655, HUB, z), s * X, 'dark', 24))
    for z in (AXLE, -AXLE):
        add('under', lathe([(0, -0.68), (0.042, -0.68), (0.042, 0.68), (0, 0.68)], (0, HUB, z), X, 'dark', 14))
        add('under', lathe([(0, -0.14), (0.07, -0.13), (0.13, -0.07), (0.145, 0), (0.13, 0.07), (0.07, 0.13), (0, 0.14)], (0.10 if z > 0 else 0, HUB, z), Z, 'dark', 18))
        add('under', tube([(0.10 if z > 0 else 0, 0.44, z * 0.9), (0.05, 0.50, 0.25 if z > 0 else -0.35)], 0.032, 'dark'))
    add('under', tube([(0.62, 0.40, AXLE + 0.17), (-0.62, 0.40, AXLE + 0.17)], 0.018, 'dark'))
    add('under', tube(bezier([(-0.33, 0.47, 0.6), (-0.36, 0.44, -0.4), (-0.36, 0.45, -1.0), (-0.40, 0.60, -1.5), (-0.50, 0.49, -2.1), (-0.52, 0.462, -2.60), (-0.52, 0.455, -2.84)], 8), 0.030, 'dark'),
        lathe([(0, -0.30), (0.085, -0.29), (0.09, 0), (0.085, 0.29), (0, 0.30)], (-0.36, 0.45, -0.62), Z, 'dark', 16))


# ---------------------------------------------------------------- wheels, around their own middle, the outside to +x
def build_tyre():
    half = [(0.0, 0.410), (0.045, 0.410), (0.088, 0.408), (0.120, 0.400), (0.130, 0.386), (0.137, 0.366), (0.143, 0.330), (0.142, 0.290), (0.126, 0.238), (0.106, 0.213)]
    profile = [(-x, r) for x, r in half[:0:-1]] + half
    count = 144
    rows, lay = [], []
    for i in range(count + 1):
        a = i / count * 2 * np.pi
        row, uv = [], []
        for x, r in profile:
            cut = i % 4 == (3 if x > 0 else 1)
            depth = 0.011 * cut * (0.115 < abs(x) < 0.138) + 0.004 * (abs(x) == 0.088) * cut
            q = r - depth
            row.append((x - np.sign(x) * depth * 0.4, q * np.sin(a), q * np.cos(a)))
            uv.append((i / 8, np.arctan2(x, r - 0.315) / (2 * np.pi) + 0.5))
        rows.append(row)
        lay.append(uv)
    m = len(profile)
    v = np.array(rows).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(count), np.arange(m - 1), indexing='ij')
    k = (i * m + j).ravel()
    f = np.concatenate([np.stack([k, k + 1, k + m + 1], -1), np.stack([k, k + m + 1, k + m], -1)])
    return raw(v, f, 'tyre', 45, out=lambda p: p * (0.3, 1, 1), uv=np.array(lay).reshape(-1, 2))


def build_rim():
    depth = curve((0, 0.062), (0.055, 0.060), (0.085, 0.048), (0.13, 0.052), (0.17, 0.070), (0.190, 0.088), (0.2, 0.090))

    def face(p, q):
        return xyz(depth(np.hypot(p, q)), q, p)
    turn_ = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    holes = []
    for k in range(6):
        a = k * np.pi / 3
        ring = [(0.088, -0.20), (0.176, -0.37), (0.180, 0.0), (0.176, 0.37), (0.088, 0.20)]
        holes.append(rounded([(r * np.cos(a + t), r * np.sin(a + t)) for r, t in ring], [0.016, 0.018, 0, 0.018, 0.016], 4))
    lattice = np.arange(-0.18, 0.181, 0.02)
    disc = panel(np.stack([0.196 * np.cos(turn_), 0.196 * np.sin(turn_)], -1), holes, face, lattice, lattice, 'rim', X, flange=0.035, bevel=0.005, step=0.03)
    lip = lathe([(0.196, 0.050), (0.196, 0.090), (0.201, 0.098), (0.208, 0.102), (0.217, 0.110), (0.222, 0.112), (0.222, 0.100)], (0, 0, 0), X, 'lip', 60, 40, out=lambda p: p * (0, -0.2, -0.2) + (1, 0, 0))
    barrel = lathe([(0.205, 0.09), (0.190, 0.04), (0.185, -0.06), (0.205, -0.11), (0.218, -0.115)], (0, 0, 0), X, 'well', 36, 60, out=lambda p: p * (0, -1, -1))
    wall = lathe([(0.190, -0.02), (0.10, -0.03), (0, -0.03)], (0, 0, 0), X, 'well', 24, 60, out=X)
    brake = lathe([(0.155, -0.02), (0.155, 0.0), (0.150, 0.004), (0.075, 0.004), (0.07, 0.02), (0, 0.02)], (0, 0, 0), X, 'disc', 32, 30)
    cap = lathe([(0.050, 0.055), (0.050, 0.092), (0.044, 0.100), (0.030, 0.104), (0.028, 0.120), (0.022, 0.126), (0, 0.127)], (0, 0, 0), X, 'cap', 24, 35)
    nuts = [lathe([(0.0115, 0.050), (0.0115, 0.076), (0.008, 0.082), (0, 0.082)], (0, 0.070 * np.sin(a), 0.070 * np.cos(a)), X, 'lip', 6, 20) for a in np.arange(6) * np.pi / 3 + np.pi / 6]
    return join([disc, lip, barrel, wall, brake, cap, *nuts])


# ---------------------------------------------------------------- inside
WHEEL_AT, WHEEL_AXIS = np.array([0.41, 1.3605, 0.3295]), np.array([0, 0.4864, -0.8737])
DIALS = np.array([0.41, 1.392, 0.560])  # the middle of the instruments


def dial(u, v):
    """The plane of the instruments, u to the right of the driver."""
    return DIALS + np.stack(np.broadcast_arrays(-np.asarray(u, float), np.asarray(v, float) * 0.94, np.asarray(v, float) * 0.34), -1)


def build_cabin():
    lining = dict(flange=0.02, bevel=0.004)
    inward = -X
    for k in (panel(QUARTER * 1.0, [rounded(inset(GLASS_1, -0.004), 0.06, 4), rounded(inset(GLASS_2, -0.004), 0.06, 4)], side, steps(BEND, 0.4, 0.2), ROWS[(ROWS > 1.2) | (ROWS < 1.0)][::2], 'lining', lambda p: p * (-1, 0, -1), shift=0.030, **lining),
              panel(inset(DOOR, 0.012), [rounded(inset(DOOR_GLASS, -0.004), 0.03)], side, steps(-0.2, 0.8, 0.12), ROWS[::3], 'card', inward, shift=0.045, **lining),
              box((0.755, 1.21, 0.15), (0.05, 0.05, 0.62), 'dash', 0.018), box((0.765, 1.02, 0.22), (0.03, 0.14, 0.50), 'dash', 0.012), box((0.765, 1.235, 0.36), (0.028, 0.03, 0.11), 'alu', 0.008)):
        add('cabin', k, k.mirrored())
    # Pillars, roof lining, rear doors.
    rows = [[screen(sx, s * TALL) + (-0.006, 0, -0.022), side(np.interp(1.325 + 0.555 * s, (1.305, 1.784), (0.74, 0.36)), 1.325 + 0.555 * s) - (0.035, 0, 0)] for s in np.linspace(0, 1, 8) for sx in [0.705 - 0.095 * s]]
    add('cabin', grid(rows, 'lining', out=-X).both())
    roof = []
    for z in np.concatenate([[0.40, 0.33], steps(0.2, -2.42, 0.25)]):
        low = float(gutter(z)) - 0.035
        half, t = float(flank(low) - taper(z, low)) - 0.012, np.linspace(-1, 1, 17)
        roof.append(np.stack([t * half, low + (float(crown(z)) - 0.045 - low) * (1 - np.abs(t) ** 6), np.full(17, z)], -1))
    add('cabin', grid(roof, 'liner', out=-Y))
    add('cabin', box((0, 1.06, -2.585), (1.48, 0.60, 0.02), 'lining', 0.004))
    # Floor, firewall, tunnel.
    for center, size, kind in (((0, 0.71, -0.80), (1.60, 0.03, 3.55), 'carpet'), ((0, 1.00, 0.93), (1.50, 0.62, 0.03), 'carpet'), ((0, 0.79, 0.25), (0.30, 0.16, 1.30), 'carpet')):
        add('cabin', box(center, size, kind, 0.01))
    # Dashboard, one shape across the car.
    profile = rounded([(0.84, 1.300), (0.66, 1.350), (0.555, 1.352), (0.535, 1.325), (0.548, 1.235), (0.500, 1.200), (0.500, 1.040), (0.565, 0.955), (0.70, 0.93)], [0, 0.05, 0.02, 0.02, 0.02, 0.03, 0.03, 0.03, 0], 3, closed=False)
    add('cabin', grid([[(x, y, z) for z, y in profile] for x in np.linspace(-0.765, 0.765, 12)], 'dash', out=lambda p: np.stack([0 * p[:, 0], p[:, 1] - 1.12, p[:, 2] * 0 - 0.12], -1), angle=30))
    # Instruments under their hood.
    hoodie = rounded([(-0.205, -0.060), (0.205, -0.060), (0.190, 0.062), (-0.190, 0.062)], 0.028, 4)
    add('cabin', panel(hoodie, [rounded(inset([(-0.205, -0.060), (0.205, -0.060), (0.190, 0.062), (-0.190, 0.062)], 0.014), 0.018, 4)], dial, [], [], 'dash', -Z, flange=0.13, bevel=0.006, shift=0.040))
    glass = inset([(-0.205, -0.060), (0.205, -0.060), (0.190, 0.062), (-0.190, 0.062)], 0.010)
    lo, hi = glass.min(0), glass.max(0)
    face = panel(glass, [], dial, [], [], 'glass', -Z, flange=0)
    face.uv = (face.uv - lo) / (hi - lo)
    add('gauges', face)
    # Middle of the dashboard: radio, vents, knobs, then the two levers.
    add('cabin', box((0, 1.215, 0.520), (0.27, 0.20, 0.06), 'dash', 0.012), box((0, 1.268, 0.488), (0.185, 0.052, 0.012), 'screen', 0.004), box((0, 1.160, 0.488), (0.20, 0.034, 0.010), 'dark', 0.004),
        *[lathe([(0.017, 0), (0.017, 0.012), (0.013, 0.016), (0, 0.016)], (x, 1.205, 0.490), -Z, 'dark', 14) for x in (-0.07, 0, 0.07)])
    for x in (0.68, -0.68, 0.0, -0.36):
        w, y = 0.115 if x else 0.21, 1.283 if x else 1.323
        z = 0.541 if x else 0.496
        if x:
            add('cabin', box((x, y, z), (w, 0.062, 0.012), 'dark', 0.008), *[box((x, y - 0.018 + 0.012 * k, z - 0.007), (w - 0.016, 0.0035, 0.008), 'dash', 0.001) for k in range(4)])
    add('cabin', box((-0.41, 1.12, 0.496), (0.42, 0.13, 0.012), 'dash', 0.006), tube([(-0.56, 1.262, 0.53), (-0.56, 1.262, 0.505), (-0.24, 1.262, 0.505), (-0.24, 1.262, 0.53)], 0.012, 'dark'))
    for (x, z), h, lean in (((0.035, 0.20), 0.30, 0.10), ((-0.055, 0.12), 0.20, 0.05)):
        add('cabin', tube([(x, 0.86, z), (x, 0.86 + h, z - lean)], 0.008, 'alu', up=Z), lathe([(0.014, -0.03), (0.026, 0), (0.026, 0.02), (0.016, 0.036), (0, 0.040)], (x, 0.86 + h, z - lean), (0, 1, -0.3), 'dark', 16),
            lathe([(0.055, 0), (0.030, 0.05), (0.014, 0.09), (0.0, 0.09)], (x, 0.86, z), (0, 1, -0.2), 'dark', 14))
    # Column and stalks.
    add('cabin', lathe([(0.050, 0.03), (0.052, 0.16), (0.045, 0.26), (0, 0.27)], WHEEL_AT, -WHEEL_AXIS, 'dash', 18), *[tube([WHEEL_AT - WHEEL_AXIS * 0.055, WHEEL_AT - WHEEL_AXIS * 0.050 + (s * 0.17, 0.02, 0)], 0.007, 'dark') for s in (1, -1)])
    # Seats, mirror, visors.
    for s in (1, -1):
        x = s * 0.41
        cushion = [np.stack([x + p[:, 0], 0.955 + p[:, 1] + 0.05 * (z > 0) * (z / 0.3), np.full(20, z)], -1) for z, k in ((-0.27, 0.86), (-0.25, 0.97), (-0.1, 1), (0.15, 1), (0.27, 0.97), (0.31, 0.84)) for p in [pill(0.52, 0.17, 4) * k]]
        add('cabin', grid(cushion, 'seat', True, 50, None, True))
        rest = [np.stack([x + p[:, 0], np.full(20, y), -0.19 - (y - 1.0) * 0.36 + p[:, 1]], -1) for y, k, w in ((0.96, 0.85, 0.47), (1.0, 1, 0.50), (1.2, 1, 0.53), (1.38, 1, 0.49), (1.46, 0.95, 0.42), (1.485, 0.7, 0.36)) for p in [pill(w, 0.15, 4) * k]]
        add('cabin', grid(rest, 'seat', True, 50, None, True))
        head = [np.stack([x + p[:, 0], np.full(20, y), -0.405 - (y - 1.6) * 0.2 + p[:, 1]], -1) for y, k in ((1.515, 0.8), (1.535, 1), (1.62, 1), (1.675, 0.92), (1.692, 0.7)) for p in [pill(0.27, 0.10, 3.5) * k]]
        add('cabin', grid(head, 'seat', True, 50, None, True), *[tube([(x + d, 1.45, -0.365), (x + d, 1.54, -0.39)], 0.007, 'alu', up=Z) for d in (-0.06, 0.06)])
        add('cabin', box((x, 0.80, 0.0), (0.46, 0.16, 0.50), 'carpet', 0.02), box((x, 1.852, 0.27), (0.42, 0.018, 0.17), 'liner', 0.008, turn(X, 0.38)))
        # Furniture of the living space.
        add('cabin', box((s * 0.60, 1.07, -1.62), (0.36, 0.25, 1.70), 'wood', 0.01), box((s * 0.60, 1.20, -1.62), (0.37, 0.02, 1.71), 'dash', 0.004))
        add('cabin', box((s * 0.415, 1.07, -1.20), (0.006, 0.18, 0.50), 'lining', 0.002), box((s * 0.415, 1.07, -1.78), (0.006, 0.18, 0.50), 'lining', 0.002))
    nod = turn(X, -0.15)
    add('mirror', box(np.array([0, 1.780, 0.440]) - nod @ np.array([0, 0, 0.0115]), (0.217, 0.050, 0.003), 'glass', 0.001, nod))
    add('cabin', box((0, 1.780, 0.440), (0.235, 0.062, 0.022), 'dark', 0.010, nod), tube([(0, 1.80, 0.45), (0, 1.85, 0.46)], 0.008, 'dark', up=Z))


def build_helm():
    """The steering wheel, around its own middle."""
    axis = WHEEL_AXIS
    a = X
    b = np.cross(axis, a)
    t = np.linspace(0, 2 * np.pi, 49)[:-1]
    ring = [[(0.187 + 0.0145 * np.cos(p)) * (np.cos(k) * a + np.sin(k) * b) + 0.0145 * np.sin(p) * axis for p in np.linspace(0, 2 * np.pi, 11)[:-1]] for k in np.append(t, 0)]
    soups = [grid(ring, 'grip', True, 60, lambda p: p)]
    b = b * np.sign(b[1])  # up
    for d in ((1, 0.12), (-1, 0.12), (0.45, -1), (-0.45, -1)):
        e = unit(d[0] * a + d[1] * b)
        soups.append(tube([e * 0.05 - axis * 0.022, e * 0.12 - axis * 0.012, e * 0.186], pill(0.034, 0.013, 4, 10), 'dash', up=axis))
    pad = [np.stack([p[:, 0] * k], -1) * a + p[:, 1:] * k * b - axis * h for h, k in ((0.045, 0.9), (0.03, 1), (0.0, 1), (-0.012, 0.93), (-0.017, 0.7)) for p in [pill(0.155, 0.125, 3)]]
    soups.append(grid(pad, 'dash', True, 50, None, True))
    return join(soups)


def build():
    build_body()
    build_glass()
    build_front()
    build_rear()
    build_sides()
    build_under()
    build_cabin()
