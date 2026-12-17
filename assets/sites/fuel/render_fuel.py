"""Control renders of the fuel site (recipe of BRIEFS-BLENDER.md): 10 m three-quarter view, cabin view
at 50 m, approach at 250 m, each level at the same camera, noon and grazing light, Ranger for scale.
Run after build_fuel.py:  ./run.sh render_fuel.py   (writes shots/*.png, does not modify fuel.blend)
"""
import bpy, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, 'shots')
os.makedirs(SHOTS, exist_ok=True)
ONLY = os.environ.get('FUEL_SHOTS', '')  # comma-separated subset of shot names

bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'fuel.blend'))
scene = bpy.context.scene


def g(x, y, z):  # game -> Blender
    return Vector((x, -z, y))


# Stage: sand ground, sky, sun. Lives only in this render session.
stage = bpy.data.collections.new('STAGE')
scene.collection.children.link(stage)
bpy.ops.mesh.primitive_plane_add(size=4000, location=(0, 0, -0.02))
ground = bpy.context.active_object
for c in list(ground.users_collection):
    c.objects.unlink(ground)
stage.objects.link(ground)
gm = bpy.data.materials.new('sand')
gm.use_nodes = True
gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.55, 0.42, 0.28, 1)
gm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95
ground.data.materials.append(gm)

world = bpy.data.worlds.new('sky')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.45, 0.6, 0.85, 1)
bg.inputs['Strength'].default_value = 0.9

sun_data = bpy.data.lights.new('sun', 'SUN')
sun_data.energy = 4.5
sun_data.angle = math.radians(1.5)
sun = bpy.data.objects.new('sun', sun_data)
stage.objects.link(sun)

cam_data = bpy.data.cameras.new('cam')
cam_data.sensor_fit = 'VERTICAL'
cam_data.angle_y = math.radians(60)
cam_data.clip_end = 5000
cam = bpy.data.objects.new('cam', cam_data)
stage.objects.link(cam)
scene.camera = cam

scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
scene.eevee.taa_render_samples = 32
try:
    scene.view_settings.view_transform = 'ACES 2.0'
except TypeError:
    scene.view_settings.view_transform = 'AgX'

lcs = bpy.context.view_layer.layer_collection.children
prev = lcs['PREVIEW']
ref = lcs['REF']
# Ranger visible, collision guides hidden.
for ob in bpy.data.collections['REF'].objects:
    ob.hide_render = ob.name.startswith('REF_collision')
# Put the Ranger in the left lane next to the pumps, heading +Z.
ranger_roots = [o for o in bpy.data.collections['REF'].objects if o.parent is None and not o.name.startswith('REF_')]


def place_ranger(pos):
    for o in ranger_roots:
        o.location = g(*pos)


def set_level(lod):
    for name in ('near', 'mid', 'far'):
        prev.children[f'PREVIEW_{name}'].exclude = name != lod


def set_sun(elevation_deg, azimuth_deg):
    e, a = math.radians(elevation_deg), math.radians(azimuth_deg)
    direction = Vector((math.cos(e) * math.sin(a), math.cos(e) * math.cos(a), math.sin(e)))
    sun.rotation_euler = direction.to_track_quat('Z', 'Y').to_euler()


def shoot(name, eye, target, lod='near', sun=(70, 200), ranger=None, lens=None):
    if ONLY and name not in ONLY.split(','):
        return
    set_level(lod)
    set_sun(*sun)
    place_ranger(ranger or (0, -500, 0))
    cam.location = g(*eye)
    cam.rotation_euler = (g(*target) - g(*eye)).to_track_quat('-Z', 'Y').to_euler()
    cam_data.angle_y = math.radians(lens or 60)
    scene.render.filepath = os.path.join(SHOTS, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('SHOT', name)


ROAD_X = -37 + 2  # the national road runs along Z at world X 0, i.e. local X -37; right lane at -35
CABIN = 1.475
for lod in ('near', 'mid', 'far'):
    shoot(f'v10_{lod}', (-25, 2.2, -3), (-12, 3.2, -9), lod)
    shoot(f'v50_{lod}', (ROAD_X, CABIN, -48), (-9, 3.5, 0), lod)
    shoot(f'v250_{lod}', (ROAD_X, CABIN, -248), (-9, 4, 0), lod)
shoot('v10_near_grazing', (-25, 2.2, -3), (-12, 3.2, -9), 'near', sun=(7, 250))
shoot('v250_near_grazing', (ROAD_X, CABIN, -248), (-9, 4, 0), 'near', sun=(7, 250))
shoot('cabin_under_canopy', (-14, CABIN, -16), (-11, 3.0, 2), 'near', ranger=None)
shoot('ranger_scale', (-24, 2.4, 14), (-11, 2.2, 1), 'near', ranger=(-13.5, 0, 2))
shoot('overview', (-60, 30, -55), (-2, 2, 0), 'near', sun=(55, 210), ranger=(-13.5, 0, 2), lens=40)
shoot('shop_back', (22, 2.0, 18), (10, 2.0, 4), 'near')
shoot('corner_closeup', (-23, 3.5, -19), (-16.5, 5.6, -11), 'near')
