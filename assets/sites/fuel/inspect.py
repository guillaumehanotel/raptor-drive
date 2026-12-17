import bpy, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'fuel.blend'))
dg = bpy.context.evaluated_depsgraph_get()
out = {}
for ob in bpy.data.objects:
    if ob.name.startswith('src.'):
        ev = ob.evaluated_get(dg); me = ev.to_mesh()
        me.calc_loop_triangles()
        out[ob.name] = [len(ob.data.polygons), len(me.loop_triangles), len(ob.data.vertices)]
        ev.to_mesh_clear()
print('INSPECT', json.dumps(out))
