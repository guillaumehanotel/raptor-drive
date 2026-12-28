import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { floorMaterial } from '../architecture/ground';
import type { Packed } from '../architecture/clay/pack';
import type { Mood } from '../architecture/material';
import { fbm, smoothstep } from '../noise';
import type { Act } from '../folk/acts';
import type { Thing, Who } from '../folk/species';
import { Ensemble, fetchAll } from '../quarter/ensemble';
import type { Dweller } from '../quarter/house';
import { BACK_FOLK, FLANK_FOLK, CRANE_FOLK, FRONT_FOLK, SCHOOL_FOLK, VASES_FOLK, WINCH_FOLK } from './folk';
import { LOW_HOUSES, quayEdge, shelfEdge, WRECKS, aboard, BANKS, CARGO, CRANE, floorAt, harbourLand, LANDING, LIGHT, paved, QUAY, roadLevel, WAY, GATE, SCHOOL, VASES } from './plan';

/** A part drawn in one piece, from one file. */
const AWAY = { sharp: false, reach: 14 }, UP = new THREE.Vector3(0, 1, 0);
/** Where the winch, the market and the boat stand, and the way they face. */
export const SPOTS = {
  winch: { x: -6.9, z: -5.2, yaw: 0 }, planted: { x: -4.7, z: 2.3, yaw: -0.2 }, front: { x: -5.1, z: -18.6, yaw: Math.PI / 2 - 0.07 }, back: { x: -12.6, z: -22.4, yaw: Math.PI / 2 - 0.18 },
} as const;

/** The road: stones to the edges, salt that laps over them. Its skirt goes under the ground on both sides. */
function roadFloor(): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], lay: number[] = [], index: number[] = [], cells = 18, rows = Math.floor(WAY.length / 0.5);
  for (let r = 0; r <= rows; r++) {
    const s = (r / rows) * WAY.length, [left, right] = paved(s), y = roadLevel(s), slope = (roadLevel(Math.min(WAY.length, s + 0.4)) - roadLevel(Math.max(0, s - 0.4))) / 0.8, { dx, dz } = WAY.at(s), l = Math.hypot(slope, 1);
    for (let k = 0; k <= cells; k++) {
      const t = k <= 1 ? 0 : k >= cells - 1 ? 1 : (k - 1) / (cells - 2), skirt = k === 0 ? 0.55 : k === cells ? -0.55 : 0, off = left - t * (left + right) + skirt, [x, z] = WAY.beside(s, off), edge = Math.min(left - off, off + right);
      position.push(x, y - (skirt ? 0.5 : 0) + 0.025 * fbm(x * 0.7, z * 0.7, 2, 5), z); normal.push((-dx * slope) / l, 1 / l, (-dz * slope) / l);
      const blown = 0.95 * smoothstep(0.9, -0.1, edge + 0.9 * fbm(x * 0.55, z * 0.55, 2, 3)) + 0.32 * smoothstep(0.1, 0.5, fbm(x * 0.25, z * 0.25, 2, 9));
      lay.push(255, Math.round(20 + 50 * Math.max(0, fbm(x * 0.2, z * 0.2, 2, 14))), Math.round(255 * Math.min(1, Math.max(0, blown))), Math.round(120 * Math.exp(-(((Math.abs(off) - 0.85) / 0.35) ** 2))));
      if (r && k) { const p = r * (cells + 1) + k, q = p - cells - 1; index.push(q - 1, q, p - 1, q, p, p - 1); }
    }
  }
  return geometryOf(position, normal, lay, index);
}
/** The terrace before the door, and the floor of the yard under the hull: stones that come apart into salt. */
function terrace(): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], lay: number[] = [], index: number[] = [], rings = 9, turns = 40;
  for (let r = 0; r <= rings; r++) for (let k = 0; k <= turns; k++) { const a = (k / turns) * Math.PI * 2, own = (r / rings) * LANDING.half, x = LANDING.x + Math.sin(a) * own, z = LANDING.z + Math.cos(a) * own; position.push(x, LANDING.y + 0.012, z); normal.push(0, 1, 0); lay.push(255, 30, Math.round(200 * smoothstep(LANDING.half - 1.4, LANDING.half, own + 1.2 * fbm(x * 0.4, z * 0.4, 2, 3))), 0); if (r && k) { const p = r * (turns + 1) + k, q = p - turns - 1; index.push(q - 1, p - 1, q, q, p - 1, p); } }
  return geometryOf(position, normal, lay, index);
}
function geometryOf(position: number[], normal: number[], lay: number[], index: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('lay', new THREE.BufferAttribute(Uint8Array.from(lay), 4, true));
  g.setIndex(index); g.computeBoundingSphere();
  return g;
}

/** Port-à-Sec, whole: `open`, add `group` to the scene, `light()` before the first image, then `watch(camera)` and `crowd.update` at each one. */
export class Harbour extends Ensemble {
  private beam: THREE.Group | null = null;
  private turn = 0;
  static async open(mood: Mood, world: RAPIER.World): Promise<Harbour> {
    // Here what the wind brings is salt.
    mood.uniforms.uSand.value.set(0xece4d2);
    const self = new Harbour(mood, world, (x, z, y) => { const floor = floorAt(x, z); return floor !== undefined && y > floor - 1.5 ? floor : harbourLand(x, z); });
    const material = floorMaterial(mood, { paving: 'setts', size: 6.4, stone: 0xa39a80, earth: 0xd6cbb4 });
    for (const geometry of [roadFloor(), terrace()]) {
      const floor = new THREE.Mesh(geometry, material); floor.receiveShadow = true; self.group.add(floor);
      world.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(geometry.attributes.position.array), Uint32Array.from(geometry.index!.array), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9));
    }
    const ship = new THREE.Vector3(CARGO.x, CARGO.keel, CARGO.z), zero = new THREE.Vector3(), set = (name: string, at: THREE.Vector3, yaw: number, options = {}) => self.part(`harbour.${name}`, at, yaw, options).catch((error) => console.warn(name, error));
    const { winch, planted, front, back } = SPOTS, on = ({ x, z }: { x: number; z: number }, y = QUAY) => new THREE.Vector3(x, y, z);
    await Promise.all([
      set('water', ship, CARGO.yaw),
      // Long things, always in the picture: one mesh each, instead of a dozen lengths. With everything where one walks under them, light where nobody goes.
      ...['bow', 'waist', 'cradle-0', 'cradle-1', 'flank', 'stern.far', 'decks.far', 'cradle-2.far'].map((name) => set(name, ship, CARGO.yaw, AWAY)),
      set('winch', on(winch), winch.yaw), set('office', on(winch), winch.yaw), set('planted', on(planted, QUAY - 0.1), planted.yaw), set('market-front', on(front, QUAY - 0.1), front.yaw), set('market-back', on(back, QUAY - 0.1), back.yaw),
      set('school', new THREE.Vector3(SCHOOL.x, 0.85, SCHOOL.z), SCHOOL.yaw), set('root', ship, CARGO.yaw, AWAY), set('vases', on(VASES, harbourLand(VASES.x, VASES.z)), VASES.yaw), self.bed(),
      set('edges-0', zero, 0), set('edges-1', zero, 0), set('head', zero, 0), ...Array.from({ length: Math.ceil(BANKS.length / 3) }, (_, k) => set(`bank-${k}`, zero, 0)),
      set('crane.far', on(CRANE, harbourLand(CRANE.x, CRANE.z)), CRANE.yaw, AWAY), set('light-ship.far', on(LIGHT, LIGHT.y), LIGHT.yaw, { ...AWAY, lit: false }), self.lighthouse(), self.walls(),
    ]);
    self.settle(FLANK_FOLK, { x: ship.x, y: ship.y, z: ship.z }, CARGO.yaw); self.settle(WINCH_FOLK, { x: winch.x, y: QUAY, z: winch.z }, winch.yaw);
    self.people(CRANE_FOLK, CRANE.x, CRANE.z, CRANE.yaw, harbourLand(CRANE.x, CRANE.z)); self.people(SCHOOL_FOLK, SCHOOL.x, SCHOOL.z, SCHOOL.yaw, 0.85); self.people(VASES_FOLK, VASES.x, VASES.z, VASES.yaw, harbourLand(VASES.x, VASES.z)); self.people(FRONT_FOLK, front.x, front.z, front.yaw); self.people(BACK_FOLK, back.x, back.z, back.yaw);
    self.passers();
    return self;
  }
  /** The bed of the sea: its crust, the boats that stayed, the houses of the bottom, the pier that goes on toward the water. */
  private async bed(): Promise<void> {
    let seed = 9; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, between = (a: number, b: number) => a + (b - a) * dice();
    const place = (x: number, z: number, yaw: number, size = 1, y = harbourLand(x, z)) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), new THREE.Vector3(size, size, size));
    const free = (x: number, z: number, wide: number) => quayEdge(x, z) > wide && shelfEdge(x, z) > wide && !WAY.locate(x, z, 5 + wide) && Math.hypot(x - SCHOOL.x, z - SCHOOL.z) > 13 + wide && Math.hypot(x - LANDING.x, z - LANDING.z) > 12 + wide && Math.hypot(x - VASES.x, z - VASES.z) > 9 + wide && !LOW_HOUSES.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 6 + wide);
    const crusts: THREE.Matrix4[][] = [[], []];
    for (let i = -8; i <= 13; i++) for (let j = -10; j <= 10; j++) { const x = i * 11 + between(-1, 1), z = j * 10.4 + between(-1, 1); if (quayEdge(x, z) > 1 && shelfEdge(x, z) > 2 && !WAY.locate(x, z, 9) && Math.hypot(x - SCHOOL.x, z - SCHOOL.z) > 13 && Math.hypot(x - LANDING.x, z - LANDING.z) > 13) crusts[(i + j) & 1].push(place(x, z, Math.floor(dice() * 6) * 1.047, between(0.9, 1.15), harbourLand(x, z) + 0.01)); }
    const boats: THREE.Matrix4[][] = [[], [], [], []];
    // Sheltered from the west by the quay, they lie as the last tide left them: all toward the sea.
    for (const [k, x, z, yaw, size] of WRECKS) boats[k].push(place(x, z, yaw, size));
    for (let n = 0; n < 46; n++) { const x = between(24, 190), z = between(-60, 150), k = dice() < 0.6 ? 0 : 1; if (free(x, z, 5) && !WRECKS.some(([, wx, wz]) => Math.hypot(x - wx, z - wz) < 9)) boats[k].push(place(x, z, 2.6 + between(-0.7, 0.7), between(0.85, 1.2))); }
    const row: THREE.Matrix4[] = [], huts: THREE.Matrix4[][] = [[], []], wayX = 0.93, wayZ = -0.37;
    for (let k = 0; k < 9; k++) { const x = 122 + wayX * 12 * k, z = -104 + wayZ * 12 * k; row.push(place(x, z, 0.38, 1, Math.max(0, harbourLand(x, z) - 1))); if (k > 2) huts[k & 1].push(place(x + (k % 3 ? 5.5 : -5.5) * 0.37, z + (k % 3 ? 5.5 : -5.5) * 0.93, 0.38 + between(-0.2, 0.2), between(0.95, 1.2), 0)); }
    const kinds: [string, THREE.Matrix4[]][] = [['crust-0', crusts[0]], ['crust-1', crusts[1]], ...boats.map((list, k): [string, THREE.Matrix4[]] => [`wreck-${k}`, list]), ...[0, 1, 2].map((k): [string, THREE.Matrix4[]] => [`low-${k}`, LOW_HOUSES.filter((_, n) => n % 3 === k).map(([x, z, yaw]) => place(x, z, yaw))]), ['pier', row], ['hut-0', huts[0]], ['hut-1', huts[1]]];
    await Promise.all(kinds.map(async ([name, places]) => { if (!places.length) return; const models = await fetchAll(`harbour.${name}`); this.throng.add(models, places); if (/crust/.test(name)) this.throng.group.children.slice(-6).forEach((mesh) => { mesh.castShadow = false; }); if (!/crust|pier|hut/.test(name)) this.barrier(models[1], places); }));
  }
  /** What a throng shows, for who runs into it. */
  private barrier({ hull }: Packed, places: readonly THREE.Matrix4[]): void {
    if (!hull.index.length) return;
    const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3();
    for (const place of places) { place.decompose(at, turn, size); this.world.createCollider(RAPIER.ColliderDesc.trimesh(hull.position.map((v) => v * size.x), Uint32Array.from(hull.index)).setTranslation(at.x, at.y, at.z).setRotation(turn)); }
  }
  /** The face of the quay toward the sea, by lengths. */
  private async walls(): Promise<void> {
    const places: THREE.Matrix4[] = [], put = (x: number, z: number, yaw: number) => { places.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), new THREE.Vector3(1, 1, 1))); };
    for (let z = 22; z < 64; z += 11.8) put(9.4 - (z > 40 ? -1.6 : 0), z, Math.PI / 2);
    const models = await fetchAll('harbour.quay'); this.throng.add(models, places); this.barrier(models[1], places);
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
    go('tomato', [[-1, 1.7, 'carry', 0, 'crate'], [24, 1.2, 'carry', 0, 'crate'], [52, 1.4, 'carry', 0, 'crate'], [56, -1.2, 'talk', 10], [30, -1.4], [4, 1.8, 'stand', 6]]);
    go('leek', [[20, 0.4, 'carry', 0, 'parcel'], [2, 0.8, 'wave', 5, 'parcel'], [-14, 1, 'carry', 0, 'parcel'], [18, 0.2]], 0.95);
    go('carrot', [[44, -1.6, 'watch', 14], [52, -1.4], [38, -1.8, 'watch', 10]], 0.6); go('potato', [[60, 1.4, 'talk', 16], [48, 1.2], [36, 1.3, 'stand', 6]], 0.7);
    const hold = CARGO.keel + GATE.floor;
    const inside = (who: Who, sx: number, sz: number, act: Act, face: number, holds?: Thing) => { const [px, pz] = aboard(sx, sz); this.folk.push(this.crowd.add({ who, stops: [{ at: [px, pz, hold], face: CARGO.yaw + face, act, holds }] })); };
    inside('beet', GATE.x + 2.2, 3.6, 'wrench', -1.2, 'wrench'); inside('mushroom', GATE.x - 3, 6.4, 'knead', -1.6); inside('potato', GATE.x + 3.6, 8.6, 'stand', 0.2); inside('garlic', GATE.x - 0.6, 9.4, 'talk', 0.6);
  }
  /** Dwellers of a part, in the frame of the town. */
  people(folk: readonly Dweller[], x: number, z: number, yaw: number, y = QUAY as number): void { this.settle(folk, { x, y, z }, yaw); }
  /** The lamp of the lighthouse goes round in twenty seconds; its light is only seen when the day goes. */
  live(dt: number): void {
    if (!this.beam) return;
    this.beam.rotation.y = this.turn = (this.turn + dt * 0.12) % (Math.PI * 2);
    const power = Math.max(0, this.mood.uniforms.uPower.value - 0.22) * 0.34, material = (this.beam.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    this.beam.visible = power > 0.004; material.opacity = power;
  }
  /** For who takes a picture: where the lamp looks. */
  aim(turn: number): void { if (this.beam) this.beam.rotation.y = this.turn = turn; }
  /** Before the first image. */
  light(): Promise<void> { return this.bake((x, z) => floorAt(x, z) ?? harbourLand(x, z), 0.4); }
}
