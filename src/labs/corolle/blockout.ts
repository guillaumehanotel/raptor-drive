import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { type City, FURNITURE, type Part, SPANNING, WHO_TINT, type World, shapeOf } from '../../world';
import type { Stage } from '../stage';
import { type Houses, wallMaterial } from '../town/blockout';

/**
 * A TOWN IN GREY, BY WHAT EACH THING IS. Still no texture: but a station is a barrel over its tracks, a tank a drum, a
 * house on arcades a street one walks under, a pier a pier. The outline says the use, and the use is what one finds
 * one's way by. Every volume one could stand on or bump into is solid.
 */
const TINT: Record<string, number> = { roof: 0x9c5b3c, glass: 0x9fc7c0, metal: 0x6f7a80, water: 0x5b8fa8, stone: 0xa9a297, wood: 0x7b5a3c, plant: 0x5f7d4a, rust: 0x9a4f33, white: 0xf1ece0, sap: 0x8e3fa8 };
const STATE: Record<string, number> = { lived: 0xe9d7ac, empty: 0xb3a590, ruin: 0x7a6c60, sealed: 0x9a8078, works: 0xcf9a55 };
const FOOT = 2.5, UP = new THREE.Vector3(0, 1, 0);

/** Each shape once, a metre across, deep and tall, standing on the ground at its middle. */
function units(): Record<string, THREE.BufferGeometry> {
  const prism = (profile: [number, number][]): THREE.BufferGeometry => {
    // A profile in (x, y), pulled along z from -0.5 to 0.5: its two ends and its sides.
    const at: number[] = [], n = profile.length;
    for (let k = 1; k + 1 < n; k++) for (const z of [-0.5, 0.5]) { const tri = z > 0 ? [0, k, k + 1] : [0, k + 1, k]; for (const i of tri) at.push(profile[i][0], profile[i][1], z); }
    for (let k = 0; k < n; k++) { const a = profile[k], b = profile[(k + 1) % n]; at.push(a[0], a[1], 0.5, a[0], a[1], -0.5, b[0], b[1], -0.5, a[0], a[1], 0.5, b[0], b[1], -0.5, b[0], b[1], 0.5); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.computeVertexNormals();
    return g;
  };
  return {
    box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    drum: new THREE.CylinderGeometry(0.5, 0.5, 1, 18).translate(0, 0.5, 0),
    cone: new THREE.ConeGeometry(0.5, 1, 18).translate(0, 0.5, 0),
    dome: new THREE.SphereGeometry(0.5, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2, 1),
    cup: new THREE.CylinderGeometry(0.5, 0.16, 1, 20).translate(0, 0.5, 0),
    vault: new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 2, 1),
    gable: prism([[-0.5, 0], [0.5, 0], [0, 1]]),
    shed: prism([[-0.5, 0], [0.5, 0], [0.5, 1]]),
  };
}

/** The houses of a town by their volumes. */
export function shaped(stage: Stage, city: City): Houses {
  return (group, solid) => {
    const { buildings } = city, geometry = units(), lists = new Map<string, { m: THREE.Matrix4; tint: number | null; of: number }[]>();
    const q = new THREE.Quaternion(), turned = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), color = new THREE.Color(), across = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2);
    const doors: THREE.Matrix4[] = [], doorTint: number[] = [];
    buildings.forEach((b, i) => {
      const fx = Math.sin(b.turn), fz = Math.cos(b.turn), rx = fz, rz = -fx, seed = Math.abs(Math.sin(b.x * 12.9898 + b.z * 78.233) * 43758.5453), draw = (salt: number) => { const v = Math.sin(seed + salt * 37.719) * 43758.5453; return v - Math.floor(v); };
      const parts: Part[] = shapeOf(b, draw);
      q.setFromAxisAngle(UP, b.turn);
      for (const part of parts) {
        const down = part.y === 0 && (part.shape === 'box' || part.shape === 'drum') && b.kind !== 'buried' ? FOOT : 0, tall = part.h + down, sx = part.across ? part.d : part.w, sz = part.across ? part.w : part.d;
        turned.copy(q); if (part.across) turned.multiply(across);
        at.set(b.x + rx * part.u - fx * part.v, b.y + part.y - down, b.z + rz * part.u - fz * part.v);
        const walled = part.shape === 'box' && (part.tint === undefined || part.tint === 'wall'), name = walled ? 'wall' : part.shape;
        let list = lists.get(name); if (!list) lists.set(name, list = []);
        list.push({ m: new THREE.Matrix4().compose(at, turned, size.set(sx, tall, sz)), tint: part.tint === undefined || part.tint === 'wall' ? null : TINT[part.tint], of: i });
        if (part.open) continue;
        // Solid: a box for what is square, a drum for what is round, and for a roof what one could stand on of it.
        const round = part.shape === 'drum' || part.shape === 'cone' || part.shape === 'dome' || part.shape === 'cup', high = part.shape === 'box' || part.shape === 'drum' ? tall : part.shape === 'dome' ? tall * 0.8 : tall * 0.6;
        if (part.shape === 'cup' && part.y > 12) continue;
        const desc = round && Math.abs(sx - sz) < 0.6 ? RAPIER.ColliderDesc.cylinder(high / 2, (sx / 2) * (part.shape === 'drum' ? 1 : part.shape === 'dome' ? 0.86 : 0.6)) : RAPIER.ColliderDesc.cuboid(sx / 2, high / 2, sz / 2);
        solid(desc.setTranslation(at.x, at.y + high / 2, at.z).setRotation(turned));
      }
      if (FURNITURE.has(b.kind) || SPANNING.has(b.kind) || b.kind === 'buried') return;
      // Under an arcade the door is in the wall at the back of it, not at the edge of the street.
      const back = b.kind === 'arcade' ? 2.9 : 0;
      doors.push(new THREE.Matrix4().compose(at.set(b.doorAt[0] - fx * back, b.doorAt[2] + 1.1, b.doorAt[1] - fz * back), q, size.set(1, 1, 1)));
      doorTint.push(b.state === 'sealed' ? 0xb8281c : 0x33251c);
    });
    const meshes: { mesh: THREE.InstancedMesh; list: { tint: number | null; of: number }[] }[] = [], plain = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), walls = wallMaterial();
    for (const [name, list] of lists) {
      const mesh = new THREE.InstancedMesh(geometry[name === 'wall' ? 'box' : name], name === 'wall' ? walls : plain, list.length);
      list.forEach((one, k) => mesh.setMatrixAt(k, one.m));
      mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere();
      group.add(mesh);
      meshes.push({ mesh, list });
    }
    const leaf = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 2.2, 0.36), new THREE.MeshLambertMaterial(), doors.length);
    doors.forEach((m, k) => { leaf.setMatrixAt(k, m); leaf.setColorAt(k, color.setHex(doorTint[k])); });
    leaf.computeBoundingSphere();
    group.add(leaf);
    void stage;
    return (access) => {
      for (const { mesh, list } of meshes) { list.forEach((one, k) => { const b = buildings[one.of]; mesh.setColorAt(k, one.tint !== null ? color.setHex(one.tint) : access ? color.set(WHO_TINT[b.reach]) : color.setHex(STATE[b.state] ?? STATE.empty)); }); if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
    };
  };
}

/** What the plan of a drawn town holds besides its houses: the arches between its piers, its walls and hedges, the pipes that lie on its ground, its tilled plots. */
export function furnish(stage: Stage, world: World, city: City, group: THREE.Group): void {
  const { plan } = city, solid = (desc: RAPIER.ColliderDesc) => stage.world.createCollider(desc), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), m = new THREE.Matrix4();

  // ── Arches: between two piers that follow each other along what they carry, a wall under the deck with its round opening ──
  const bay = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(-0.5, 1), new THREE.Vector2(0.5, 1), new THREE.Vector2(0.5, 0), new THREE.Vector2(0.46, 0)]);
  bay.absellipse(0, 0, 0.46, 0.86, 0, Math.PI, false); bay.lineTo(-0.5, 0);
  const arch = new THREE.ExtrudeGeometry(bay, { depth: 1, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.5), bays: THREE.Matrix4[] = [];
  for (const span of plan.spans) {
    if (span.kind !== 'platform') continue;
    const along: { s: number; x: number; z: number; top: number; d: number }[] = [];
    let run = 0;
    for (let k = 0; k + 1 < span.points.length; k++) {
      const a = span.points[k], b = span.points[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz);
      for (const pier of city.buildings) { if (pier.kind !== 'pier') continue; const t = ((pier.x - a[0]) * dx + (pier.z - a[1]) * dz) / (long * long); if (t < 0 || t >= 1 || Math.abs((pier.x - a[0]) * dz - (pier.z - a[1]) * dx) / long > 1.5) continue; along.push({ s: run + t * long, x: pier.x, z: pier.z, top: a[2] + (b[2] - a[2]) * t - (span.thick ?? 1), d: Math.min(pier.w, pier.d) }); }
      run += long;
    }
    along.sort((a, b) => a.s - b.s);
    for (let k = 0; k + 1 < along.length; k++) {
      const a = along[k], b = along[k + 1], long = Math.hypot(b.x - a.x, b.z - a.z);
      if (long < 6 || long > 56) continue;
      const rise = Math.min(0.5 * long, Math.max(3, Math.min(a.top, b.top) - Math.max(world.height(a.x, a.z), world.height(b.x, b.z)) - 3.2));
      if (rise < 3) continue;
      q.setFromAxisAngle(UP, Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2);
      bays.push(new THREE.Matrix4().compose(at.set((a.x + b.x) / 2, Math.min(a.top, b.top) - rise + 0.02, (a.z + b.z) / 2), q, size.set(long, rise, Math.max(2.4, a.d - 0.4))));
    }
  }
  const stone = new THREE.MeshLambertMaterial({ color: 0xa9a297 }), arches = new THREE.InstancedMesh(arch, stone, bays.length);
  bays.forEach((one, k) => arches.setMatrixAt(k, one));
  arches.castShadow = arches.receiveShadow = true; arches.computeBoundingSphere();
  group.add(arches);

  // ── Walls, hedges, fences: a box a length, as tall as they are; pipes: a round one lying on the ground ──
  const runs: Record<string, THREE.Matrix4[]> = { wall: [], hedge: [], fence: [], parapet: [], pipe: [] };
  for (const f of plan.fences ?? []) for (let k = 0; k + 1 < f.points.length; k++) {
    const a = f.points[k], b = f.points[k + 1], ya = world.height(a[0], a[1]), yb = world.height(b[0], b[1]), dx = b[0] - a[0], dz = b[1] - a[1], flat = Math.hypot(dx, dz), long = Math.hypot(flat, yb - ya);
    if (flat < 0.4) continue;
    q.setFromEuler(new THREE.Euler(-Math.atan2(yb - ya, flat), Math.atan2(dx, dz), 0, 'YXZ'));
    if (f.kind === 'pipe') {
      // Buried where a way passes: a street is not closed by what feeds the town.
      if ([0.2, 0.5, 0.8].some((t) => city.edges.some((edge) => edge.kind !== 'catwalk' && edge.line.some((p) => Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t) < (edge.way?.half ?? 1.6) + 16)))) continue;
      at.set((a[0] + b[0]) / 2, (ya + yb) / 2 + f.h * 0.3, (a[1] + b[1]) / 2);
      runs.pipe.push(new THREE.Matrix4().compose(at, q, size.set(f.h, f.h, long + 0.4)));
      solid(RAPIER.ColliderDesc.cuboid(f.h * 0.36, f.h * 0.36, long / 2).setTranslation(at.x, at.y, at.z).setRotation(q));
      continue;
    }
    const thick = f.kind === 'hedge' ? 0.9 : f.kind === 'fence' ? 0.12 : 0.36;
    at.set((a[0] + b[0]) / 2, (ya + yb) / 2 + f.h / 2 - 0.3, (a[1] + b[1]) / 2);
    runs[f.kind].push(new THREE.Matrix4().compose(at, q, size.set(thick, f.h + 0.6, long + thick)));
    solid(RAPIER.ColliderDesc.cuboid(thick / 2, f.h / 2 + 0.3, long / 2).setTranslation(at.x, at.y, at.z).setRotation(q));
  }
  const tints: Record<string, number> = { wall: 0xc4b39a, hedge: 0x5f7d4a, fence: 0x7b5a3c, parapet: 0xb9ad98, pipe: 0x8e3fa8 }, round = new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(Math.PI / 2), square = new THREE.BoxGeometry(1, 1, 1);
  for (const [kind, list] of Object.entries(runs)) {
    if (!list.length) continue;
    const mesh = new THREE.InstancedMesh(kind === 'pipe' ? round : square, new THREE.MeshLambertMaterial({ color: tints[kind] }), list.length);
    list.forEach((one, k) => mesh.setMatrixAt(k, one));
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere();
    group.add(mesh);
  }

  // ── Tilled ground: each plot laid on its land, a little over it ──
  const green: number[] = [];
  for (const plot of plan.plots ?? []) {
    const outline = plot.map((p) => new THREE.Vector2(p[0], p[1]));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(outline, [])) for (const n of [i, k, j]) green.push(plot[n][0], world.height(plot[n][0], plot[n][1]) + 0.12, plot[n][1]);
  }
  if (green.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(green, 3));
    g.computeVertexNormals();
    const tilled = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x8c9460, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -20 }));
    tilled.receiveShadow = true;
    group.add(tilled);
  }
  void m;
}
