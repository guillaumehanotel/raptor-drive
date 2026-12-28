import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Mood, wallMaterial, plantMaterial } from '../architecture/material';
import type { Lamp } from '../architecture/mesh';
import type { Act } from '../folk/acts';
import type { Person } from '../folk/crowd';
import type { Thing, Who } from '../folk/species';
import type { Renewal } from '../labs/contract';
import { Model } from '../architecture/model';
import { paced } from '../architecture/pace';
import { Ensemble, fetchModel, type Part } from '../quarter/ensemble';
import { reveal, start, unveil, type Reveal } from './reveal';
import { along, CANAL, CANAL_LONG, lane, local, PLACE, RADIUS, shape, world, type Site } from './site';
import { smoothstep } from '../noise';
import { STAGES } from './life';
import { RISE, STEPS, run } from './works';

/** What the work has changed, which some of the parts show. */
export interface Shown { state: Renewal; roots: number; part: 0 | 1 | 2; jar: boolean; /** Metres of canal the water has done; -1 before. */ front: number }
/** Metres of canal after which the lamps of a corner come on. The first is the pump. */
const CORNERS = [2, 9, 15, 23, 31, 39] as const;
const FIXED: readonly (readonly [name: string, corner: number, more?: { lit?: boolean; solid?: boolean; sharp?: boolean }])[] = [
  ['pump', 0], ['towers', 0, { lit: false }], ['pipes', 0, { lit: false }], ['roots', 0, { lit: false }], ['leaf', 1], ['garage', 1], ['workshop', 1], ['pumps', 1], ['square', 1, { lit: false }], ['lanes', 2], ['bridge', 2, { lit: false }], ['bakery', 3], ['bakehouse', 3],
  ['josette', 4], ['tall', 4], ['stairs', 5], ['low', 5], ['depot', 5], ['green', 5, { lit: false, solid: false }],
];
type Stops = [x: number, z: number, y: number | null, face: number, act?: Act, time?: number, holds?: Thing][];
/** Rad, how far Fernand has slumped over his counter; m along the canal, where the water wakes him. */
const BOWED = 0.42;
/** s after the place has come alive: he stays by his jar for a while, then goes back to his dough. */
const SETTLED = 8;
export const WAKING = 22;
interface Dweller { who: Who; when: (s: Shown) => boolean; stops: Stops; size?: number; pace?: number; hours?: [number, number]; bow?: number; shut?: boolean; name?: 'baker' | 'mender' | 'keeper' }
const bakery = (x: number, z: number): [number, number] => { const a = -0.14, [bx, bz] = PLACE.bakery; return [bx + x * Math.cos(a) + z * Math.sin(a), bz - x * Math.sin(a) + z * Math.cos(a)]; };
const seat = run(STEPS[0][0] + 3.4), alive = (s: Shown) => s.state === 3, wet = (s: Shown) => s.state === 2 && s.front > 20, PI = Math.PI;
const PEOPLE: readonly Dweller[] = [
  // Asleep on his sentence until the water is there: `rouse` lifts his head.
  { who: 'mushroom', name: 'baker', size: 1.12, when: () => true, stops: [[...bakery(-0.72, -0.62), 0.6, -0.14, 'offer', 0]], bow: BOWED, shut: true },
  { who: 'mushroom', name: 'baker', size: 1.12, when: alive, pace: 0.55, stops: [[...bakery(-0.75, -0.72), 0.6, -0.14, 'serve', 16], [...bakery(0.3, -3.9), 0.04, PI - 0.14, 'knead', 7], [...bakery(-1.9, -0.72), 0.6, -0.1, 'talk', 9]] },
  { who: 'leek', name: 'mender', when: alive, stops: [[-5.7, -0.72, 1.42, PI, 'wrench', 0]] },
  // Gilbert counts, reads the notice again, and puts his feet in the water when it is warm.
  { who: 'onion', name: 'keeper', when: wet, stops: [[seat.x + seat.nx * 1.9, seat.z + seat.nz * 1.9, null, 0, 'watch', 0]] },
  { who: 'onion', name: 'keeper', when: alive, hours: [11, 15], stops: [[seat.x + seat.nx * 1.42, seat.z + seat.nz * 1.42, 0.14, 0.1, 'sit', 0]] },
  { who: 'onion', name: 'keeper', when: alive, hours: [15, 20], pace: 0.6, stops: [[7.7, 5.0, null, PI + 0.35, 'watch', 18], [6.6, 3.6, null, -2.2, 'talk', 12]] },
  { who: 'onion', name: 'keeper', when: alive, hours: [20, 11], pace: 0.6, stops: [[26.3, 4.7, null, 2.4, 'watch', 14, 'lantern'], [28.4, 5.0, null, -2.8, 'watch', 9, 'lantern']] },
  // The first ones come to look: nobody says a word.
  { who: 'pumpkin', when: wet, stops: [[11.4, 0.5, null, PI, 'watch', 0]] }, { who: 'pear', when: wet, stops: [[12.6, 0.9, null, -0.5, 'watch', 0]], size: 0.8 }, { who: 'potato', when: wet, stops: [[14.6, -1.6, null, -1.9, 'stand', 0, 'bucket']] },
  { who: 'potato', when: alive, pace: 0.4, stops: [[-1.6, 5.3, null, 0.6, 'sweep', 14, 'broom'], [1.9, 5.8, null, -0.7, 'sweep', 12, 'broom']], hours: [6, 21.5] },
  { who: 'tomato', when: alive, stops: [[1.95, -0.55, null, PI + 0.4, 'sit', 0, 'cup']] }, { who: 'carrot', when: alive, stops: [[2.7, -2.75, null, 0.5, 'laugh', 0]] }, { who: 'garlic', when: alive, stops: [[4.6, -1.0, null, -2.3, 'chat', 0]], hours: [12, 23.5] },
  { who: 'beet', when: alive, pace: 0.5, stops: [[17.0, 5.6, null, PI, 'water', 10, 'watering'], [19.2, 5.4, null, PI, 'water', 9, 'watering'], [22.9, 4.2, null, PI, 'till', 9, 'hoe']], hours: [6, 20.5] },
  { who: 'pumpkin', when: alive, stops: [[8.5, 0.5, null, -1.9, 'haggle', 0]], hours: [8, 20] }, { who: 'aubergine', when: alive, stops: [[6.4, 1.6, null, 1.8, 'haggle', 12, 'basket'], [5.2, 4.3, null, 2.6, 'stand', 5, 'basket']], pace: 0.6, hours: [9, 20] },
  // One who is late, since the canal is worth a look on the way.
  { who: 'pear', when: alive, pace: 2.1, stops: [[-22, -4.6, null, 0, 'walk', 0], [-13.0, 0.2, null, 0, 'walk', 0], [4.4, 4.2, null, 0.5, 'watch', 2.5], [8.9, 0.6, null, 0, 'walk', 0], [15.0, 0.7, null, 0, 'walk', 0], [18.2, 1.6, null, PI - 0.1, 'take', 4], [15.0, 0.7, null, 0, 'walk', 0], [8.9, 0.6, null, 0, 'walk', 0], [-13.0, 0.2, null, 0, 'walk', 0]], hours: [6.5, 22] },
  { who: 'garlic', when: alive, size: 0.62, pace: 1.7, stops: [[7.4, 10.4, null, 0, 'hop', 0], [9.5, 8.6, null, -2.5, 'cheer', 3], [3.2, 6.8, null, 0.3, 'watch', 4], [-0.2, 6.9, null, 0.3, 'cheer', 2]], hours: [8, 21] }, { who: 'potato', when: alive, size: 0.58, pace: 1.6, stops: [[6.4, 10.8, null, 0, 'hop', 0], [8.9, 9.3, null, -2.5, 'laugh', 4], [2.4, 6.9, null, 0.3, 'watch', 5]], hours: [8, 21] },
  { who: 'leek', when: alive, size: 1.05, stops: [[...bakery(-0.2, 1.25), null, PI - 0.14, 'talk', 10], [...bakery(1.2, 1.7), null, -0.6, 'stand', 6, 'loaf']], pace: 0.6, hours: [6.5, 21] },
  { who: 'aubergine', when: alive, stops: [[-11.6, -15.5, null, 0.3, 'sit', 0, 'cup']], hours: [15, 23] }, { who: 'beet', when: alive, stops: [[13.4, 14.9, 0.42, 0, 'sit', 0]], hours: [7, 19.8], size: 0.95 },
];
/** A lamp without its power is only dusty glass. */
const DEAD = ['float wear = clamp(', 'if (kind == 6) paint *= mix(vec3(0.2, 0.17, 0.14), vec3(1.0), smoothstep(0.0, 0.08, uPower));\n        float wear = clamp('] as const;

/** Les Trois-Gouttes as it stands: its parts, their three looks, those who live there. In the scene from the start, empty until `load`. */
export class Village extends Ensemble {
  private readonly named = new Map<string, Part>();
  private readonly corners = CORNERS.map(() => this.corner());
  private readonly dressed = new Map<Part, { corner: number; painted: number; tool: Reveal | null }>();
  private readonly wet = { uFront: { value: -1 } };
  private lit: Promise<void> = Promise.resolve();
  private readonly place = new THREE.Vector3();
  private shown: Shown = { state: 0, roots: 3, part: 0, jar: false, front: -1 };
  /** s since the place came back to life. */
  private age = 1e3;
  loaded = false;
  readonly people: Partial<Record<'baker' | 'mender' | 'keeper', Person[]>> = {};
  constructor(mood: Mood, physics: RAPIER.World, readonly site: Site, private readonly land: (x: number, z: number) => number, private readonly road: (x: number) => number = lane) {
    super(mood, physics, (x, z, y) => this.level(x, z, y));
  }
  /** One corner of the place has its own lamps: everything else is that of the whole. */
  private corner(): { mood: Mood; wall: THREE.Material; plant: THREE.Material; power: number } {
    const own = new Mood(), wall = (): THREE.Material => { const one = wallMaterial(own), before = one.onBeforeCompile; one.onBeforeCompile = (shader, renderer) => { before.call(one, shader, renderer); shader.fragmentShader = shader.fragmentShader.replace(DEAD[0], DEAD[1]); }; one.customProgramCacheKey = () => 'relay-wall'; return one; }, all = this.mood.uniforms as unknown as Record<string, unknown>;
    for (const key of Object.keys(all)) if (key !== 'uPower') (own.uniforms as unknown as Record<string, unknown>)[key] = all[key];
    return { mood: own, wall: wall(), plant: plantMaterial(own), power: 0 };
  }
  private level(x: number, z: number, y: number): number {
    const [u, v] = local(this.site, x, z), t = (u - PLACE.bridge[0]) / 5.8 + 0.5;
    if (t > 0 && t < 1 && Math.abs(v - PLACE.bridge[1]) < 1.1) return this.site.at.y + RISE(t);
    const land = this.land(x, z);
    return y > land + 1.2 && y < land + 6 ? y : land; // less than that is sand that has been swept from under their feet
  }

  /** Fetches everything. What nobody will see before the last delivery comes last. */
  async load(): Promise<void> {
    const { site } = this, set = async (name: string, corner: number, more: { sharp?: boolean; solid?: boolean; lit?: boolean; at?: readonly number[]; y?: number; yaw?: number } = {}, key = name): Promise<Part | null> => {
      const part = await this.part(`relay.${name}`, more.at ? world(site, more.at, more.y ?? 0) : site.at.clone(), site.heading + (more.yaw ?? 0), more).catch((error) => { console.warn(name, error); return null; });
      if (part) { this.named.set(key, part); this.dressed.set(part, { corner, painted: -1, tool: null }); }
      return part;
    }, loose = { sharp: false, solid: false, lit: false };
    await Promise.all([
      ...FIXED.map(([name, corner, more]) => set(name, corner, more)), set('canal', 0, { sharp: false, lit: false }), set('rocks', 5, { lit: false, solid: false }).then((part) => this.bed(part)), this.avenue(), set('sands', 0, loose), set('frozen', 0, { lit: false, solid: false }), set('buried', 0, { lit: false }), set('clean', 0, { lit: false }),
      ...STAGES.map((_, k) => set(`life-${k}`, k, { solid: false })), ...['burst', 'mend', 'spare', 'grip-0', 'grip-1', 'grip-2', 'tank', 'wheel', 'jar'].map((name) => set(name, 0, loose)),
    ]);
    if (this.over) return;
    this.wetten(this.named.get('canal'));
    for (let k = 0; k < STAGES.length; k++) await paced(() => { const part = this.named.get(`life-${k}`); if (part) this.reveals[k] = reveal(part.far, this.corners[k].mood); });
    if (this.over) return;
    this.populate();
    this.loaded = true;
    this.dress(this.shown, true);
    // Those who only come with the water are sculpted now, not in the image where they walk in.
    await this.crowd.prepare();
  }
  private over = false;
  private readonly reveals: Reveal[] = [];
  /** What is drawn for the first time in the middle of the game is made ready before it. */
  warm(renderer: THREE.WebGLRenderer, camera: THREE.Camera, scene: THREE.Scene): void {
    const one = this.reveals[0]; renderer.compile(this.group, camera, scene);
    if (one?.meshes[0]) renderer.compile(new THREE.Mesh(one.meshes[0].geometry, one.wall), camera, scene);
  }
  /** Rocks were sculpted for a land that goes on level: they go down with the real one. */
  private bed(part: Part | null): void {
    if (!part) return;
    const { site } = this, at = new THREE.Vector3(), done = new Set<THREE.BufferAttribute>(), sink = (x: number, z: number): number => { if (Math.hypot(x, z) < RADIUS * 0.6) return 0; world(site, [x, z], 0, at); return this.land(at.x, at.z) - shape(site, at.x, at.z, site.at.y, 0); };
    for (const mesh of part.group.children as THREE.Mesh[]) {
      const { position } = mesh.geometry.attributes as { position: THREE.BufferAttribute }; if (done.has(position)) continue; done.add(position);
      for (let k = 0; k < position.count; k++) position.setY(k, position.getY(k) + sink(position.getX(k), position.getZ(k)));
      position.needsUpdate = true; mesh.geometry.computeBoundingSphere();
    }
    part.sharp = false; // smooth enough as they are
    const hull = part.far.builder.hull as unknown as { position: Float32Array }; for (let k = 0; k < hull.position.length; k += 3) hull.position[k + 1] += sink(hull.position[k], hull.position[k + 2]);
    part.far.solidify(this.world);
  }
  /** The avenue somebody planted, and the stones that count the drops: along the road, both ways, on the land there is. */
  private async avenue(): Promise<void> {
    const wild = this.corner(); this.wild = wild; // no lamp reaches them
    const rows = async (name: string, places: readonly (readonly [x: number, z: number, yaw: number, size: number])[]): Promise<THREE.InstancedMesh[]> => {
      const packed = await fetchModel(`relay.${name}`).catch((error) => { console.warn(name, error); return null; }); if (!packed || this.over) return [];
      const model = new Model(packed, this.mood, wild), at = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), place = new THREE.Matrix4(), size = new THREE.Vector3();
      return (model.group.children as THREE.Mesh[]).map((mesh) => {
        const all = new THREE.InstancedMesh(mesh.geometry, mesh.material, places.length); all.customDepthMaterial = mesh.customDepthMaterial; all.castShadow = all.receiveShadow = true;
        places.forEach(([x, z, yaw, s], k) => { world(this.site, [x, z], 0, at); at.y = this.land(at.x, at.z); all.setMatrixAt(k, place.compose(at, turn.setFromAxisAngle(up, this.site.heading + yaw), size.setScalar(s))); });
        all.computeBoundingSphere(); this.group.add(all); return all;
      });
    };
    const trees: [number, number, number, number][] = [], sides = [-1, 1] as const;
    for (const way of sides) for (let k = 0; k < 9; k++) for (const side of sides) { const x = way * (62 + k * 13.5 + (side > 0 ? 4 : 0)), whim = Math.sin(k * 12.9 + way * 4 + side * 7.7); if (whim > 0.86 || (way > 0 && k > 1 && k < 7 && side < 0)) continue; trees.push([x, this.road(x) + side * (8.6 + 0.7 * whim), whim * 0.5, 0.95 + 0.2 * Math.sin(k * 5.3 + side)]); }
    const [, leaves] = await Promise.all([rows('snag', trees), rows('leafage', trees), ...[1, 2, 3].map((n) => rows(`mile-${n}`, sides.map((way) => { const x = way * (n === 1 ? 52 : n * 62); return [x, this.road(x) - 6.1, way * Math.PI / 2 - way * 0.5, 1.15] as const; })))]);
    this.leaves = leaves;
  }
  private leaves: THREE.InstancedMesh[] = [];
  private wild: { wall: THREE.Material; plant: THREE.Material } | null = null;
  /** Stones drink as the water passes. */
  private wetten(part: Part | undefined): void {
    if (!part) return;
    const wall = wallMaterial(this.corners[0].mood), before = wall.onBeforeCompile, wet = this.wet;
    wall.onBeforeCompile = (shader, renderer) => {
      before.call(wall, shader, renderer); Object.assign(shader.uniforms, wet);
      shader.vertexShader = `attribute float far;\nvarying float vFar;\n${shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vFar = far;')}`;
      shader.fragmentShader = `varying float vFar;\nuniform float uFront;\n${shader.fragmentShader.replace('float wear = clamp(', 'float soaked = smoothstep(-0.6, 2.8, uFront - vFar + 1.4 * vTraits.w) * (0.45 + 0.55 * smoothstep(0.12, -0.25, vOwn.y)) * step(0.0, uFront);\n        paint *= mix(vec3(1.0), vec3(0.5, 0.52, 0.47), soaked);\n        float wear = clamp(')}`;
    };
    wall.customProgramCacheKey = () => 'relay-canal';
    for (const mesh of part.group.children as THREE.Mesh[]) {
      const at = mesh.geometry.attributes.position; if (!mesh.geometry.attributes.far) { const far = new Float32Array(at.count); for (let k = 0; k < at.count; k++) far[k] = along(CANAL, at.getX(k), at.getZ(k))[1] * CANAL_LONG; const attribute = new THREE.BufferAttribute(far, 1); for (const one of part.group.children as THREE.Mesh[]) if (one.geometry.attributes.position === at) one.geometry.setAttribute('far', attribute); }
      if ((mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) mesh.material = wall;
    }
    this.dressed.get(part)!.painted = 9;
  }
  /** What the work moves. In the world. */
  move({ tank, wheel, jar }: { tank: { at: { x: number; y: number; z: number }; turn: { x: number; y: number; z: number; w: number } }; wheel: { at: THREE.Vector3; turn: number }; jar: THREE.Vector3 | null }): void {
    const own = (name: string) => this.named.get(name)?.group;
    const a = own('tank'), b = own('wheel'), c = own('jar');
    if (a) { a.position.set(tank.at.x, tank.at.y, tank.at.z); a.quaternion.set(tank.turn.x, tank.turn.y, tank.turn.z, tank.turn.w); }
    if (b) { b.position.copy(wheel.at); b.rotation.y = wheel.turn; }
    if (c) { c.visible = !!jar; if (jar) c.position.copy(jar); c.rotation.y = this.site.heading - 0.3; }
  }
  front(metres: number): void { this.shown.front = metres; }
  /** Who is seen of the parts, now that this much has been done. `now`: without anything moving. */
  dress(to: Shown, now = false): void {
    if (to.state === 3 && this.shown.state !== 3) this.age = now ? 1e3 : 0; else if (now) this.age = 1e3;
    this.shown = to;
    if (!this.loaded) return;
    const on = (name: string, yes: boolean) => { const part = this.named.get(name); if (!part || part.group.visible === yes && part.group.userData.set) return; part.group.visible = yes; part.group.userData.set = true; if (['buried', 'clean'].includes(name)) { if (yes) part.far.solidify(this.world); else part.far.soften(this.world); } };
    for (const one of this.leaves) one.visible = to.state > 1;
    for (let k = 0; k < 3; k++) on(`grip-${k}`, to.roots > k);
    on('burst', to.part < 2); on('mend', to.part === 2); on('spare', to.part === 0); on('green', to.state > 1); on('sands', to.state < 3); on('frozen', to.state < 2); on('buried', to.state < 3); on('clean', to.state === 3);
    STAGES.forEach((_, k) => { const part = this.named.get(`life-${k}`); if (part && to.state < 3) { part.group.visible = false; const own = this.dressed.get(part)!; own.tool = null; own.painted = -1; } });
  }
  /** `power`: that of the lamps at this hour, once they have all they need. */
  live(dt: number, { sand, power }: { sand: number; power: number }): void {
    if (!this.loaded) return;
    const { shown, corners } = this; this.age += dt; this.wet.uFront.value = shown.front; this.rouse(dt);
    corners.forEach((one, k) => { const ready = shown.front > CORNERS[k], full = shown.state === 3 && this.age > 0.6 + k * 1.5; one.power += THREE.MathUtils.clamp((ready ? (full ? 1 : 0.55) : 0) - one.power, -dt, dt * 1.6); one.mood.uniforms.uPower.value = one.power * power; });
    const sands = this.named.get('sands'); if (sands) sands.group.scale.y = Math.max(0.001, sand);
    STAGES.forEach((_, k) => {
      const part = this.named.get(`life-${k}`); if (!part || shown.state < 3) return;
      const own = this.dressed.get(part)!, since = this.age - 0.9 - k * 1.5;
      if (since < 0) { part.group.visible = false; return; }
      if (!part.group.visible) { part.group.visible = true; if (since < 6) { const ready = this.reveals[k]; if (ready) own.tool = start(ready); } }
      if (own.tool) { unveil(own.tool, since); if (since > 7) { own.tool = null; own.painted = -1; } }
    });
    // Whatever has been drawn since the last time takes the lamps of its corner.
    for (const [part, own] of this.dressed) {
      const count = part.group.children.length; if (own.painted === count || own.painted === 9) continue;
      own.painted = count; const { wall, plant } = corners[own.corner];
      for (const mesh of part.group.children as THREE.Mesh[]) if (!(own.tool && mesh.material === own.tool.wall)) mesh.material = (mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial ? own.tool && !mesh.geometry.attributes.grain ? mesh.material : wall : plant;
    }
  }
  /** 0 asleep, 1 awake: the head first, then the eyes. */
  private roused = 0;
  private rouse(dt: number): void {
    const baker = this.people.baker?.[0]; if (!baker) return;
    this.roused = this.shown.front < WAKING ? 0 : Math.min(1, this.age > 900 && this.shown.front > CANAL_LONG ? 1 : this.roused + dt / 3.4);
    baker.bow = BOWED * (1 - smoothstep(0.34, 0.8, this.roused)); baker.life.shut = this.roused < 0.52;
  }
  /** What nobody sees is not fetched. */
  watch(camera: THREE.Camera): void {
    const hidden = [...this.dressed.keys()].filter((part) => part.sharp && !part.asked && !part.group.visible);
    for (const part of hidden) part.asked = true;
    super.watch(camera);
    for (const part of hidden) part.asked = false;
  }
  get triangles(): number { let sum = 0; for (const { slices, group } of this.parts) if (group.visible) for (const { far, near, close } of slices.values()) for (const mesh of close ? near : far) sum += mesh.geometry.index!.count / 3; return sum; }
  get waiting(): boolean { return this.parts.some(({ asked, done, group }) => group.visible && asked && !done); }

  /** The light under the roofs, on another thread. The lamps of all three looks are in it: each corner has its own switch. */
  light(): Promise<void> {
    return this.lit = this.lit.then(async () => {
      const bright = this.shown.state === 3, shown = [...this.dressed.keys()].filter((part) => this.lightable(part.name) && (bright || !part.name.includes('life-'))), sum = (of: (part: Part) => number) => shown.reduce((all, part) => all + of(part), 0);
      const position = new Float32Array(sum((part) => part.far.builder.solid.position.length)), index = new Uint32Array(sum((part) => part.far.builder.solid.index.length)), lamps: Lamp[] = []; let points = 0, faces = 0;
      for (const part of shown) await paced(() => {
        const { solid: { position: p, index: own }, lamps: lit } = part.far.builder, first = points / 3; part.group.updateMatrixWorld(true); const m = part.group.matrixWorld.elements;
        for (let k = 0; k < p.length; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2]; position[points++] = m[0] * x + m[4] * y + m[8] * z + m[12]; position[points++] = m[1] * x + m[5] * y + m[9] * z + m[13]; position[points++] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
        for (let k = 0; k < own.length; k++) index[faces++] = first + own[k];
        for (const { at, reach, level } of lit) lamps.push({ at: at.clone().applyMatrix4(part.group.matrixWorld), reach, level });
      });
      if (position.length) await this.mood.bake(position, index, lamps, (x, z) => this.land(x, z), 0.3);
    });
  }
  private lightable(name: string): boolean { return !/rocks|green|canal|sands|frozen|buried|clean|burst|mend|spare|grip|roots|tank|wheel|jar/.test(name); }

  private populate(): void {
    for (const { who, when, stops, name, ...life } of PEOPLE) {
      const person = this.crowd.add({ who, ...life, present: () => when(this.shown) && (name !== 'baker' ? this.shown.state < 3 || this.age > 6 : life.bow ? this.shown.state < 3 || this.age <= SETTLED : this.age > SETTLED), stops: stops.map(([x, z, y, face, act, time, holds]) => { const at = world(this.site, [x, z], y ?? 0, this.place); return { at: (y === null ? [at.x, at.z] : [at.x, at.z, at.y]) as [number, number, number], face: this.site.heading + face, act, time, holds }; }) });
      this.folk.push(person); if (name) (this.people[name] ??= []).push(person);
    }
  }
  dispose(): void { this.over = true; this.wild?.wall.dispose(); this.wild?.plant.dispose(); for (const { wall, plant } of this.corners) { wall.dispose(); plant.dispose(); } super.dispose(); }
}
