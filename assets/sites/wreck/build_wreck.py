"""Build the shared `wreck` module (fiche 02) from two Sketchfab models by Rashad Ibrahimli (CC BY 4.0):
  - rusty   : "Rusty Abandoned Truck with Interior - Game Ready"
  - crashed : "Crashed Abandoned Truck - Game Ready" (variant: crushed front, missing door, open cab)
See assets/sketchfab/CREDITS.md. The credit must stay visible in the game credits.

Run:  ../fuel/run.sh ../wreck/build_wreck.py
Writes wreck.blend and export/wreck_{near,parking,mid,far}.glb (+ manifest.json).
Output space = game space after glTF export: pivot at the centre of the footprint on the ground,
cab towards +Z, Y up, metres.
"""
import bpy, bmesh, math, os, json
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
SK = os.path.join(REPO, 'assets', 'sketchfab')
EXPORT_DIR = os.path.join(HERE, 'export')
os.makedirs(EXPORT_DIR, exist_ok=True)

SOURCES = {
    'rusty': 'rusty-abandoned-truck-with-interior-game-ready-68f715.glb',
    'crashed': 'crashed-abandoned-truck-game-ready-1e9afc.glb',
}
SCALE = 0.2          # source units -> metres: body 12.66 -> 2.53 m wide, 31.1 -> 6.22 m long
SAG_PITCH = -0.03    # rad around X: the rear settles (Blender +Y = game -Z = rear)
SAG_ROLL = 0.018     # rad around Y: one side lower, as on a flat tyre
WHEEL_SINK = 0.04    # m: tyres pressed into the sand
# Level -> (triangle target for the whole vehicle, parts dropped, texture size, keep normal map)
LEVELS = {
    'near': (4400, {'ENGINE'}, 512, True),
    'parking': (1550, set(), 512, True),   # baked: voxel hull of the full model
    'mid': (1150, set(), 256, False),
    'far': (190, set(), 128, False),
}
FILE_OF = {'near': 'near', 'parking': 'parking', 'mid': 'mid', 'far': 'far'}


def part_name(ob):
    """Sketchfab nests each mesh under an empty named like 'TEKER.002_12'; strip the index."""
    src = ob.parent.name if ob.parent and ob.parent.type == 'EMPTY' and not ob.parent.name.startswith('GLTF') else ob.name
    base = src.rsplit('_', 1)[0]
    if ob.parent and ob.parent.name.startswith(('KUZA_', 'KUZA.0')) and ob.name.startswith('Object_4'):
        base = 'KUZA'
    return base


def import_model(key):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SK, SOURCES[key]))
    new = [o for o in bpy.data.objects if o not in before]
    coll = bpy.data.collections.new(f'IMPORT_{key}')
    bpy.context.scene.collection.children.link(coll)
    meshes = []
    for o in new:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        coll.objects.link(o)
    bpy.context.view_layer.update()
    for o in new:
        if o.type == 'MESH':
            o['part'] = part_name(o)
            mw = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = mw
            o.data = o.data.copy()
            o.data.transform(mw)
            o.matrix_world = Matrix.Identity(4)
            meshes.append(o)
    for o in new:
        if o.type != 'MESH':
            bpy.data.objects.remove(o)
    return meshes, coll


def body_axis_yaw(body):
    """Yaw that aligns the long axis of the body with Blender Y (PCA of the body vertices)."""
    pts = np.array([(v.co.x, v.co.y) for v in body.data.vertices])
    pts -= pts.mean(axis=0)
    w, v = np.linalg.eigh(np.cov(pts.T))
    major = v[:, np.argmax(w)]
    return math.atan2(major[0], major[1])


def normalise(meshes, key):
    body = next(o for o in meshes if o['part'] == 'KUZA')
    yaw = body_axis_yaw(body) if key == 'crashed' else 0.0
    R = Matrix.Rotation(yaw, 4, 'Z')
    for o in meshes:
        o.data.transform(R)
    # Front must stay towards Blender -Y (game +Z): the front bumper ON-BUFER sits at the lowest Y.
    bump = next((o for o in meshes if o['part'] == 'ON-BUFER'), None)
    bc = sum((v.co for v in body.data.vertices), Vector()) / len(body.data.vertices)
    if bump is not None:
        fc = sum((v.co for v in bump.data.vertices), Vector()) / len(bump.data.vertices)
        if fc.y > bc.y:
            for o in meshes:
                o.data.transform(Matrix.Rotation(math.pi, 4, 'Z'))
            yaw += math.pi
    # Footprint from the body and the wheels still attached near it (crashed parts lying around excluded).
    ref = [o for o in meshes if o['part'] in ('KUZA', 'ON-BUFER', 'ON-BUFER.001')]
    xs = [v.co.x for o in ref for v in o.data.vertices]
    ys = [v.co.y for o in ref for v in o.data.vertices]
    zs = [v.co.z for o in meshes for v in o.data.vertices]
    centre = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs)))
    T = Matrix.Scale(SCALE, 4) @ Matrix.Translation(-centre)
    for o in meshes:
        o.data.transform(T)
    # Settle the body on its suspension; wheels only sink a little.
    sag = Matrix.Rotation(SAG_ROLL, 4, 'Y') @ Matrix.Rotation(SAG_PITCH, 4, 'X')
    for o in meshes:
        if o['part'].startswith('TEKER'):
            o.data.transform(Matrix.Translation((0, 0, -WHEEL_SINK)))
        else:
            o.data.transform(Matrix.Translation((0, 0, -0.03)) @ sag)
    return dict(yaw=round(yaw, 3), centre_source=[round(c, 3) for c in centre])


def tris(objs):
    return sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)


def make_level(meshes, key, level, coll):
    target, dropped, _, _ = LEVELS[level]
    keep = [o for o in meshes if o['part'].split('.')[0] not in {d.split('.')[0] for d in dropped}
            and o['part'] not in dropped]
    copies = []
    for o in keep:
        c = o.copy()
        c.data = o.data.copy()
        coll.objects.link(c)
        copies.append(c)
    total = tris(copies)
    ratio = min(1.0, target / total)
    if ratio < 1.0:
        for c in copies:
            # Interior and small parts lose more, the silhouette (body, wheels) less.
            weight = 0.6 if c['part'] in ('SALON', 'ROL') else 1.0
            m = c.modifiers.new('LOD', 'DECIMATE')
            m.decimate_type = 'COLLAPSE'
            m.ratio = max(0.02, ratio * weight)
            m.use_collapse_triangulate = True
    bpy.ops.object.select_all(action='DESELECT')
    for c in copies:
        c.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.convert(target='MESH')
    # Second pass: correct the overshoot of per-part ratios with one global collapse.
    joined_ratio = target / max(1, tris(copies))
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    if joined_ratio < 0.98:
        m = ob.modifiers.new('LOD2', 'DECIMATE')
        m.decimate_type = 'COLLAPSE'
        m.ratio = joined_ratio
        m.use_collapse_triangulate = True
        bpy.ops.object.convert(target='MESH')
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()
    for layer in list(ob.data.uv_layers)[1:]:   # the sources carry two unused UV sets
        ob.data.uv_layers.remove(layer)
    ob.name = ob.data.name = f'wreck__{key}__{level}'
    return ob


VOXEL = {'parking': 0.03, 'mid': 0.04, 'far': 0.09}


def full_res(meshes, coll):
    """Every visible part at full resolution, joined: the bake source."""
    copies = []
    for o in meshes:
        if o['part'] == 'ENGINE':
            continue
        c = o.copy()
        c.data = o.data.copy()
        coll.objects.link(c)
        copies.append(c)
    bpy.ops.object.select_all(action='DESELECT')
    for c in copies:
        c.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def baked_level(hi, key, level, coll):
    """Low levels: closed voxel hull, collapsed to the budget, smart UVs, albedo (and normals for
    `parking`) baked from the full-resolution model. Collapse alone tears the open body panels."""
    target, _, size, with_normal = LEVELS[level]
    low = hi.copy()
    low.data = hi.data.copy()
    coll.objects.link(low)
    low.data.materials.clear()
    for layer in list(low.data.uv_layers):
        low.data.uv_layers.remove(layer)
    rm = low.modifiers.new('hull', 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = VOXEL[level]
    bpy.ops.object.select_all(action='DESELECT')
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.convert(target='MESH')
    dec = low.modifiers.new('budget', 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    dec.use_collapse_triangulate = True
    dec.ratio = min(1.0, target / max(1, tris([low])))
    bpy.ops.object.convert(target='MESH')
    bm = bmesh.new()
    bm.from_mesh(low.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    # Drop small floating islands (mirror stalks, torn flaps) the hull leaves behind.
    seen, small = set(), []
    for f in bm.faces:
        if f in seen:
            continue
        island, stack = [], [f]
        seen.add(f)
        while stack:
            g = stack.pop()
            island.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h not in seen:
                        seen.add(h)
                        stack.append(h)
        if len(island) < max(16, target // 60):
            small.extend(island)
    bmesh.ops.delete(bm, geom=small, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(low.data)
    bm.free()
    for p in low.data.polygons:
        p.use_smooth = True
    low.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(55), island_margin=4.0 / size)
    bpy.ops.object.mode_set(mode='OBJECT')
    # Material with the bake targets.
    mat = bpy.data.materials.new(f'wreck_{key}_{level}')
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 0.72
    albedo = bpy.data.images.new(f'wreck_{key}_{level}_albedo', size, size)
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = albedo
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    normal_img = None
    if with_normal:
        normal_img = bpy.data.images.new(f'wreck_{key}_{level}_normal', size, size, is_data=True)
        ntex = nt.nodes.new('ShaderNodeTexImage')
        ntex.image = normal_img
        nmap = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(ntex.outputs['Color'], nmap.inputs['Color'])
        nt.links.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])
    low.data.materials.append(mat)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 4
    scene.render.bake.use_selected_to_active = True
    scene.render.bake.cage_extrusion = dict(parking=0.08, mid=0.12, far=0.35)[level]
    scene.render.bake.max_ray_distance = dict(parking=0.25, mid=0.35, far=0.9)[level]
    scene.render.bake.margin = 6
    bpy.ops.object.select_all(action='DESELECT')
    hi.hide_set(False)
    hi.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    for image, kind in ((albedo, 'DIFFUSE'), (normal_img, 'NORMAL')):
        if image is None:
            continue
        for n in nt.nodes:
            n.select = False
        node = next(n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image == image)
        node.select = True
        nt.nodes.active = node
        if kind == 'DIFFUSE':
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'})
        else:
            bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')
        image.pack()
    low.name = low.data.name = f'wreck__{key}__{level}'
    return low


def add_dust(me):
    attr = me.attributes.get('_DUST') or me.attributes.new('_DUST', 'FLOAT', 'CORNER')
    vals = np.zeros(len(me.loops), np.float32)
    for poly in me.polygons:
        up = max(0.0, poly.normal.z)
        for li in poly.loop_indices:
            z = me.vertices[me.loops[li].vertex_index].co.z
            ground = 1 - min(1.0, max(0.0, z / 1.1)) ** 0.7
            vals[li] = min(1.0, max(ground * (0.55 + 0.45 * (1 - up)), (up ** 3) * 0.6))
    attr.data.foreach_set('value', vals)


def level_material(src_mat, level):
    _, _, size, normal = LEVELS[level]
    m = src_mat.copy()
    m.name = f'wreck_{FILE_OF[level]}'
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == 'TEX_IMAGE' and n.image:
            key = (n.image.name, size)
            img = level_material.cache.get(key)
            if img is None:
                img = n.image.copy()
                img.name = f'wreck_{n.image.name}_{size}'
                img.scale(size, size)
                img.pack()
                level_material.cache[key] = img
            n.image = img
        if n.type == 'NORMAL_MAP' and not normal:
            for link in list(n.outputs[0].links):
                nt.links.remove(link)
    return m


level_material.cache = {}


def export(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_texcoords=True, export_normals=True, export_attributes=True,
                              export_vertex_color='NONE', export_materials='EXPORT', export_image_format='AUTO',
                              export_cameras=False, export_lights=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    src = bpy.data.collections.new('SOURCE')
    scene.collection.children.link(src)
    exp = bpy.data.collections.new('EXPORT')
    scene.collection.children.link(exp)
    manifest = dict(kind='wreck', generator='assets/sites/wreck/build_wreck.py',
                    credits='Rashad Ibrahimli, CC BY 4.0, see assets/sketchfab/CREDITS.md',
                    axes='glTF +Y up = game space; pivot at the centre of the footprint on the ground, cab +Z',
                    vertex_attributes=dict(_DUST='float per corner, 0..1, dust settles here'),
                    tint='none: the source paint (olive and rust) is baked; no accent mask',
                    levels={k: dict(target=v[0], texture=v[2], normal_map=v[3]) for k, v in LEVELS.items()},
                    variants=dict(rusty='closed cab, all doors', crashed='crushed front, missing door, open cab'),
                    files={}, normalise={})
    by_file = {'near': [], 'parking': [], 'mid': [], 'far': []}
    near_mat = {}
    for key in SOURCES:
        meshes, coll = import_model(key)
        manifest['normalise'][key] = normalise(meshes, key)
        src_mat = meshes[0].data.materials[0]
        for o in meshes:
            src.objects.link(o)
            coll.objects.unlink(o)
        bpy.data.collections.remove(coll)
        work = bpy.data.collections.new(f'WORK_{key}')
        scene.collection.children.link(work)
        hi = full_res(meshes, work)
        for level in LEVELS:
            lc = bpy.data.collections.get(f'EXPORT_{level}') or bpy.data.collections.new(f'EXPORT_{level}')
            if lc.name not in exp.children:
                exp.children.link(lc)
            if level == 'near':
                ob = make_level(meshes, key, level, lc)
                ob.data.materials.clear()
                near_mat['m'] = near_mat.get('m') or level_material(src_mat, 'near')
                ob.data.materials.append(near_mat['m'])
            else:
                ob = baked_level(hi, key, level, lc)
            add_dust(ob.data)
            by_file[FILE_OF[level]].append(ob)
        bpy.data.objects.remove(hi)
        bpy.data.collections.remove(work)
        for o in meshes:
            o.hide_render = True
            o.hide_set(True)
    stats = {}
    for f, objs in by_file.items():
        path = os.path.join(EXPORT_DIR, f'wreck_{f}.glb')
        export(objs, path)
        nodes = []
        for o in objs:
            co = [o.matrix_world @ v.co for v in o.data.vertices]
            nodes.append(dict(node=o.name, triangles=tris([o]), vertices=len(o.data.vertices),
                              size_game_xyz=[round(max(c.x for c in co) - min(c.x for c in co), 2),
                                             round(max(c.z for c in co) - min(c.z for c in co), 2),
                                             round(max(c.y for c in co) - min(c.y for c in co), 2)]))
        stats[f'wreck_{f}.glb'] = dict(bytes=os.path.getsize(path), nodes=nodes)
    manifest['files'] = stats
    with open(os.path.join(EXPORT_DIR, 'manifest.json'), 'w') as fh:
        json.dump(manifest, fh, indent=2)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'wreck.blend'), compress=True)
    print('WRECK_BUILD_OK', json.dumps(stats))


if __name__ == '__main__':
    main()
