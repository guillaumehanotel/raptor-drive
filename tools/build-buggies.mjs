// The two buggies from assets/private/, kept on this machine: their authors do not allow redistribution.
// Neither file has textures or named wheels: sort every connected piece by its place, and give it a plain material.
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Euler, Quaternion, Vector3, CylinderGeometry } from 'three';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const WHEELS = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'];

// Linear colour, metalness, roughness. Names starting with Pneus, Phare, Feux and Interieur mean something to the game.
const MATERIALS = {
  Pneus: [[0.012, 0.012, 0.013], 0, 0.95],
  Jante: [[0.33, 0.31, 0.28], 0.85, 0.42],
  Rouille: [[0.2, 0.075, 0.03], 0.55, 0.7],
  Acier: [[0.3, 0.3, 0.31], 0.85, 0.38],
  Sombre: [[0.035, 0.036, 0.04], 0.5, 0.6],
  Cuir: [[0.09, 0.036, 0.016], 0, 0.75],
  Peinture_rouge: [[0.32, 0.022, 0.012], 0.25, 0.42],
  Peinture_sable: [[0.42, 0.25, 0.075], 0.2, 0.5],
  Cuivre: [[0.5, 0.17, 0.06], 0.9, 0.35],
  Phare_blanc: [[0.85, 0.85, 0.8], 0, 0.2],
  Feux_red_light: [[0.3, 0.005, 0.004], 0, 0.3],
};

const wheelAt = (c) => `wheel_${c.z > 0 ? 'F' : 'R'}${c.x > 0 ? 'L' : 'R'}`;

const MODELS = {
  sandshark: {
    scale: 0.034, ground: -0.8,
    // Meshes are unnamed: by their order in the file.
    piece(mesh, c) {
      if (mesh === 0) return [wheelAt(c), 'Rouille'];
      if (mesh === 2 || mesh === 3) return [wheelAt(c), 'Pneus'];
      if (mesh === 9 && c.z > 6 && c.z < 10) return ['handwheel', 'Sombre'];
      return [null, { 1: 'Acier', 5: 'Cuivre', 6: 'Sombre', 7: 'Sombre', 8: 'Cuir', 9: 'Acier', 10: 'Peinture_rouge', 11: 'Cuivre', 14: 'Rouille', 21: 'Acier' }[mesh] ?? 'Sombre'];
    },
    pivots: { handwheel: [0, 24, 8] },
    // The model has no lamps: position, radius, depth.
    lamps: [['Phare_blanc', [6.5, 18.2, 40], 1.9], ['Feux_red_light', [13, 24.5, -40.5], 1.2]],
  },
  hopper: {
    scale: 0.0085, ground: -1.5,
    piece(mesh, c, box, name, reach) {
      const wheel = /^(Front|Rear)_[LR]_Wheel/.test(name);
      if (wheel) return [wheelAt(c), reach > 0.62 ? 'Pneus' : 'Jante'];
      if (name.startsWith('Steering')) return ['handwheel', 'Sombre'];
      if (name.startsWith('Roll_Cage')) return [null, 'Peinture_sable'];
      const materials = [['Seat', 'Cuir'], ['Engine', 'Acier'], ['Chassis', 'Rouille'], ['Meshing', 'Sombre'], ['Gauss', 'Sombre'], ['Coil', 'Cuivre'],
        ['NOS', 'Peinture_rouge'], ['Ammo_Ammo', 'Cuivre'], ['polySurface', 'Acier'], ['GearBox', 'Acier']];
      return [null, materials.find(([start]) => name.startsWith(start))?.[1] ?? 'Sombre'];
    },
    pivots: { handwheel: [28.5, 113.5, 16] },
    // Only the glass, on the outer face of the housings.
    glass(name, box, normal) {
      if (!name.startsWith('Roll_Cage')) return null;
      const [x, y] = [Math.abs((box.min.x + box.max.x) / 2), (box.min.y + box.max.y) / 2];
      if (box.min.z > 220 && box.max.z < 238 && Math.abs(x - 35.5) < 3 && y > 95 && normal.z > 0.8) return 'Phare_blanc';
      if (box.max.z < -266 && Math.abs(x - 44) < 4 && y > 130 && normal.z < -0.8) return 'Feux_red_light';
      return null;
    },
  },
};

/** Vertices that share a place belong together: list the triangles of each connected piece. */
function pieces(position, index) {
  const ids = new Map(), parent = [], vertex = [];
  const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (let i = 0; i < position.length; i++) {
    const key = position[i].toArray().map((v) => v.toFixed(2)).join();
    if (!ids.has(key)) { ids.set(key, parent.length); parent.push(parent.length); }
    vertex.push(ids.get(key));
  }
  for (let t = 0; t < index.length; t += 3) for (const k of [1, 2]) parent[find(vertex[index[t + k]])] = find(vertex[index[t]]);
  const groups = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const root = find(vertex[index[t]]);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push([index[t], index[t + 1], index[t + 2]]);
  }
  return [...groups.values()];
}

for (const [id, spec] of Object.entries(MODELS)) {
  const source = await io.read(`assets/private/${id}.glb`);
  const bins = new Map(); // "node|material" → vertices
  const put = (group, material, position, normal) => {
    const key = `${group ?? ''}|${material}`;
    if (!bins.has(key)) bins.set(key, { positions: [], normals: [] });
    bins.get(key).positions.push(position);
    bins.get(key).normals.push(normal);
  };
  let number = 0;
  for (const node of source.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    for (const primitive of mesh.listPrimitives()) {
      const read = (name) => { const a = primitive.getAttribute(name); return Array.from({ length: a.getCount() }, (_, i) => new Vector3(...a.getElement(i, []))); };
      const position = read('POSITION'), normal = read('NORMAL'), index = [...primitive.getIndices().getArray()];
      const hub = new Vector3(), whole = { min: new Vector3(1e9, 1e9, 1e9), max: new Vector3(-1e9, -1e9, -1e9) };
      for (const p of position) { whole.min.min(p); whole.max.max(p); }
      hub.addVectors(whole.min, whole.max).multiplyScalar(0.5);
      const radius = (whole.max.y - whole.min.y) / 2;
      for (const triangles of pieces(position, index)) {
        const box = { min: new Vector3(1e9, 1e9, 1e9), max: new Vector3(-1e9, -1e9, -1e9) };
        let reach = 0;
        for (const i of triangles.flat()) {
          box.min.min(position[i]); box.max.max(position[i]);
          reach = Math.max(reach, Math.hypot(position[i].y - hub.y, position[i].z - hub.z) / radius);
        }
        const center = new Vector3().addVectors(box.min, box.max).multiplyScalar(0.5);
        const [group, material] = spec.piece(number, center, box, node.getName(), reach);
        for (const triangle of triangles) {
          const facing = new Vector3().addVectors(normal[triangle[0]], normal[triangle[1]]).add(normal[triangle[2]]).normalize();
          const glass = spec.glass?.(node.getName(), box, facing);
          for (const i of triangle) put(group, glass ?? material, position[i], normal[i]);
        }
      }
    }
    number++;
  }
  for (const [material, [x, y, z], radius] of spec.lamps ?? []) for (const side of [1, -1]) {
    const turn = new Quaternion().setFromEuler(new Euler(z > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0));
    const add = (name, r, depth, back) => {
      const g = new CylinderGeometry(r, r, depth, 20).toNonIndexed();
      for (let i = 0; i < g.attributes.position.count; i++) {
        put(null, name, new Vector3().fromBufferAttribute(g.attributes.position, i).applyQuaternion(turn).add(new Vector3(side * x, y, z + Math.sign(z) * back)),
          new Vector3().fromBufferAttribute(g.attributes.normal, i).applyQuaternion(turn));
      }
    };
    add(material, radius, 0.5, 0);
    add('Sombre', radius * 1.2, 2, -0.9);
  }

  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(id);
  const place = (v) => new Vector3(v.x, v.y - spec.ground, v.z).multiplyScalar(spec.scale);
  const materials = new Map(), nodes = new Map();
  const pivotOf = (group) => {
    if (spec.pivots[group]) return new Vector3(...spec.pivots[group]);
    const min = new Vector3(1e9, 1e9, 1e9), max = new Vector3(-1e9, -1e9, -1e9);
    for (const [key, { positions }] of bins) if (key.startsWith(group + '|')) for (const p of positions) { min.min(p); max.max(p); }
    return min.add(max).multiplyScalar(0.5);
  };
  let triangles = 0;
  for (const [key, { positions, normals }] of bins) {
    const [group, name] = key.split('|');
    if (!materials.has(name)) {
      const [color, metallic, roughness] = MATERIALS[name];
      materials.set(name, doc.createMaterial(name).setBaseColorFactor([...color, 1]).setMetallicFactor(metallic).setRoughnessFactor(roughness));
    }
    let parent = scene, origin = new Vector3();
    if (group) {
      if (!nodes.has(group)) {
        const at = place(pivotOf(group));
        nodes.set(group, { node: doc.createNode(group).setTranslation(at.toArray()), at });
        scene.addChild(nodes.get(group).node);
      }
      ({ node: parent, at: origin } = nodes.get(group));
    }
    const seen = new Map(), p = [], n = [], index = [];
    positions.forEach((v, i) => {
      const a = place(v).sub(origin).toArray(), b = normals[i].toArray();
      const same = [...a, ...b].map((x) => x.toFixed(4)).join();
      if (!seen.has(same)) { seen.set(same, seen.size); p.push(...a); n.push(...b); }
      index.push(seen.get(same));
    });
    triangles += index.length / 3;
    const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    parent.addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(doc.createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', new Float32Array(p))).setAttribute('NORMAL', accessor('VEC3', new Float32Array(n)))
      .setIndices(accessor('SCALAR', new Uint32Array(index))).setMaterial(materials.get(name)))));
  }
  for (const name of WHEELS) if (!nodes.has(name)) throw new Error(`${id}: no ${name}`);
  console.log(id, triangles, 'triangles', [...nodes].map(([name, { at }]) => `${name} ${at.toArray().map((v) => v.toFixed(2))}`).join(' | '));
  await io.write(`public/models/${id}.glb`, doc);
}
