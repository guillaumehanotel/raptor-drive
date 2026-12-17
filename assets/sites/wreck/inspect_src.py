import bpy, os, json
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
SK = os.path.join(HERE, '..', '..', 'sketchfab')
out = {}
for f in sorted(os.listdir(SK)):
    if not f.endswith('.glb'): continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SK, f))
    bpy.context.view_layer.update()
    obs = []
    lo, hi = Vector((1e9,)*3), Vector((-1e9,)*3)
    for o in bpy.data.objects:
        e = dict(name=o.name, type=o.type, parent=o.parent.name if o.parent else None)
        if o.type == 'MESH':
            ws = [o.matrix_world @ v.co for v in o.data.vertices]
            a = Vector((min(v.x for v in ws), min(v.y for v in ws), min(v.z for v in ws)))
            b = Vector((max(v.x for v in ws), max(v.y for v in ws), max(v.z for v in ws)))
            lo = Vector(map(min, lo, a)); hi = Vector(map(max, hi, b))
            e.update(tris=sum(len(p.vertices)-2 for p in o.data.polygons), min=[round(x,2) for x in a], max=[round(x,2) for x in b],
                     mats=[m.name for m in o.data.materials])
        obs.append(e)
    mats = {}
    for m in bpy.data.materials:
        if m.use_nodes:
            mats[m.name] = [(n.type, n.image.name if getattr(n,'image',None) else '', [l.to_socket.name for l in n.outputs[0].links]) for n in m.node_tree.nodes if n.type=='TEX_IMAGE']
    out[f] = dict(objects=obs, bounds=[[round(x,2) for x in lo],[round(x,2) for x in hi]], materials=mats)
open(os.path.join(HERE, 'inspect_src.json'), 'w').write(json.dumps(out, indent=1))
