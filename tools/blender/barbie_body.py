"""The toy convertible: its shapes, from measures taken on six photographs (wheelbase brought to 2.70 m).

Game axes: x to the left, y up, z to the front, metres. The left half is built, the right one is its reflection.
"""
import numpy as np

from kit import (Soup, box, curve, decal, bezier, grid, inset, join, lathe, panel, pill, prism, raw, rounded, skin, slopes, smooth, spread, tube, turn, unit)

X, Y, Z = np.eye(3)
HUB, AXLE, TRACK = 0.39, 1.35, 0.735
WHEEL_AT, WHEEL_AXIS = np.array([0.36, 0.80, 0.235]), unit([0, 0.40, -0.917])
parts = {}


def add(group, *soups):
    parts.setdefault(group, []).extend(soups)


def xyz(x, y, z):
    return np.stack(np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float)), -1)


# ---------------------------------------------------------------- the outline seen from above, from the middle of the nose to the tail
def smooth_line(points, step=0.01, passes=6):
    p = spread(np.asarray(points, float), step, closed=False)
    for _ in range(passes * 8):
        p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    s = np.linspace(0, d[-1], len(p))
    return s, np.stack([np.interp(s, d, p[:, k]) for k in range(2)], -1)


# Started on the other side of the middle, so that the nose is round there.
AROUND, LINE = smooth_line([(-0.30, 2.112), (-0.15, 2.148), (0, 2.16), (0.15, 2.148), (0.30, 2.112), (0.46, 2.062), (0.60, 2.005), (0.71, 1.935), (0.79, 1.85), (0.842, 1.745), (0.868, 1.60), (0.880, 1.42), (0.878, 1.2), (0.868, 0.95),
                            (0.858, 0.7), (0.853, 0.4), (0.853, 0.0), (0.857, -0.4), (0.866, -0.8), (0.877, -1.1), (0.882, -1.35), (0.872, -1.6), (0.848, -1.82), (0.808, -2.03)])
MIDDLE = np.interp(0, LINE[:, 0], AROUND)
AROUND = AROUND - MIDDLE
TAIL = AROUND[-1]
_t = np.gradient(LINE, AROUND, axis=0)
OUT = unit(np.stack([-_t[:, 1], _t[:, 0]], -1))
SIDEWAYS = AROUND > np.interp(-1.9, -LINE[:, 1][AROUND > 0], AROUND[AROUND > 0])


def at_z(z):
    """The place along the outline of a point of the flank."""
    keep = AROUND > 0
    return np.interp(-np.asarray(z, float), -LINE[keep, 1], AROUND[keep])


def at_x(x):
    """The same for a point of the nose."""
    keep = np.abs(AROUND) < at_z(1.9)
    return np.interp(np.asarray(x, float), LINE[keep, 0], AROUND[keep])


def outline(p):
    return np.stack([np.interp(p, AROUND, LINE[:, k]) for k in range(2)], -1), unit(np.stack([np.interp(p, AROUND, OUT[:, k]) for k in range(2)], -1))


# How far the skin stands from the outline, by height, at a few places along it.
NOSE = curve((0.10, -0.02), (0.122, 0.050), (0.150, 0.062), (0.188, 0.066), (0.202, 0.058), (0.245, 0.012), (0.30, -0.012), (0.42, -0.010), (0.50, 0.0), (0.555, 0.004), (0.62, -0.03), (0.75, -0.12), (1.1, -0.4))
STATIONS = [
    (-0.5, NOSE), (0.0, NOSE), (0.35, NOSE),
    (at_x(0.62), curve((0.10, -0.03), (0.122, 0.045), (0.150, 0.056), (0.195, 0.060), (0.212, 0.050), (0.265, 0.008), (0.32, -0.004), (0.42, -0.002), (0.52, 0.004), (0.575, 0.004), (0.65, -0.02), (0.75, -0.08), (1.1, -0.35))),
    (at_z(1.86), curve((0.10, -0.02), (0.125, 0.034), (0.16, 0.042), (0.205, 0.044), (0.225, 0.034), (0.29, 0.004), (0.40, 0.0), (0.54, 0.004), (0.61, 0.004), (0.70, -0.015), (0.80, -0.06), (1.1, -0.30))),
    (at_z(1.60), curve((0.12, -0.012), (0.17, 0.0), (0.45, 0.004), (0.60, 0.010), (0.70, 0.010), (0.78, 0.0), (0.85, -0.035), (1.1, -0.20))),
    (at_z(1.35), curve((0.12, -0.02), (0.4, 0.0), (0.70, 0.008), (0.78, 0.014), (0.83, 0.002), (0.88, -0.035), (1.1, -0.20))),
    (at_z(0.98), curve((0.12, -0.030), (0.165, -0.012), (0.25, -0.006), (0.40, -0.004), (0.55, 0.0), (0.69, 0.010), (0.74, 0.004), (0.80, -0.020), (0.86, -0.055), (1.1, -0.20))),
    (at_z(0.62), curve((0.12, -0.036), (0.16, -0.016), (0.25, -0.014), (0.36, -0.024), (0.48, -0.022), (0.60, -0.004), (0.70, 0.006), (0.735, -0.006), (0.80, -0.058), (0.88, -0.128), (1.1, -0.30))),
    (at_z(0.1), curve((0.11, -0.040), (0.15, -0.018), (0.20, -0.010), (0.28, -0.030), (0.36, -0.046), (0.48, -0.024), (0.60, -0.006), (0.72, 0.002), (0.755, -0.010), (0.81, -0.062), (0.89, -0.122), (1.1, -0.30))),
    (at_z(-0.72), curve((0.10, -0.050), (0.135, -0.030), (0.19, -0.018), (0.28, -0.036), (0.38, -0.042), (0.50, -0.020), (0.62, 0.0), (0.74, 0.0), (0.78, -0.014), (0.85, -0.064), (0.92, -0.118), (1.1, -0.30))),
    (at_z(-1.0), curve((0.10, -0.040), (0.15, -0.020), (0.38, -0.012), (0.55, 0.0), (0.70, 0.004), (0.78, -0.012), (0.86, -0.066), (0.93, -0.125), (1.1, -0.30))),
    (at_z(-1.35), curve((0.12, -0.02), (0.4, 0.0), (0.66, 0.006), (0.745, 0.004), (0.79, -0.012), (0.86, -0.062), (0.935, -0.130), (1.1, -0.30))),
    (at_z(-1.75), curve((0.15, 0.0), (0.24, 0.006), (0.45, 0.002), (0.62, 0.0), (0.72, -0.010), (0.82, -0.040), (0.95, -0.110), (1.1, -0.22))),
    (TAIL, curve((0.15, -0.03), (0.34, -0.012), (0.45, 0.002), (0.60, 0.004), (0.70, -0.004), (0.80, -0.024), (0.90, -0.062), (0.97, -0.100), (1.1, -0.20))),
]
STATIONS = [(float(p), c) for p, c in STATIONS]


def across(p, xs, rows):
    """Between the stations, without overshoot (monotone cubic, per point)."""
    xs = np.asarray(xs)
    h, d = np.diff(xs), np.diff(rows, axis=0) / np.diff(xs)[:, None]
    m = np.concatenate([d[:1], np.where(d[:-1] * d[1:] > 0, 2 * d[:-1] * d[1:] / np.where(np.abs(d[:-1] + d[1:]) > 1e-12, d[:-1] + d[1:], 1), 0), d[-1:]])
    i = np.clip(np.searchsorted(xs, p, 'right') - 1, 0, len(h) - 1)
    t, n = (p - xs[i]) / h[i], np.arange(len(p))
    return (1 + 2 * t) * (1 - t) ** 2 * rows[i, n] + t * (1 - t) ** 2 * h[i] * m[i, n] + t * t * (3 - 2 * t) * rows[i + 1, n] + t * t * (t - 1) * h[i] * m[i + 1, n]


ARCH_FRONT = np.array([(1.792, 0.10), (1.790, 0.176), (1.785, 0.379), (1.756, 0.504), (1.700, 0.596), (1.628, 0.671), (1.538, 0.737), (1.440, 0.772), (1.358, 0.782), (1.266, 0.766), (1.177, 0.723), (1.101, 0.669), (1.027, 0.591), (0.967, 0.497), (0.928, 0.378), (0.921, 0.281), (0.915, 0.10)])
ARCH_REAR = np.array([(-0.977, 0.06), (-0.977, 0.150), (-0.947, 0.243), (-0.943, 0.357), (-0.973, 0.484), (-1.027, 0.577), (-1.102, 0.652), (-1.193, 0.711), (-1.300, 0.744), (-1.398, 0.742), (-1.500, 0.712), (-1.608, 0.649), (-1.692, 0.569), (-1.753, 0.465), (-1.787, 0.352), (-1.772, 0.229), (-1.762, 0.08)])


def eased(p, steps=4):
    return bezier(p, steps)


def ring_distance(z, y, middle, a, b):
    return np.hypot((z - middle[0]) / a, (y - middle[1]) / b) - 1


def flank(p, y):
    """The skin below the shoulder: `p` along the outline, `y` the height."""
    p, y = np.asarray(p, float), np.asarray(y, float)
    shape = p.shape
    p, y = p.ravel(), y.ravel()
    c, n = outline(p)
    d = across(p, [s for s, _ in STATIONS], np.array([f(y) for _, f in STATIONS]))
    # A round lip along the wheel arches, and the swelling of the rear wings behind it.
    z = c[:, 1]
    for middle, a, b, high in (((1.352, 0.36), 0.435, 0.42, 0.008), ((-1.363, 0.34), 0.42, 0.405, 0.016)):
        away = ring_distance(z, y, middle, a, b)
        d = d + high * np.exp(-(np.maximum(away, 0) / 0.16) ** 2) * smooth(0.12, 0.35, y) * (away > -0.2)
    q = c + n * d[:, None]
    return xyz(q[:, 0], y, q[:, 1]).reshape(*shape, 3)


def flank_out(q):
    return q * (1, 0, 0.35) + (0, 0, 0)


# ---------------------------------------------------------------- the top: bonnet, wings and boot, one height for each place
HEIGHTS = [  # x, y, z, measured
    *[(x, y, z) for z, y in ((0.5, 0.985), (0.8, 0.945), (1.04, 0.928), (1.25, 0.905), (1.4, 0.880), (1.56, 0.850), (1.7, 0.802), (1.83, 0.742), (1.92, 0.690), (2.0, 0.645), (2.08, 0.598), (2.15, 0.56)) for x in (0, 0.13)],
    (0.40, 0.895, 0.79), (0.37, 0.898, 1.04), (0.37, 0.885, 1.22), (0.35, 0.862, 1.39), (0.30, 0.828, 1.54), (0.24, 0.772, 1.72), (0.32, 0.605, 2.03),
    (0.46, 0.880, 0.74), (0.43, 0.881, 1.05), (0.41, 0.868, 1.26), (0.39, 0.853, 1.41), (0.37, 0.826, 1.54), (0.36, 0.784, 1.67), (0.34, 0.722, 1.83), (0.35, 0.66, 1.95), (0.60, 0.878, 0.67), (0.57, 0.878, 0.91), (0.54, 0.868, 1.07), (0.52, 0.862, 1.21), (0.49, 0.846, 1.37), (0.45, 0.812, 1.54), (0.41, 0.745, 1.76),
    (0.67, 0.862, 0.64), (0.64, 0.858, 0.90), (0.62, 0.853, 1.06), (0.58, 0.845, 1.18), (0.54, 0.820, 1.29 + 0.03), (0.50, 0.790, 1.44), (0.46, 0.752, 1.58),
    (0.55, 0.738, 1.74), (0.57, 0.755, 1.71), (0.62, 0.770, 1.69), (0.69, 0.790, 1.64), (0.50, 0.690, 1.84), (0.45, 0.604, 1.99), (0.62, 0.612, 1.935), (0.70, 0.632, 1.895), (0.75, 0.66, 1.84), (0.78, 0.69, 1.79), (0.805, 0.755, 1.70), (0.805, 0.812, 1.596),
    (0.78, 0.862, 0.55), (0.80, 0.862, 0.85), (0.79, 0.874, 1.1), (0.78, 0.882, 1.27), (0.78, 0.876, 1.42), (0.78, 0.838, 1.57), (0.70, 0.855, 1.0), (0.69, 0.862, 1.25), (0.67, 0.842, 1.45), (0.62, 0.800, 1.60), (0.87, 0.845, 1.35), (0.87, 0.83, 1.0), (0.72, 0.872, 0.45),
    (0.73, 0.882, 0.0), (0.735, 0.897, -0.36), (0.74, 0.920, -0.8), (0.74, 0.928, -1.1), (0.73, 0.935, -1.41), (0.72, 0.950, -1.7), (0.72, 0.957, -1.95), (0.5, 0.95, -0.4), (0.5, 0.93, 0.1), (0, 1.0, -0.4), (0, 0.99, 0.1),
    *[(x, y, z) for z, d in ((-0.86, 0.004), (-1.1, 0.004), (-1.44, 0), (-1.75, -0.012), (-1.95, -0.022), (-2.06, -0.03)) for x, y in ((0, 1.000 + d), (0.2, 0.996 + d), (0.42, 0.980 + d), (0.6, 0.955 + d * 0.5))],
]


class Sheet:
    """A thin plate laid on the measures: smooth between them, close to them."""

    def __init__(self, points, stiff):
        p = np.array(points, float)
        side = p[p[:, 0] > 0] * (-1, 1, 1)
        p = np.concatenate([p, side])
        self.at = p[:, [0, 2]]
        n = len(p)
        flat = np.c_[np.ones(n), self.at]
        a = np.block([[self.swell(self.at) + np.eye(n) * stiff, flat], [flat.T, np.zeros((3, 3))]])
        self.w = np.linalg.solve(a, np.r_[p[:, 1], 0, 0, 0])

    def swell(self, q):
        r2 = ((q[:, None] - self.at) ** 2).sum(-1)
        return 0.5 * r2 * np.log(np.maximum(r2, 1e-12))

    def __call__(self, x, z):
        q = np.stack([x, z], -1)
        return np.concatenate([self.swell(q[i:i + 20000]) @ self.w[:-3] for i in range(0, len(q), 20000)] or [np.zeros(0)]) + self.w[-3] + q @ self.w[-2:]


PLATE = Sheet(HEIGHTS, 0.02)
COWL = curve((-0.2, 0.93), (0, 0.935), (0.20, 0.905), (0.34, 0.845), (0.50, 0.745), (0.685, 0.636), (0.8, 0.56))  # z of the foot of the windscreen, by distance from the middle
BULGE = curve((0.3, 0.44), (0.79, 0.385), (1.04, 0.335), (1.25, 0.330), (1.39, 0.315), (1.55, 0.262), (1.71, 0.215), (1.90, 0.172), (2.1, 0.14))  # half width of the raised middle of the bonnet, by z
BANK = 0.020  # half width of the flanks of the raised middle
LID, MOUTH = 1.885, curve((1.85, 0.168), (1.90, 0.160), (1.97, 0.135), (2.05, 0.095))  # where the bonnet ends, and the hollow in front of it
CREASE = curve((0.4, 0.71), (0.64, 0.668), (0.90, 0.64), (1.06, 0.62), (1.18, 0.585), (1.30, 0.54), (1.43, 0.50), (1.58, 0.455), (1.76, 0.40), (1.9, 0.36))


def top(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float)
    shape = np.broadcast(x, z).shape
    x, z = (np.broadcast_to(a, shape).ravel() for a in (x, z))
    a = np.abs(x)
    y = PLATE(x, z)
    front = smooth(0.35, 0.5, z)
    # The raised middle, its flanks, and the step where it ends in front of the windscreen.
    rise = 0.030 * smooth(1.98, 1.80, z) + 0.006
    y = y + front * rise * np.clip((BULGE(z) + BANK - a) / (2 * BANK), 0, 1) * np.clip((z - COWL(a) - 0.050) / 0.016, 0, 1)
    # The hollow in front of the bonnet, deep under its edge, that comes back up to the nose between two fins.
    within_ = np.clip((MOUTH(z) - a) / 0.010, 0, 1) * np.clip((z - LID) / 0.006, 0, 1) * np.clip((2.045 - z) / (2.045 - LID), 0, 1)
    y = y - 0.044 * within_
    fin = np.maximum(1 - np.abs(a - MOUTH(z) - 0.006) / 0.018, 0)
    y = y + 0.012 * fin * np.clip((z - LID) / 0.006, 0, 1) * np.clip((2.05 - z) / 0.12, 0, 1)
    # The fold that runs from the headlamp to the foot of the windscreen.
    fold = a - CREASE(z)
    y = y - front * 0.012 * np.exp(-np.abs(fold) / 0.034) * smooth(1.80, 1.62, z) * smooth(0.55, 0.75, z)
    # The two long hollows of the boot and its raised middle.
    rear = smooth(-0.75, -0.95, z)
    y = y + rear * 0.008 * (1 - smooth(-0.012, 0.012, a - 0.60))
    return y.reshape(shape)


def deck(x, z):
    return xyz(x, top(x, z), z)


# ---------------------------------------------------------------- the shoulder, where the two meet
SHOULDER = curve((-0.6, 0.555), (0, 0.555), (at_x(0.46), 0.563), (at_x(0.65), 0.582), (at_z(1.87), 0.612), (at_z(1.75), 0.675), (at_z(1.60), 0.765), (at_z(1.42), 0.815), (at_z(1.2), 0.822), (at_z(0.95), 0.815), (at_z(0.7), 0.825), (at_z(0.5), 0.850), (at_z(0), 0.868), (at_z(-0.4), 0.882), (at_z(-0.8), 0.905), (at_z(-1.4), 0.922), (at_z(-1.9), 0.940), (TAIL, 0.946))
ROUND = curve((0, 0.030), (at_x(0.65), 0.034), (at_z(1.80), 0.045), (at_z(1.6), 0.070), (at_z(1.2), 0.075), (at_z(0.8), 0.050), (at_z(0.4), 0.026), (at_z(-0.6), 0.024), (at_z(-1.2), 0.030), (TAIL, 0.022))


def rim_of_top(p):
    """The edge of the top, a little inside the outline."""
    q = flank(p, SHOULDER(p))
    _, n = outline(p)
    r = ROUND(p)
    return np.stack([q[..., 0] - n[:, 0] * r, q[..., 2] - n[:, 1] * r], -1)


def shoulder(ps):
    """A soft strip between the flank and the top."""
    flat = rim_of_top(ps)
    a = deck(flat[:, 0], flat[:, 1])
    low = SHOULDER(ps) - 0.35 * ROUND(ps)
    b = flank(ps, low)
    _, n = outline(ps)
    e = 2e-3
    ta = unit(deck(flat[:, 0] + n[:, 0] * e, flat[:, 1] + n[:, 1] * e) - a)
    tb = unit(flank(ps, low + e) - b)
    size = np.linalg.norm(b - a, axis=1)[:, None] * 0.55
    c1, c2 = a + ta * size * 0.8, b + tb * size * 0.8
    t = np.linspace(0, 1, 9)[:, None, None]
    rows = (1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * c1 + 3 * t * t * (1 - t) * c2 + t ** 3 * b
    t = t + 0
    slope = 3 * (1 - t) ** 2 * (c1 - a) + 6 * t * (1 - t) * (c2 - c1) + 3 * t * t * (b - c2)
    along = np.gradient(rows, axis=1)
    normal = unit(np.cross(slope, along))
    normal *= np.sign((normal * xyz(n[:, 0], 0.6, n[:, 1])).sum(-1, keepdims=True))
    na = slopes(lambda u, v: deck(u, v), flat[:, 0], flat[:, 1], 1)
    normal[0] = na * np.sign(na[:, 1:2])
    nb = slopes(flank, ps, low, 1)
    normal[-1] = nb * np.sign((nb * xyz(n[:, 0], 0, n[:, 1])).sum(-1, keepdims=True))
    k, m = rows.shape[:2]
    i, j = np.meshgrid(np.arange(k - 1), np.arange(m - 1), indexing='ij')
    i = (i * m + j).ravel()
    f = np.concatenate([np.stack([i, i + 1, i + m + 1], -1), np.stack([i, i + m + 1, i + m], -1)])
    v, w = rows.reshape(-1, 3), normal.reshape(-1, 3)
    if (np.cross(v[f][:, 1] - v[f][:, 0], v[f][:, 2] - v[f][:, 0]) * w[f].sum(1)).sum() < 0:
        f = f[:, ::-1]
    return Soup(v[f], w[f], None, 'pink')


# ---------------------------------------------------------------- hollows
def pocket(lift, line, depth, wall, floor, out, narrow=0.012, inner=None, step=0.02, us=None, vs=None, bevel=0.005):
    """A hollow behind a hole of the skin: its walls go in, narrowing, to a floor."""
    line = spread(line, step) if inner is None else np.asarray(line)
    inner = inset(line, narrow) if inner is None else np.asarray(inner)
    sign = np.sign((slopes(lift, line[:, 0], line[:, 1], 1) * (np.asarray(out, float) if not callable(out) else out(lift(*line.T)))).sum())

    def ring(p, d):
        return lift(p[:, 0], p[:, 1]) - slopes(lift, p[:, 0], p[:, 1], sign) * d
    n0 = slopes(lift, line[:, 0], line[:, 1], sign)
    rows = [ring(line, 0), ring(inset(line, bevel * 0.4), bevel), ring(inner, depth)]
    middle = rows[-1].mean(0)
    seen = middle + n0.mean(0) * (depth + 0.3)
    soups = [grid(rows, wall, True, 42, lambda q: seen - q)]
    lo, hi = inner.min(0), inner.max(0)
    us = np.arange(lo[0], hi[0], 0.04) if us is None else us
    vs = np.arange(lo[1], hi[1], 0.04) if vs is None else vs
    if floor:
        soups.append(panel(inner, [], lift, us, vs, floor, out, flange=0, step=step, shift=-depth))
    return join([Soup(s.pos, s.nor, None, s.kind) for s in soups])


def ribbon(lift, inner, outer, kind, out, offset=0.0055):
    """A sticker between two lines drawn on the skin."""
    a, b = np.asarray(inner, float), np.asarray(outer, float)
    t = np.linspace(0, 1, 5)[:, None, None]
    q = a * (1 - t) + b * t
    u, v = q[..., 0].ravel(), q[..., 1].ravel()
    n = slopes(lift, u, v, 1)
    n *= np.sign((n * (np.asarray(out, float) if not callable(out) else out(lift(u, v)))).sum())
    p = lift(u, v) + n * offset
    k, m = q.shape[:2]
    i, j = np.meshgrid(np.arange(k - 1), np.arange(m - 1), indexing='ij')
    i = (i * m + j).ravel()
    f = np.concatenate([np.stack([i, i + 1, i + m + 1], -1), np.stack([i, i + m + 1, i + m], -1)])
    if (np.cross(p[f][:, 1] - p[f][:, 0], p[f][:, 2] - p[f][:, 0]) * n[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    return Soup(p[f], n[f], None, kind)


def line_on(lift, path, width, out, kind='seam', offset=0.0030, step=0.02):
    p = spread(path, step, closed=False)
    t = unit(np.gradient(p, axis=0))
    n = np.stack([-t[:, 1], t[:, 0]], -1) * width / 2
    return ribbon(lift, p - n, p + n, kind, out, offset)


# Outlines drawn on the flank: (z, y) first, then along the outline.
def on_flank(points):
    p = np.asarray(points, float)
    return np.stack([at_z(p[:, 0]), p[:, 1]], -1)


# Corner by corner, the edge of a vent and its floor: steep on one side, a ramp back to the skin on the other.
VENT_FRONT = [(0.798, 0.702), (0.738, 0.702), (0.549, 0.395), (0.622, 0.366)], [(0.786, 0.690), (0.768, 0.690), (0.598, 0.386), (0.617, 0.376)]
VENT_REAR = [(-0.812, 0.620), (-0.958, 0.600), (-0.928, 0.450), (-0.885, 0.385), (-0.680, 0.336)], [(-0.838, 0.600), (-0.925, 0.588), (-0.900, 0.455), (-0.868, 0.405), (-0.760, 0.372)]
FLAP = rounded([(-0.885, 0.862), (-0.885, 0.768), (-0.915, 0.742), (-1.030, 0.742), (-1.065, 0.775), (-1.075, 0.862)], 0.02)
GRILLE = rounded([(-0.525, 0.462), (-0.4, 0.478), (-0.2, 0.486), (0, 0.488), (0.2, 0.486), (0.4, 0.478), (0.525, 0.462), (0.505, 0.372), (0.4, 0.362), (0.2, 0.352), (0, 0.350), (-0.2, 0.352), (-0.4, 0.362), (-0.505, 0.372)], [0.02, 0, 0, 0, 0, 0, 0.02, 0.02, 0, 0, 0, 0, 0, 0.02])
INTAKE = rounded([(0.598, 0.472), (0.752, 0.458), (0.760, 0.392), (0.602, 0.380)], 0.016)
LAMP = np.concatenate([
    bezier([(0.448, 1.992), (0.53, 1.965), (0.62, 1.930), (0.695, 1.888), (0.745, 1.838), (0.775, 1.780), (0.791, 1.715), (0.797, 1.650), (0.794, 1.600)], 3),
    bezier([(0.780, 1.592), (0.69, 1.640), (0.62, 1.690), (0.57, 1.740), (0.53, 1.797), (0.495, 1.862), (0.466, 1.930), (0.446, 1.982)], 3)])
OPENING_REAR = -0.845


def ring(corners, radius=0.012, steps=4, count=10):
    """An outline with as many points as any other with the same corners."""
    p = rounded(corners, radius, steps)
    n = len(corners)
    p = p.reshape(n, steps + 1, 2)
    out = []
    for i in range(n):
        out += [*p[i], *(p[i][-1] + (p[(i + 1) % n][0] - p[i][-1]) * np.linspace(0, 1, count + 2)[1:-1, None])]
    return np.array(out)


def build_skin():
    # The top, both sides at once.
    ps = np.concatenate([np.arange(0, at_z(1.7), 0.018), np.arange(at_z(1.7), TAIL, 0.03), [TAIL]])
    left = rim_of_top(ps)
    left[0, 0] = 0
    edge = np.concatenate([left, (left * (-1, 1))[:0:-1]])
    # The hole of the cabin starts under the frame of the windscreen.
    xs = np.linspace(-0.665, 0.665, 41)
    foot = np.stack([xs, COWL(np.abs(xs)) + 0.004], -1)
    hole = np.concatenate([foot, rounded([(0.672, 0.42), (0.668, 0.0), (0.672, -0.4), (0.672, OPENING_REAR), (0.40, OPENING_REAR - 0.03), (0, OPENING_REAR - 0.04), (-0.40, OPENING_REAR - 0.03), (-0.672, OPENING_REAR), (-0.672, -0.4), (-0.668, 0.0), (-0.672, 0.42)], [0, 0, 0, 0.09, 0, 0, 0, 0.09, 0, 0, 0], 6)])
    mirrored = LAMP * (-1, 1)
    lattice = np.unique(np.r_[np.arange(-0.86, 0.861, 0.028), BULGE(1.2) * np.array([-1, 1])])
    zs = np.arange(0.62, 1.88, 0.02)
    folds = [np.stack([BULGE(zs) + d, zs], -1) for d in (-BANK - 0.010, -BANK, -BANK + 0.010, BANK - 0.010, BANK, BANK + 0.010)] + [np.stack([CREASE(zs[:-9]) + d, zs[:-9]], -1) for d in (-0.012, 0.0, 0.012)]
    zf = np.linspace(LID, 2.05, 11)
    folds += [np.stack([MOUTH(zf) + d, zf], -1) for d in (-0.010, 0.006, 0.024)]
    folds = [side for f in folds for side in (f, f * (-1, 1))]
    for d in (0.041, 0.050, 0.058, 0.066, 0.075):  # the edge of the raised middle, in front of the windscreen
        x = np.linspace(-0.47, 0.47, 61)
        folds.append(np.stack([x, COWL(np.abs(x)) + d], -1))
    folds += [np.array([(-0.19, z), (0.19, z)]) for z in (LID, LID + 0.006)]
    add('body', panel(edge, [hole, LAMP, mirrored], deck, lattice, np.arange(-2.05, 2.16, 0.030), 'pink', Y, flange=0.016, step=0.024, lines=folds))
    add('body', shoulder(ps).both())
    # The flanks: the nose first, on both sides, then the wings and the doors.
    arch_f, arch_r = on_flank(eased(ARCH_FRONT)), on_flank(eased(ARCH_REAR))
    drop = lambda p: SHOULDER(p) - 0.35 * ROUND(p)
    # The whole left side in one piece, its bottom line broken by the arches.
    bottom_nose = [(p, y) for p, y in zip(np.linspace(0, arch_f[2, 0], 40), np.r_[np.full(28, 0.112), np.linspace(0.112, 0.165, 12)])]
    bottom = np.array([*bottom_nose, *arch_f[arch_f[:, 1] > 0.17], (at_z(0.915), 0.185), (at_z(0.90), 0.163), *[(at_z(z), 0.163 - 0.036 * smooth(0.9, -0.95, z)) for z in np.linspace(0.86, -0.95, 50)], (at_z(-0.968), 0.140),
                       *arch_r[arch_r[:, 1] > 0.155][:-1], (at_z(-1.772), 0.225), *[(at_z(z), np.interp(z, [-2.0, -1.90, -1.78], [0.352, 0.285, 0.225])) for z in np.linspace(-1.79, -2.0, 9)], (TAIL, 0.356)])
    ups = np.r_[np.linspace(TAIL, 0, 170)]
    side_line = np.concatenate([bottom, np.stack([ups, drop(ups)], -1)])
    keep = np.r_[True, np.linalg.norm(np.diff(side_line, axis=0), axis=1) > 2e-3]
    side_line = side_line[keep]
    grille = np.stack([at_x(GRILLE[:, 0]), GRILLE[:, 1]], -1)
    # The grille is cut by the middle line: its half is a notch of the side.
    half = grille[grille[:, 0] > 0.001]
    notch = np.concatenate([[(0.0, 0.488)], half, [(0.0, 0.350)]])
    side_line = np.concatenate([side_line, notch])
    intake = np.stack([at_x(INTAKE[:, 0]), INTAKE[:, 1]], -1)
    vents = [[on_flank(ring(p)) for p in vent] for vent in (VENT_FRONT, VENT_REAR)]
    holes = [intake, *[edge for edge, _ in vents], on_flank(FLAP)]
    us = np.r_[np.arange(0.02, TAIL, 0.028)]
    vs = np.r_[np.arange(0.12, 0.26, 0.012), np.arange(0.26, 0.68, 0.030), np.arange(0.68, 0.96, 0.014)]
    add('body', panel(side_line, holes, flank, us, vs, 'pink', flank_out, flange=0.016, step=0.024).both())

    for (edge, floor), depth in zip(vents, (0.036, 0.034)):
        add('body', pocket(flank, edge, depth, 'pink', 'pink', X, inner=floor).both())
    add('body', pocket(flank, on_flank(FLAP), 0.012, 'pink', 'pink', X, 0.008).both())
    add('black', pocket(flank, intake, 0.030, 'pink', None, flank_out, 0.004).both())
    add('black', panel(inset(intake, 0.004), [], flank, us, vs, 'mesh', flank_out, flange=0, shift=-0.030, step=0.03).both())
    add('body', pocket(flank, grille, 0.030, 'pink', None, Z, 0.004))
    add('black', panel(inset(grille, 0.004), [], flank, np.arange(-0.6, 0.6, 0.03), np.arange(0.3, 0.5, 0.02), 'mesh', Z, flange=0, shift=-0.030, step=0.03))
    for x in (-0.285, 0, 0.285):  # its bars
        c = flank(np.array([at_x(x)]), np.array([0.42]))[0]
        add('black', box(c - (0, 0, 0.018), (0.020, 0.150, 0.022), 'mesh', 0.004))
    # Lines of the doors, of the bonnet and of the boot.
    door_front = on_flank([(0.492, 0.838), (0.540, 0.72), (0.556, 0.60), (0.552, 0.40), (0.540, 0.24), (0.530, 0.152)])
    door_rear = on_flank([(-0.800, 0.888), (-0.825, 0.78), (-0.815, 0.64)])
    door_low = on_flank([(-0.665, 0.33), (-0.55, 0.262)])
    sill = on_flank([(0.545, 0.292), (0.1, 0.293), (-0.4, 0.284), (-0.83, 0.262)])
    tail = on_flank([(-1.905, 0.925), (-1.915, 0.80), (-1.905, 0.62), (-1.870, 0.47), (-1.795, 0.365)])
    for path in (door_front, door_rear, door_low, sill, tail):
        add('black', line_on(flank, eased(path), 0.006, X).both())
    for path in ([(0.60, -0.87), (0.60, -1.87)], ):
        add('black', line_on(deck, path, 0.005, Y).both())
    for z in (-1.44,):
        add('black', line_on(deck, [(-0.69, z + 0.02), (-0.4, z), (0.4, z), (0.69, z + 0.02)], 0.005, Y))
    add('black', line_on(deck, [(0.165, 1.893), (0.28, 1.862), (0.40, 1.800), (0.455, 1.775)], 0.005, Y).both())


def build_stickers():
    # The two bands of the bonnet and of the boot.
    zs = np.linspace(0, 1, 60)[:, None]
    inner = np.array([(0.458, 0.765), (0.445, 0.92), (0.43, 1.07), (0.41, 1.26), (0.39, 1.41), (0.372, 1.54), (0.358, 1.67), (0.34, 1.83), (0.315, 1.95), (0.297, 2.035)])
    outer = np.array([(0.598, 0.690), (0.572, 0.90), (0.545, 1.07), (0.52, 1.21), (0.488, 1.37), (0.452, 1.54), (0.425, 1.67), (0.392, 1.80), (0.355, 1.93), (0.330, 2.035)])
    add('silver', ribbon(deck, eased(inner, 8), eased(outer, 8), 'silver', Y).both())
    add('silver', ribbon(deck, spread([(0.325, -0.86), (0.297, -1.905)], 0.03, False), spread([(0.545, -0.86), (0.368, -1.90)], 0.03, False)[:len(spread([(0.325, -0.86), (0.297, -1.905)], 0.03, False))], 'silver', Y).both())
    z = np.linspace(0.866, -0.975, 80)
    high = np.interp(z, [-0.975, -0.6, -0.1, 0.4, 0.866], [0.250, 0.270, 0.280, 0.276, 0.258])
    low = np.interp(z, [-0.975, -0.6, -0.1, 0.4, 0.866], [0.192, 0.216, 0.240, 0.250, 0.247])
    add('silver', ribbon(flank, on_flank(np.stack([z, low], -1)), on_flank(np.stack([z, high], -1)), 'silver', X).both())
    a = np.stack([np.linspace(0.618, -0.795, 60), np.linspace(0.474, 0.612, 60)], -1)
    b = np.stack([np.linspace(0.578, -0.728, 60), np.interp(np.linspace(0, 1, 60), [0, 0.3, 0.6, 1], [0.402, 0.411, 0.411, 0.405])], -1)
    add('silver', ribbon(flank, on_flank(b), on_flank(a), 'white', X, 0.0045).both())
    # Pictures: the place of each on the sheet, from the bottom left.
    def spot(x, y, w, h):
        return (x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024)
    word, k = spot(10, 10, 1670, 845), 0.45e-3
    for side in (1, -1):
        lift = (lambda u, v: flank(u, v)) if side > 0 else (lambda u, v: flank(u, v) * (-1, 1, 1))
        add('decals', decal(lift, (at_z(-0.101), 0.505), (1670 * k, 845 * k), word, (side, 0, 0), 0.0068, 20, mirror=side < 0))
        add('decals', decal(lift, (at_z(-1.812), 0.842), (0.185, 0.185), spot(1700, 500, 340, 340), (side, 0.2, 0), 0.0055, 10, mirror=side < 0))
    add('decals', decal(lambda u, v: deck(u, 1.24 - v), (0, -0.022), (0.408, 0.372), spot(1696, 6, 348, 348), Y, 0.0055, 14))


def build_lamps():
    add('lamp', pocket(deck, LAMP, 0.050, 'pink', 'housing', Y + 0.4 * Z, 0.010, step=0.02))
    add('lamp', pocket(deck, LAMP, 0.050, 'pink', 'housing', Y + 0.4 * Z, 0.010, step=0.02).mirrored())
    glass = panel(inset(LAMP, 0.003), [], deck, np.arange(0.4, 0.85, 0.03), np.arange(1.55, 2.05, 0.03), 'cover', Y, flange=0, shift=-0.003, step=0.02)
    add('cover', glass.both())
    border = ribbon(deck, np.concatenate([inset(LAMP, 0.012), inset(LAMP, 0.012)[:1]]), np.concatenate([inset(LAMP, 0.002), inset(LAMP, 0.002)[:1]]), 'housing', Y, -0.001)
    add('lamp', border.both())
    eye = deck(np.array([0.655]), np.array([1.782]))[0]
    axis = unit([0.16, 0.42, 0.90])
    bowl = [(0.082, 0.012), (0.078, 0.004), (0.060, -0.022), (0.042, -0.034)]
    around = eye - axis * 0.040
    add('optics', lathe(bowl, around, axis, 'optics', 36, 60, out=lambda q: around + axis * 0.2 - q).both())
    add('optics', lathe([(0.042, -0.036), (0.050, 0.030), (0.053, 0.034), (0.050, 0.038), (0.045, 0.034), (0.036, 0.0)], around, axis, 'optics', 36, 40).both())
    add('bulbs', lathe([(0.040, 0.002), (0.034, 0.010), (0.020, 0.018), (0, 0.020)], around, axis, 'bulbs', 24, 60, out=axis).both())


# ---------------------------------------------------------------- the tail
def back(x, y):
    a = np.abs(x)
    return xyz(x, y, -2.062 + 0.034 * (a / 0.8) ** 2 + 0.030 * smooth(0.55, 0.30, y) * 0 - 0.012 * smooth(0.95, 0.70, y))


def build_tail():
    # The edge of the flanks and of the boot, pushed back to a flat wall with a crisp border.
    ys = np.r_[np.linspace(0.356, 0.60, 12), np.linspace(0.62, 0.925, 22)]
    side = flank(np.full(len(ys), TAIL), ys)
    crown_x = np.linspace(0.690, 0, 26)
    crown = np.stack([crown_x, np.interp(crown_x, [0, 0.2, 0.42, 0.6, 0.69], [1.030, 1.025, 1.008, 0.985, 0.968])], -1)
    left = np.concatenate([side[:, :2], bezier([side[-1, :2], (0.722, 0.950), (0.690, 0.968)], 4)[1:-1], crown])
    line = np.concatenate([left, (left * (-1, 1))[-2::-1]])
    left3 = back(line[:, 0], line[:, 1])
    lamp = np.array([(0.505, 0.822)]) + pill(0.335, 0.190, 2.6, 44) @ np.array([[1, -0.03], [0.03, 1]])
    recess = rounded([(-0.320, 0.735), (0.320, 0.735), (0.345, 0.480), (-0.345, 0.480)], 0.02)
    add('body', panel(inset(line, 0.012), [lamp, lamp * (-1, 1), recess], back, np.arange(-0.85, 0.86, 0.035), np.arange(0.33, 1.05, 0.035), 'pink', -Z, flange=0, step=0.03))
    # Its border: from the wall, around, to the flank.
    path = spread(line, 0.02)
    e = unit(np.roll(path, -1, 0) - np.roll(path, 1, 0))
    inner = inset(path, 0.012)
    a = back(inner[:, 0], inner[:, 1])
    b = back(path[:, 0], path[:, 1]) + (0, 0, 0.012)
    away = unit(np.c_[path - inner, np.zeros(len(path))])
    add('body', skin(a, b, unit(-Z + 0 * a), unit(away - 0.25 * Z), path, path, 'pink'))
    # The flap above the boot, up to the crown of the wall.
    rows = []
    xs = np.linspace(-0.735, 0.735, 61)
    start = -1.915 - 0.055 * (1 - (xs / 0.72) ** 2)
    crest = np.interp(np.abs(xs), [0, 0.2, 0.42, 0.6, 0.69, 0.735], [1.030, 1.025, 1.008, 0.985, 0.968, 0.948])
    end = back(xs, crest)[:, 2] + 0.012
    for t, h in ((0.0, 0.0), (0.02, -0.25), (0.05, -0.20), (0.09, 0.52), (0.16, 0.62), (0.55, 0.80), (0.60, 0.95), (0.95, 1.0), (1.0, 0.97)):
        z = start + (end - start) * t
        base = top(xs * 0.97, start) + 0.001
        rows.append(xyz(xs, base + (crest + 0.001 - base) * h, z))
    add('body', grid(rows, 'pink', False, 50, Y))
    # Between the end of the flanks and the wall.
    full = np.concatenate([side[:, :2], [(0.735, 0.948)]])
    f = np.c_[full, np.r_[side[:, 2], -2.03]]
    w = back(full[:, 0], full[:, 1]) + (0, 0, 0.012)
    add('body', grid([f, w], 'pink', False, 60, X).both())
    # Lamps, plate, dark sill and pipes.
    add('tail', pocket(back, lamp, 0.012, 'pink', None, -Z, 0.006).both())
    add('red', dome(inset(lamp, 0.007), 0.012, 0.012, 'red').both())
    split = inset(lamp, 0.030)
    add('stop', dome(split, 0.0245, 0.006, 'stop').both())
    add('body', pocket(back, recess, 0.022, 'pink', 'pink', -Z, 0.018))
    plate = lambda u, v: xyz(u, v, back(u, v)[..., 2] + 0.016)
    add('decals', decal(plate, (0, 0.622), (0.375, 0.143), (1700 / 2048, 1 - 490 / 1024, 2040 / 2048, 1 - 360 / 1024), -Z, 0.0, 6, mirror=True))
    add('black', box((0, 0.622, -2.036), (0.381, 0.149, 0.010), 'pink', 0.002))
    for x in (0.13, 0.30):
        pipe = [(0.040, 0.16), (0.040, 0.0), (0.044, -0.004), (0.044, -0.016), (0.034, -0.016), (0.032, 0.05), (0, 0.05)]
        add('black', lathe([(r, -h) for r, h in pipe], (x, 0.318, -2.055), -Z, 'pipe', 24, 40).both())
    add('clear', lathe([(0.018, 0), (0.014, 0.004), (0, 0.005)], (0.40, 0.405, float(back(0.40, 0.405)[2])), -Z, 'clear', 20, 50, out=-Z).both())
    line = [(-0.775, 0.362), (0.775, 0.362), (0.755, 0.335), (0.45, 0.325), (0.38, 0.285), (-0.38, 0.285), (-0.45, 0.325), (-0.755, 0.335)]
    add('black', prism(line, lambda p, q, h: (p, q, h), -2.046, -1.80, 'dark', 0.006))


def dome(line, back_by, rise, kind):
    """A lens: its border sits `back_by` in the wall, its middle swells by `rise`."""
    rows = []
    c = line.mean(0)
    for k, h in ((1, 0), (0.97, 0.35), (0.88, 0.65), (0.7, 0.88), (0.4, 0.98), (0.02, 1)):
        p = c + (line - c) * k
        q = back(p[:, 0], p[:, 1])
        q[:, 2] += back_by - (rise + back_by - 0.004) * h
        rows.append(q)
    return grid(rows, kind, True, 60, -Z)


# ---------------------------------------------------------------- windscreen
RAIL = curve((0, 0), (0.3, 0.022), (0.5, 0.055))


def glass(s, t):
    """`s` across, -1 to 1, `t` from the foot to the rail."""
    s, t = np.asarray(s, float), np.asarray(t, float)
    a = np.abs(s)
    x0 = 0.690 * s
    foot = xyz(x0, top(x0, COWL(np.abs(x0)) + 0.0) - 0.004, COWL(np.abs(x0)))
    x1 = 0.560 * s
    head = xyz(x1, 1.232 - 0.062 * a ** 2.4, 0.100 - 0.060 * a ** 2)
    q = foot + (head - foot) * t[..., None]
    swell = (4 * t * (1 - t))[..., None]
    return q + swell * np.array([0.0, 0.016, 0.016]) + swell * xyz(0.018 * s, 0 * s, 0 * s)


def build_screen():
    s, t = np.meshgrid(np.linspace(-0.985, 0.985, 41), np.linspace(0.0, 0.99, 13))
    p = glass(s, t)
    add('panes', grid(p, 'panes', False, 80, Y + Z))
    # The frame, one piece: a pillar, the rail, the other pillar.
    ts = np.linspace(-0.01, 1, 22)
    front = [glass(np.full(1, 1.0), np.array([k]))[0] for k in ts]
    tail_curve = [np.interp(ts, [0, 0.35, 0.7, 0.93, 1.0], v) for v in ((0.700, 0.668, 0.618, 0.578, 0.560), (0.845, 0.985, 1.112, 1.172, 1.182), (0.405, 0.235, 0.060, -0.030, -0.040))]
    behind = list(np.stack(tail_curve, -1))
    ss = np.linspace(0.97, 0, 18)
    front += [glass(np.full(1, k), np.array([1.0]))[0] for k in ss]
    behind += [np.array([0.560 * k, 1.248 - 0.062 * k ** 2.4, 0.022 - 0.060 * k ** 2]) for k in ss]
    front, behind = np.array(front), np.array(behind)
    # The corner is round.
    for _ in range(3):
        behind[1:-1] = (behind[:-2] + 2 * behind[1:-1] + behind[2:]) / 4
    center = np.array([0, 0.98, 0.1])
    across_ = unit(behind - front)
    along = unit(np.gradient((front + behind) / 2, axis=0))
    normal = unit(np.cross(across_, along))
    normal *= np.sign((normal * ((front + behind) / 2 - center)).sum(1, keepdims=True))
    thick = 0.022
    loop = [front - across_ * 0.012 + normal * 0.002, front - across_ * 0.006 + normal * 0.007, front + across_ * 0.010 + normal * 0.009, behind - across_ * 0.012 + normal * 0.008, behind + normal * 0.002, behind - normal * 0.008, behind - across_ * 0.010 - normal * thick, front + across_ * 0.012 - normal * thick, front - across_ * 0.004 - normal * 0.010]
    p = np.stack(loop, 1)
    p[-1, :, 0] = 0
    add('frame', grid(p, 'frame', True, 45).both())
    # Rubber along the foot of the glass.
    xs = np.linspace(-0.68, 0.68, 49)
    path = xyz(xs, top(xs, COWL(np.abs(xs))) + 0.001, COWL(np.abs(xs)) + 0.004)
    add('black', tube(path, 0.007, 'dark', steps=8))
    # Mirrors.
    arm = bezier([(0.735, 0.795, 0.300), (0.790, 0.835, 0.285), (0.850, 0.885, 0.262), (0.900, 0.905, 0.250)], 6)
    add('black', tube(arm, pill(0.050, 0.030, 2.6, 14), 'shell', scale=np.linspace(1.25, 0.95, len(arm))).both())
    c = np.array([0.930, 0.905, 0.222])
    rows = [c + np.c_[pill(0.165, 0.098, 2.8, 32) * k, np.full(32, d)] for d, k in ((-0.034, 0.93), (-0.030, 1.0), (0.0, 0.99), (0.030, 0.86), (0.050, 0.62), (0.060, 0.30), (0.062, 0.02))]
    add('black', grid(rows, 'shell', True, 50, lambda q: q - c).both())
    add('black', grid([rows[0], c + np.c_[pill(0.165, 0.098, 2.8, 32) * 0.88, np.full(32, -0.028)]], 'shell', True, 40, -Z).both())
    add('mirror', raw(np.vstack([c + np.c_[pill(0.165, 0.098, 2.8, 32) * 0.885, np.full(32, -0.0285)], c - (0, 0, 0.0285)]), [(i, (i + 1) % 32, 32) for i in range(32)], 'mirror', out=-Z).both())


# ---------------------------------------------------------------- cabin
def build_cabin():
    # A tub under the opening of the body.
    line = rounded([(0.664, 0.50), (0.660, 0.0), (0.664, -0.4), (0.664, OPENING_REAR + 0.01), (-0.664, OPENING_REAR + 0.01), (-0.664, -0.4), (-0.660, 0), (-0.664, 0.50)], [0, 0, 0, 0.09, 0.09, 0, 0, 0], 6)
    ys = [None, 0.80, 0.66, 0.40, 0.235, 0.215]
    rows = []
    for k, y in enumerate(ys):
        p = line * (1 - 0.004 * k, 1) if y != 0.215 else line * 0.94
        rows.append(xyz(p[:, 0], top(p[:, 0], p[:, 1]) - 0.012 if y is None else y, p[:, 1]))
    add('cabin', grid(rows, 'lining', True, 35, lambda q: np.array([0, 0.6, -0.2]) - q))
    add('cabin', grid(xyz(*np.broadcast_arrays(np.linspace(-0.64, 0.64, 9)[None], 0.217, np.linspace(-0.84, 0.95, 9)[:, None])), 'carpet', False, 40, Y))
    # Soft edge around the opening.
    for side in (1, -1):
        xs = xyz(0.668 * side, 0, np.linspace(0.42, OPENING_REAR + 0.07, 30))
        xs[:, 1] = top(xs[:, 0], xs[:, 2]) - 0.001
        add('cabin', tube(xs, 0.010, 'lining', steps=8))
        # Armrest and door pocket.
        add('cabin', box((0.628 * side, 0.665, -0.18), (0.070, 0.045, 0.52), 'dash', 0.014))
        add('cabin', box((0.640 * side, 0.42, 0.0), (0.040, 0.14, 0.60), 'dash', 0.012))
        add('cabin', box((0.612 * side, 0.700, 0.02), (0.018, 0.012, 0.10), 'metal', 0.005))
    # Dashboard: a soft roll under the glass, two hoods, the middle column.
    prof = np.array([(0.93, 0.80), (0.78, 0.872), (0.62, 0.868), (0.44, 0.852), (0.375, 0.832), (0.355, 0.800), (0.375, 0.740), (0.420, 0.690), (0.430, 0.600), (0.52, 0.50), (0.62, 0.40)])
    xs = np.linspace(-0.655, 0.655, 45)
    lim = COWL(np.abs(xs)) - 0.035
    p = np.array([[(x, y - 0.018 * (abs(x) / 0.65) ** 2, min(z, l)) for x, l in zip(xs, lim)] for z, y in bezier(prof, 4)])
    add('cabin', grid(p, 'dash', False, 50, lambda q: q - np.array([0, 0.55, 0.9])))
    foot = COWL(np.abs(xs)) + 0.006
    add('cabin', grid([xyz(xs, top(xs, foot) - 0.010, foot), xyz(xs, top(xs, foot) - 0.030, foot - 0.04), p[5] - (0, 0.004, 0)], 'dash', False, 60, Y))
    arc = np.linspace(0, np.pi, 17)
    shell = [xyz(WHEEL_AT[0] + r * np.cos(arc) * 1.0, 0.838 + r * 0.42 * np.sin(arc) * k, z) for z, r, k in ((0.50, 0.150, 0.55), (0.42, 0.158, 0.95), (0.335, 0.160, 1.0), (0.330, 0.152, 0.92), (0.40, 0.145, 0.88))]
    add('cabin', grid(shell, 'dash', False, 50, lambda q: q - np.array([WHEEL_AT[0], 0.80, 0.42])))
    for dx, r in ((-0.062, 0.050), (0.062, 0.050)):
        c = np.array([WHEEL_AT[0] + dx, 0.848, 0.372])
        axis = unit([0, 0.35, -1])
        add('cabin', lathe([(r + 0.006, -0.02), (r + 0.006, 0.004), (r, 0.004), (r, 0.0), (0, 0.0)], c, axis, 'metal', 28, 30, out=lambda q, c=c, axis=axis: (q - c) + axis * 0.05))
        add('cabin', lathe([(r - 0.002, 0.0015), (0, 0.0015)], c, axis, 'dial', 28, 30, out=axis))
        add('cabin', box(c + axis * 0.004 + (0.010, 0.008, 0), (0.036, 0.004, 0.003), 'needle', turned=turn(Z, 0.7)))
    add('cabin', box((0, 0.735, 0.392), (0.24, 0.11, 0.03), 'screen', 0.010, turned=turn(X, -0.25)))
    for x in (-0.52, -0.20, 0.17, 0.555):
        add('cabin', lathe([(0.034, 0.0), (0.034, 0.012), (0.028, 0.014), (0.024, 0.004), (0, 0.004)], (x, 0.785, 0.366), -Z, 'metal', 20, 30))
    add('cabin', prism(rounded([(-0.80, 0.215), (-0.80, 0.50), (-0.30, 0.47), (0.10, 0.45), (0.30, 0.56), (0.42, 0.70), (0.55, 0.60), (0.55, 0.215)], [0, 0.04, 0.05, 0.05, 0.05, 0.03, 0, 0]), lambda z, y, h: (h, y, z), -0.085, 0.085, 'dash', 0.012))
    add('cabin', tube([(0, 0.46, 0.02), (0, 0.53, 0.0), (0, 0.575, -0.012)], 0.010, 'metal'))
    add('cabin', lathe([(0.0, 0.03), (0.020, 0.022), (0.026, 0.0), (0.018, -0.024), (0, -0.028)], (0, 0.595, -0.015), Y, 'metal', 20, 60))
    add('cabin', prism(rounded([(-0.30, -0.055), (-0.05, -0.055), (-0.05, 0.055), (-0.30, 0.055)], 0.012), lambda z, x, h: (x, h, z), 0.470, 0.492, 'metal', 0.004))
    # Pedals.
    for x, w in ((0.27, 0.050), (0.39, 0.075), (0.49, 0.045)):
        add('cabin', box((x, 0.335, 0.70), (w, 0.095, 0.014), 'metal', 0.005, turned=turn(X, -0.6)))
        add('cabin', tube([(x, 0.36, 0.71), (x, 0.50, 0.78)], 0.007, 'dash', steps=6))
    for x in (0.36, -0.36):
        add('cabin', seat().moved((x, 0, 0)))
    # What is under the bonnet of the cabin, seen between the seats.
    add('cabin', box((0, 0.70, OPENING_REAR + 0.035), (1.15, 0.42, 0.05), 'lining', 0.02))


def seat():
    """A bucket seat, grey as on the toy, its sides raised."""
    soups = []

    def pad(path, half, thick, kind, wing, wide=0.5, n=15):
        rows = []
        p = bezier(path, 6)
        t = unit(np.gradient(p, axis=0))
        up = np.stack([-t[:, 1], t[:, 0]], -1)
        h = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(half)), half)
        end = np.minimum(1, np.minimum(np.linspace(0, 1, len(p)), np.linspace(1, 0, len(p))) * 9 + 0.35)
        s = np.linspace(-1, 1, n)
        for q, u, w, e in zip(p, up, h, end):
            over = [(w * k, *(q + u * (thick * e * (1 - 0.35 * abs(k) ** 6) + wing * smooth(wide, 0.95, abs(k)) * (1 - 0.6 * smooth(0.93, 1, abs(k)))))) for k in s]
            under = [(w * k * 1.0, *(q - u * thick * e * 0.6)) for k in s[::-1]]
            rows.append([(x, y, z) for x, z, y in over + under])
        return grid(np.array(rows), kind, True, 55, None, True)
    soups.append(pad([(0.12, 0.415), (0.05, 0.435), (-0.10, 0.420), (-0.28, 0.395), (-0.38, 0.390)], [0.225, 0.235, 0.235, 0.225], 0.055, 'seat', 0.050))
    soups.append(pad([(-0.36, 0.400), (-0.42, 0.52), (-0.475, 0.68), (-0.53, 0.82), (-0.575, 0.905)], [0.215, 0.235, 0.235, 0.205, 0.165], 0.050, 'seat', 0.052))
    soups.append(box((0, 0.985, -0.612), (0.245, 0.135, 0.095), 'seat', 0.042, turned=turn(X, -0.36), steps=5, angle=70))
    soups += [tube([(k, 0.88, -0.575), (k, 0.95, -0.600)], 0.008, 'metal', steps=8) for k in (-0.05, 0.05)]
    soups.append(box((0, 0.300, -0.14), (0.36, 0.15, 0.44), 'dash', 0.03))
    # Shell behind the back, and the darker middle.
    soups.append(prism(rounded([(-0.20, 0.34), (0.20, 0.34), (0.225, 0.62), (0.19, 0.86), (0.13, 0.93), (-0.13, 0.93), (-0.19, 0.86), (-0.225, 0.62)], 0.05), lambda x, y, h: (x, y, -0.375 - (y - 0.40) * 0.40 - h), 0.045, 0.075, 'dash', 0.010))
    return join(soups)


def build_helm():
    """The steering wheel, around its own middle."""
    a, axis = X, WHEEL_AXIS
    b = np.cross(axis, a)
    b = b * np.sign(b[1])
    t = np.linspace(0, 2 * np.pi, 49)
    ring = [[(0.152 + 0.0145 * np.cos(p)) * (np.cos(k) * a + np.sin(k) * b) + 0.0145 * np.sin(p) * axis for p in np.linspace(0, 2 * np.pi, 11)[:-1]] for k in t]
    soups = [grid(ring, 'grip', True, 60)]
    for d in ((1, 0.10), (-1, 0.10), (0, -1)):
        e = unit(d[0] * a + d[1] * b)
        soups.append(tube([e * 0.03 - axis * 0.016, e * 0.10 - axis * 0.010, e * 0.150], pill(0.036, 0.013, 4, 10), 'grip', up=axis))
    soups.append(grid([pill(0.115, 0.098, 2.6)[:, :1] * k * a + pill(0.115, 0.098, 2.6)[:, 1:] * k * b - axis * h for h, k in ((0.034, 0.85), (0.02, 1), (0.0, 1), (-0.010, 0.9), (-0.014, 0.65))], 'grip', True, 50, None, True))
    soups.append(tube([-axis * 0.03, -axis * 0.16], 0.028, 'dash', up=Y))
    return join(soups)


# ---------------------------------------------------------------- under the car
def build_under():
    # Wells of the wheels, floor, and what closes the body from below.
    for z, line, r in ((AXLE, ARCH_FRONT, 0.435), (-AXLE, ARCH_REAR, 0.425)):
        a = np.linspace(-0.28, np.pi + 0.28, 25)
        arc = np.stack([z + r * np.cos(a), 0.36 + (r - 0.012) * np.sin(a)], -1)
        rows = [xyz(np.full(len(a), x), arc[:, 1], arc[:, 0]) for x in (0.815, 0.70, 0.46)]
        add('under', grid(rows, 'under', False, 60, lambda q, z=z: np.array([0.6, 0.36, z]) - q).both())
        wall = np.vstack([rows[-1], [(0.46, 0.17, z)]])
        add('under', raw(wall, [(i, i + 1, len(a)) for i in range(len(a) - 1)], 'under', out=X).both())
    def slab(points, y0, y1):
        add('under', prism(points, lambda p, q, h: (p, h, q), y0, y1, 'under', 0.0))
    slab([(-0.83, -0.90), (0.83, -0.90), (0.83, 0.86), (-0.83, 0.86)], 0.140, 0.165)
    slab([(-0.455, 0.85), (0.455, 0.85), (0.455, 1.80), (-0.455, 1.80)], 0.140, 0.165)
    slab([(-0.74, 1.79), (0.74, 1.79), (0.62, 1.95), (0.30, 2.08), (-0.30, 2.08), (-0.62, 1.95)], 0.122, 0.140)
    slab([(-0.455, -1.80), (0.455, -1.80), (0.455, -0.89), (-0.455, -0.89)], 0.170, 0.215)


# ---------------------------------------------------------------- wheels, around their hub, the outside towards +x
def build_tyre():
    half = [(0.0, 0.390), (0.050, 0.390), (0.090, 0.386), (0.108, 0.378), (0.119, 0.364), (0.124, 0.348), (0.123, 0.334), (0.117, 0.324), (0.108, 0.320)]
    half = [(x, r) for x, r in half]
    profile = [(r, -x) for x, r in half[:0:-1]]
    tread = []
    for x in (-0.030, 0.030):  # two thin grooves
        tread += [(0.390, x - 0.006), (0.383, x - 0.003), (0.383, x + 0.003), (0.390, x + 0.006)]
    profile += tread + [(r, x) for x, r in half[1:]]
    return lathe(profile, (0, 0, 0), X, 'tyre', 84, 38)


def build_rim():
    face_at = curve((0, 0.070), (0.06, 0.072), (0.10, 0.080), (0.18, 0.096), (0.262, 0.106), (0.33, 0.108))

    def face(p, q):
        return xyz(face_at(np.hypot(p, q)), q, p)

    def polar(points):
        return [(r * np.cos(a), r * np.sin(a)) for r, a in points]
    holes, deg = [], np.pi / 180
    for k in range(5):
        a = (90 - 72 * k) * deg
        ring = [(0.104, -8), (0.133, -15), (0.184, -18.5), (0.250, -10), (0.262, -7), (0.262, 7), (0.250, 10), (0.184, 18.5), (0.133, 15), (0.104, 8)]
        holes.append(rounded(polar([(r, a + t * deg) for r, t in ring]), [0.010, 0.02, 0.012, 0.01, 0.006, 0.006, 0.01, 0.012, 0.02, 0.010], 3))
    for k, way in enumerate((1, -1, -1, 1, -1)):
        a = (54 - 72 * k) * deg
        slit = [(0.084, -8), (0.178, -7.2), (0.254, -21.5), (0.262, -14), (0.192, 0.8), (0.172, 7), (0.084, 8)]
        fork = [(0.202, 7.5), (0.254, 21.0), (0.262, 15), (0.263, 2), (0.258, -7.5)]
        for ring, r in ((slit, 0.005), (fork, 0.007)):
            line = np.array(polar([(q, a + way * t * deg) for q, t in ring]))
            holes.append(rounded(line if way > 0 else line[::-1], r, 3))
    t = np.linspace(0, 2 * np.pi, 80, endpoint=False)
    lattice = np.arange(-0.27, 0.271, 0.03)
    disc = panel(np.stack([0.268 * np.cos(t), 0.268 * np.sin(t)], -1), holes, face, lattice, lattice, 'rim', X, flange=0.034, bevel=0.008, step=0.03)
    disc = Soup(disc.pos, disc.nor, None, disc.kind)
    lip = lathe([(0.268, 0.090), (0.268, 0.100), (0.276, 0.106), (0.305, 0.110), (0.318, 0.114), (0.323, 0.111), (0.323, 0.100)], (0, 0, 0), X, 'rim', 72, 40, out=lambda p: p * (0, 0.0, 0.0) + (1, 0, 0))
    barrel = lathe([(0.268, 0.100), (0.262, 0.03), (0.250, -0.06), (0.30, -0.108), (0.322, -0.112)], (0, 0, 0), X, 'well', 40, 60, out=lambda p: p * (0, -1, -1))
    wall = lathe([(0.262, 0.012), (0.12, 0.004), (0, 0.004)], (0, 0, 0), X, 'well', 32, 60, out=X)
    cap = lathe([(0.044, 0.060), (0.044, 0.078), (0.038, 0.086), (0.030, 0.080), (0, 0.078)], (0, 0, 0), X, 'rim', 28, 35)
    bar = box((0.082, 0, 0), (0.012, 0.012, 0.056), 'rim', 0.003, turned=turn(X, 0.5))
    nuts = [lathe([(0.0125, 0.060), (0.0125, 0.082), (0.009, 0.089), (0, 0.090)], (0, 0.070 * np.sin(a), 0.070 * np.cos(a)), X, 'nut', 12, 40) for a in np.radians(90 - 72 * np.arange(5))]
    return join([disc, lip, barrel, wall, cap, bar, *nuts])


def build():
    build_skin()
    build_stickers()
    build_lamps()
    build_tail()
    build_screen()
    build_cabin()
    build_under()
