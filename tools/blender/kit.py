"""Building and drawing tools for the vehicles modelled by script, inside Blender.

Game axes everywhere: x to the left, y up, z to the front, metres.
"""
import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt


# ---------------------------------------------------------------- numbers
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def curve(*points):
    """A soft line through the points that never overshoots them (monotone cubic)."""
    x, y = np.array(sorted(points), float).T
    h, d = np.diff(x), np.diff(y) / np.diff(x)
    m = np.zeros(len(x))
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(d)):
        if d[i - 1] * d[i] > 0:
            a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (a + b) / (a / d[i - 1] + b / d[i])

    def at(q):
        q = np.clip(np.asarray(q, float), x[0], x[-1])
        i = np.clip(np.searchsorted(x, q, 'right') - 1, 0, len(h) - 1)
        t = (q - x[i]) / h[i]
        return ((1 + 2 * t) * (1 - t) ** 2 * y[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * y[i + 1] + t * t * (t - 1) * h[i] * m[i + 1])
    return at


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def turn(axis, angle):
    """Rotation matrix around an axis."""
    x, y, z = unit(axis)
    c, s = np.cos(angle), np.sin(angle)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) * c + s * k + (1 - c) * np.outer((x, y, z), (x, y, z))


# ---------------------------------------------------------------- loose triangles
KINDS = []


def kind_id(name):
    if name not in KINDS:
        KINDS.append(name)
    return KINDS.index(name)


class Soup:
    """Loose triangles: corners, normals, flat layout (nan where Blender has to unfold them) and what they are made of."""

    def __init__(self, pos, nor, uv=None, kind=0):
        self.pos, self.nor = np.asarray(pos, float), np.asarray(nor, float)
        self.uv = np.full((len(self.pos), 3, 2), np.nan) if uv is None else np.asarray(uv, float)
        self.kind = np.full(len(self.pos), kind_id(kind) if isinstance(kind, str) else kind) if np.ndim(kind) == 0 else np.asarray(kind)
        n = np.cross(self.pos[:, 1] - self.pos[:, 0], self.pos[:, 2] - self.pos[:, 0])
        self.area = np.linalg.norm(n, axis=1) / 2
        self.face = unit(n)

    def __len__(self):
        return len(self.pos)

    def __add__(self, other):
        return join([self, other])

    def take(self, mask):
        return Soup(self.pos[mask], self.nor[mask], self.uv[mask], self.kind[mask])

    def moved(self, by):
        return Soup(self.pos + np.asarray(by, float), self.nor, self.uv, self.kind)

    def turned(self, matrix, about=(0, 0, 0)):
        about = np.asarray(about, float)
        return Soup((self.pos - about) @ matrix.T + about, self.nor @ matrix.T, self.uv, self.kind)

    def mirrored(self):
        s = np.array([-1, 1, 1])
        return Soup((self.pos * s)[:, ::-1], (self.nor * s)[:, ::-1], (self.uv * [-1, 1])[:, ::-1], self.kind)

    def both(self):
        return self + self.mirrored()


def join(soups):
    soups = [s for s in soups if len(s)]
    return Soup(*(np.concatenate([getattr(s, k) for s in soups]) for k in ('pos', 'nor', 'uv', 'kind')))


def shade(v, f, angle):
    """Corner normals: the faces around a corner that turn less than `angle` are blended, the large ones weigh more."""
    p = v[f]
    big = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    flat = unit(big)
    corner = np.unique(np.round(v * 1e5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)[f].ravel()
    order = np.argsort(corner, kind='stable')
    face = order // 3
    count = np.bincount(corner)
    size = count[corner[order]]
    first = np.repeat(np.cumsum(count) - count, count)
    a = np.repeat(np.arange(len(order)), size)
    b = np.repeat(first, size) + np.arange(size.sum()) - np.repeat(np.cumsum(size) - size, size)
    near = (flat[face[a]] * flat[face[b]]).sum(1) > np.cos(np.radians(angle))
    total = np.stack([np.bincount(a, big[face[b], k] * near, len(order)) for k in range(3)], -1)
    out = np.empty_like(total)
    out[order] = unit(total)
    return out.reshape(-1, 3, 3)


def raw(v, f, kind, angle=40, out=None, uv=None):
    """Triangles from points and faces. `out`: which way they look, for a part that is not closed."""
    v, f = np.asarray(v, float), np.asarray(f, int)
    p = v[f]
    n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    keep = np.linalg.norm(n, axis=1) > 1e-12
    f, p, n = f[keep], p[keep], n[keep]
    if out is None:
        wrong = np.einsum('ij,ij->i', p[:, 0] - v.mean(0), n).sum() < 0
    elif callable(out):
        wrong = (n * out(p.mean(1))).sum() < 0
    else:
        wrong = (n @ np.asarray(out, float)).sum() < 0
    if wrong:
        f = f[:, ::-1]
    return Soup(v[f], shade(v, f, angle), None if uv is None else np.asarray(uv)[f], kind)


def grid(p, kind, wrap=False, angle=40, out=None, caps=False):
    """A skin over rows of points, p[row, along]. `wrap`: each row is a closed loop."""
    p = np.asarray(p, float)
    n, m = p.shape[:2]
    v = p.reshape(-1, 3)
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m if wrap else m - 1), indexing='ij')
    i, j, k = i.ravel(), j.ravel(), (j.ravel() + 1) % m
    a, b, c, d = i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j
    f = np.concatenate([np.stack([a, b, c], -1), np.stack([a, c, d], -1)])
    if caps:
        v = np.concatenate([v, [p[0].mean(0), p[-1].mean(0)]])
        ring = np.arange(m)
        after = (ring + 1) % m
        f = np.concatenate([f, np.stack([np.full(m, n * m), after, ring], -1), np.stack([np.full(m, n * m + 1), (n - 1) * m + ring, (n - 1) * m + after], -1)])
    return raw(v, f, kind, angle, out)


# ---------------------------------------------------------------- flat outlines
def rounded(points, radius, steps=4, closed=True):
    """The outline with its corners rounded. One radius, or one per point."""
    p = np.asarray(points, float)
    n = len(p)
    r = np.broadcast_to(radius, n)
    out = []
    for i in range(n):
        if not closed and i in (0, n - 1) or r[i] <= 0:
            out.append(p[i])
            continue
        a, b = p[i - 1] - p[i], p[(i + 1) % n] - p[i]
        la, lb = np.linalg.norm(a), np.linalg.norm(b)
        a, b = a / la, b / lb
        half = np.arccos(np.clip(a @ b, -1, 1)) / 2
        if half > np.pi / 2 - 0.02:
            out.append(p[i])
            continue
        t = min(r[i] / np.tan(half), 0.48 * la, 0.48 * lb)
        q = t * np.tan(half)
        middle = p[i] + unit(a + b) * q / np.sin(half)
        u, w = p[i] + a * t - middle, p[i] + b * t - middle
        full = np.arccos(np.clip(u @ w / q / q, -1, 1))
        for k in np.linspace(0, 1, steps + 1):
            out.append(middle + (np.sin((1 - k) * full) * u + np.sin(k * full) * w) / np.sin(full))
    return np.array(out)


def signed(p):
    q = np.roll(p, -1, 0)
    return (p[:, 0] * q[:, 1] - q[:, 0] * p[:, 1]).sum() / 2


def inset(points, by):
    """The same corners, each side moved inside by `by` (outside when negative)."""
    p = np.asarray(points, float)
    e = unit(np.roll(p, -1, 0) - p)
    n = np.stack([-e[:, 1], e[:, 0]], -1) * np.sign(signed(p))
    a, m = np.roll(e, 1, 0), np.roll(n, 1, 0)
    cross = a[:, 0] * e[:, 1] - a[:, 1] * e[:, 0]
    q0, q1 = p + m * by, p + n * by
    t = np.where(np.abs(cross) > 1e-6, ((q1 - q0)[:, 0] * e[:, 1] - (q1 - q0)[:, 1] * e[:, 0]) / np.where(np.abs(cross) > 1e-6, cross, 1), 0)
    return q0 + a * t[:, None]


def spread(p, step, closed=True):
    """Points added so that no side is longer than `step`."""
    p = np.asarray(p, float)
    out = []
    for a, b in zip(p, np.roll(p, -1, 0) if closed else p[1:]):
        n = max(1, int(np.ceil(np.linalg.norm(b - a) / step - 1e-6)))
        out += [a + (b - a) * k / n for k in range(n)]
    return np.array(out if closed else out + [p[-1]])


def within(q, loops):
    """Inside the first outline and outside the others."""
    inside = np.zeros(len(q), bool)
    for p in loops:
        for a, b in zip(p, np.roll(p, -1, 0)):
            if a[1] != b[1]:
                inside ^= ((a[1] > q[:, 1]) != (b[1] > q[:, 1])) & (q[:, 0] < (b[0] - a[0]) * (q[:, 1] - a[1]) / (b[1] - a[1]) + a[0])
    return inside


def away(q, p, closed=True):
    d = np.full(len(q), 9.0)
    for a, b in zip(p, np.roll(p, -1, 0) if closed else p[1:]):
        e = b - a
        t = np.clip((q - a) @ e / max(e @ e, 1e-12), 0, 1)
        d = np.minimum(d, np.linalg.norm(q - a - t[:, None] * e, axis=1))
    return d


# ---------------------------------------------------------------- sheet metal
def slopes(lift, u, v, sign, e=2e-4):
    n = np.cross(lift(u + e, v) - lift(u - e, v), lift(u, v + e) - lift(u, v - e))
    return unit(n) * sign


def panel(outline, holes, lift, us, vs, kind, out, flange=0.014, bevel=0.0025, step=0.05, shift=0.0, edge=None, lines=()):
    """Sheet metal: a flat outline with its holes, bent by `lift(u, v)`, its edges folded in by `flange`. `lines`: folds the triangles have to follow."""
    loops = []
    for k, p in enumerate([outline, *holes]):
        p = spread(p, step)
        loops.append(p if (signed(p) > 0) == (k == 0) else p[::-1])
    gu, gv = np.meshgrid(us, vs)
    q = np.stack([gu.ravel(), gv.ravel()], -1)
    lo, hi = loops[0].min(0), loops[0].max(0)
    q = q[((q > lo) & (q < hi)).all(1)]
    q = q[within(q, loops)]
    for p in loops:
        q = q[away(q, p) > 0.007]
    folds = []
    for p in lines:
        p = spread(p, step, closed=False)
        ok = within(p, loops)
        for loop in [*loops, *folds]:
            ok &= away(p, loop, closed=not any(loop is f for f in folds)) > 0.006
        # Only unbroken runs: a fold stops where it meets an edge.
        for run in np.split(np.arange(len(p)), np.flatnonzero(np.diff(ok.astype(int))) + 1):
            if ok[run[0]] and len(run) > 1:
                folds.append(p[run])
    for p in folds:
        q = q[away(q, p, closed=False) > 0.008]
    points = np.concatenate([*loops, q, *folds])
    sides, start = [], 0
    for p in loops:
        n = len(p)
        sides += [(start + i, start + (i + 1) % n) for i in range(n)]
        start += n
    start += len(q)
    for p in folds:
        sides += [(start + i, start + i + 1) for i in range(len(p) - 1)]
        start += len(p)
    flat, _, tris, *_ = delaunay_2d_cdt([Vector(p) for p in points], sides, [], 0, 1e-7)
    flat, tris = np.array([tuple(p) for p in flat]), np.array([t for t in tris if len(t) == 3])
    tris = tris[within(flat[tris].mean(1), loops)]
    a, b, c = flat[tris[:, 0]], flat[tris[:, 1]], flat[tris[:, 2]]
    ccw = (b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0]
    tris[ccw < 0] = tris[ccw < 0][:, ::-1]
    tris = tris[np.abs(ccw) > 1e-9]
    raw_n = slopes(lift, flat[:, 0], flat[:, 1], 1)
    sign = np.sign((raw_n @ np.asarray(out, float)).sum()) if not callable(out) else np.sign((raw_n * out(lift(flat[:, 0], flat[:, 1]))).sum())
    n = raw_n * sign
    v = lift(flat[:, 0], flat[:, 1]) + n * shift
    f = tris if sign > 0 else tris[:, ::-1]
    parts = [Soup(v[f], n[f], flat[f], kind)]
    if flange:
        for p in loops:
            e = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0))
            o = np.stack([e[:, 1], -e[:, 0]], -1)
            top = lift(p[:, 0], p[:, 1])
            up = slopes(lift, p[:, 0], p[:, 1], sign)
            side = unit(lift(*(p + o * 1e-3).T) - top)
            rings = [top + up * shift, top + up * (shift - bevel) + side * bevel * 0.8, top + up * (shift - flange) + side * bevel * 0.8]
            nor = [up, unit(up * 0.45 + side), side]
            lay = [p, p + o * bevel * 1.5, p + o * (bevel + flange)]
            for k in range(2):
                parts.append(skin(rings[k], rings[k + 1], nor[k], nor[k + 1], lay[k], lay[k + 1], edge or kind))
    return join(parts)


def skin(p0, p1, n0, n1, t0, t1, kind):
    """A strip between two closed loops, its triangles turned to agree with the normals."""
    i = np.arange(len(p0))
    j = (i + 1) % len(p0)
    pos = np.concatenate([np.stack([p0[i], p0[j], p1[j]], 1), np.stack([p0[i], p1[j], p1[i]], 1)])
    nor = np.concatenate([np.stack([n0[i], n0[j], n1[j]], 1), np.stack([n0[i], n1[j], n1[i]], 1)])
    lay = np.concatenate([np.stack([t0[i], t0[j], t1[j]], 1), np.stack([t0[i], t1[j], t1[i]], 1)])
    back = (np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]) * nor.sum(1)).sum(1) < 0
    for a in (pos, nor, lay):
        a[back] = a[back][:, ::-1]
    return Soup(pos, nor, lay, kind)


def decal(lift, center, size, box, out, offset=0.004, cells=8, lean=0.0, mirror=False, kind='decal'):
    """A picture laid on a panel. `box`: its place on the sheet, 0..1 from the bottom left."""
    s, t = np.meshgrid(np.linspace(0, 1, cells + 1), np.linspace(0, 1, cells + 1))
    s, t = s.ravel(), t.ravel()
    a, b = (s - 0.5) * size[0], (t - 0.5) * size[1]
    u, v = center[0] + a * np.cos(lean) - b * np.sin(lean), center[1] + a * np.sin(lean) + b * np.cos(lean)
    n = slopes(lift, u, v, 1)
    n *= np.sign((n @ np.asarray(out, float)).sum())
    p = lift(u, v) + n * offset
    m = cells + 1
    i, j = np.meshgrid(np.arange(cells), np.arange(cells))
    i = (i * m + j).ravel()
    f = np.concatenate([np.stack([i, i + 1, i + m + 1], -1), np.stack([i, i + m + 1, i + m], -1)])
    w = np.cross(p[f][:, 1] - p[f][:, 0], p[f][:, 2] - p[f][:, 0])
    if (w * n[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    x = 1 - s if mirror else s
    uv = np.stack([box[0] + x * (box[2] - box[0]), box[1] + t * (box[3] - box[1])], -1)
    return Soup(p[f], n[f], uv[f], kind)


# ---------------------------------------------------------------- solid parts
def from_bmesh(bm, kind, angle):
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.index_update()
    v = np.array([tuple(p.co) for p in bm.verts])
    f = np.array([[p.index for p in face.verts] for face in bm.faces])
    bm.free()
    return raw(v, f, kind, angle)


def box(center, size, kind, bevel=0.0, turned=None, steps=2, angle=50):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.49), segments=steps, affect='EDGES', profile=0.6)
    s = from_bmesh(bm, kind, angle if bevel else 20)
    if turned is not None:
        s = s.turned(turned)
    return s.moved(center)


def prism(outline, lift, h0, h1, kind, bevel=0.0, steps=2, angle=50):
    """An outline pulled from h0 to h1. `lift(p, q, h)` puts it in space."""
    bm = bmesh.new()
    low = [bm.verts.new(lift(p, q, h0)) for p, q in outline]
    face = bm.faces.new(low)
    high = bmesh.ops.extrude_face_region(bm, geom=[face])
    for item in high['geom']:
        if isinstance(item, bmesh.types.BMVert):
            k = min(range(len(low)), key=lambda i: (low[i].co - item.co).length)
            item.co = lift(*outline[k], h1)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=steps, affect='EDGES', profile=0.6)
    return from_bmesh(bm, kind, angle)


def lathe(profile, center, axis, kind, steps=24, angle=40, out=None, caps=False, phase=0.0):
    """A profile of (radius, height) turned around an axis."""
    axis = unit(axis)
    e1 = unit(np.cross(axis, (0, 1, 0) if abs(axis[1]) < 0.9 else (1, 0, 0)))
    e2 = np.cross(axis, e1)
    t = np.linspace(0, 2 * np.pi, steps, endpoint=False) + phase
    round_ = np.cos(t)[:, None] * e1 + np.sin(t)[:, None] * e2
    p = np.stack([np.asarray(center, float) + axis * h + round_ * max(r, 1e-6) for r, h in profile])
    return grid(p, kind, True, angle, out, caps)


def frames(path, up):
    p = np.asarray(path, float)
    t = unit(np.gradient(p, axis=0))
    side = unit(np.cross(np.broadcast_to(np.asarray(up, float), p.shape), t))
    return p, side, np.cross(t, side)


def tube(path, section, kind, up=(0, 1, 0), steps=10, angle=40, caps=True, scale=None):
    """A section swept along a path: a radius, or points (across, up)."""
    p, side, over = frames(path, up)
    if np.ndim(section) == 0:
        t = np.linspace(0, 2 * np.pi, steps, endpoint=False)
        section = np.stack([np.cos(t), np.sin(t)], -1) * section
    section = np.asarray(section, float)
    k = np.ones(len(p)) if scale is None else np.asarray(scale, float)
    q = p[:, None] + k[:, None, None] * (section[None, :, :1] * side[:, None] + section[None, :, 1:] * over[:, None])
    return grid(q, kind, True, angle, None, caps)


def pill(w, h, n=4.0, steps=20):
    """A soft rectangle, as points around it."""
    t = np.linspace(0, 2 * np.pi, steps, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    return np.stack([np.sign(c) * np.abs(c) ** (2 / n) * w / 2, np.sign(s) * np.abs(s) ** (2 / n) * h / 2], -1)


def bezier(points, steps=12):
    """A soft path through the points (Catmull-Rom)."""
    p = np.asarray(points, float)
    q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    out = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, steps, endpoint=False):
            out.append(0.5 * (2 * q[i] + (q[i + 1] - q[i - 1]) * t + (2 * q[i - 1] - 5 * q[i] + 4 * q[i + 1] - q[i + 2]) * t * t + (3 * q[i] - q[i - 1] - 3 * q[i + 1] + q[i + 2]) * t ** 3))
    return np.array(out + [p[-1]])


# ---------------------------------------------------------------- pictures
GRAIN = np.random.default_rng(78).random((64, 64, 64))


def noise(p, scale):
    q = p * scale + 100
    i = np.floor(q).astype(int)
    f = q - i
    f = f * f * (3 - 2 * f)
    out = 0
    for k in range(8):
        o = np.array([k & 1, k >> 1 & 1, k >> 2 & 1])
        j = (i + o) % 64
        out = out + np.prod(np.where(o, f, 1 - f), -1) * GRAIN[j[..., 0], j[..., 1], j[..., 2]]
    return out


def clouds(p, scale):
    return (noise(p, scale) + noise(p, scale * 2.1) / 2 + noise(p, scale * 4.3) / 4 + noise(p, scale * 9) / 8) / 1.875


def fill(d, soft=0.002):
    """1 inside a shape whose signed distance is `d`."""
    return 1 - smooth(-soft, soft, d)


def rect(u, v, u0, u1, v0, v1, r=0.0):
    qx, qy = np.abs(u - (u0 + u1) / 2) - (u1 - u0) / 2 + r, np.abs(v - (v0 + v1) / 2) - (v1 - v0) / 2 + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


class Canvas:
    """The picture of a part. Only the texels in use are kept: the place, the direction and the kind of each."""

    def __init__(self, soup, size):
        self.size = size
        at, n = np.zeros((size, size, 3), np.float32), np.zeros((size, size, 3), np.float32)
        kind, density = np.full((size, size), -1, np.int16), np.zeros((size, size), np.float32)
        on = np.zeros((size, size), bool)
        for t in range(len(soup)):
            uv = soup.uv[t] * size
            x0, y0 = np.maximum(np.floor(uv.min(0)).astype(int) - 2, 0)
            x1, y1 = np.minimum(np.ceil(uv.max(0)).astype(int) + 2, size)
            if x1 <= x0 or y1 <= y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
            (ax, ay), (bx, by), (cx, cy) = uv
            det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
            if abs(det) < 1e-9:
                continue
            s = ((gx - ax) * (cy - ay) - (cx - ax) * (gy - ay)) / det
            r = ((bx - ax) * (gy - ay) - (gx - ax) * (by - ay)) / det
            inside = (s >= 0) & (r >= 0) & (s + r <= 1)
            edge = 1.5 / np.sqrt(abs(det))
            near = (s >= -edge) & (r >= -edge) & (s + r <= 1 + edge)
            block = np.s_[y0:y1, x0:x1]
            put = inside | (near & ~on[block])
            w = np.stack([1 - s - r, s, r], -1)[put]
            at[block][put] = w @ soup.pos[t]
            n[block][put] = w @ soup.nor[t]
            kind[block][put] = soup.kind[t]
            density[block][put] = np.sqrt(abs(det) / 2 / max(soup.area[t], 1e-9))
            on[block] |= inside
        self.on, self.used = on, kind >= 0
        self.at, self.n, self.kind, self.density = at[self.used].astype(float), n[self.used].astype(float), kind[self.used], density
        count = len(self.kind)
        self.color, self.rough = np.full((count, 3), 0.5), np.full(count, 0.5)
        self.metal, self.height = np.zeros(count), np.zeros(count)

    def of(self, *names):
        return np.isin(self.kind, [KINDS.index(k) for k in names if k in KINDS])

    def paint(self, mask, color=None, rough=None, metal=None, height=None):
        mask = np.asarray(mask, float)
        if color is not None:
            self.color += (np.asarray(color) - self.color) * mask[:, None]
        for name, value in (('rough', rough), ('metal', metal)):
            if value is not None:
                a = getattr(self, name)
                a += (value - a) * mask
        if height is not None:
            self.height += height * mask

    def sheet(self, values):
        out = np.zeros((self.size, self.size, *values.shape[1:]))
        out[self.used] = values
        return out

    def normals(self):
        # Past an edge the height carries on, so that no piece gets a raised rim.
        h = grow(self.sheet(self.height)[..., None] * np.maximum(self.density, 1)[..., None], self.used, 2)[..., 0]
        up, right = np.gradient(h)
        up, right = np.where(self.used, up, 0), np.where(self.used, right, 0)
        return unit(np.stack([-right, -up, np.ones_like(h)], -1)) / 2 + 0.5


def grow(a, on, steps=12):
    """Carries the colours past the edges of the layout, against seams from afar."""
    a, on = a.copy(), on.copy()
    for _ in range(steps):
        total, count = np.zeros_like(a), np.zeros(on.shape)
        for d in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            s = np.roll(on, d, (0, 1))
            total += np.roll(a, d, (0, 1)) * s[..., None]
            count += s
        new = ~on & (count > 0)
        a[new] = total[new] / count[new][:, None]
        on |= new
    a[~on] = a[on].mean(0)
    return a


def picture(name, pixels, data=False):
    h, w = pixels.shape[:2]
    image = bpy.data.images.new(name, w, h, alpha=False)
    if data:
        image.colorspace_settings.name = 'Non-Color'
    full = np.ones((h, w, 4), np.float32)
    full[..., :3] = np.clip(pixels, 0, 1)
    image.pixels.foreach_set(full.ravel())
    image.pack()
    return image


# ---------------------------------------------------------------- Blender
def blender(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)


def material(name, color=(1, 1, 1), rough=0.5, metal=0.0, pictures=None, alpha=None, both=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = not both
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    linear = [((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in color]
    shader.inputs['Base Color'].default_value = (*linear, 1)
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    if alpha is not None:
        shader.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'BLENDED'

    def node(image):
        n = nodes.new('ShaderNodeTexImage')
        n.image = image
        return n
    if pictures:
        color_node = node(pictures['color'])
        links.new(color_node.outputs['Color'], shader.inputs['Base Color'])
        if pictures.get('cut'):
            links.new(color_node.outputs['Alpha'], shader.inputs['Alpha'])
        if 'orm' in pictures:
            split = nodes.new('ShaderNodeSeparateColor')
            links.new(node(pictures['orm']).outputs['Color'], split.inputs['Color'])
            links.new(split.outputs['Green'], shader.inputs['Roughness'])
            links.new(split.outputs['Blue'], shader.inputs['Metallic'])
        if 'normal' in pictures:
            bump = nodes.new('ShaderNodeNormalMap')
            links.new(node(pictures['normal']).outputs['Color'], bump.inputs['Color'])
            links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    return m


def mesh_of(name, soup, mat, origin=(0, 0, 0)):
    """One vertex per place, the normals and layout on the corners. Returns the mesh and the triangles it kept."""
    keys, ids = np.unique(np.round((soup.pos.reshape(-1, 3) - origin) * 1e5).astype(np.int64), axis=0, return_inverse=True)
    faces = ids.reshape(-1, 3)
    good = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])
    me = bpy.data.meshes.new(name)
    me.from_pydata(blender(keys / 1e5).tolist(), [], faces[good].tolist())
    layer = me.uv_layers.new(name='UVMap')
    layer.data.foreach_set('uv', np.nan_to_num(soup.uv[good]).ravel())
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    me.normals_split_custom_set(blender(soup.nor[good].reshape(-1, 3)).tolist())
    me.update()
    return me, soup.take(good)


def place(name, me, parent=None, at=(0, 0, 0), turned=None):
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = blender(at).tolist()
    if turned is not None:
        o.rotation_euler = turned
    o.parent = parent
    return o


def unfold(soup, margin=0.0025):
    """Gives every triangle its place on one square sheet, at the same scale."""
    draft = bpy.data.materials.new('draft')
    me, soup = mesh_of('unfold', soup, draft)
    o = place('unfold', me)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    loose = np.isnan(soup.uv).any((1, 2))
    me.polygons.foreach_set('select', loose)
    bpy.ops.object.mode_set(mode='EDIT')
    if loose.any():
        bpy.ops.uv.smart_project(angle_limit=np.radians(60), island_margin=0.001)
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=margin, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(me.loops) * 2)
    me.uv_layers[0].data.foreach_get('uv', uv)
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    bpy.data.materials.remove(draft)
    return Soup(soup.pos, soup.nor, uv.reshape(-1, 3, 2), soup.kind)


def shadows(obj, size, samples=48):
    """The soft shadows of the corners and of what is close, computed on the sheet of the part."""
    scene = bpy.context.scene
    scene.cycles.samples = samples
    image = bpy.data.images.new(f'{obj.name}_shadows', size, size, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    nodes = obj.data.materials[0].node_tree.nodes
    target = nodes.new('ShaderNodeTexImage')
    target.image = image
    nodes.active = target
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type='AO', margin=8, use_clear=True)
    out = np.empty(size * size * 4, np.float32)
    image.pixels.foreach_get(out)
    return out.reshape(size, size, 4)[..., 0]
