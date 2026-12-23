"""What turns the Troop Carrier into the travel car of the photographs: roof tent, awnings, snorkel, wide arches, boards, spare wheels, stickers."""
import numpy as np
from kit import Soup, bezier, box, curve, decal, frames, grid, inset, join, lathe, noise, panel, pill, prism, rounded, smooth, tube, turn, unit
from troopy import ARCH_FRONT, ARCH_REAR, BEND, HUB, X, Y, Z, add, back, flank, front, hood, nose, screen, side, steps, taper, wing, xyz

SPARES = np.array([[0.405, 1.135, -2.955], [-0.425, 1.135, -2.955]])  # the bare one on the left, the one in its bag on the right
LID = lambda z: 2.245 - (np.asarray(z) + 2.5) * 0.036  # top of the tent


def crumple(p, amount, scale=9.0):
    """Folds of a soft material."""
    return amount * ((noise(p, scale) - 0.5) * 1.2 + (noise(p, scale * 2.7) - 0.5) * 0.6)


def quad(corners, kind, lift=0.002, cells=1):
    """A flat strip stuck on a flat face, corners in order."""
    a, b, c, d = (np.asarray(p, float) for p in corners)
    n = unit(np.cross(b - a, d - a))
    s, t = np.meshgrid(np.linspace(0, 1, cells + 1), np.linspace(0, 1, 2), indexing='ij')
    s, t = s[..., None], t[..., None]
    return grid((1 - t) * ((1 - s) * a + s * b) + t * ((1 - s) * d + s * c) + n * lift, kind, out=n)


def dome(center, out, r=0.007, kind='alu', h=None):
    return lathe([(r, 0), (r * 0.9, r * 0.45), (r * 0.5, r * 0.75), (0, r * 0.85)], center, out, kind, 8, 60)


def build_roof():
    lift = lambda z, y, x: (x, y, z)
    base = [(-2.500, 1.974), (-2.512, 2.108), (0.292, 2.020), (0.345, 1.908), (0.310, 1.893), (-0.45, 1.968)]
    lid = [(-2.535, 2.112), (-2.538, 2.225), (-2.505, float(LID(-2.505))), (0.14, float(LID(0.14))), (0.245, 2.134), (0.308, 2.024)]
    add('gear', prism(base, lift, -0.702, 0.702, 'tent', 0.008), prism(lid, lift, -0.722, 0.722, 'tent', 0.014, 3))
    add('gear', prism([(-2.52, 2.104), (-2.52, 2.118), (0.300, 2.028), (0.300, 2.014)], lift, -0.728, 0.728, 'rubber', 0.004))
    # Ribs of the lid, two rails and the bars.
    for x in (-0.50, -0.25, 0, 0.25, 0.50):
        add('gear', tube([(x, LID(z) + 0.001, z) for z in (-2.42, -1.4, -0.4, 0.08)], pill(0.045, 0.014, 5, 10), 'tent'))
    for z in (-0.42, -1.62):
        y = float(LID(z))
        add('gear', tube([(x, y + 0.078, z) for x in (-0.60, 0, 0.60)], pill(0.075, 0.030, 3, 16), 'steel', up=Y))
        for s in (1, -1):
            add('gear', box((s * 0.46, y + 0.035, z), (0.045, 0.065, 0.085), 'plastic', 0.010), box((s * 0.46, y + 0.008, z), (0.075, 0.014, 0.12), 'plastic', 0.005),
                box((s * 0.601, y + 0.078, z), (0.010, 0.034, 0.080), 'plastic', 0.004))
    # Burgundy bands: low on the front of the base, high on the back of the lid.
    f0, f1 = np.array([0, 1.930, 0.3346]), np.array([0, 1.975, 0.3133])
    add('gear', quad([f0 - (0.60, 0, 0), f0 + (0.60, 0, 0), f1 + (0.60, 0, 0), f1 - (0.60, 0, 0)], 'tape', 0.003))
    r0, r1 = np.array([0, 2.172, -2.5371]), np.array([0, 2.220, -2.538])
    add('gear', quad([r0 + (0.66, 0, 0), r0 - (0.66, 0, 0), r1 - (0.66, 0, 0), r1 + (0.66, 0, 0)], 'tape', 0.003))
    for x in np.linspace(-0.62, 0.62, 7):  # screws of the front
        add('gear', dome((x, 2.098, 0.2665), (0, 0.5, 1)), dome((x, 1.998, 0.3030), (0, 0.4, 1), 0.006))
    for x in (0.50, -0.50):  # latches
        add('gear', box((x, 2.106, -2.545), (0.030, 0.105, 0.012), 'alu', 0.004), box((x, 2.150, -2.553), (0.044, 0.030, 0.018), 'alu', 0.005), box((x, 2.055, -2.527), (0.050, 0.028, 0.026), 'alu', 0.006))
    add('gear', box((0, 2.045, -2.512), (0.34, 0.034, 0.030), 'plastic', 0.008))
    add('stop', box((0, 2.045, -2.529), (0.31, 0.018, 0.008), 'glass', 0.003))
    add('decals', decal(lambda u, v: xyz(-np.asarray(u, float), v, -2.539), (0, 2.142), (0.26, 0.040), SHEET['name'], -Z, 0.003, 1))


def awning(z0, z1, x, w, h, middle, flare=0.0):
    """A bag of black canvas hanging along the roof, pinched at both ends."""
    rows = []
    along = np.concatenate([[z0, z0 + 0.012, z0 + 0.035], steps(z0 + 0.08, z1 - 0.08, 0.055), [z1 - 0.035, z1 - 0.012, z1]])
    for z in along:
        k = min(1, 0.55 + 0.45 * np.sqrt(min(1, max(0, min(z - z0, z1 - z) / 0.05))))
        grown = 1 + flare * smooth(z0 + 0.30, z0, z)
        p = pill(w, h, 3.4, 28) * k * grown
        p[:, 1] -= 0.018 * (p[:, 1] < 0) * (1 + np.cos(z * 9)) / 2  # sags between its straps
        q = np.stack([x + p[:, 0], float(middle(z)) + p[:, 1], np.full(28, z)], -1)
        rows.append(q + unit(q - (x, float(middle(z)), z)) * crumple(q, 0.013)[:, None])
    out = [grid(rows, 'fabric', True, 70, None, True)]
    for z in np.linspace(z0 + 0.22, z1 - 0.22, max(2, round((z1 - z0) / 0.75))):
        p = pill(w + 0.014, h + 0.020, 3.4, 28)
        ring = np.stack([np.stack([x + p[:, 0], float(middle(z)) - 0.004 + p[:, 1], np.full(28, z + d)], -1) for d in (-0.016, -0.015, 0.015, 0.016)])
        ring[[0, 3]] = ring[[0, 3]] * (1, 1, 1) + (np.array([x, float(middle(z)), 0]) - ring[[0, 3]] * (1, 1, 0)) * 0.06
        out.append(grid(ring, 'strap', True, 60, lambda q, z=z: q - (x, float(middle(z)), z)))
        out.append(box((x + np.sign(x) * (w / 2 + 0.010), float(middle(z)) + 0.03, z), (0.012, 0.035, 0.042), 'plastic', 0.004))
        out.append(box((x - np.sign(x) * (w / 2 + 0.012), float(middle(z)) + 0.01, z), (0.05, 0.11, 0.05), 'plastic', 0.006))
    # The zip, low on the outside.
    out.append(tube([(x + np.sign(x) * w * 0.478 * (1 + flare * smooth(z0 + 0.30, z0, z)), float(middle(z)) - h * 0.27, z) for z in steps(z0 + 0.06, z1 - 0.06, 0.1)], pill(0.014, 0.008, 4, 6), 'strap'))
    return out


def build_awnings():
    line = lambda z: 2.022 - (np.asarray(z) + 2.4) * 0.030
    add('gear', *awning(-2.500, 0.300, 0.800, 0.140, 0.235, line))
    add('gear', *awning(-2.540, -1.270, -0.812, 0.160, 0.225, lambda z: 2.020 - (np.asarray(z) + 2.4) * 0.02, 0.10))
    for x, z in ((0.872, -2.05), (-0.895, -1.62)):
        s = np.sign(x)
        add('decals', decal(lambda u, v, x=x, s=s: xyz(x + s * 0.004, v, np.asarray(u, float)), (z, 2.045), (0.20, 0.036), SHEET['label'], s * X, 0.004, 1, mirror=s > 0))


def build_snorkel():
    """On the right wing and up the windscreen pillar. Built on the left, then mirrored."""
    pad = rounded([(0.795, 1.085), (1.20, 1.050), (1.535, 1.040), (1.585, 1.062), (1.560, 1.108), (1.25, 1.200), (0.985, 1.270), (0.800, 1.285)], [0.02, 0.1, 0.03, 0.02, 0.03, 0.2, 0.05, 0.02], 4)
    whole = [panel(pad, [], wing, steps(0.8, 1.56, 0.05), np.linspace(1.05, 1.28, 9), 'plastic', X + 0.4 * Y, flange=0.045, bevel=0.012, shift=0.036)]
    recess = rounded([(1.02, 1.112), (1.34, 1.088), (1.40, 1.098), (1.24, 1.150), (1.02, 1.205)], 0.02, 3)
    whole.append(panel(recess, [], wing, steps(1.05, 1.4, 0.06), [1.11, 1.13, 1.16], 'plastic', X + 0.4 * Y, flange=0.010, bevel=0.005, shift=0.045))
    points = [(0.865, 1.175, 0.985), (0.872, 1.235, 0.900), (0.868, 1.335, 0.812), (0.850, 1.480, 0.705), (0.826, 1.640, 0.586), (0.808, 1.765, 0.492), (0.803, 1.840, 0.455), (0.803, 1.895, 0.450)]
    path = bezier(points, 6)
    k = np.linspace(0, 1, len(path))
    whole.append(tube(path, pill(0.074, 0.112, 3.2, 20), 'plastic', up=X, angle=60, scale=1.10 - 0.22 * smooth(0.0, 0.9, k)))
    top = np.array(points[-1])
    whole.append(lathe([(0.040, -0.03), (0.050, 0.0), (0.058, 0.010), (0.092, 0.022), (0.099, 0.034), (0.100, 0.058), (0.095, 0.067), (0.087, 0.073), (0.085, 0.100), (0.076, 0.128), (0.054, 0.149), (0.026, 0.157), (0, 0.158)], top, Y, 'ram', 36, 35))
    whole += [box((0.765, 1.700, 0.520), (0.10, 0.032, 0.055), 'plastic', 0.006), *[dome(wing(z, v) + np.array([0.040, 0.012, 0]), X + 0.3 * Y, 0.008, 'plastic') for z, v in ((0.87, 1.12), (0.87, 1.235), (1.49, 1.070))]]
    add('gear', *[s.mirrored() for s in whole])


def build_arches():
    """Wide black arches: they follow the opening and the flank."""
    section = [(0.092, -0.004), (0.090, 0.010), (0.080, 0.028), (0.058, 0.054), (0.030, 0.071), (0.004, 0.077), (-0.012, 0.073), (-0.018, 0.062), (-0.016, 0.0)]
    for arch, lift, ends in ((ARCH_REAR, side, (0.0, -0.02)), (ARCH_FRONT, wing, (0.0, 0.0))):
        p = np.concatenate([[arch[0] - (0, 0.045)], bezier(arch, 2)])
        t = unit(np.gradient(p, axis=0))
        n = np.stack([t[:, 1], -t[:, 0]], -1)
        n *= np.sign(((p - (p[:, 0].mean(), 0.4)) * n).sum(1).mean())
        rows = []
        for d, dx in section:
            q = p + n * d
            body = lift(np.clip(q[:, 0], *((0.72, 1.96) if lift is wing else (-2.33, 0.4))), np.maximum(q[:, 1], 0.50))
            fade = np.ones(len(p))
            if lift is wing:  # flush with the bumper in front
                fade = 1 - 0.45 * smooth(1.76, 1.90, p[:, 0])
            rows.append(np.stack([body[:, 0] + dx * fade, q[:, 1], q[:, 0]], -1))
        rows = np.array(rows).transpose(1, 0, 2)
        flare = grid(rows, 'plastic', False, 50, lambda q: q * (1, 0, 0) + (0, 0.2, 0))
        add('gear', flare.both())
        total = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        for s in np.arange(0.12, total[-1] - 0.05, 0.135):
            at = np.array([np.interp(s, total, (rows[:, 2, k] * 0.35 + rows[:, 3, k] * 0.65)) for k in range(3)])
            o = np.array([0.72, *(0.7 * np.array([np.interp(s, total, n[:, 1]), np.interp(s, total, n[:, 0])]))])
            add('gear', dome(at, o, 0.009, 'steel').both())


def build_boards():
    """Orange recovery boards on the left flank, in their holder."""
    z0, z1, y0, y1 = -1.520, -0.420, 1.052, 1.385
    outline = rounded([(z0, y0 + 0.02), (z0 + 0.05, y0), (z1 - 0.05, y0), (z1, y0 + 0.02), (z1, y1 - 0.02), (z1 - 0.05, y1), (z0 + 0.05, y1), (z0, y1 - 0.02)], 0.02, 3)
    grips = []
    for z in np.linspace(z0 + 0.15, z1 - 0.15, 4):
        for y in (y0 + 0.030, y1 - 0.030):
            grips.append(rounded([(z - 0.055, y - 0.013), (z + 0.055, y - 0.013), (z + 0.055, y + 0.013), (z - 0.055, y + 0.013)], 0.0125, 4))

    face = lambda u, v: xyz(0.962 - 0.010 * smooth(0.050, 0.060, np.minimum(v - y0, y1 - v)) * smooth(0.03, 0.05, np.minimum(u - z0, z1 - u)), v, u)
    add('gear', panel(outline, grips, face, [z0 + 0.03, z0 + 0.05, *np.linspace(z0 + 0.12, z1 - 0.12, 10), z1 - 0.05, z1 - 0.03], [y0 + 0.049, y0 + 0.061, (y0 + y1) / 2, y1 - 0.061, y1 - 0.049], 'orange', X, flange=0.024, bevel=0.004, step=0.09))
    for x in (0.927, 0.901):
        add('gear', prism(outline, lambda z, y, h: (h, y, z), x - 0.010, x + 0.010, 'orange', 0.003))
    for y in np.linspace(y0 + 0.078, y1 - 0.078, 7):  # long ribs
        add('gear', box((0.954, y, (z0 + z1) / 2), (0.014, 0.013, z1 - z0 - 0.11), 'orange', 0.004))
    for z in (z0 + 0.36, z1 - 0.36):
        add('gear', box((0.954, (y0 + y1) / 2, z), (0.011, 0.185, 0.013), 'orange', 0.003))
    add('gear', box((0.968, 1.218, z0 + 0.026), (0.006, 0.300, 0.030), 'can', 0.002))
    for z in (z0 - 0.028, z1 + 0.030):
        add('gear', box((0.905, 1.218, z), (0.120, 0.400, 0.038), 'steel', 0.008), box((0.965, 1.218, z), (0.012, 0.42, 0.075), 'steel', 0.004))
        for y in (1.06, 1.375):
            add('gear', lathe([(0.030, 0), (0.030, 0.014), (0.024, 0.020), (0, 0.020)], (0.970, y, z), X, 'plastic', 12), dome((0.985, y, z), X, 0.010))
    # The flat bag behind them.
    rows = []
    for x, k in ((0.846, 0.94), (0.858, 1.0), (0.915, 1.0), (0.935, 0.95), (0.943, 0.80)):
        p = pill(0.235, 0.40, 5, 24) * k
        q = np.stack([np.full(24, x), 1.222 + p[:, 1], -1.690 + p[:, 0]], -1)
        rows.append(q + np.stack([crumple(q, 0.016), 0 * q[:, 0], 0 * q[:, 0]], -1))
    add('gear', grid(rows, 'fabric', True, 60, None, True), *[box((0.946, y, -1.690), (0.008, 0.026, 0.215), 'strap', 0.002) for y in (1.12, 1.32)])


def build_tail():
    """Carriers, jerrycan and plate on the bare wheel, canvas bag on the other, shovel."""
    left, right = SPARES
    for s, hub in ((1, left), (-1, right)):
        add('gear', box((s * 0.815, 0.845, -2.70), (0.062, 0.075, 0.062), 'steel', 0.008), tube([(s * 0.815, 0.845, -2.70), (s * 0.60, 0.845, -2.745), (hub[0] - s * 0.33, 0.845, -2.745)], pill(0.055, 0.060, 6, 12), 'steel'),
            box((hub[0], 0.985, -2.752), (0.070, 0.34, 0.045), 'steel', 0.008), box((hub[0], hub[1], -2.775), (0.20, 0.20, 0.018), 'steel', 0.006), lathe([(0.03, 0), (0.03, 0.12), (0, 0.12)], (hub[0], hub[1], -2.78), -Z, 'steel', 14))
    # Jerrycan of pale plastic, standing in the rim, its lid at the top.
    c = np.array([left[0] + 0.005, left[1] + 0.055, -3.095])
    can = rounded([(-0.145, -0.185), (0.145, -0.185), (0.150, 0.10), (0.095, 0.185), (-0.110, 0.185), (-0.150, 0.13)], 0.045, 4)
    add('gear', prism(can, lambda p, q, h: (c[0] - p, c[1] + q, c[2] - h), -0.060, 0.062, 'can', 0.020, 3))
    for q in (-0.10, 0.0, 0.09):
        add('gear', box((c[0], c[1] + q, c[2] - 0.062), (0.215, 0.018, 0.010), 'can', 0.004))
    add('gear', lathe([(0.034, 0), (0.034, 0.022), (0.028, 0.028), (0, 0.028)], (c[0] + 0.055, c[1] + 0.183, c[2] + 0.005), Y, 'plastic', 18), tube([(c[0] + s * 0.163, c[1] + 0.03, z) for s, z in ((1, c[2] + 0.08), (1, c[2] - 0.055), (0.6, c[2] - 0.073), (-0.6, c[2] - 0.073), (-1, c[2] - 0.055), (-1, c[2] + 0.08))], pill(0.034, 0.005, 6, 8), 'strap', up=Y),
        box((c[0] - 0.03, c[1] + 0.03, c[2] - 0.076), (0.045, 0.042, 0.010), 'alu', 0.003))
    # The plate hangs under it.
    p = np.array([left[0] - 0.005, 0.822, -3.118])
    add('gear', box(p + (0, 0, 0.012), (0.285, 0.205, 0.012), 'plastic', 0.005), box(p + (0, 0.085, 0.10), (0.05, 0.05, 0.20), 'steel', 0.005), box(p + (0, 0.112, -0.006), (0.13, 0.020, 0.032), 'plastic', 0.006))
    add('decals', decal(lambda u, v: xyz(p[0] - np.asarray(u, float), v, p[2]), (0, p[1] - 0.004), (0.270, 0.190), SHEET['plate_square'], -Z, 0.008, 1))

    # The bag: a hood of canvas over the wheel, a deep pocket under it, straps.
    def bag(rows_, kind='canvas', folds=0.018, off=0.0, caps=True):
        out = []
        for y, half, z_in, z_out, n in rows_:
            t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
            c_, s_ = np.cos(t), np.sin(t)
            middle, deep = (z_in + z_out) / 2, abs(z_out - z_in) / 2
            q = np.stack([right[0] + np.sign(c_) * np.abs(c_) ** (2 / n) * half, np.full(40, y), middle + np.sign(s_) * np.abs(s_) ** (2 / n) * deep], -1)
            o = unit(np.stack([c_ * 0.8, 0 * c_, s_], -1))
            out.append(q + o * (crumple(q * (1, 0.7, 1), folds, 7) + off)[:, None])
        return grid(out, kind, True, 75, None if caps else lambda q: q - (right[0], 1.06, -3.09), caps)
    R = 0.432
    arc = lambda y: float(np.sqrt(max(R * R - (y - right[1]) ** 2, 1e-4)))
    hoodie = [(y, arc(y), -2.935, -3.098 - 0.060 * smooth(1.56, 1.35, y) - 0.030 * smooth(1.30, 1.10, y), 3.2) for y in (1.564, 1.558, 1.545, 1.52, 1.49, 1.45, 1.40, 1.35, 1.30, 1.25, 1.20, 1.16, 1.13)]
    pocket = [(1.215, 0.395, -2.95, -3.125, 6), (1.205, 0.430, -2.94, -3.175, 6), (1.15, 0.436, -2.94, -3.215, 6), (1.08, 0.434, -2.94, -3.245, 6), (1.00, 0.430, -2.94, -3.268, 6), (0.90, 0.424, -2.94, -3.282, 6), (0.80, 0.416, -2.94, -3.282, 6), (0.71, 0.405, -2.945, -3.268, 6), (0.665, 0.385, -2.95, -3.245, 6), (0.645, 0.345, -2.96, -3.20, 5)]
    flap = [(1.255, 0.400, -3.02, -3.166, 4), (1.245, 0.434, -3.00, -3.190, 4), (1.20, 0.440, -3.00, -3.206, 4), (1.14, 0.441, -3.00, -3.226, 4), (1.09, 0.438, -3.00, -3.250, 4), (1.080, 0.425, -3.01, -3.243, 4)]
    add('gear', bag(hoodie), bag(pocket, folds=0.026), bag(flap, folds=0.012))
    for x in (0.27, -0.10):  # black piping of the pocket, with its buckles
        spine_ = [(right[0] + x, y, z) for y, z in ((1.080, -3.252), (1.00, -3.276), (0.90, -3.291), (0.80, -3.291), (0.71, -3.278), (0.67, -3.256), (0.648, -3.212))]
        add('gear', tube(bezier(spine_, 3), pill(0.024, 0.007, 6, 8), 'strap', up=X), box((right[0] + x, 1.045, -3.270), (0.044, 0.042, 0.014), 'plastic', 0.005))
    add('gear', bag([(y, 0.4335, -2.94, -3.249, 6) for y in (1.072, 1.046)], 'strap', 0.026, 0.009, False))

    # The shovel, blade up on the right corner.
    at = np.array([-0.800, 1.0, -2.790])
    blade = [[at + (x * (0.115 - 0.02 * abs(k - 0.35)) * (1 if k < 0.99 else 0.75), 0.62 + 0.30 * k, -0.022 - 0.030 * x * x + 0.05 * k * k) for x in np.linspace(-1, 1, 9)] for k in np.linspace(0, 1, 8)]
    add('gear', grid(blade, 'blade', out=-Z), grid(np.array(blade) + (0, 0, 0.004), 'blade', out=Z), tube([at + (0, -0.20, 0.0), at + (0, 0.30, -0.01), at + (0, 0.66, -0.028)], 0.016, 'plastic', up=Z), tube([at + (0, 0.58, -0.030), at + (0, 0.72, -0.045), at + (0, 0.80, -0.040)], pill(0.045, 0.022, 3, 10), 'blade', up=X))
    add('gear', *[box(at + (0.02, y, 0.03), (0.075, 0.035, 0.075), 'steel', 0.006) for y in (0.02, 0.42)])


def build_nose():
    """Lamp bar on the bumper and number plate."""
    y, z = 0.832, 2.262
    add('gear', box((0, y, z), (0.880, 0.052, 0.050), 'plastic', 0.008), *[box((0, y - 0.018 + 0.012 * k, z - 0.028), (0.84, 0.004, 0.020), 'plastic', 0.001) for k in range(4)], *[box((s * 0.452, y - 0.010, z), (0.026, 0.074, 0.060), 'plastic', 0.006) for s in (1, -1)])
    for x in np.linspace(-0.405, 0.405, 18):
        add('optics', lathe([(0.0195, 0.0), (0.0195, 0.003), (0.013, -0.004), (0.006, 0.001), (0, 0.003)], (x, y, z + 0.0255), Z, 'glass', 14, 40, out=Z))
    p = np.array([0.03, 0.590, 2.402])
    add('gear', box(p, (0.535, 0.122, 0.014), 'plastic', 0.004))
    add('decals', decal(lambda u, v: xyz(p[0] + np.asarray(u, float), v, p[2]), (0, p[1]), (0.520, 0.110), SHEET['plate_long'], Z, 0.0085, 1))


# Places on the sheet of stickers (tools/blender/landcruiser-decals.svg), in pixels of its 1024 x 1024: left, top, width, height.
def spot(x, y, w, h):
    return (x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024)


SHEET = {'rally': spot(8, 8, 320, 288), 'nomad': spot(340, 8, 280, 440), 'nomad_side': spot(632, 8, 320, 340), 'plate_long': spot(8, 464, 624, 132), 'plate_square': spot(648, 360, 320, 226),
         'badge': spot(8, 612, 420, 56), 'note': spot(440, 612, 180, 150), 'round': spot(632, 612, 130, 130), 'name': spot(776, 612, 240, 40), 'label': spot(776, 664, 240, 44), 'letters': spot(8, 780, 1008, 100)}


def build_stickers():
    glass = lambda u, v: side(u, v) - (0.007, 0, 0)
    right = lambda f: lambda u, v: f(u, v) * (-1, 1, 1)
    for s, lift, pane, m in ((1, side, glass, True), (-1, right(side), right(glass), False)):
        o = s * X
        add('decals', decal(lift, (0.235, 0.885), (0.265, 0.238), SHEET['rally'], o, 0.0025, 6, mirror=m),
            decal(pane, (-0.655, 1.690), (0.290, 0.261), SHEET['rally'], o, 0.003, 4, mirror=m),
            decal(pane, (-2.105, 1.665), (0.285, 0.448), SHEET['nomad'], o, 0.003, 4, mirror=m),
            decal(lift, (0.545, 1.118), (0.262, 0.035), SHEET['badge'], o, 0.003, 4, mirror=m))
    r = right(side)
    add('decals', decal(r, (-2.170, 0.955), (0.150, 0.125), SHEET['note'], -X, 0.003, 3), decal(r, (-0.335, 0.985), (0.075, 0.075), SHEET['round'], -X, 0.003, 2), decal(r, (-0.455, 0.985), (0.062, 0.052), SHEET['note'], -X, 0.003, 2))
    pane = lambda u, v: back(-np.asarray(u, float), v) + np.array([0, 0, 0.007])
    add('decals', decal(pane, (0.345, 1.700), (0.250, 0.266), SHEET['nomad_side'], -Z, 0.003, 3))


def letters():
    """White letters around the wall of a spare tyre, on its outside (+x)."""
    out = []
    for middle in (np.pi / 2, -np.pi / 2):
        span, r0, r1 = 1.42, 0.286, 0.328
        a = np.linspace(0.5, -0.5, 29) * span
        rows = []
        for r in (r0, (r0 + r1) / 2, r1):
            x = 0.1450
            rows.append(np.stack([np.full(29, x), r * np.sin(middle + a), -r * np.cos(middle + a)], -1))
        p = np.array(rows)
        b = SHEET['letters']
        s, t = np.meshgrid(np.linspace(b[0], b[2], 29), (b[1], (b[1] + b[3]) / 2, b[3]))
        k = np.arange(28)
        f = np.concatenate([np.concatenate([np.stack([k + j * 29, k + 1 + j * 29, k + 30 + j * 29], -1), np.stack([k + j * 29, k + 30 + j * 29, k + 29 + j * 29], -1)]) for j in (0, 1)])
        v, uv = p.reshape(-1, 3), np.stack([s, t], -1).reshape(-1, 2)
        n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        if n[:, 0].sum() < 0:
            f = f[:, ::-1]
        out.append(Soup(v[f], np.broadcast_to(X, (len(f), 3, 3)), uv[f], 'decal'))
    return join(out)


def build():
    build_roof()
    build_awnings()
    build_snorkel()
    build_arches()
    build_boards()
    build_tail()
    build_nose()
    build_stickers()
