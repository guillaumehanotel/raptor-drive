"""The Land Cruiser 78 Troop Carrier, entirely modelled, painted and lit by script, from photographs of a travel car.

    node tools/build-landcruiser.mjs && node tools/pack-cars.mjs

troopy.py holds the vehicle, expedition.py what is mounted on it, kit.py the tools.
"""
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy
import numpy as np
from mathutils import Vector

import expedition
import troopy
from kit import KINDS, Canvas, blender, clouds, fill, grow, join, material, mesh_of, noise, picture, place, rect, shadows, smooth, turn, unfold
from troopy import AXLE, HUB, TRACK, WHEEL_AT, WHEEL_AXIS, nose, parts

OUT, BLEND, SHOTS, SHEETS, *FLAGS = sys.argv[sys.argv.index('--') + 1:]
DRAFT = 'draft' in FLAGS  # plain colours, for a quick look at the shapes
BLOCKS = 18  # the pattern of a tyre comes back so many times around it

#        colour, roughness, metal
PAINTS = {
    'white': ((0.80, 0.815, 0.81), 0.30, 0), 'plastic': ((0.082, 0.084, 0.088), 0.62, 0), 'gloss': ((0.040, 0.041, 0.043), 0.28, 0), 'dark': ((0.018, 0.018, 0.019), 0.9, 0),
    'rubber': ((0.045, 0.046, 0.048), 0.8, 0), 'steel': ((0.066, 0.068, 0.071), 0.48, 0.15), 'red_steel': ((0.50, 0.06, 0.05), 0.45, 0.2), 'alu': ((0.70, 0.71, 0.72), 0.34, 0.9), 'rope': ((0.20, 0.13, 0.10), 0.9, 0),
    'grip': ((0.10, 0.10, 0.103), 0.75, 0), 'tent': ((0.066, 0.068, 0.072), 0.46, 0.1), 'fabric': ((0.075, 0.077, 0.081), 0.82, 0), 'strap': ((0.040, 0.040, 0.042), 0.9, 0), 'tape': ((0.43, 0.075, 0.105), 0.38, 0),
    'ram': ((0.075, 0.077, 0.081), 0.60, 0), 'orange': ((0.83, 0.29, 0.075), 0.52, 0), 'canvas': ((0.315, 0.315, 0.245), 0.92, 0), 'can': ((0.80, 0.79, 0.73), 0.42, 0), 'blade': ((0.40, 0.40, 0.39), 0.42, 0.7),
    'rim': ((0.105, 0.107, 0.112), 0.42, 0.45), 'lip': ((0.20, 0.20, 0.205), 0.38, 0.6), 'cap': ((0.055, 0.056, 0.058), 0.45, 0.1), 'disc': ((0.33, 0.32, 0.31), 0.45, 0.8), 'well': ((0.030, 0.030, 0.031), 0.85, 0),
    'lining': ((0.60, 0.59, 0.56), 0.85, 0), 'card': ((0.33, 0.33, 0.325), 0.8, 0), 'dash': ((0.185, 0.188, 0.195), 0.72, 0), 'liner': ((0.68, 0.67, 0.64), 0.95, 0), 'carpet': ((0.13, 0.13, 0.132), 0.95, 0),
    'seat': ((0.30, 0.30, 0.295), 0.9, 0), 'screen': ((0.035, 0.045, 0.055), 0.15, 0), 'wood': ((0.56, 0.46, 0.34), 0.7, 0), 'tyre': ((0.1, 0.1, 0.1), 0.88, 0), 'glass': ((0.5, 0.5, 0.5), 0.2, 0),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
cards = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):  # the graphics card when there is one, several times faster
    try:
        cards.compute_device_type = kind
        cards.get_devices()
    except TypeError:
        continue
    if any(d.type == kind for d in cards.devices):
        for d in cards.devices:
            d.use = d.type == kind
        scene.cycles.device = 'GPU'
        break
world = bpy.data.worlds.new('world')
scene.world = world
world.light_settings.distance = 0.7

troopy.build()
expedition.build()
FRONT_LEFT = np.array([TRACK, HUB, AXLE])
parts['gear'].append(troopy.build_rim().moved(FRONT_LEFT))
helm = troopy.build_helm()
parts['cabin'].append(helm.moved(WHEEL_AT))
helm_mark = len(helm)
WHEEL_KINDS = ('rim', 'lip', 'cap', 'disc', 'well')


# ---------------------------------------------------------------- painting
def ground(c):
    for name, (color, rough, metal) in PAINTS.items():
        m = c.of(name)
        if m.any():
            c.color[m], c.rough[m], c.metal[m] = color, rough, metal
    return c.at[:, 0], c.at[:, 1], c.at[:, 2]


def spread(a):
    """A light blur, against the grain of the baked shadows."""
    for axis in (0, 1):
        a = (np.roll(a, 1, axis) + 2 * a + np.roll(a, -1, axis)) / 4
    return a


def dust(c, most, lying, color=(0.52, 0.43, 0.32)):
    """Sand of the tracks: low on the car, behind the wheels, on what lies flat."""
    x, y, z = c.at.T
    patches = clouds(c.at, 3.2) * 0.6 + clouds(c.at, 17) * 0.4
    low = smooth(1.15, 0.50, y) * (0.30 + 0.70 * smooth(0.36, 0.64, patches))
    behind = np.exp(-((z - 0.93) / 0.26) ** 2) + np.exp(-((z + 2.08) / 0.30) ** 2) + 0.7 * smooth(-2.4, -2.7, z)
    flat = smooth(0.55, 0.95, c.n[:, 1]) * lying * smooth(0.30, 0.62, patches)
    amount = np.clip(low * (0.22 + 0.34 * np.clip(behind, 0, 1)) + flat, 0, 0.8) * most
    c.paint(amount, color, rough=0.88)
    c.paint(smooth(0.55, 0.75, clouds(c.at, 6)) * 0.03 * most, (0.45, 0.41, 0.35), rough=0.6)


def paint_body(c):
    x, y, z = ground(c)
    ax, side = np.abs(x), (np.abs(c.n[:, 0]) > 0.55) & (np.abs(x) > 0.6)
    # The burgundy band along the lip of the bonnet and over the wings.
    w = z + (2.185 - np.interp(ax, nose.x, nose.z)) * smooth(1.1, 2.1, z + 0.04)
    band = fill(np.abs(w - 2.088) - 0.044, 0.0015) * (c.n[:, 1] > 0.25) * (y > 1.02) * (ax < 0.735)
    c.paint(band, PAINTS['tape'][0], rough=0.4, height=0.0005)
    # The panel pressed around the rear windows.
    d = np.abs(rect(z, y, -2.44, -0.395, 1.262, 2.05, 0.07))
    c.height -= 0.005 * fill(d - 0.004, 0.012) * side * (z < -0.3) * (y < 1.93)
    # Lines of the fuel flap (right) and a jack point under each door.
    flap = np.abs(rect(z, y, -2.262, -2.078, 0.868, 1.030, 0.022))
    line = fill(flap - 0.0022, 0.0016) * side * (x < 0)
    c.paint(line * 0.85, (0.10, 0.10, 0.11), rough=0.8, height=-0.003)
    dust(c, 0.8, 0.10)
    streaks = clouds(c.at * np.array([1, 0.10, 1]), 26)
    c.paint(smooth(0.55, 0.90, streaks) * 0.05 * side, (0.42, 0.39, 0.35))


def paint_gear(c):
    x, y, z = ground(c)
    p = c.at
    fine = noise(p, 420)
    grain = c.of('plastic', 'ram', 'grip', 'cap')
    c.height += (fine - 0.5) * 0.0007 * grain
    c.color *= (1 + 0.25 * (clouds(p, 14) - 0.5) * grain)[:, None]
    # Sun-bleached and scuffed plastic, worn powder coating.
    c.paint(smooth(0.56, 0.78, clouds(p, 11)) * 0.35 * c.of('plastic', 'ram'), (0.17, 0.168, 0.16), rough=0.75)
    c.paint(smooth(0.62, 0.70, clouds(p * np.array([1, 3, 1]), 30)) * 0.30 * c.of('steel', 'tent'), (0.17, 0.165, 0.16), rough=0.6)
    c.color *= (1 + 0.10 * smooth(-0.2, 0.9, c.n[:, 1]) * c.of('tent', 'steel', 'fabric'))[:, None]
    # Ribs of the snorkel head.
    ram = c.of('ram')
    around = np.arctan2(z - 0.45, -x - 0.803)
    c.paint(ram * (y > 1.985) * smooth(0.2, 0.6, np.sin(around * 24)), (0.030, 0.031, 0.033), height=-0.004)
    # Woven and folded materials.
    soft = c.of('fabric', 'canvas')
    folds = clouds(p * np.array([1, 0.55, 1]), 16)
    c.height += soft * (0.0095 * (folds - 0.5) + 0.0012 * (fine - 0.5))
    c.color *= (1 + soft * (0.55 * (folds - 0.5) + 0.20 * (fine - 0.5)))[:, None]
    olive = c.of('canvas')
    c.paint(olive * smooth(0.50, 0.75, clouds(p, 5)) * 0.35, (0.40, 0.385, 0.30))
    c.paint(olive * smooth(0.95, 0.68, y) * 0.35, (0.42, 0.37, 0.28))
    seam = np.minimum(np.abs(np.abs(x + 0.425) - 0.33), np.abs(y - 0.80))
    c.paint(olive * fill(seam - 0.0025, 0.002) * (z < -3.12) * 0.5, (0.16, 0.16, 0.12), height=-0.002)
    c.height += c.of('strap') * 0.0012 * (np.sin((x + y + z) * 2 * np.pi / 0.006) > 0)
    # Boards: faded edges, sand in the grooves.
    orange = c.of('orange')
    c.paint(orange * smooth(0.45, 0.75, clouds(p, 8)) * 0.35, (0.72, 0.36, 0.17), rough=0.7)
    c.paint(orange * smooth(0.958, 0.952, x) * (x > 0.945) * 0.45, (0.46, 0.20, 0.09))
    # Jerrycan, stained; steel of the shovel, rusted.
    c.paint(c.of('can') * smooth(0.45, 0.72, clouds(p, 9)) * 0.55, (0.55, 0.49, 0.38), rough=0.7)
    c.paint(c.of('blade', 'disc') * smooth(0.52, 0.70, clouds(p, 24)) * 0.35, (0.33, 0.24, 0.17), rough=0.8, metal=0.3)
    c.height += c.of('grip') * 0.003 * (np.abs(np.sin(x * 2 * np.pi / 0.03) * np.sin(z * 2 * np.pi / 0.03)) > 0.45)
    c.paint(c.of('rope') * (np.sin((x * 3 + np.arctan2(y - 0.648, z - 2.318) * 0.02) * 2 * np.pi / 0.02) > 0) * 0.5, (0.10, 0.07, 0.06))
    away = 0.75 - 0.55 * c.of('dark', 'well', 'gloss', 'rubber') - 0.35 * c.of('orange', 'can', 'tape')
    dust(c, away, 0.26)
    wheel = c.of(*WHEEL_KINDS)
    c.paint(wheel * (0.05 + 0.15 * smooth(0.42, 0.70, clouds(p, 15))), (0.40, 0.33, 0.25), rough=0.85)


def paint_cabin(c):
    x, y, z = ground(c)
    fine = noise(c.at, 380)
    c.height += (fine - 0.5) * 0.0008 * c.of('dash', 'seat', 'carpet', 'liner', 'card', 'grip')
    c.color *= (1 + (fine - 0.5) * 0.22 * c.of('seat', 'carpet', 'liner'))[:, None]
    # Lighter middle and seams of the seats.
    seat = c.of('seat')
    off = np.abs(np.abs(x) - 0.41)
    c.paint(seat * fill(off - 0.150, 0.004), (0.42, 0.41, 0.385))
    c.paint(seat * fill(np.abs(off - 0.150) - 0.0022, 0.002) * 0.8, (0.12, 0.12, 0.12), height=-0.003)
    ribs = np.abs(((np.where(y < 1.05, z, y) / 0.062) % 1) - 0.5) * 2
    c.height -= seat * fill(off - 0.150, 0.004) * smooth(0.86, 1.0, ribs) * 0.003
    # Lid of the glove box, clock face of the radio.
    dash = c.of('dash')
    c.paint(dash * fill(np.abs(rect(x, y, -0.62, -0.20, 1.055, 1.185, 0.012)) - 0.002, 0.0015) * (z < 0.56), (0.04, 0.04, 0.04), height=-0.003)
    c.paint(c.of('screen') * fill(rect(x, y, -0.055, 0.055, 1.256, 1.282, 0.004)), (0.18, 0.36, 0.34))
    c.paint(c.of('wood') * smooth(0.3, 0.7, noise(c.at * np.array([8, 60, 1]), 3)) * 0.35, (0.42, 0.33, 0.23))


def tyre_pictures(size=1024):
    v, u = np.mgrid[0:size, 0:size] / size + 0.5 / size
    a = (v - 0.5) * 360  # degrees around the section, 0 in the middle of the tread
    s = np.abs(a)
    edge = 54
    across = a / edge
    tread = 1 - smooth(edge - 3, edge + 1, s)
    # Interlocked blocks: a wavy middle groove, slanted cuts on each side of it.
    wave = 0.075 * np.abs(((u * 2) % 1) - 0.5) * 4 - 0.075
    lane = np.zeros((size, size))
    for g, k in ((-0.60, 1), (-0.20, -1), (0.20, 1), (0.60, -1)):
        lane = np.maximum(lane, 1 - smooth(0.030, 0.055, np.abs(across - g - k * wave)))
    row = np.floor((across + 1.0) / 0.40)
    cut = np.abs(((u * 2 + 0.5 * (row % 2) + 0.35 * across * (-1) ** row) % 1) - 0.5) * 2
    lane = np.maximum(lane, smooth(0.80, 0.87, cut))
    sipe = (1 - smooth(0.012, 0.028, np.abs(((u * 8 + 0.9 * across + 0.12 * np.sin(across * 40)) % 1) - 0.5))) * 0.35
    h = tread * (1 - np.maximum(lane, sipe))
    shoulder = smooth(edge - 3, edge + 1, s) * (1 - smooth(72, 76, s))
    h += shoulder * (1 - smooth(0.60, 0.70, np.abs(((u * 2 + 0.25 * np.sign(a)) % 1) - 0.5) * 2))
    wall = smooth(72, 76, s)
    rings = sum(np.exp(-((s - k) / 1.2) ** 2) for k in (82, 103, 128, 134))
    ridges = (np.abs(s - 92) < 6) * (np.abs(((u * 24) % 1) - 0.5) > 0.25)
    h += wall * (0.55 + 0.13 * rings + 0.10 * ridges)
    p = np.stack([np.cos(2 * np.pi * u) * 0.4, np.sin(2 * np.pi * u) * 0.4, a / 60], -1)
    dirt = clouds(p, 5)
    color = np.ones((size, size, 3)) * 0.098
    sand = np.clip((1 - h) * 0.42 * tread + shoulder * 0.10 + 0.30 * wall * smooth(0.4, 0.7, dirt), 0, 1)
    color += (np.array((0.36, 0.30, 0.235)) - color) * sand[..., None]
    color *= (0.50 + 0.50 * smooth(0, 0.6, h))[..., None]
    up, right = np.gradient(h * 0.011)
    n = np.stack([-right / (2 * np.pi * HUB / BLOCKS / size), -up / (0.62 / size), np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return {'color': picture('tyre_color', color), 'normal': picture('tyre_normal', n / 2 + 0.5, True)}


def loaded(name):
    image = bpy.data.images.load(f'{SHEETS}\\{name}.png')
    image.pack()
    return image


# ---------------------------------------------------------------- the plain parts
PLAIN = {
    'under': ('Chassis', (0.060, 0.057, 0.053), 0.9, 0.1, None), 'panes': ('Vitres', (0.36, 0.41, 0.41), 0.05, 0, 0.27), 'tint': ('Vitres_teintees', (0.022, 0.026, 0.030), 0.04, 0, 0.90), 'cover': ('Phare_verre', (0.86, 0.90, 0.92), 0.04, 0, 0.11),
    'chrome': ('Chrome', (0.80, 0.81, 0.82), 0.16, 0.95, None), 'mirror': ('Miroir', (0.80, 0.81, 0.82), 0.10, 0.95, None), 'optics': ('Phare_optique', (0.84, 0.86, 0.88), 0.14, 0.85, None), 'bulbs': ('Phare_blanc', (0.90, 0.92, 0.93), 0.08, 0.2, None),
    'red': ('Feux_red_light', (0.17, 0.010, 0.014), 0.10, 0, None), 'stop': ('Feux_stop', (0.24, 0.012, 0.016), 0.12, 0, None), 'smoked': ('Feux_fume', (0.05, 0.012, 0.013), 0.10, 0, None),
    'clear': ('Feux_blanc', (0.70, 0.71, 0.72), 0.12, 0.1, None), 'amber': ('Clignotant', (0.82, 0.26, 0.02), 0.16, 0, None),
}
objects = {}
for group, (name, color, rough, metal, alpha) in PLAIN.items():
    objects[group], _ = mesh_of(group, join(parts[group]), material(name, color, rough, metal, alpha=alpha, both=group == 'panes'))
    objects[group] = place(group, objects[group])
decals = material('Autocollants', rough=0.35, pictures={'color': loaded('landcruiser-decals'), 'cut': True}, alpha=1)
objects['decals'] = place('decals', mesh_of('decals', join(parts['decals']), decals)[0])
dials = material('Interieur_speed', rough=0.3, pictures={'color': loaded('landcruiser-dials')})
objects['gauges'] = place('gauges', mesh_of('gauges', join(parts['gauges']), dials)[0])

# ---------------------------------------------------------------- the painted parts
SHEET = {'body': (2048, paint_body, 'Carrosserie_blanche'), 'gear': (2048, paint_gear, 'Carrosserie_equipement'), 'cabin': (1024, paint_cabin, 'Interieur_cabine')}
soups, finals = {}, {}
for group, (size, paint, name) in SHEET.items():
    soup = join(parts[group])
    if group == 'cabin':
        turning = np.zeros(len(soup), bool)
        turning[-helm_mark:] = True
        soup.kind = soup.kind + 1000 * turning
    soups[group] = soup if DRAFT else unfold(soup)
print('detail', {k: [len(s) for s in v if len(s) > 900] for k, v in parts.items()})
print('triangles', {k: len(s) for k, s in soups.items()}, 'tyre', len(troopy.build_tyre()))

if DRAFT:
    look = {k: material(f'draft_{k}', *PAINTS.get(k, ((1, 0, 1), 0.5, 0))) for k in KINDS}
    for group, soup in soups.items():
        for k in np.unique(soup.kind % 1000):
            chosen = soup.kind % 1000 == k
            if KINDS[k] in WHEEL_KINDS:
                finals.setdefault('rim', []).append(mesh_of(f'rim_{k}', soup.take(chosen), look[KINDS[k]], FRONT_LEFT)[0])
            else:
                place(f'{group}_{KINDS[k]}', mesh_of(f'{group}_{k}', soup.take(chosen), look[KINDS[k]])[0])
    tyre_look = look['tyre']
else:
    for group, soup in soups.items():
        objects[group] = place(group, mesh_of(group, soup, material(f'{group}_draft'))[0])
    tyre_look = material('Pneus', rough=0.88, pictures=tyre_pictures())
tyre_mesh = mesh_of('tyre', troopy.build_tyre(), tyre_look)[0]
letters = mesh_of('letters', expedition.letters(), decals)[0]


def wheel(name, at, turned=None, spare=False):
    holder = place(name, None, at=at, turned=(0, 0, np.pi / 2) if spare else None)
    around = turned if not spare else None
    for me in [tyre_mesh, *finals.get('rim', []), *([letters] if spare else [])]:
        place(f'{name}_{me.name}', me, holder, turned=around)
    return holder


holders = [('wheel_FL', FRONT_LEFT, None, False), ('wheel_FR', FRONT_LEFT * (-1, 1, 1), (0, 0, np.pi), False), ('wheel_RL', FRONT_LEFT * (1, 1, -1), None, False), ('wheel_RR', FRONT_LEFT * (-1, 1, -1), (0, 0, np.pi), False),
           ('spare_L', expedition.SPARES[0], None, True), ('spare_R', expedition.SPARES[1], None, True)]
holders = {name: (wheel(name, at, turned, spare), turned, spare) for name, at, turned, spare in holders}

if not DRAFT:
    for group in ('panes', 'tint', 'cover', 'decals'):
        objects[group].hide_render = True
    for group, (size, paint, name) in SHEET.items():
        soup = soups[group]
        plain = soup.take(slice(None))
        plain.kind = plain.kind % 1000
        c = Canvas(plain, size)
        paint(c)
        half = size // 2 if group == 'body' else size
        dark = shadows(objects[group], half, 64)
        if half != size:
            dark = dark.repeat(2, 0).repeat(2, 1)
            dark = (dark + np.roll(dark, 1, 0) + np.roll(dark, 1, 1) + np.roll(dark, (1, 1), (0, 1))) / 4
        weight = np.maximum(spread(spread(c.used.astype(float))), 1e-6)
        light = smooth(0.03, 0.90, (spread(spread(dark * c.used)) / weight)[c.used])
        # Sand and grime settle where the light does not reach.
        if group != 'cabin':
            c.paint((1 - light) * (0.10 if group == 'body' else 0.20) * ~c.of('dark', 'well'), (0.20, 0.17, 0.13))
        least = 0.52 if group == 'body' else 0.36
        c.color *= (least + (1 - least) * light)[:, None]
        pictures = {'color': picture(f'{group}_color', grow(c.sheet(c.color), c.used)), 'normal': picture(f'{group}_normal', grow(c.normals(), c.used), True)}
        pictures['orm'] = picture(f'{group}_orm', grow(c.sheet(np.stack([np.ones_like(c.rough), c.rough, c.metal], -1)), c.used), True)
        final = material(name, pictures=pictures)
        bpy.data.objects.remove(objects[group])
        if group == 'gear':
            rim = np.isin(plain.kind, [KINDS.index(k) for k in WHEEL_KINDS])
            objects[group] = place(group, mesh_of(group, plain.take(~rim), final)[0])
            rim_mesh = mesh_of('rim', plain.take(rim), final, FRONT_LEFT)[0]
            for holder, turned, spare in holders.values():
                place(f'{holder.name}_rim', rim_mesh, holder, turned=None if spare else turned)
        elif group == 'cabin':
            turning = soup.kind >= 1000
            objects[group] = place(group, mesh_of(group, plain.take(~turning), final)[0])
            helm_object = place('handwheel', mesh_of('handwheel', plain.take(turning), final, WHEEL_AT)[0], at=WHEEL_AT)
            helm_object['axis'] = [float(a) for a in WHEEL_AXIS]
        else:
            objects[group] = place(group, mesh_of(group, plain, final)[0])
    for group in ('panes', 'tint', 'cover', 'decals'):
        objects[group].hide_render = False
    if BLEND != '-':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_extras=True, export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')

# ---------------------------------------------------------------- control pictures, the first three from the places of the photographs
if SHOTS != '-':
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy, sun.angle = 3.4, 0.03
    lamp = bpy.data.objects.new('sun', sun)
    lamp.rotation_euler = (0.80, 0.30, 2.5)
    bpy.context.collection.objects.link(lamp)
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.68, 0.85, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.8
    floor = bpy.data.meshes.new('floor')
    floor.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
    floor.materials.append(material('floor', (0.76, 0.68, 0.56), 0.95))
    place('floor', floor)
    eye = bpy.data.objects.new('eye', bpy.data.cameras.new('eye'))
    bpy.context.collection.objects.link(eye)
    scene.camera = eye
    scene.render.resolution_x, scene.render.resolution_y = 1280, 800
    scene.cycles.samples = 20 if DRAFT else 40
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'
    wanted = [f[5:] for f in FLAGS if f.startswith('only=')]
    for name, spot, aim, lens in (('left', (5.6, 1.75, -8.4), (0, 1.12, -0.35), 58), ('right', (-3.9, 1.95, -6.4), (0, 1.05, -0.7), 42), ('face', (0.15, 1.05, 6.2), (0, 1.12, 1.5), 46),
                                  ('quarter', (4.2, 1.7, 6.6), (0, 1.0, 0.2), 50), ('flank', (-10.5, 1.5, -0.2), (0, 1.15, -0.3), 62), ('chase', (0, 3.6, -9.5), (0, 1.1, 0), 48), ('seat', (0.41, 1.63, -0.12), (0.36, 1.42, 1.2), 18),
                                  ('nose', (1.5, 1.25, 4.6), (0.35, 0.92, 2.1), 50), ('tail', (0.9, 1.6, -6.2), (0, 1.15, -2.8), 50), ('cowl', (1.9, 1.85, 2.4), (0.72, 1.32, 0.85), 62)):
        if wanted and name not in wanted[0].split(','):
            continue
        eye.data.lens = lens
        eye.data.clip_start = 0.02
        eye.location = blender(spot).tolist()
        eye.rotation_euler = (Vector(blender(aim)) - eye.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = f'{SHOTS}\\{name}.png'
        bpy.ops.render.render(write_still=True)
