import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Way } from '../architecture/street';
import type { Packed } from '../architecture/clay/pack';
import type { Mood } from '../architecture/material';
import { fbm, smoothstep } from '../noise';
import type { Act } from '../folk/acts';
import type { Thing, Who } from '../folk/species';
import { paced, rows } from '../architecture/pace';
import { Model } from '../architecture/model';
import { Ensemble, fetchAll, fetchModel } from '../quarter/ensemble';
import type { Dweller } from '../quarter/house';
import { BACK_FOLK, BOAT_FOLK, CORNER_FOLK, FLANK_FOLK, CRANE_FOLK, FRONT_FOLK, LANE_A_FOLK, LANE_B_FOLK, SCHOOL_FOLK, VASES_FOLK, WINCH_FOLK } from './folk';
import { LOW_HOUSES, quayEdge, shelfEdge, WRECKS, aboard, bedLevel, CARGO, CRANE, FLOOR, floorAt, LANE, SOUTH, LANDING, LIGHT, paved, QUAY, ROAD, roadLevel, TRACKS, trodden, WAY, GATE, SCHOOL, VASES } from './plan';
import { berth, flames, Glints, halos, pavingMaterial, saltMaterial, tame, touchdown, type Flame } from './paint';

/** A part drawn in one piece, from one file. */
const AWAY = { sharp: false, reach: 14 }, WHOLE = { reach: 14 }, UP = new THREE.Vector3(0, 1, 0);
/** Where the winch, the market and the boat stand, and the way they face. */
export const SPOTS = {
  office: { x: -6.9, z: -5.2, yaw: 0 }, winch: { x: -6.5, z: -4.5, yaw: 0.95 }, planted: { x: -5.3, z: 2.5, yaw: -0.16 }, front: { x: -5.1, z: -18.6, yaw: Math.PI / 2 - 0.07 }, back: { x: -12.6, z: -22.4, yaw: Math.PI / 2 - 0.18 },
} as const;

/** The square of the winch and of the market, m. */
const MARKET = { x: -20, z: -34, wide: 25, long: 42 };

/** The road: stones to the edges, salt that laps over them, a band polished by feet in the middle. Its skirt goes under the ground on both sides. */
function roadFloor(): THREE.BufferGeometry {
  const own = new Floor(), cells = 20, rows = Math.floor(WAY.length / 0.5);
  for (let r = 0; r <= rows; r++) {
    const s = (r / rows) * WAY.length, [left, right] = paved(s), y = roadLevel(s), slope = (roadLevel(Math.min(WAY.length, s + 0.4)) - roadLevel(Math.max(0, s - 0.4))) / 0.8, { dx, dz } = WAY.at(s), l = Math.hypot(slope, 1), climb = smoothstep(ROAD.start, ROAD.start + 14, s);
    for (let k = 0; k <= cells; k++) {
      const t = k <= 1 ? 0 : k >= cells - 1 ? 1 : (k - 1) / (cells - 2), skirt = k === 0 ? 0.45 : k === cells ? -0.45 : 0, off = left - t * (left + right) + skirt, [x, z] = WAY.beside(s, off), edge = Math.min(left - off, off + right);
      const blown = (0.95 - 0.35 * climb) * smoothstep(0.75, -0.1, edge + 0.9 * fbm(x * 0.55, z * 0.55, 2, 3)) + 0.42 * smoothstep(0.08, 0.5, fbm(x * 0.25, z * 0.25, 2, 9)) * (1 - 0.6 * climb), middle = off + 0.25 * fbm(s * 0.08, 3, 2, 6);
      own.point([x, y - (skirt ? 0.5 : 0) + 0.02 * fbm(x * 0.7, z * 0.7, 2, 5), z], [(-dx * slope) / l, 1 / l, (-dz * slope) / l], [blown, Math.exp(-((middle / 1.5) ** 2)), 0.1, 0.5 * Math.exp(-(((Math.abs(off) - 0.85) / 0.3) ** 2))], [s / STONES, off / STONES, dx, dz]);
      if (r && k) { const p = r * (cells + 1) + k, q = p - cells - 1; own.index.push(q - 1, q, p - 1, q, p, p - 1); }
    }
  }
  return own.geometry();
}
/** m: one side of the picture of the stones. */
const STONES = 9;
/** The terrace before the door: stones that come apart into salt. */
function terrace(): THREE.BufferGeometry {
  const own = new Floor(), rings = 9, turns = 40;
  for (let r = 0; r <= rings; r++) for (let k = 0; k <= turns; k++) {
    const a = (k / turns) * Math.PI * 2, far = (r / rings) * LANDING.half, x = LANDING.x + Math.sin(a) * far, z = LANDING.z + Math.cos(a) * far;
    own.point([x, LANDING.y + 0.012, z], [0, 1, 0], [0.8 * smoothstep(LANDING.half - 1, LANDING.half, far + 1.2 * fbm(x * 0.4, z * 0.4, 2, 3)), 0.6 * smoothstep(LANDING.half, 2, far), 0.1, 0], [x / STONES, -z / STONES, 1, 0]);
    if (r && k) { const p = r * (turns + 1) + k, q = p - turns - 1; own.index.push(q - 1, p - 1, q, q, p - 1, p); }
  }
  return own.geometry();
}
/** The bed of the sea and what lies on the quays beside the stones: close cells where one walks, wide ones far away. */
async function saltFloor(): Promise<THREE.BufferGeometry> {
  const own = new Floor(), n = 176, mx = 24, mz = 22, spread = (k: number) => { const t = (k / n) * 2 - 1; return Math.sign(t) * (Math.abs(t) * 58 + Math.abs(t) ** 3 * 116); };
  await rows(n + 1, (j) => { for (let i = 0; i <= n; i++) {
    const x = mx + spread(i), z = mz + spread(j), far = Math.hypot(x, z), e = 0.4, y = bedLevel(x, z), nx = (bedLevel(x - e, z) - bedLevel(x + e, z)) / (2 * e), nz = (bedLevel(x, z - e) - bedLevel(x, z + e)) / (2 * e), l = Math.hypot(nx, 1, nz), quay = quayEdge(x, z), low = fbm(x * 0.045, z * 0.045, 3, 17), wind = fbm(x * 0.09 + z * 0.05, z * 0.03, 2, 29);
    let foot = 0; for (const [, wx, wz, , size] of WRECKS) foot = Math.max(foot, 1 - smoothstep(2.4 * size, 5.5 * size, Math.hypot(x - wx, z - wz)));
    const trod = Math.max(trodden(x, z), quay < 0 ? 0.62 * smoothstep(3, 5.5, Math.hypot(x - SPOTS.planted.x, z - SPOTS.planted.z)) * smoothstep(0.35, -0.1, fbm(x * 0.16, z * 0.16, 2, 41)) * (z < 6 ? 1 : 0.6) : 0), steep = 1 - smoothstep(0.86, 0.97, 1 / l);
    const plates = (quay < 1.5 ? 0.6 : 1) * (1 - 0.7 * foot) * (1 - steep) * (1 - 0.8 * smoothstep(2, 0, shelfEdge(x, z)) * 0.4), damp = quay < 3 ? 0 : smoothstep(-0.02, 0.3, low) * (1 - foot), blown = Math.max(quay < 0 ? 0.42 : 0, 0.75 * foot, smoothstep(0.12, 0.4, wind) * 0.9, quay < 4 ? 0.8 * smoothstep(4, 0.5, quay) : 0, steep);
    own.point([x, y, z], [nx / l, 1 / l, nz / l], [plates, damp, trod, 0], [1 - smoothstep(FLOOR - 9, FLOOR - 1, far), blown * (1 - 0.75 * trod), 1, 0]);
    if (i && j && far < FLOOR + 3) { const p = j * (n + 1) + i, q = p - n - 1; own.index.push(q - 1, p - 1, q, q, p - 1, p); }
  } });
  return own.geometry();
}
/** The ruts of wheels over it: strips whose edges are lost in the salt. */
function ruts(): THREE.BufferGeometry {
  const own = new Floor(), cells = 16, half = 1.7;
  for (const { points, wheels } of TRACKS) if (wheels) {
    const way = new Way(points), rows = Math.round(way.length / 0.8), first = own.count;
    for (let r = 0; r <= rows; r++) {
      const s = (r / rows) * way.length, { dx, dz } = way.at(s), ends = smoothstep(0, 5, s) * smoothstep(way.length, way.length - 9, s);
      for (let k = 0; k <= cells; k++) {
        const off = (k / cells) * 2 * half - half, [x, z] = way.beside(s, off), y = bedLevel(x, z), side = Math.abs(off + 0.1 * fbm(s * 0.12, off > 0 ? 2 : 7, 2, 8)) - 0.86, rut = Math.exp(-((side / 0.24) ** 2));
        own.point([x, y + 0.028 - 0.02 * rut + 0.035 * Math.exp(-(((Math.abs(side) - 0.42) / 0.14) ** 2)), z], [0, 1, 0], [0.1, 0.1, 1, rut * (0.75 + 0.25 * fbm(s * 0.2, 4, 2, 3))], [ends * smoothstep(half, half - 0.7, Math.abs(off)) * smoothstep(0.1, 0.45, 0.62 + fbm(s * 0.11, off, 2, 12)), 0, dx, dz]);
        if (r && k) { const p = first + r * (cells + 1) + k, q = p - cells - 1; own.index.push(q - 1, p - 1, q, q, p - 1, p); }
      }
    }
  }
  return own.geometry();
}
/** Points of a floor, with what its material reads (paint.ts). */
class Floor {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly lay: number[] = [];
  private readonly set: number[] = [];
  readonly index: number[] = [];
  get count(): number { return this.position.length / 3; }
  point(at: [number, number, number], normal: [number, number, number], lay: number[], set: number[]): void { this.position.push(...at); this.normal.push(...normal); for (const v of lay) this.lay.push(Math.round(255 * Math.min(1, Math.max(0, v)))); this.set.push(...set); }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3)); g.setAttribute('lay', new THREE.BufferAttribute(Uint8Array.from(this.lay), 4, true)); g.setAttribute('set', new THREE.Float32BufferAttribute(this.set, 4));
    g.setIndex(this.index); g.computeBoundingSphere();
    return g;
  }
}

/** Port-à-Sec, whole: `open`, add `group` to the scene, `light()` before the first image, then `watch(camera)` and `crowd.update` at each one. */
export class Harbour extends Ensemble {
  private beam: THREE.Group | null = null;
  private turn = 0;
  private readonly sown: [Packed, readonly THREE.Matrix4[]][] = [];
  private readonly flames: Flame[] = [];
  private glints: Glints | null = null;
  /** `origin`: where its zero stands in the world. */
  static async open(mood: Mood, world: RAPIER.World, origin?: THREE.Vector3): Promise<Harbour> {
    // Here what the wind brings is salt.
    mood.uniforms.uSand.value.set(0xece4d2);
    const self = new Harbour(mood, world, (x, z, y) => { const floor = floorAt(x, z); return floor !== undefined && y > floor - 1.5 ? floor : bedLevel(x, z); }, origin);
    tame(self.materials.wall, 'wall'); tame(self.materials.plant, 'plant');
    const stones = pavingMaterial(mood), salt = saltMaterial(mood);
    for (const [geometry, material, solid] of [[await paced(roadFloor), stones, true], [await paced(terrace), stones, true], [await saltFloor(), salt, true], [await paced(ruts), salt, false]] as const) {
      const floor = new THREE.Mesh(geometry, material); floor.receiveShadow = true; self.group.add(floor);
      if (solid) await self.pave(geometry.attributes.position.array, geometry.index!.array);
    }
    const ship = new THREE.Vector3(CARGO.x, CARGO.keel, CARGO.z), zero = new THREE.Vector3(), set = (name: string, at: THREE.Vector3, yaw: number, options = {}) => self.part(`harbour.${name}`, at, yaw, options).catch((error) => console.warn(name, error));
    const { office, winch, planted, front, back } = SPOTS, on = ({ x, z }: { x: number; z: number }, y = QUAY) => new THREE.Vector3(x, y, z);
    await Promise.all([
      set('water', ship, CARGO.yaw),
      // Long things, always in the picture: one mesh each, instead of a dozen lengths. With everything where one walks under them, light where nobody goes.
      ...['bow', 'waist', 'cradle-0', 'cradle-1', 'flank', 'stern.far', 'decks.far', 'cradle-2.far'].map((name) => set(name, ship, CARGO.yaw, AWAY)),
      set('winch', on(winch), winch.yaw), set('office', on(office), office.yaw), set('planted', on(planted, QUAY - 0.16), planted.yaw), set('market-front', on(front, QUAY - 0.1), front.yaw), set('market-back', on(back, QUAY - 0.1), back.yaw),
      set('school', new THREE.Vector3(SCHOOL.x, 0.85, SCHOOL.z), SCHOOL.yaw), set('root', ship, CARGO.yaw, AWAY), set('vases', on(VASES, bedLevel(VASES.x, VASES.z)), VASES.yaw), set('lane-a', on(LANE.a, 0.12), LANE.a.yaw, WHOLE), set('lane-b', on(LANE.b, 0.12), LANE.b.yaw, WHOLE),
      ...SOUTH.map(([name, s, off, turn]) => { const [x, z] = WAY.beside(s, off); return set(name, new THREE.Vector3(x, Math.min(roadLevel(s), bedLevel(x, z)) - 0.02, z), WAY.heading(s) + turn, WHOLE); }), set('posts', new THREE.Vector3(-42, bedLevel(-42, 34), 34), 0.12, WHOLE), self.bed(),
      set('edges-0', zero, 0, WHOLE), set('edges-1', zero, 0, WHOLE), set('bank-0', zero, 0, WHOLE), set('bank-1', zero, 0, WHOLE),
      set('crane.far', on(CRANE, bedLevel(CRANE.x, CRANE.z)), CRANE.yaw, AWAY), set('light-ship.far', on(LIGHT, LIGHT.y), LIGHT.yaw, { ...AWAY, lit: false }), self.lighthouse(), self.walls(),
    ]);
    self.settle(FLANK_FOLK, { x: ship.x, y: ship.y, z: ship.z }, CARGO.yaw); self.settle(WINCH_FOLK, { x: winch.x, y: QUAY, z: winch.z }, winch.yaw); self.settle(CORNER_FOLK, { x: office.x, y: QUAY, z: office.z }, office.yaw);
    self.people(CRANE_FOLK, CRANE.x, CRANE.z, CRANE.yaw, bedLevel(CRANE.x, CRANE.z)); self.people(SCHOOL_FOLK, SCHOOL.x, SCHOOL.z, SCHOOL.yaw, 0.85); self.people(VASES_FOLK, VASES.x, VASES.z, VASES.yaw, bedLevel(VASES.x, VASES.z)); self.people(LANE_A_FOLK, LANE.a.x, LANE.a.z, LANE.a.yaw, 0.12); self.people(LANE_B_FOLK, LANE.b.x, LANE.b.z, LANE.b.yaw, 0.12); self.people(FRONT_FOLK, front.x, front.z, front.yaw); self.people(BACK_FOLK, back.x, back.z, back.yaw);
    for (const one of BOAT_FOLK) self.people([{ ...one, at: [0, 0, 0] }], one.at[0], one.at[2], 0, bedLevel(one.at[0], one.at[2]));
    self.passers();
    return self;
  }
  /** The bed of the sea: its crust, the boats that stayed, the houses of the bottom, the pier that goes on toward the water. */
  private async bed(): Promise<void> {
    let seed = 9; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, between = (a: number, b: number) => a + (b - a) * dice();
    const place = (x: number, z: number, yaw: number, size = 1, y = bedLevel(x, z)) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), new THREE.Vector3(size, size, size));
    const free = (x: number, z: number, wide: number) => quayEdge(x, z) > wide && shelfEdge(x, z) > wide && ![0, 1, 2, 3, 4].some((k) => trodden(x + 2.4 * Math.sin(k * 1.57) * +(k > 0), z + 2.4 * Math.cos(k * 1.57) * +(k > 0)) > 0) && !WAY.locate(x, z, 5 + wide) && Math.hypot(x - SCHOOL.x, z - SCHOOL.z) > 13 + wide && Math.hypot(x - LANDING.x, z - LANDING.z) > 12 + wide && Math.hypot(x - VASES.x, z - VASES.z) > 9 + wide && Math.hypot(x - LANE.x, z - LANE.z) > 19 + wide && !LOW_HOUSES.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 6 + wide);
    const boats: THREE.Matrix4[][] = [[], [], [], []];
    // Sheltered from the west by the quay, they lie as the last tide left them: all toward the sea.
    for (const [k, x, z, yaw, size] of WRECKS) boats[k].push(place(x, z, yaw, size));
    for (let n = 0; n < 46; n++) { const x = between(24, 190), z = between(-60, 150), k = dice() < 0.6 ? 0 : 1; if (free(x, z, 5) && !WRECKS.some(([, wx, wz]) => Math.hypot(x - wx, z - wz) < 9)) boats[k].push(place(x, z, 2.6 + between(-0.7, 0.7), between(0.85, 1.2))); }
    const row: THREE.Matrix4[] = [], huts: THREE.Matrix4[][] = [[], []], wayX = 0.93, wayZ = -0.37;
    for (let k = 0; k < 9; k++) { const x = 122 + wayX * 12 * k, z = -104 + wayZ * 12 * k; row.push(place(x, z, 0.38, 1, Math.max(0, bedLevel(x, z) - 1))); if (k > 2) huts[k & 1].push(place(x + (k % 3 ? 5.5 : -5.5) * 0.37, z + (k % 3 ? 5.5 : -5.5) * 0.93, 0.38 + between(-0.2, 0.2), between(0.95, 1.2), 0)); }
    const kinds: [string, THREE.Matrix4[]][] = [...boats.map((list, k): [string, THREE.Matrix4[]] => [`wreck-${k}`, list]), ...[0, 1, 2].map((k): [string, THREE.Matrix4[]] => [`low-${k}`, LOW_HOUSES.filter((_, n) => n % 3 === k).map(([x, z, yaw]) => place(x, z, yaw))]), ['pier', row], ['hut-0', huts[0]], ['hut-1', huts[1]]];
    await Promise.all(kinds.map(async ([name, places]) => { if (!places.length) return; const models = await fetchAll(`harbour.${name}`); this.sow(models, places); if (!/pier|hut/.test(name)) this.barrier(models[1], places); }));
  }
  /** Many of the same, their lamps counted with the others. */
  private sow(models: readonly Packed[], places: readonly THREE.Matrix4[]): void { this.throng.add(models, places); this.sown.push([models[1], places]); }
  /** What a throng shows, for who runs into it. */
  private barrier({ hull }: Packed, places: readonly THREE.Matrix4[]): void {
    if (!hull.index.length) return;
    const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3();
    for (const place of places) { place.decompose(at, turn, size); this.stop(RAPIER.ColliderDesc.trimesh(hull.position.map((v) => v * size.x), Uint32Array.from(hull.index)).setTranslation(at.x, at.y, at.z).setRotation(turn)); }
  }
  /** The face of the quay toward the sea, by lengths. */
  private async walls(): Promise<void> {
    const places: THREE.Matrix4[] = [], put = (x: number, z: number, yaw: number) => { places.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), new THREE.Vector3(1, 1, 1))); };
    for (let z = 22; z < 64; z += 11.8) put(9.4 - (z > 40 ? -1.6 : 0), z, Math.PI / 2);
    const models = await fetchAll('harbour.quay'); this.sow(models, places); this.barrier(models[1], places);
  }
  private async lighthouse(): Promise<void> {
    const cos = Math.cos(LIGHT.yaw), sin = Math.sin(LIGHT.yaw), ax = 6.4, at = new THREE.Vector3(LIGHT.x + ax * cos, LIGHT.y + LIGHT.form.depth + LIGHT.form.sheer[0] * 0.55, LIGHT.z - ax * sin);
    await this.part('harbour.lighthouse.far', at, LIGHT.yaw, { ...AWAY, lit: false });
    const beam = new THREE.Group(); beam.position.copy(at).add(new THREE.Vector3(0, 14.6, 0));
    // Two cones of light that thin out: nothing but colour that fades along them.
    const cone = new THREE.CylinderGeometry(7.5, 0.6, 120, 28, 12, true).rotateX(Math.PI / 2).translate(0, 0, 60), p = cone.attributes.position, tint = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) { const t = p.getZ(k) / 120, v = (1 - t) ** 2.2; tint.set([1.0 * v, 0.72 * v, 0.42 * v], k * 3); }
    cone.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    const light = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, fog: false, toneMapped: false });
    light.onBeforeCompile = (shader) => {
      shader.vertexShader = `varying float vEdge;\n${shader.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vEdge = abs(dot(normalize(normalMatrix * normal), normalize(mvPosition.xyz)));');
      shader.fragmentShader = `varying float vEdge;\n${shader.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= smoothstep(0.0, 0.9, vEdge) * vEdge;');
    };
    for (const turn of [0, Math.PI]) { const one = new THREE.Mesh(cone, light); one.rotation.y = turn; one.renderOrder = 5; beam.add(one); }
    beam.rotation.y = this.turn = 1.35; this.beam = beam; this.group.add(beam);
  }
  /** Those who come and go. Frame of the town: metres along the road and to its left. */
  private passers(): void {
    const at = (s: number, off: number): [number, number, number] => { const [x, z] = WAY.beside(s, off); return [x, z, roadLevel(s)]; }, zero = WAY.locate(-0.5, -6, 9)!.s;
    const go = (who: Who, stops: [s: number, off: number, act?: Act, time?: number, holds?: Thing][], pace = 0.8, size = 1, hours?: [number, number]) => this.folk.push(this.crowd.add({ who, pace, size, hours, stops: stops.map(([s, off, act, time, holds]) => ({ at: at(zero + s, off), face: WAY.heading(zero + s) + (off > 0 ? -1 : 1) * 1.2, act, time, holds })) }));
    // (The crates of the first seller and those who talk before them take the left of the street, from -1 to 4 m: whoever passes there keeps to the right.)
    go('tomato', [[7, -1.2, 'carry', 0, 'crate'], [24, 1.2, 'carry', 0, 'crate'], [52, 1.4, 'carry', 0, 'crate'], [56, -1.2, 'talk', 10], [30, -1.4], [8, -1.8, 'stand', 6]]);
    go('leek', [[20, 0.4, 'carry', 0, 'parcel'], [5, -1.7, 'wave', 5, 'parcel'], [-14, -1.7, 'carry', 0, 'parcel'], [5, -2.1], [18, 0.2]], 0.95);
    go('carrot', [[44, -1.6, 'watch', 14], [52, -1.4], [38, -1.8, 'watch', 10]], 0.6); go('potato', [[60, 1.4, 'talk', 16], [48, 1.2], [36, 1.3, 'stand', 6]], 0.7);
    const hold = CARGO.keel + GATE.floor;
    const inside = (who: Who, sx: number, sz: number, act: Act, face: number, holds?: Thing) => { const [px, pz] = aboard(sx, sz); this.folk.push(this.crowd.add({ who, stops: [{ at: [px, pz, hold], face: CARGO.yaw + face, act, holds }] })); };
    inside('beet', GATE.x + 0.4, 6.1, 'wrench', Math.PI, 'wrench'); inside('mushroom', GATE.x - 4.9, 7.8, 'knead', -1.57); inside('aubergine', GATE.x - 1.2, 11.6, 'stand', 2.6); inside('leek', GATE.x - 0.2, 11.9, 'talk', -2.2, 'parcel');
  }
  /** Dwellers of a part, in the frame of the town. */
  people(folk: readonly Dweller[], x: number, z: number, yaw: number, y = QUAY as number): void { this.settle(folk, { x, y, z }, yaw); }
  /** The lamp of the lighthouse goes round in twenty seconds; its light is only seen when the day goes. */
  live(dt: number, eye?: THREE.Vector3): void {
    if (eye) this.glints?.update(eye);
    if (!this.beam) return;
    this.beam.rotation.y = this.turn = (this.turn + dt * 0.12) % (Math.PI * 2);
    const power = Math.max(0, this.mood.uniforms.uPower.value - 0.22) * 0.34, material = (this.beam.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    this.beam.visible = power > 0.004; material.opacity = power;
  }
  /** For who takes a picture: where the lamp looks. */
  aim(turn: number): void { if (this.beam) this.beam.rotation.y = this.turn = turn; }
  /** What Pete has come for: to be hung on the body of his truck, x to its left, z toward its nose, y from the ground. */
  async freight(): Promise<THREE.Group> { const { group } = new Model(await fetchModel('harbour.freight'), this.mood, this.materials); group.scale.set(0.84, 0.97, 0.92); return group; }
  /** Before the first image. */
  async light(): Promise<void> {
    this.group.updateMatrixWorld(true);
    // The flames in the frame of the town: their halos are of its group.
    const seen = new Set<ArrayLike<number>>(), back = this.group.matrixWorld.clone().invert(), { origin } = this;
    for (const { group } of this.parts) for (const mesh of group.children as THREE.Mesh[]) flames(mesh.geometry, new THREE.Matrix4().multiplyMatrices(back, mesh.matrixWorld), this.flames, seen);
    for (const [{ solid }, places] of this.sown) for (const place of places) flames(solid, place, this.flames);
    const stem = new THREE.Vector3(CARGO.x, CARGO.keel, CARGO.z).applyMatrix4(this.group.matrixWorld), way = new THREE.Vector3(Math.cos(CARGO.yaw), 0, -Math.sin(CARGO.yaw)).transformDirection(this.group.matrixWorld);
    berth(stem.x, stem.y, stem.z, Math.atan2(-way.z, way.x));
    // At the foot of all that stands in the market, and under its lamps.
    const stalls = this.parts.filter(({ name }) => /market|winch|office/.test(name)).flatMap(({ group }) => group.children as THREE.Mesh[]).filter(({ geometry }) => geometry.index);
    touchdown(MARKET, stalls, back, this.flames, (x, z) => floorAt(x, z) ?? bedLevel(x, z), origin);
    this.sown.length = 0; this.group.add(halos(this.flames, this.mood)); this.glints = new Glints(this.flames.map((one) => ({ ...one, x: one.x + origin.x, y: one.y + origin.y, z: one.z + origin.z })));
    await this.bake((x, z) => floorAt(x, z) ?? bedLevel(x, z), 0.4);
  }
}
