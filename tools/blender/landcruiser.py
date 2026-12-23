"""The Toyota Land Cruiser J78: its file has a shape and a texture layout but no picture. Everything drawn on it is made here.

    node tools/build-landcruiser.mjs && node tools/pack-cars.mjs

Game axes everywhere: x to the left, y up, z to the front, metres, origin on the ground between the axles.
"""
import sys
import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

SOURCE, OUT, BLEND, SHOTS = sys.argv[sys.argv.index('--') + 1:][:4]
S = 0.000979  # the file is in millimetres; this gives the real wheelbase, 2.98 m
SIZE = 2048
WHITE = (0.73, 0.755, 0.755)
BLACK = (0.045, 0.047, 0.05)

# ---------------------------------------------------------------- reading
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SOURCE, merge_vertices=False)


class Soup:
    """Loose triangles: corners in space, normals and texture places."""

    def __init__(self, pos, nor, uv):
        self.pos, self.nor, self.uv = pos, nor, uv
        a, b, c = pos[:, 0], pos[:, 1], pos[:, 2]
        n = np.cross(b - a, c - a)
        self.area = np.linalg.norm(n, axis=1) / 2
        self.face = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        self.mid = pos.mean(1)

    def take(self, mask):
        return Soup(self.pos[mask], self.nor[mask], self.uv[mask])


def to_game(v):  # Blender's import: x, -z, y of the file
    x, y, z = v[..., 0], v[..., 2], -v[..., 1]
    return np.stack([(z - 1289) * S, (y + 984.5) * S, (-914.5 - x) * S], -1)


def soup_of(obj):
    me = obj.data
    me.calc_loop_triangles()
    loops = np.empty(len(me.loop_triangles) * 3, int)
    me.loop_triangles.foreach_get('loops', loops)
    corner = np.empty(len(me.loops), int)
    me.loops.foreach_get('vertex_index', corner)
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', co)
    no = np.empty(len(me.loops) * 3)
    me.corner_normals.foreach_get('vector', no)
    uv = np.empty(len(me.loops) * 2)
    me.uv_layers[0].data.foreach_get('uv', uv)
    m = np.array(obj.matrix_world)
    co = co.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]
    no = no.reshape(-1, 3) @ np.linalg.inv(m[:3, :3])
    game = np.stack([-no[:, 1], no[:, 2], -no[:, 0]], -1)
    game /= np.linalg.norm(game, axis=1, keepdims=True)
    return Soup(to_game(co)[corner[loops]].reshape(-1, 3, 3), game[loops].reshape(-1, 3, 3), uv.reshape(-1, 2)[loops].reshape(-1, 3, 2))


def islands(soup):
    """Number of the connected piece of each triangle."""
    _, ids = np.unique(np.round(soup.pos.reshape(-1, 3) * 1e4).astype(int), axis=0, return_inverse=True)
    ids = ids.reshape(-1, 3)
    label = np.arange(ids.max() + 1)
    while True:
        low = label[ids].min(1)
        new = label.copy()
        for k in range(3):
            np.minimum.at(new, ids[:, k], low)
        new = new[new]
        if (new == label).all():
            break
        label = new
    return np.unique(label[ids[:, 0]], return_inverse=True)[1]


files = {o.data.materials[0].name[:5]: soup_of(o) for o in bpy.data.objects if o.type == 'MESH'}
glass, inside, outer = files['Glass'], files['Inter'], next(v for k, v in files.items() if k not in ('Glass', 'Inter'))
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
for m in list(bpy.data.materials):
    bpy.data.materials.remove(m)

# ---------------------------------------------------------------- drawing tools
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fill(d, soft=0.002):
    """1 inside a shape whose signed distance is `d`."""
    return 1 - smooth(-soft, soft, d)


def rect(u, v, u0, u1, v0, v1, r=0.0):
    qx, qy = np.abs(u - (u0 + u1) / 2) - (u1 - u0) / 2 + r, np.abs(v - (v0 + v1) / 2) - (v1 - v0) / 2 + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def polyline(u, v, points):
    d = np.full(u.shape, 9.0)
    for (a, b), (c, e) in zip(points, points[1:]):
        t = np.clip(((u - a) * (c - a) + (v - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1)
        d = np.minimum(d, np.hypot(u - a - t * (c - a), v - b - t * (e - b)))
    return d


GRAIN = np.random.default_rng(78).random((64, 64, 64))


def noise(p, scale):
    q = p * scale + 100
    i = np.floor(q).astype(int)
    f = q - i
    f = f * f * (3 - 2 * f)
    out = 0
    for k in range(8):
        o = np.array([k & 1, k >> 1 & 1, k >> 2 & 1])
        w = np.prod(np.where(o, f, 1 - f), -1)
        j = (i + o) % 64
        out = out + w * GRAIN[j[..., 0], j[..., 1], j[..., 2]]
    return out


def clouds(p, scale):
    return (noise(p, scale) + noise(p, scale * 2.1) / 2 + noise(p, scale * 4.3) / 4 + noise(p, scale * 9) / 8) / 1.875


class Canvas:
    """The picture of a part: for each texel, the place and the direction on the car."""

    def __init__(self, soup, size):
        self.size = size
        self.at = np.zeros((size, size, 3))
        self.n = np.zeros((size, size, 3))
        self.on = np.zeros((size, size), bool)
        self.density = np.zeros((size, size))
        for t in range(len(soup.pos)):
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
            inside_ = (s >= 0) & (r >= 0) & (s + r <= 1)
            edge = 1.5 / np.sqrt(abs(det)) + 0.0
            near = (s >= -edge) & (r >= -edge) & (s + r <= 1 + edge)
            block = np.s_[y0:y1, x0:x1]
            put = inside_ | (near & ~self.on[block])
            w = np.stack([1 - s - r, s, r], -1)
            self.at[block][put] = (w @ soup.pos[t])[put]
            self.n[block][put] = soup.face[t]
            self.density[block][put] = np.sqrt(abs(det) / 2 / max(soup.area[t], 1e-9))
            self.on[block] |= inside_
        self.color = np.ones((size, size, 3)) * WHITE
        self.rough = np.full((size, size), 0.34)
        self.metal = np.zeros((size, size))
        self.height = np.zeros((size, size))

    def paint(self, mask, color=None, rough=None, metal=None, height=None):
        if color is not None:
            self.color += (np.asarray(color) - self.color) * mask[..., None]
        for name, value in (('rough', rough), ('metal', metal)):
            if value is not None:
                a = getattr(self, name)
                a += (value - a) * mask
        if height is not None:
            self.height += height * mask

    def groove(self, d, mask, width=0.0035, depth=0.004, dark=0.85):
        line = fill(np.abs(d) - width, 0.003) * mask
        self.paint(line * dark, (0.1, 0.105, 0.11), rough=0.7)
        self.height -= depth * fill(np.abs(d) - width, 0.004) * mask

    def normals(self):
        h = self.height * self.density
        up, right = np.gradient(h)
        n = np.stack([-right, -up, np.ones_like(h)], -1)
        return n / np.linalg.norm(n, axis=-1, keepdims=True) / 2 + 0.5


def grow(a, on, steps=12):
    """Carries the colours past the edges of the layout, against seams from afar."""
    a, on = a.copy(), on.copy()
    for _ in range(steps):
        total, count = np.zeros_like(a), np.zeros(on.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            s = np.roll(on, (dy, dx), (0, 1))
            total += np.roll(a, (dy, dx), (0, 1)) * s[..., None]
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


# ---------------------------------------------------------------- the body
def paint_body(c):
    x, y, z = c.at[..., 0], c.at[..., 1], c.at[..., 2]
    ax = np.abs(x)
    nx, ny, nz = c.n[..., 0], c.n[..., 1], c.n[..., 2]
    side = (np.abs(nx) > 0.45) * (ax > 0.6) * 1.0
    front = (nz > 0.4) * (z > 1.9) * 1.0
    back = (nz < -0.4) * (z < -2.35) * 1.0
    top = (ny > 0.55) * 1.0
    upper = (y > 0.84) * 1.0

    # Hidden faces: under the floor and in the arches.
    under = ((ny < -0.6) & (y < 0.98)) | ((ax < 0.62) & (y < 0.96) & (z < 1.95) & (z > -2.5) & (ny < 0.5)) | ((np.abs(nz) > 0.4) & (np.abs(nx) < 0.6) & (y < 0.95) & (z > -2.3) & (z < 1.99))
    c.paint(under * 1.0, (0.09, 0.085, 0.08), rough=0.9)

    # Roof: ribs along it, the gutter and its rivets.
    roof = top * (y > 1.9)
    c.paint(roof * (z < 0.25) * (z > -2.3) * (ax < 0.56), height=1.0 * 0.004 * smooth(0.35, 0.65, np.abs(((x / 0.112) % 1) - 0.5) * 2))
    c.groove(z - 0.29, roof, 0.003, 0.002, 0.5)
    hoop = ((np.abs(nx) > 0.45) & (z < 0.45)) | (back > 0)
    c.groove(y - 1.945, hoop * (y > 1.9), 0.003, 0.004, 0.75)
    along = np.where(back > 0, x, z)
    rivet = np.hypot(((along / 0.045) % 1 - 0.5) * 0.045, y - 1.962)
    c.paint(fill(rivet - 0.005, 0.002) * hoop, (0.5, 0.53, 0.54), height=0.002)

    # Side windows: a black rubber seal around each pair.
    for u0, u1 in ((-1.365, -0.50), (-2.336, -1.479)):
        d = rect(z, y, u0, u1, 1.483, 1.909, 0.05)
        c.paint(fill(d - 0.024) * side, BLACK, rough=0.6, height=0.004)
        c.paint(fill(np.abs(d - 0.024) - 0.002, 0.002) * side * 0.6, (0.2, 0.2, 0.2))
    # The pressed panel under them.
    d = np.abs(rect(z, y, -2.44, -0.40, 1.275, 1.99, 0.07))
    c.height -= 0.006 * fill(d - 0.006, 0.01) * side * (y < 1.93)
    c.paint(fill(d - 0.004, 0.01) * side * 0.3 * (y < 1.93), (0.3, 0.32, 0.33))

    # Front doors.
    door = [(0.72, 1.29), (0.80, 1.17), (0.82, 0.90), (0.74, 0.66), (-0.33, 0.66), (-0.345, 1.0), (-0.335, 1.92), (0.27, 1.90), (0.72, 1.29)]
    c.groove(polyline(z, y, door), side, 0.0045, 0.005)
    window = polyline(z, y, [(0.69, 1.315), (-0.225, 1.33), (-0.225, 1.825), (0.24, 1.815), (0.69, 1.315)])
    c.paint(fill(window - 0.02) * side, BLACK, rough=0.6)
    c.paint(fill(rect(z, y, -0.285, -0.125, 1.108, 1.172, 0.018)) * side, (0.16, 0.165, 0.17), rough=0.6, height=-0.004)
    c.paint(fill(np.hypot(z + 0.09, y - 1.14) - 0.009) * side, (0.35, 0.36, 0.37), metal=0.7)  # lock
    c.groove(y - 0.665, side * (z < 0.9) * (z > -1.0), 0.003, 0.003, 0.5)  # sill
    # Bonnet against the wings, wings against the front.
    c.groove(ax - 0.70, top * (z > 0.80) * (z < 2.05), 0.004, 0.004)
    c.groove(z - 0.80, top * (ax < 0.70) * (y > 1.2), 0.004, 0.004)
    cowl = top * (z < 0.795) * (z > 0.70) * (ax < 0.66) * (y < 1.45)
    c.paint(cowl, BLACK, rough=0.7)
    # Small things on the flanks.
    vent = rect(z, y, -2.45, -2.19, 1.135, 1.245, 0.012)
    c.paint(fill(vent) * side, BLACK, rough=0.5, height=-0.003)
    for k in range(3):
        c.paint(fill(rect(z, y, -2.435 + 0.081 * k, -2.366 + 0.081 * k, 1.15, 1.23, 0.004)) * side, (0.015, 0.015, 0.016), height=-0.006)
        for j in range(3):
            c.paint(fill(rect(z, y, -2.43 + 0.081 * k, -2.371 + 0.081 * k, 1.16 + 0.024 * j, 1.17 + 0.024 * j)) * side, (0.1, 0.1, 0.105), height=0.005)
    c.groove(rect(z, y, -0.80, -0.65, 0.865, 1.005, 0.025), side * (x < 0), 0.0035, 0.004)  # fuel flap
    c.paint(fill(np.hypot(z + 0.675, y - 0.935) - 0.008) * side * (x < 0), (0.25, 0.25, 0.26))
    marker = rect(z, y, 1.0, 1.07, 1.09, 1.135, 0.012)
    c.paint(fill(marker - 0.006) * side, (0.08, 0.08, 0.08), rough=0.4)
    c.paint(fill(marker) * side, (0.75, 0.16, 0.03), rough=0.15, height=0.004)

    # Rear doors: the split, the seals, the handle and the bar with the plate lamp.
    c.groove(x - 0.155, back * upper * (y < 1.93), 0.0045, 0.005)
    c.groove(rect(x, y, -0.735, 0.735, 0.875, 1.925, 0.05), back * upper, 0.0045, 0.005)
    for u0, u1 in ((0.197, 0.663), (-0.654, 0.11)):
        lean = 0.075 * np.clip((y - 1.37) / 0.52, 0, 1)
        d = np.maximum(rect(x, y, u0, u1, 1.37, 1.89, 0.03), ax - 0.668 + lean if u0 > 0 else -x - 0.655 + lean)
        c.paint(fill(d - 0.022) * back, BLACK, rough=0.6, height=0.003)
    c.paint(fill(rect(x, y, 0.20, 0.32, 1.205, 1.262, 0.015)) * back, (0.17, 0.175, 0.18), rough=0.6, height=-0.004)
    c.paint(fill(np.hypot(x - 0.245, y - 1.165) - 0.01) * back, (0.33, 0.34, 0.35), metal=0.7)
    for v in (1.12, 1.70):
        for s in (1, -1):
            c.paint(fill(rect(s * x, y, 0.725, 0.765, v, v + 0.085, 0.008)) * back, (0.55, 0.58, 0.6), height=0.006)
            c.paint(fill(np.abs(rect(s * x, y, 0.725, 0.765, v, v + 0.085, 0.008)) - 0.002) * back * 0.7, (0.2, 0.2, 0.2))

    # Front face: grille, frame and lamps.
    grille = rect(x, y, -0.468, 0.468, 0.893, 1.09, 0.022)
    c.groove(grille - 0.035, front * upper, 0.003, 0.003, 0.6)
    c.paint(fill(grille) * front * upper, (0.03, 0.031, 0.033), rough=0.55)
    slat = smooth(0.5, 0.72, np.abs(((y - 0.893) / 0.0657) % 1 - 0.5) * 2)
    c.paint(fill(grille + 0.012) * front * upper * (1 - slat), (0.125, 0.128, 0.132), rough=0.5, height=0.014)
    comb = smooth(0.7, 0.9, np.abs((x / 0.022) % 1 - 0.5) * 2)
    c.paint(fill(grille + 0.012) * front * upper * slat * comb * 0.6, (0.1, 0.1, 0.1))
    lamp = (z > 1.80) & (ax > 0.485) & (y > 0.885) & (y < 1.135) & (z < 2.185)
    c.paint(lamp * 1.0, (0.80, 0.82, 0.83), rough=0.16, metal=0.8)
    flute = smooth(0.55, 0.85, np.abs((ax / 0.016) % 1 - 0.5) * 2) * (np.hypot(ax - 0.575, y - 0.995) > 0.08)
    c.paint(lamp * (0.12 + 0.3 * flute), (0.22, 0.23, 0.24), height=0.002)
    c.paint(lamp * fill(np.abs(ax - 0.757) - 0.004), (0.1, 0.1, 0.1), metal=0.0)
    c.paint(lamp * smooth(0.758, 0.764, ax) * 0.92, (0.86, 0.36, 0.05), rough=0.25, metal=0.0)
    c.paint(((z > 1.98) & (y > 0.84) & (y < 0.888) & (nz > 0.3)) * 1.0, WHITE)

    # Bumpers: black, grained, worn on the edges.
    bumper = ((z > 1.87) & (y < 0.866) & (ax < 0.95) & ~((nz > 0.45) & (z < 2.21) & (y > 0.835))) | ((z < -2.33) & (y < 0.829) & ((nz < -0.3) | (y < 0.75) | (z < -2.6)))
    c.paint(bumper * 1.0, (0.055, 0.056, 0.058), rough=0.62)
    c.paint(bumper * smooth(0.55, 0.75, clouds(c.at, 9)) * 0.5, (0.13, 0.12, 0.105), rough=0.8)
    intake = fill(rect(x, y, -0.43, 0.43, 0.665, 0.765, 0.02)) * (nz > 0.5) * (z > 2.25) * bumper
    c.paint(intake, (0.02, 0.02, 0.021), rough=0.8)
    mesh = smooth(0.5, 0.8, np.abs(((x + (y - 0.7) * 0.8) / 0.03) % 1 - 0.5) * 2)
    c.paint(intake * mesh, (0.085, 0.087, 0.09), height=0.006)
    fog = np.hypot(ax - 0.71, y - 0.695)
    ahead = (z > 2.15) * bumper
    c.paint(fill(fog - 0.062) * ahead, (0.5, 0.52, 0.54), rough=0.2, metal=0.9)
    c.paint(fill(fog - 0.052) * ahead, (0.13, 0.14, 0.15), rough=0.08, metal=0.3)
    c.paint(fill(fog - 0.02) * ahead, (0.5, 0.5, 0.48), rough=0.1, metal=0.6)
    step = fill(rect(x, z, -0.30, 0.30, -2.80, -2.63)) * (ny > 0.5) * (z < -2.6) * (y < 0.8)
    c.paint(step, (0.36, 0.36, 0.35), rough=0.45, metal=0.8, height=0.002)

    # Dust, thicker low down and behind the wheels.
    dust = clouds(c.at, 3.2) * 0.6 + clouds(c.at, 17) * 0.4
    low = smooth(1.25, 0.55, y) * (0.35 + 0.65 * smooth(0.35, 0.65, dust))
    behind = np.exp(-((z - 0.93) / 0.28) ** 2) + np.exp(-((z + 2.1) / 0.3) ** 2) + 0.6 * back
    amount = np.clip(low * (0.42 + 0.4 * np.clip(behind, 0, 1)), 0, 0.8) * (~under) * (1 - 0.65 * bumper)
    c.paint(amount, (0.50, 0.42, 0.32), rough=0.85)
    c.paint(smooth(0.52, 0.72, clouds(c.at, 6)) * 0.10 * (~under), (0.45, 0.41, 0.35), rough=0.6)
    c.paint(clouds(c.at * np.array([1, 0.12, 1]), 22) * 0.10 * side, (0.42, 0.40, 0.37))  # streaks


# ---------------------------------------------------------------- building
def blender(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)


def material(name, color=(1, 1, 1), rough=0.5, metal=0.0, pictures=None, alpha=None, both=True):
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
    if pictures:
        def node(image):
            n = nodes.new('ShaderNodeTexImage')
            n.image = image
            return n
        links.new(node(pictures['color']).outputs['Color'], shader.inputs['Base Color'])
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
    """One vertex per place, the normals and layout of the file on the corners."""
    keys, ids = np.unique(np.round((soup.pos.reshape(-1, 3) - origin) * 1e5).astype(int), axis=0, return_inverse=True)
    faces = ids.reshape(-1, 3)
    good = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])
    me = bpy.data.meshes.new(name)
    me.from_pydata(blender(keys / 1e5).tolist(), [], faces[good].tolist())
    layer = me.uv_layers.new(name='UVMap')
    layer.data.foreach_set('uv', soup.uv[good].ravel())
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    me.normals_split_custom_set(blender(soup.nor[good].reshape(-1, 3)).tolist())
    me.update()
    return me


def place(name, me, parent=None, at=(0, 0, 0), turn=None):
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = blender(at).tolist()
    if turn is not None:
        o.rotation_euler = turn
    o.parent = parent
    return o


def box(name, center, size, mat, bevel=0.0, turn=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(size[0], size[2], size[1]), verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', profile=0.6)
    if turn:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(turn, 3, 'Z'), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    if bevel:
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
        me.set_sharp_from_angle(angle=0.7)
    return place(name, me, at=center)


def lens(name, center, radius, depth, mat, turn=0.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=10, radius=radius)
    bmesh.ops.scale(bm, vec=(1, 1, depth / radius), verts=bm.verts)
    bmesh.ops.rotate(bm, matrix=Matrix.Rotation(turn, 3, 'Z') @ Matrix.Rotation(np.pi / 2, 3, 'X'), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    return place(name, me, at=center)


def ring(name, center, a, b, thick, mat, steps=28):
    """An ellipse of the badge, upright, facing the front."""
    t = np.linspace(0, 2 * np.pi, steps, endpoint=False)
    points, faces = [], []
    for k in t:
        out = np.array([np.cos(k) / a, np.sin(k) / b])
        out /= np.linalg.norm(out)
        c = np.array([a * np.cos(k), b * np.sin(k)])
        for r, dz in ((thick, 0), (0, 0.006), (-thick, 0)):
            points.append([c[0] + out[0] * r, c[1] + out[1] * r, dz])
    for i in range(steps):
        j = (i + 1) % steps
        for k in range(2):
            faces.append((3 * i + k, 3 * j + k, 3 * j + k + 1, 3 * i + k + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(blender(points).tolist(), [], faces)
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    return place(name, me, at=center)


# Sort the pieces of the file.
number = islands(inside)
pieces = [np.where(number == k)[0] for k in range(number.max() + 1)]
centers = [inside.pos[p].reshape(-1, 3) for p in pieces]
centers = [(p.min(0) + p.max(0)) / 2 for p in centers]
wheels = [k for k, p in enumerate(pieces) if len(p) == 1288]
nuts = {w: [k for k, p in enumerate(pieces) if len(p) == 80 and np.linalg.norm(centers[k] - centers[w]) < 0.2] for w in wheels}
handwheel = next(k for k, p in enumerate(pieces) if len(p) == 320)
cabin = [k for k in range(len(pieces)) if k != handwheel and k not in wheels and not any(k in n for n in nuts.values())]

body_all = outer
number = islands(body_all)
main = np.bincount(number).argmax()
shell, mirrors = body_all.take(number == main), body_all.take(number != main)
canvas = Canvas(shell, SIZE)
paint_body(canvas)
flip = np.sign((shell.uv[:, 1, 0] - shell.uv[:, 0, 0]) * (shell.uv[:, 2, 1] - shell.uv[:, 0, 1]) - (shell.uv[:, 2, 0] - shell.uv[:, 0, 0]) * (shell.uv[:, 1, 1] - shell.uv[:, 0, 1]))
print('mirrored layout', (flip < 0).sum(), 'of', len(flip))

grey = material('Plastique', BLACK, 0.55)
chrome = material('Chrome', (0.77, 0.78, 0.79), 0.2, 0.9)
steel = material('Chassis', (0.12, 0.12, 0.125), 0.7, 0.2)
red = material('Feux_red_light', (0.55, 0.02, 0.02), 0.15)
# Apart from the lamps, whose middle carries the glow in the game (src/lights.ts).
stop = material('Feux_stop', (0.55, 0.02, 0.02), 0.15)
reflex = material('Reflecteur', (0.5, 0.02, 0.02), 0.2)
clear = material('Feux_blanc', (0.82, 0.83, 0.83), 0.15)
amber = material('Clignotant', (0.85, 0.36, 0.05), 0.15)
bulbs = material('Phare_blanc', (0.88, 0.9, 0.91), 0.1, 0.2)
panes = material('Vitres', (0.36, 0.40, 0.41), 0.05, alpha=0.27)
plain = material('Carrosserie_draft')

shell_object = place('body', mesh_of('body', shell, plain))
panes_object = place('panes', mesh_of('panes', glass, panes))

# Mirrors: black, with a bright glass at the back.
looking = (mirrors.face[:, 2] < -0.7) & (mirrors.mid[:, 1] > 1.36)
place('mirrors', mesh_of('mirrors', mirrors.take(~looking), grey))
place('mirror_glass', mesh_of('mirror_glass', mirrors.take(looking), chrome))

# ---- wheels: one tyre and one rim, shown five times
front_left = min(wheels, key=lambda k: np.linalg.norm(centers[k] - (0.76, 0.4, 1.49)))
hub = centers[front_left]
one = inside.take(pieces[front_left])
far = np.hypot(one.pos[..., 1] - hub[1], one.pos[..., 2] - hub[2])
is_rim = (far < 0.226).all(1)
tyre, rim = one.take(~is_rim), one.take(is_rim)
BLOCKS = 14  # the pattern comes back so many times around the wheel
angle = np.arctan2(tyre.pos[..., 1] - hub[1], tyre.pos[..., 2] - hub[2]) / (2 * np.pi)
angle = angle[:, :1] + (angle - angle[:, :1] + 0.5) % 1 - 0.5
radius = np.hypot(tyre.pos[..., 1] - hub[1], tyre.pos[..., 2] - hub[2])
around = np.arctan2(tyre.pos[..., 0] - hub[0], radius - 0.315)
tyre.uv = np.stack([angle * BLOCKS, around / (2 * np.pi) + 0.5], -1)
rim.uv = np.stack([(rim.pos[..., 2] - hub[2]) / 0.48 + 0.5, (rim.pos[..., 1] - hub[1]) / 0.48 + 0.5], -1)


def tyre_pictures(size=512):
    v, u = np.mgrid[0:size, 0:size] / size + 0.5 / size
    a = (v - 0.5) * 360  # degrees around the section, 0 in the middle of the tread
    s = np.abs(a)
    zig = 0.10 * np.abs(((u * 2) % 1) - 0.5) * 2
    h = np.zeros((size, size))
    tread = 1 - smooth(50, 54, s)
    across = a / 52  # -1..1 over the tread
    lane = np.zeros((size, size))
    for g in (-0.56, -0.19, 0.19, 0.56):
        lane = np.maximum(lane, 1 - smooth(0.035, 0.065, np.abs(across - g - (zig - 0.05))))
    row = np.floor((across + 0.93) / 0.37)
    cut = np.abs(((u * 2 + 0.5 * (row % 2) + 0.18 * across) % 1) - 0.5) * 2
    lane = np.maximum(lane, smooth(0.80, 0.88, cut))
    sipe = (1 - smooth(0.012, 0.03, np.abs(((u * 8 + 0.6 * across) % 1) - 0.5))) * 0.35
    h += tread * (1 - np.maximum(lane, sipe))
    # Shoulder blocks, then the plain wall with a few raised rings.
    shoulder = smooth(50, 54, s) * (1 - smooth(68, 72, s))
    h += shoulder * (1 - smooth(0.62, 0.72, np.abs(((u * 2 + 0.25 * np.sign(a)) % 1) - 0.5) * 2))
    wall = smooth(68, 72, s)
    rings = sum(np.exp(-((s - k) / 1.3) ** 2) for k in (78, 100, 128))
    letters = (np.abs(s - 114) < 7) * (np.sin(u * 2 * np.pi * 5) * np.sin(s * 0.9) > 0.15)
    h += wall * (0.55 + 0.12 * rings + 0.07 * letters)
    p = np.stack([np.cos(2 * np.pi * u) * 0.4, np.sin(2 * np.pi * u) * 0.4, a / 60], -1)
    dust = clouds(p, 5)
    color = np.ones((size, size, 3)) * 0.115
    color += (np.array((0.34, 0.29, 0.23)) - color) * (np.clip((1 - h) * 0.45 * tread + shoulder * 0.12 + 0.35 * wall * smooth(0.4, 0.7, dust), 0, 1))[..., None]
    color *= (0.55 + 0.45 * smooth(0, 0.6, h))[..., None]
    up, right = np.gradient(h * 0.011)
    n = np.stack([-right / (2 * np.pi * 0.4 / BLOCKS / size), -up / (0.62 / size), np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return {'color': picture('tyre_color', color), 'normal': picture('tyre_normal', n / 2 + 0.5, True)}


def rim_pictures(size=512):
    v, u = (np.mgrid[0:size, 0:size] / size + 0.5 / size - 0.5) * 0.48
    r, t = np.hypot(u, v), np.arctan2(v, u)
    p = np.stack([u, v, np.zeros_like(u)], -1)
    color = np.ones((size, size, 3)) * (0.60, 0.605, 0.60)
    shade = 1 - 0.55 * np.exp(-((r - 0.175) / 0.014) ** 2) - 0.35 * np.exp(-((r - 0.075) / 0.01) ** 2) + 0.15 * np.exp(-((r - 0.205) / 0.01) ** 2)
    color *= shade[..., None]
    sector = (t / (2 * np.pi) * 8) % 1 - 0.5
    hole = np.hypot((r - 0.148) / 0.016, sector * 2 * np.pi / 8 * 0.148 / 0.024)
    color *= 1 - 0.85 * fill(hole - 1, 0.12)[..., None]
    grime = smooth(0.42, 0.7, clouds(p, 16)) * 0.32 + 0.12
    color += (np.array((0.33, 0.27, 0.20)) - color) * grime[..., None]
    color += (np.array((0.05, 0.05, 0.052)) - color) * fill(r - 0.052, 0.003)[..., None]
    return {'color': picture('rim_color', color)}


rubber = material('Pneus', rough=0.88, pictures=tyre_pictures())
rubber.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.88
alloy = material('Jantes', rough=0.42, metal=0.65, pictures=rim_pictures())
tyre_mesh, rim_mesh = mesh_of('tyre', tyre, rubber, hub), mesh_of('rim', rim, alloy, hub)
nut = Soup(*(np.concatenate([getattr(inside.take(pieces[k]), f) for k in nuts[front_left]]) for f in ('pos', 'nor', 'uv')))
nut_mesh = mesh_of('nuts', nut, grey, hub)
for w in wheels:
    c = centers[w]
    if c[2] < -2.4:  # the spare, leaning on the right rear door, its outside to the back
        points = inside.pos[pieces[w]].reshape(-1, 3) - c
        lean = np.linalg.eigh(points.T @ points)[1][:, 0]
        lean *= -np.sign(lean[2])
        frame = Vector((1, 0, 0)).rotation_difference(Vector(blender(lean)))
        holder = place('spare', None, at=c, turn=frame.to_euler())
        parent, turn = holder, None
    else:
        holder = place(f"wheel_{'F' if c[2] > 0 else 'R'}{'L' if c[0] > 0 else 'R'}", None, at=c)
        parent, turn = holder, None if c[0] > 0 else (0, 0, np.pi)
    for name, me in (('tyre', tyre_mesh), ('rim', rim_mesh), ('nuts', nut_mesh)):
        place(f'{holder.name}_{name}', me, parent, turn=turn)

# ---- what the file does not have
for z in (1.49, -1.49):
    box('axle', (0, 0.4, z), (1.3, 0.085, 0.085), steel, 0.02)
    box('differential', (-0.12, 0.4, z), (0.24, 0.21, 0.23), steel, 0.06)
    for s in (1, -1):
        box('spring', (s * 0.5, 0.43, z), (0.07, 0.035, 0.78), steel)
box('pipe', (-0.5, 0.515, -2.5), (0.055, 0.055, 0.5), steel, 0.02)
for s in (1, -1):
    lens('bulb', (s * 0.575, 0.995, 2.142), 0.07, 0.014, bulbs, s * 0.2)
    box('handle', (s * 0.845, 1.146, -0.205), (0.022, 0.026, 0.135), chrome, 0.008)
    # Rear lamps: a dark housing on the corner, the lenses in it.
    box('lamp_housing', (s * 0.775, 1.0, -2.615), (0.135, 0.31, 0.12), grey, 0.012)
    box('lamp_red', (s * 0.775, 0.935, -2.672), (0.105, 0.075, 0.014), red, 0.004)
    box('lamp_amber', (s * 0.775, 1.105, -2.672), (0.105, 0.06, 0.014), material('Feux_fume', (0.12, 0.05, 0.03), 0.12) if s > 0 else bpy.data.materials['Feux_fume'], 0.004)
    box('lamp_white', (s * 0.775, 0.873, -2.672), (0.105, 0.032, 0.014), clear, 0.004)
    box('reflector', (s * 0.60, 0.638, -2.80), (0.16, 0.065, 0.014), reflex, 0.004)
    box('wiper', (s * 0.30 + 0.05, 1.405, 0.80), (0.46, 0.012, 0.012), grey, turn=0.06 * s)
box('high_lamp', (0, 1.985, -2.44), (0.36, 0.04, 0.045), grey, 0.01)
box('high_lens', (0, 1.985, -2.466), (0.32, 0.02, 0.008), stop, 0.002)
box('plate_bar', (0.42, 1.045, -2.672), (0.27, 0.075, 0.022), grey, 0.012)
box('plate_bar_face', (0.42, 1.052, -2.686), (0.225, 0.042, 0.01), material('Carrosserie_barre', WHITE, 0.4), 0.004)
badge = (0, 0.992, 2.197)
ring('badge', badge, 0.072, 0.049, 0.007, chrome)
ring('badge_in', (0, 0.992, 2.198), 0.021, 0.045, 0.006, chrome, 20)
ring('badge_top', (0, 1.013, 2.199), 0.05, 0.021, 0.006, chrome, 20)

# ---- cabin
seats, rest = [k for k in cabin if centers[k][1] < 1.75 and len(pieces[k]) in (94, 86, 50, 32, 108)], None
cab = Soup(*(np.concatenate([getattr(inside.take(pieces[k]), f) for k in cabin]) for f in ('pos', 'nor', 'uv')))
kind = np.concatenate([np.full(len(pieces[k]), 1 if k in seats else 2 if centers[k][1] > 1.9 else 0) for k in cabin])
trim = material('Interieur_draft')
cab_object = place('cabin', mesh_of('cabin', cab, trim))
helm = inside.take(pieces[handwheel])
points = helm.pos.reshape(-1, 3) - centers[handwheel]
axis = np.linalg.eigh(points.T @ points)[1][:, 0]
axis *= -np.sign(axis[2])
helm_object = place('handwheel', mesh_of('handwheel', helm, material('Interieur', (0.1, 0.1, 0.105), 0.7), centers[handwheel]), at=centers[handwheel])
helm_object['axis'] = [float(a) for a in axis]
bpy.context.view_layer.objects.active = cab_object
cab_object.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004)
bpy.ops.object.mode_set(mode='OBJECT')
cab_object.select_set(False)

# ---------------------------------------------------------------- soft shadows, computed by Blender
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
world = bpy.data.worlds.new('world')
scene.world = world
world.light_settings.distance = 0.7


def shadows(obj, size):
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


panes_object.hide_render = True
ao = shadows(shell_object, 1024).repeat(2, 0).repeat(2, 1)
ao = (ao + np.roll(ao, 1, 0) + np.roll(ao, 1, 1) + np.roll(ao, (1, 1), (0, 1))) / 4
canvas.color *= (0.38 + 0.62 * smooth(0.05, 0.95, ao))[..., None]
on = canvas.on
body = material('Carrosserie_blanche', both=True, pictures={
    'color': picture('body_color', grow(canvas.color, on)),
    'normal': picture('body_normal', grow(canvas.normals(), on), True),
    'orm': picture('body_orm', grow(np.stack([np.ones_like(ao), canvas.rough, canvas.metal], -1), on), True),
})
shell_object.data.materials[0] = body

dark = shadows(cab_object, 1024)
laid = np.empty(len(cab_object.data.loops) * 2)
cab_object.data.uv_layers[0].data.foreach_get('uv', laid)
order = np.empty(len(cab_object.data.loops), int)
cab_object.data.loops.foreach_get('vertex_index', order)
where = np.array([v.co for v in cab_object.data.vertices])
where = np.stack([where[:, 0], where[:, 2], -where[:, 1]], -1)[order].reshape(-1, 3, 3)
sheet = Soup(where, where * 0, laid.reshape(-1, 3, 2))
painted = Canvas(sheet, 1024)
centre = cab.mid
base = np.zeros((1024, 1024, 3))
for value, color in ((0, (0.24, 0.245, 0.25)), (1, (0.33, 0.325, 0.31)), (2, (0.62, 0.61, 0.58))):
    chosen = kind == value
    part = Canvas(Soup(sheet.pos[chosen[:len(sheet.pos)]], sheet.nor[chosen[:len(sheet.pos)]], sheet.uv[chosen[:len(sheet.pos)]]), 1024) if len(chosen) == len(sheet.pos) else None
    if part is None:
        raise SystemExit('The cabin lost triangles')
    base[part.at.any(-1)] = color
base *= (0.9 + 0.2 * clouds(painted.at, 30))[..., None] * (0.35 + 0.65 * dark)[..., None]
cab_object.data.materials[0] = material('Interieur_cabine', rough=0.85, pictures={'color': picture('cabin_color', grow(base, painted.at.any(-1)))})
panes_object.hide_render = False

# ---------------------------------------------------------------- saving
if BLEND != '-':
    bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_extras=True, export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')

if SHOTS != '-':
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy, sun.angle = 3.2, 0.1
    lamp = bpy.data.objects.new('sun', sun)
    lamp.rotation_euler = (0.75, 0.25, 2.6)
    bpy.context.collection.objects.link(lamp)
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.72, 0.74, 0.76, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    floor = bpy.data.meshes.new('floor')
    floor.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)])
    floor.materials.append(material('floor', (0.8, 0.8, 0.8), 0.9))
    place('floor', floor)
    eye = bpy.data.objects.new('eye', bpy.data.cameras.new('eye'))
    bpy.context.collection.objects.link(eye)
    scene.camera = eye
    eye.data.lens = 55
    scene.render.resolution_x, scene.render.resolution_y = 1100, 680
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'
    for name, spot, aim in (('rear', (4.9, 3.6, -7.2), (0, 0.95, -0.3)), ('front', (-4.6, 2.2, 7.4), (0, 0.95, 0.2)), ('side', (9.5, 1.5, -0.2), (0, 1.0, -0.2)), ('nose', (0.9, 1.5, 6), (0, 0.9, 2)), ('tail', (0.6, 1.6, -6.8), (0, 1.1, -2))):
        eye.location = blender(spot).tolist()
        eye.rotation_euler = (Vector(blender(aim)) - eye.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = f'{SHOTS}\\{name}.png'
        bpy.ops.render.render(write_still=True)
