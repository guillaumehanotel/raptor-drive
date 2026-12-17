"""Line-up of the exported wreck levels (re-imported from the GLBs) next to the Ranger."""
import bpy, math, os
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def imp(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]
objs = {}
for f in ('near', 'parking', 'mid', 'far'):
    for o in imp(os.path.join(HERE, 'export', f'wreck_{f}.glb')):
        if o.type == 'MESH': objs[o.name] = o
ranger = [o for o in imp(os.path.join(REPO, 'public', 'models', 'ranger.glb')) if o.parent is None]
order = ['wreck__rusty__near', 'wreck__rusty__parking', 'wreck__rusty__mid', 'wreck__rusty__far',
         'wreck__crashed__near', 'wreck__crashed__far']
for i, n in enumerate(order):
    objs[n].location = (i * 4.2 - 2 * 4.2, 0, 0)   # game X spacing; Blender X == game X
for o in ranger: o.location = (-4 * 4.2, 0, 0)
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.01))
g = bpy.context.active_object; m = bpy.data.materials.new('sand'); m.use_nodes = True
m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.55, 0.42, 0.28, 1); g.data.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.45, 0.6, 0.85, 1)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 4.5
sc.collection.objects.link(sun); sun.rotation_euler = (math.radians(50), 0, math.radians(35))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 35
sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = 1600, 700
try: sc.view_settings.view_transform = 'ACES 2.0'
except TypeError: pass
def shot(name, eye, target):
    cam.location = Vector(eye)
    cam.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(HERE, 'shots', name + '.png'); bpy.ops.render.render(write_still=True)
shot('lineup', (-2, -19, 6), (-2, 0, 1))
shot('closeup_near', (-3.5, -9, 2.6), (-6.3, 0, 1.0))      # rusty near (left) and parking (right)
shot('closeup_crashed', (6.5, -8, 2.8), (8.4, 0, 0.9))
shot('closeup_mid_far', (2.5, -9, 2.6), (2.1, 0, 1.0))
print('WRECK_RENDER_OK')
