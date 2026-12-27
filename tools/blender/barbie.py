"""The pink convertible, a toy car entirely modelled, painted and lit by script, from six photographs.

    node tools/build-barbie.mjs && node --experimental-strip-types tools/pack-cars.mjs barbie

barbie_body.py holds the shapes, kit.py the tools.
"""
import json
import os
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy
import numpy as np
from mathutils import Matrix, Vector

import barbie_body
from barbie_body import AXLE, HUB, TRACK, WHEEL_AT, WHEEL_AXIS, parts
from kit import KINDS, Canvas, blender, clouds, grow, join, material, mesh_of, noise, picture, place, shadows, smooth, unfold

OUT, BLEND, SHOTS, SHEETS, *FLAGS = sys.argv[sys.argv.index('--') + 1:]
DRAFT = 'draft' in FLAGS  # plain colours, for a quick look at the shapes

#        colour, roughness, metal
PAINTS = {
    'pink': ((0.94, 0.13, 0.47), 0.11, 0.62), 'frame': ((0.80, 0.13, 0.42), 0.42, 0.0), 'silver': ((0.66, 0.74, 0.78), 0.45, 0.2), 'white': ((0.94, 0.91, 0.93), 0.5, 0), 'seam': ((0.24, 0.016, 0.125), 0.5, 0),
    'mesh': ((0.030, 0.028, 0.030), 0.55, 0), 'dark': ((0.022, 0.021, 0.022), 0.8, 0), 'shell': ((0.028, 0.030, 0.030), 0.34, 0), 'pipe': ((0.050, 0.048, 0.050), 0.36, 0.3), 'housing': ((0.66, 0.63, 0.59), 0.5, 0.1),
    'under': ((0.050, 0.048, 0.050), 0.9, 0), 'rim': ((0.53, 0.54, 0.555), 0.38, 0.35), 'nut': ((0.60, 0.61, 0.62), 0.30, 0.6), 'well': ((0.025, 0.025, 0.026), 0.85, 0), 'tyre': ((0.035, 0.035, 0.037), 0.72, 0),
    'lining': ((0.045, 0.043, 0.047), 0.75, 0), 'carpet': ((0.055, 0.052, 0.056), 0.95, 0), 'dash': ((0.040, 0.039, 0.042), 0.55, 0), 'grip': ((0.030, 0.030, 0.032), 0.5, 0), 'metal': ((0.62, 0.62, 0.64), 0.32, 0.8),
    'seat': ((0.70, 0.69, 0.71), 0.62, 0), 'screen': ((0.030, 0.035, 0.045), 0.15, 0), 'dial': ((0.92, 0.88, 0.90), 0.4, 0), 'needle': ((0.85, 0.12, 0.42), 0.4, 0),
}
WHEEL_KINDS = ('rim', 'nut', 'well')
FLAT = {'silver': (1750, 910), 'white': (1860, 910), 'seam': (1970, 910)}  # their colour, on the sheet of the stickers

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
world.light_settings.distance = 0.5

barbie_body.build()
FRONT_LEFT = np.array([TRACK, HUB, AXLE])

# Sorted by what they are made of: chrome, stickers, the rest.
loose = join([s for name in ('body', 'black', 'silver', 'frame', 'lamp', 'tail', 'under') for s in parts.pop(name)])


def made_of(soup, *names):
    return np.isin(soup.kind, [KINDS.index(k) for k in names if k in KINDS])


flat = made_of(loose, *FLAT)
for name, (u, v) in FLAT.items():
    loose.uv[made_of(loose, name)] = (u / 2048, 1 - v / 1024)
parts['decals'].append(loose.take(flat))
chrome = made_of(loose, 'pink')
parts['body'] = [loose.take(chrome)]
parts['gear'] = [loose.take(~chrome & ~flat), barbie_body.build_rim().moved(FRONT_LEFT)]
helm = barbie_body.build_helm()
parts['cabin'].append(helm.moved(WHEEL_AT))


# ---------------------------------------------------------------- painting
def ground(c):
    for name, (color, rough, metal) in PAINTS.items():
        m = c.of(name)
        if m.any():
            c.color[m], c.rough[m], c.metal[m] = color, rough, metal


def spread(a):
    """A light blur, against the grain of the baked shadows."""
    for axis in (0, 1):
        a = (np.roll(a, 1, axis) + 2 * a + np.roll(a, -1, axis)) / 4
    return a


def paint_body(c):
    ground(c)


def paint_gear(c):
    ground(c)
    c.height += (noise(c.at, 420) - 0.5) * 0.0004 * c.of('frame', 'under', 'dark')
    y, z = c.at[:, 1], c.at[:, 2]
    # A honeycomb behind the openings of the nose.
    mesh = c.of('mesh')
    x = c.at[:, 0]
    holes = np.cos(x * 2 * np.pi / 0.028) * np.cos(y * 2 * np.pi / 0.028)
    c.paint(mesh * smooth(0.1, 0.5, np.abs(holes)) * 0.7, (0.008, 0.008, 0.009), height=-0.003)
    c.color *= (1 + 0.10 * (clouds(c.at, 18) - 0.5) * c.of('rim'))[:, None]


def paint_cabin(c):
    ground(c)
    x, y, z = c.at.T
    fine = noise(c.at, 380)
    c.height += (fine - 0.5) * 0.0006 * c.of('dash', 'lining', 'carpet', 'grip')
    seat = c.of('seat')
    off = np.abs(np.abs(x) - 0.36)
    ribs = np.abs(((np.where(z > -0.36, z, y) / 0.062) % 1) - 0.5) * 2
    inside = smooth(0.158, 0.150, off) * (y < 0.90)
    c.height -= seat * inside * smooth(0.84, 1.0, ribs) * 0.004
    c.paint(seat * inside * smooth(0.90, 1.0, ribs) * 0.35, (0.42, 0.41, 0.43))
    c.paint(seat * smooth(0.006, 0.002, np.abs(off - 0.158)) * (y < 0.90) * 0.6, (0.80, 0.22, 0.50), height=-0.002)
    # Marks of the instruments.
    dial = c.of('dial')
    for dx in (-0.062, 0.062):
        a, b = x - (WHEEL_AT[0] + dx), y - 0.848
        r = np.hypot(a, b)
        tick = np.abs(((np.arctan2(b, a) / (2 * np.pi) * 24) % 1) - 0.5) > 0.36
        c.paint(dial * (np.abs(r - 0.041) < 0.005) * tick, (0.75, 0.12, 0.40))


# ---------------------------------------------------------------- the plain parts
PLAIN = {
    'panes': ('Vitres', (0.30, 0.27, 0.30), 0.05, 0, 0.32), 'cover': ('Phare_verre', (0.93, 0.92, 0.90), 0.04, 0, 0.13), 'mirror': ('Miroir', (0.80, 0.81, 0.82), 0.10, 0.95, None),
    'optics': ('Phare_optique', (0.84, 0.86, 0.88), 0.14, 0.85, None), 'bulbs': ('Phare_blanc', (0.90, 0.92, 0.93), 0.08, 0.2, None), 'red': ('Feux_red_light', (0.50, 0.012, 0.020), 0.10, 0, None),
    'stop': ('Feux_stop', (0.60, 0.016, 0.026), 0.12, 0, None), 'clear': ('Feux_blanc', (0.80, 0.80, 0.81), 0.12, 0.1, None),
}
objects = {}
for group, (name, color, rough, metal, alpha) in PLAIN.items():
    objects[group] = place(group, mesh_of(group, join(parts[group]), material(name, color, rough, metal, alpha=alpha, both=group == 'panes'))[0])
sheet = bpy.data.images.load(f'{SHEETS}\\barbie-decals.png')
sheet.pack()
objects['decals'] = place('decals', mesh_of('decals', join(parts['decals']), material('Autocollants', rough=0.40, pictures={'color': sheet, 'cut': True}, alpha=1))[0])

# ---------------------------------------------------------------- the painted parts
SHEET = {'body': (1024, paint_body, 'Carrosserie_rose'), 'gear': (1024, paint_gear, 'Carrosserie_equipement'), 'cabin': (1024, paint_cabin, 'Interieur_cabine')}
soups, finals = {}, {}
for group in SHEET:
    soup = join(parts[group])
    if group == 'cabin':
        turning = np.zeros(len(soup), bool)
        turning[-len(helm):] = True
        soup.kind = soup.kind + 1000 * turning
    soups[group] = soup if DRAFT else unfold(soup)
tyre = barbie_body.build_tyre()
rim_count = int(made_of(soups['gear'], *WHEEL_KINDS).sum())
count = {**{k: len(s) for k, s in soups.items()}, **{k: len(join(parts[k])) for k in (*PLAIN, 'decals')}}
print('triangles', count, 'tyre', len(tyre), 'rim', rim_count, 'shown', sum(count.values()) + 3 * rim_count + 4 * len(tyre))

if DRAFT:
    look = {k: material(f'draft_{k}', *PAINTS.get(k, ((1, 0, 1), 0.5, 0))) for k in KINDS}
    for group, soup in soups.items():
        for k in np.unique(soup.kind % 1000):
            chosen = soup.kind % 1000 == k
            if KINDS[k] in WHEEL_KINDS:
                finals.setdefault('rim', []).append(mesh_of(f'rim_{k}', soup.take(chosen), look[KINDS[k]], FRONT_LEFT)[0])
            else:
                place(f'{group}_{KINDS[k]}', mesh_of(f'{group}_{k}', soup.take(chosen), look[KINDS[k]])[0])
else:
    for group, soup in soups.items():
        objects[group] = place(group, mesh_of(group, soup, material(f'{group}_draft'))[0])
tyre_mesh = mesh_of('tyre', tyre, material('Pneus', *PAINTS['tyre']))[0]


def wheel(name, at, turned=None):
    holder = place(name, None, at=at)
    for me in [tyre_mesh, *finals.get('rim', [])]:
        place(f'{name}_{me.name}', me, holder, turned=turned)
    return holder


holders = [('wheel_FL', (1, 1, 1), None), ('wheel_FR', (-1, 1, 1), (0, 0, np.pi)), ('wheel_RL', (1, 1, -1), None), ('wheel_RR', (-1, 1, -1), (0, 0, np.pi))]
holders = {name: (wheel(name, FRONT_LEFT * side, turned), turned) for name, side, turned in holders}

if not DRAFT:
    for group in ('panes', 'cover', 'decals'):
        objects[group].hide_render = True
    for group, (size, paint, name) in SHEET.items():
        soup = soups[group]
        plain = soup.take(slice(None))
        plain.kind = plain.kind % 1000
        c = Canvas(plain, size)
        paint(c)
        dark = shadows(objects[group], size, 64)
        weight = np.maximum(spread(spread(c.used.astype(float))), 1e-6)
        light = smooth(0.03, 0.90, (spread(spread(dark * c.used)) / weight)[c.used])
        least = 0.34
        c.color *= (least + (1 - least) * light)[:, None]
        pictures = {'color': picture(f'{group}_color', grow(c.sheet(c.color), c.used))}
        if group != 'body':  # the chrome is smooth and the same everywhere
            pictures['normal'] = picture(f'{group}_normal', grow(c.normals(), c.used), True)
            pictures['orm'] = picture(f'{group}_orm', grow(c.sheet(np.stack([np.ones_like(c.rough), c.rough, c.metal], -1)), c.used), True)
        final = material(name, rough=PAINTS['pink'][1], metal=PAINTS['pink'][2], pictures=pictures)
        bpy.data.objects.remove(objects[group])
        if group == 'gear':
            rim = made_of(plain, *WHEEL_KINDS)
            objects[group] = place(group, mesh_of(group, plain.take(~rim), final)[0])
            rim_mesh = mesh_of('rim', plain.take(rim), final, FRONT_LEFT)[0]
            for holder, turned in holders.values():
                place(f'{holder.name}_rim', rim_mesh, holder, turned=turned)
        elif group == 'cabin':
            turning = soup.kind >= 1000
            objects[group] = place(group, mesh_of(group, plain.take(~turning), final)[0])
            helm_object = place('handwheel', mesh_of('handwheel', plain.take(turning), final, WHEEL_AT)[0], at=WHEEL_AT)
            helm_object['axis'] = [float(a) for a in WHEEL_AXIS]
        else:
            objects[group] = place(group, mesh_of(group, plain, final)[0])
    for group in ('panes', 'cover', 'decals'):
        objects[group].hide_render = False
    if BLEND != '-':
        bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_extras=True, export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')

# ---------------------------------------------------------------- control pictures: from the places of the photographs (A to F) when they are on this machine, then others
if SHOTS != '-':
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy, sun.angle = 2.4, 0.05
    lamp = bpy.data.objects.new('sun', sun)
    lamp.rotation_euler = (0.70, 0.35, 2.3)
    bpy.context.collection.objects.link(lamp)
    # A sky with a darker horizon, so that the chrome has something to show.
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    where, split, ramp = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeValToRGB')
    links.new(where.outputs['Generated'], split.inputs[0])
    links.new(split.outputs['Z'], ramp.inputs[0])
    links.new(ramp.outputs[0], nodes['Background'].inputs[0])
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (0.30, 0.25, 0.22, 1), (0.95, 0.97, 1, 1)
    ramp.color_ramp.elements[1].position = 0.6
    for at, color in ((0.03, (0.12, 0.10, 0.10, 1)), (0.12, (0.75, 0.75, 0.80, 1)), (0.30, (0.45, 0.55, 0.75, 1))):
        ramp.color_ramp.elements.new(at).color = color
    floor = bpy.data.meshes.new('floor')
    floor.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
    floor.materials.append(material('floor', (0.62, 0.56, 0.48), 0.95))
    place('floor', floor)
    eye = bpy.data.objects.new('eye', bpy.data.cameras.new('eye'))
    bpy.context.collection.objects.link(eye)
    scene.camera = eye
    scene.cycles.samples = 24 if DRAFT else 48
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'
    eye.data.clip_start = 0.02
    wanted = [f[5:].split(',') for f in FLAGS if f.startswith('only=')]

    def shoot(name, width, height):
        if wanted and name not in wanted[0]:
            return
        scene.render.resolution_x, scene.render.resolution_y = width, height
        scene.render.filepath = f'{SHOTS}\\{name}.png'
        bpy.ops.render.render(write_still=True)
    places = os.path.join(HERE, '..', '..', 'assets', 'private', 'barbie', 'cameras.json')
    if os.path.exists(places):
        with open(places) as file:
            known = json.load(file)
        for name, cam in known['cams'].items():
            right, down, forward = (Vector(blender(a)) for a in np.array(cam['R']))
            m = Matrix((right, -down, -forward)).transposed().to_4x4()
            m.translation = Vector(blender(cam['eye']))
            eye.matrix_world = m
            w, h = cam['size']
            eye.data.sensor_fit = 'HORIZONTAL'
            eye.data.lens = known['f'] / w * eye.data.sensor_width
            shoot(name, round(w * 0.375), round(h * 0.375))
    for name, spot, aim, lens in (('left', (5.4, 1.5, 0), (0, 0.6, 0), 50), ('quarter', (3.4, 1.7, 4.4), (0, 0.55, 0.2), 48), ('face', (0, 1.0, 6), (0, 0.6, 1), 50), ('tail', (0, 1.0, -6), (0, 0.6, -1), 50), ('back', (3.0, 1.9, -4.6), (0, 0.6, -0.3), 48),
                                  ('above', (0.01, 7.0, 0), (0, 0, 0.001), 45), ('seat', (0.36, 1.12, -0.32), (0.30, 0.86, 1.2), 18), ('inside', (1.0, 1.9, -0.9), (0, 0.6, 0.1), 32), ('nose', (1.4, 1.1, 3.6), (0.4, 0.55, 1.7), 50), ('low', (2.8, -0.0 + 0.25, 4.2), (0, 0.4, 0), 45)):
        eye.data.lens = lens
        eye.location = blender(spot).tolist()
        eye.rotation_euler = (Vector(blender(aim)) - eye.location).to_track_quat('-Z', 'Y').to_euler()
        shoot(name, 1280, 800)
