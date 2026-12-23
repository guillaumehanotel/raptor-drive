// The animals, from CC0 models (docs/assets-evenements.md): node tools/build-fauna.mjs
// Each pose of each gait is computed here once. The game only reads them, in one draw per species: public/models/fauna.bin
//
// Quaternius animates its animals. Those of 3DAssets.dev stand still: their gaits are written below.
import { readFile, writeFile } from 'node:fs/promises';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { painted, read, weld } from './site-mesh.mjs';

globalThis.self ??= globalThis;
await MeshoptSimplifier.ready;
const FRAMES = { walk: 12, run: 12, idle: 4, eat: 4 };
const TAU = Math.PI * 2;
const SPECIES = {
  horse: { file: 'qt_Horse', height: 2.15, tris: 1500, coat: { Main: 0x5a3a22, Main_Dark: 0x3a2416, Main_Light: 0x7a5636, Hooves: 0x1c1713, Hair: 0x17110d, Muzzle: 0x2a1c14 } },
  coyote: { file: 'qt_Wolf', height: 0.82, tris: 1100, coat: { Main: 0x7d6a4e, Main_Light: 0xb09a76, Nose: 0x1a1512 } },
  jackal: { file: 'qt_Fox', height: 0.66, tris: 1100, coat: { Main: 0x9a7440, Black: 0x40342a, Main_Light: 0xc0a678, Grey: 0x4c453b } },
  fennec: { file: 'qt_Fox', height: 0.44, tris: 900, ears: 1.9, coat: { Main: 0xcaa873, Black: 0x8a6e4a, Main_Light: 0xe6d3ac, Grey: 0xb79663 } },
  dog: { file: 'qt_Husky', height: 0.74, tris: 1000, coat: { Material: 0x5b4430, 'Material.006': 0x8a6b48, 'Material.001': 0x15110f, 'Material.002': 0x2a2019, 'Material.003': 0x9a8260 } },
  oryx: { file: 'qt_Deer', height: 1.75, tris: 1300, horns: { long: 0.95, back: 0.42, wide: 0.07, color: 0x1d1814 }, coat: { Main: 0xb3a084, Main_Light: 0xd8cbb2, Main_Dark: 0x2b231d, Hooves: 0x15110e } },
  gazelle: { file: 'qt_Deer', height: 1.15, tris: 1100, horns: { long: 0.3, back: 0.25, wide: 0.06, color: 0x2a221b }, coat: { Main: 0xb07c46, Main_Light: 0xe4d4b4, Main_Dark: 0x5a3b22, Hooves: 0x1a1512 } },
  goat: { file: 'qt_Deer', height: 1.05, tris: 1100, horns: { long: 0.42, back: 0.85, wide: 0.07, color: 0x4a4034 }, coat: { Main: 0x54402e, Main_Light: 0x8d7656, Main_Dark: 0x241b15, Hooves: 0x15110e } },
  vicuna: { file: 'qt_Alpaca', height: 1.7, tris: 1200, slim: 0.8, coat: { Main: 0xa8713c, Main_Light: 0xd9c6a4, Main_Dark: 0x7d5530, Muzzle: 0xc9b48e, Hooves: 0x1a1512 } },
  camel: { file: 'camel', height: 2.25, tris: 2600, gait: 'amble', dye: [0.78, 0.56, 0.36] },
  kangaroo: { file: 'kangaroo', height: 1.55, tris: 1300, gait: 'hop' },
  meerkat: { file: 'meerkat', height: 0.36, tris: 700, gait: 'watch', dye: [1, 0.8, 0.6] },
};

const srgb = (h) => new THREE.Color(h);
/** Every animal ends as: { color, index, poses: { walk: [Float32Array…], … } } in metres, feet on 0, head towards +Z. */
async function animated({ file, coat, horns, slim = 1, ears = 1 }) {
  const bytes = await readFile(`assets/cc0/${file}.glb`), { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  const clip = (name) => animations.find((c) => c.name.split('|').pop() === name);
  const mixer = new THREE.AnimationMixer(scene), meshes = [], colors = [], index = [];
  let head = null;
  scene.traverse((o) => { if (o.isSkinnedMesh || (o.isMesh && !/horn/i.test(o.name))) meshes.push(o); if (o.isBone && /^Head$/i.test(o.name)) head = o; });
  let total = 0;
  for (const mesh of meshes) {
    const { geometry, material } = mesh, n = geometry.attributes.position.count, c = coat?.[material.name] !== undefined ? srgb(coat[material.name]) : material.color.clone().multiplyScalar(0.8);
    for (let i = 0; i < n; i++) colors.push(c.r, c.g, c.b);
    for (const i of geometry.index.array) index.push(i + total);
    total += n;
  }
  // Horns, held by the head.
  let horn = null;
  if (horns) {
    const parts = [];
    for (const side of [1, -1]) {
      const path = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map((t) => new THREE.Vector3(side * horns.wide * (0.6 + 1.4 * t), horns.long * t * Math.cos(horns.back * t), -horns.long * t * Math.sin(horns.back * (0.6 + t)))));
      const tube = new THREE.TubeGeometry(path, 7, 1, 5), { position } = tube.attributes, centre = new THREE.Vector3(), p = new THREE.Vector3();
      for (let i = 0; i < position.count; i++) { const t = Math.floor(i / 6) / 7; path.getPointAt(t, centre); p.fromBufferAttribute(position, i).sub(centre).multiplyScalar(0.02 * (1 - 0.85 * t)).add(centre); position.setXYZ(i, p.x, p.y, p.z); }
      parts.push(tube);
    }
    horn = mergeGeometries(parts);
    const c = srgb(horns.color), n = horn.attributes.position.count;
    for (let i = 0; i < n; i++) colors.push(c.r, c.g, c.b);
    for (const i of horn.index.array) index.push(i + total);
    total += n;
  }
  const v = new THREE.Vector3(), q = new THREE.Vector3(), box = new THREE.Box3();
  const pose = (name, t) => {
    mixer.stopAllAction();
    const c = clip(name) ?? clip('Idle'), action = mixer.clipAction(c).reset().play();
    action.time = c.duration * t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    const out = new Float32Array(total * 3);
    let k = 0;
    for (const mesh of meshes) for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      v.fromBufferAttribute(mesh.geometry.attributes.position, i);
      if (mesh.isSkinnedMesh) mesh.applyBoneTransform(i, v);
      v.applyMatrix4(mesh.matrixWorld).toArray(out, k); k += 3;
    }
    if (horn && head) {
      // On top of the skull: the highest points around the bone of the head.
      if (!horn.userData.seat) {
        const at = head.getWorldPosition(new THREE.Vector3()), scale = SCALE.current;
        let top = -Infinity; const seat = new THREE.Vector3(), near = [];
        for (let i = 0; i < k; i += 3) { q.fromArray(out, i); if (Math.abs(q.x) < 0.05 / scale && q.distanceTo(at) < 0.32 / scale) near.push(q.clone()); }
        for (const p of near) if (p.y > top) { top = p.y; seat.copy(p); }
        horn.userData.seat = head.worldToLocal(seat.clone());
        horn.userData.turn = head.getWorldQuaternion(new THREE.Quaternion()).invert();
      }
      const at = head.localToWorld(horn.userData.seat.clone()), turn = head.getWorldQuaternion(new THREE.Quaternion()).multiply(horn.userData.turn), { position } = horn.attributes;
      for (let i = 0; i < position.count; i++) { v.fromBufferAttribute(position, i).multiplyScalar(1 / SCALE.current).applyQuaternion(turn).add(at).toArray(out, k); k += 3; }
    }
    return out;
  };
  const rest = pose('Idle', 0);
  if (ears > 1) SCALE.ears = { ears };
  const poses = { walk: 'Walk', run: 'Gallop', idle: 'Idle', eat: 'Eating' };
  return { color: new Float32Array(colors), index: new Uint32Array(index), rest, slim, poses: Object.fromEntries(Object.entries(poses).map(([k, name]) => [k, Array.from({ length: FRAMES[k] }, (_, f) => pose(name, f / FRAMES[k]))])), box };
}
const SCALE = { current: 1 };

/** A model that stands still: legs swing from the hip, seen from its own proportions. */
async function still({ file, gait, dye = [1, 1, 1] }) {
  const parts = (await read(`assets/cc0/${file}.glb`)).map((p) => p), colors = [], index = [], points = [];
  let total = 0;
  for (const part of parts) {
    const p = await painted(part), n = p.position.length / 3;
    for (let i = 0; i < n * 3; i++) { points.push(p.position[i]); colors.push(p.color[i] * 0.85 * dye[i % 3]); }
    for (const i of p.index) index.push(i + total);
    total += n;
  }
  const rest = new Float32Array(points), box = new THREE.Box3().setFromArray(rest), size = box.getSize(new THREE.Vector3());
  // Length along Z.
  if (size.x > size.z) for (let i = 0; i < rest.length; i += 3) [rest[i], rest[i + 2]] = [-rest[i + 2], rest[i]];
  box.setFromArray(rest); box.getSize(size);
  for (let i = 0; i < rest.length; i += 3) { rest[i] -= (box.min.x + box.max.x) / 2; rest[i + 1] -= box.min.y; rest[i + 2] -= (box.min.z + box.max.z) / 2; }
  // The head is the highest end.
  let front = 0, back = 0;
  for (let i = 0; i < rest.length; i += 3) if (rest[i + 1] > size.y * 0.8) { if (rest[i + 2] > 0) front++; else back++; }
  if (back > front) for (let i = 0; i < rest.length; i += 3) { rest[i] *= -1; rest[i + 2] *= -1; }
  const H = size.y, L = size.z, hip = gait === 'hop' ? 0.42 * H : 0.5 * H;
  const turnX = (p, y, z, a) => { const c = Math.cos(a), s = Math.sin(a), dy = p.y - y, dz = p.z - z; p.y = y + dy * c - dz * s; p.z = z + dy * s + dz * c; };
  const p = new THREE.Vector3();
  const pose = (kind, t) => {
    const out = new Float32Array(rest.length);
    for (let i = 0; i < rest.length; i += 3) {
      p.fromArray(rest, i);
      const x0 = p.x, y0 = p.y, z0 = p.z, side = x0 > 0 ? 1 : -1, fore = z0 > 0;
      if (gait === 'amble') {
        // Camels move both legs of one side together.
        const amount = { walk: 0.36, run: 0.62, idle: 0, eat: 0 }[kind], phase = TAU * (t + (side > 0 ? 0 : 0.5) + (fore ? 0.08 : 0)), leg = THREE.MathUtils.smoothstep(hip - y0, 0, H * 0.16) * (Math.abs(z0) < L * 0.42 ? 1 : 1), pivot = fore ? L * 0.2 : -L * 0.24;
        if (leg > 0 && amount) {
          const lift = Math.max(0, Math.cos(phase)), knee = hip * 0.5, bend = lift * amount * 1.5 * THREE.MathUtils.smoothstep(knee - y0, -H * 0.03, H * 0.05);
          turnX(p, knee, pivot, bend * (fore ? 1 : 1));
          turnX(p, hip, pivot, -Math.sin(phase) * amount * leg);
        }
        if (amount) { p.y += Math.sin(TAU * 2 * t) * 0.018 * H; p.x += Math.sin(TAU * t) * 0.012 * H * (y0 / H); }
        if (y0 > hip && z0 > L * 0.2) { const neck = THREE.MathUtils.smoothstep(z0, L * 0.2, L * 0.36); turnX(p, H * 0.62, L * 0.24, neck * (kind === 'eat' ? 0.95 : amount * 0.14 * Math.sin(TAU * 2 * t + 1) + (kind === 'idle' ? 0.05 * Math.sin(TAU * t) : 0))); }
      } else if (gait === 'hop' && (kind === 'walk' || kind === 'run')) {
        const air = Math.max(0, Math.sin(Math.PI * Math.min(1, t / 0.7))), push = t > 0.7 ? (t - 0.7) / 0.3 : 0, big = kind === 'run' ? 1 : 0.5;
        const thigh = THREE.MathUtils.smoothstep(hip - y0, 0, H * 0.1) * (z0 > -L * 0.2 ? 1 : 0.2), swing = big * (0.75 * Math.cos(Math.PI * Math.min(1, t / 0.7)) * -1 + 1.5 * push - 0.75);
        if (z0 < -L * 0.12) turnX(p, H * 0.3, -L * 0.12, big * 0.35 * Math.cos(TAU * t)); // the tail balances
        else if (y0 < hip) turnX(p, hip, -L * 0.02, swing * thigh * 0.9);
        turnX(p, hip, 0, 0.55 * big + 0.12 * Math.sin(TAU * t));
        p.y += H * (0.42 * big * air + 0.02);
      } else if (gait === 'hop') turnX(p, hip, 0, kind === 'eat' ? 0.75 : 0.04 * Math.sin(TAU * t));
      else {
        const up = THREE.MathUtils.smoothstep(y0, H * 0.35, H * 0.8), look = (kind === 'idle' ? [-0.6, 0.2, 0.7, 0][Math.round(t * 4) % 4] : 0) * up;
        [p.x, p.z] = [p.x * Math.cos(look) + p.z * Math.sin(look), p.z * Math.cos(look) - p.x * Math.sin(look)];
        if (kind === 'run' || kind === 'walk') { turnX(p, H * 0.18, 0, 1.15); p.y += H * 0.1 + H * 0.12 * Math.abs(Math.sin(TAU * t)); }
      }
      p.toArray(out, i);
    }
    return out;
  };
  return { color: new Float32Array(colors), index: new Uint32Array(index), rest, slim: 1, poses: Object.fromEntries(Object.entries(FRAMES).map(([k, n]) => [k, Array.from({ length: n }, (_, f) => pose(k, f / n))])) };
}

/** Points that are at the same place with the same colour in the rest pose are one point. */
function welded({ rest, color, index }) {
  const known = new Map(), keep = [], remap = new Uint32Array(rest.length / 3);
  for (let i = 0; i < remap.length; i++) {
    const key = [...rest.subarray(i * 3, i * 3 + 3)].map((v) => Math.round(v * 4000 * SCALE.current)).join() + [...color.subarray(i * 3, i * 3 + 3)].map((v) => Math.round(v * 60)).join();
    if (!known.has(key)) { known.set(key, keep.length); keep.push(i); }
    remap[i] = known.get(key);
  }
  return { keep, index: Uint32Array.from(index, (i) => remap[i]) };
}

const out = [], head = {};
let offset = 0;
const push = (array) => { const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength), at = offset; out.push(bytes); offset += bytes.length; const pad = (4 - (offset % 4)) % 4; if (pad) { out.push(Buffer.alloc(pad)); offset += pad; } return at; };
for (const [name, species] of Object.entries(SPECIES)) {
  SCALE.current = 1;
  let model = await (species.gait ? still(species) : animated({ ...species, horns: null }));
  const box = new THREE.Box3().setFromArray(model.rest);
  let scale = species.height / (box.max.y - box.min.y);
  SCALE.current = scale;
  if (species.horns) model = await animated(species);
  const { keep, index: whole } = welded(model);
  const rest = new Float32Array(keep.length * 3), color = new Float32Array(keep.length * 3);
  keep.forEach((from, to) => { for (let k = 0; k < 3; k++) { rest[to * 3 + k] = model.rest[from * 3 + k] * scale; color[to * 3 + k] = model.color[from * 3 + k]; } });
  const reduce = (count) => {
    const [index] = MeshoptSimplifier.simplifyWithAttributes(whole, rest, 3, color, 3, [0.3, 0.3, 0.3], null, count * 3, 0.08, ['ErrorAbsolute']);
    if (index.length <= count * 3.6) return index;
    return MeshoptSimplifier.simplifySloppy(whole, rest, 3, null, count * 3, 1)[0];
  };
  let near = reduce(species.tris), far = reduce(Math.round(species.tris * 0.2));
  const used = [...new Set([...near, ...far])], place = new Map(used.map((v, i) => [v, i]));
  near = Uint16Array.from(near, (v) => place.get(v)); far = Uint16Array.from(far, (v) => place.get(v));
  // Points at the same place, of two colours, share their shading: no hard edge between them.
  const twins = new Map(), twin = used.map((v) => { const key = [0, 1, 2].map((k) => Math.round(rest[v * 3 + k] * 2000)).join(); if (!twins.has(key)) twins.set(key, twins.size); return twins.get(key); });
  const n = used.length, all = Object.entries(model.poses).flatMap(([, list]) => list);
  // Real size, one box for every pose.
  const poses = all.map((pose) => { const p = new Float32Array(n * 3); used.forEach((v, i) => { const from = keep[v]; p[i * 3] = pose[from * 3] * scale * (species.slim ?? 1); p[i * 3 + 1] = (pose[from * 3 + 1] - (species.gait ? 0 : box.min.y)) * scale; p[i * 3 + 2] = pose[from * 3 + 2] * scale; }); return p; });
  if (species.ears) { // wide ears: what stands above the skull grows
    const idle = poses[FRAMES.walk + FRAMES.run], top = Math.max(...idle.filter((_, i) => i % 3 === 1)), z = []; idle.forEach((v, i) => { if (i % 3 === 1 && v > top * 0.93) z.push(idle[i + 1]); });
    const picked = []; for (let i = 0; i < n; i++) if (idle[i * 3 + 1] > top * 0.86 && Math.abs(idle[i * 3 + 2] - z.reduce((a, b) => a + b, 0) / z.length) < 0.06) picked.push(i);
    for (const p of poses) { const y = Math.min(...picked.map((i) => p[i * 3 + 1])); for (const i of picked) { p[i * 3 + 1] = y + (p[i * 3 + 1] - y) * species.ears; p[i * 3] *= 1.5; } }
  }
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const p of poses) for (let i = 0; i < p.length; i++) { low[i % 3] = Math.min(low[i % 3], p[i]); high[i % 3] = Math.max(high[i % 3], p[i]); }
  const data = new Uint16Array(poses.length * n * 4), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  poses.forEach((p, f) => {
    const normal = new Float32Array(twins.size * 3);
    for (let t = 0; t < near.length; t += 3) {
      a.fromArray(p, near[t] * 3); b.fromArray(p, near[t + 1] * 3).sub(a); c.fromArray(p, near[t + 2] * 3).sub(a); b.cross(c);
      for (let k = 0; k < 3; k++) { const at = twin[near[t + k]] * 3; normal[at] += b.x; normal[at + 1] += b.y; normal[at + 2] += b.z; }
    }
    for (let i = 0; i < n; i++) {
      const at = (f * n + i) * 4;
      for (let k = 0; k < 3; k++) data[at + k] = Math.round(((p[i * 3 + k] - low[k]) / (high[k] - low[k])) * 65535);
      a.fromArray(normal, twin[i] * 3).normalize();
      const sum = Math.abs(a.x) + Math.abs(a.y) + Math.abs(a.z) || 1; let x = a.x / sum, y = a.y / sum;
      if (a.z < 0) [x, y] = [(1 - Math.abs(y)) * Math.sign(x || 1), (1 - Math.abs(x)) * Math.sign(y || 1)];
      data[at + 3] = Math.round((x * 0.5 + 0.5) * 255) * 256 + Math.round((y * 0.5 + 0.5) * 255);
    }
  });
  const colors = new Uint8Array(n * 4);
  used.forEach((v, i) => { for (let k = 0; k < 3; k++) colors[i * 4 + k] = Math.round(Math.min(1, color[v * 3 + k]) ** (1 / 2.2) * 255); });
  // Where the eyes are, for the night.
  const idle = poses[FRAMES.walk + FRAMES.run], z = Math.max(...idle.filter((_, i) => i % 3 === 2)), eye = [0, 0, 0]; let seen = 0;
  for (let i = 0; i < n; i++) if (idle[i * 3 + 2] > z - 0.22 * species.height ** 0.5) { eye[1] = Math.max(eye[1], idle[i * 3 + 1]); eye[2] += idle[i * 3 + 2]; seen++; }
  head[name] = { vertices: n, frames: poses.length, low, high, eye: [0, eye[1] * 0.93, eye[2] / seen], near: [push(near), near.length], far: [push(far), far.length], color: push(colors), poses: push(data) };
  console.log(name, `${n} points, ${near.length / 3} / ${far.length / 3} triangles, ${(data.byteLength / 1024).toFixed(0)} ko`);
}
const json = Buffer.from(JSON.stringify({ gaits: FRAMES, species: head })), size = Buffer.alloc(4);
const padded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
size.writeUInt32LE(padded.length);
await writeFile('public/models/fauna.bin', Buffer.concat([size, padded, ...out]));
console.log(`fauna.bin ${((offset + padded.length) / 1e6).toFixed(2)} Mo`);
