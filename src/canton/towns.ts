import * as THREE from 'three';
import { lampPower, Mood } from '../architecture/material';
import { pace } from '../architecture/pace';
import type { Stage } from '../labs/stage';
import { ThrongBumps } from '../quarter/bumps';
import type { Ensemble } from '../quarter/ensemble';
import { ESTATES } from './estates';
import { GORGE_AIR, TOWN_NIGHT } from './ground';
import type { Kit, Near } from './sites';

/** Bytes given to the card in one image: more, and that image waits. */
const LOAD = 900_000, ASIDE = 29;
type Drawn = THREE.Mesh | THREE.Points;
const weight = ({ geometry: g }: Drawn): number => { let sum = g.index?.array.byteLength ?? 0; for (const one of Object.values(g.attributes)) sum += (one as THREE.BufferAttribute).array.byteLength; return sum; };
/** What has a program of its own. */
const kindOf = (o: THREE.Mesh | THREE.Points): string => `${([o.material].flat()[0] as THREE.Material).uuid}/${o.type}/${'isInstancedMesh' in o}/${o.receiveShadow}/${'instanceColor' in o && !!o.instanceColor}`;
/**
 * Hands a place over to the card a little at a time, before anybody sees it: its programs first, in threads of the
 * browser, then its meshes, a few per image. Each is really drawn once, in one point of the picture.
 */
export async function warm({ renderer, camera, scene }: Stage, group: THREE.Object3D, frame: () => Promise<void>, gone: () => boolean): Promise<void> {
  const list: Drawn[] = [], kinds = new Map<string, THREE.Object3D>();
  group.traverse((o) => { if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return; list.push(o); kinds.set(kindOf(o), o); });
  // The first draw of a program is long, even once it is compiled: one new one per image, those first.
  const news = new Set<string>(), first = new Set<THREE.Object3D>(kinds.values());
  list.sort((a, b) => Number(first.has(b)) - Number(first.has(a)));
  for (const one of kinds.values()) { const alone = one.clone(false); renderer.compile(alone, camera, scene); await frame(); if (gone()) return; }
  // (`compileAsync` only waits for the last program of each material.)
  const programs = (renderer.info.programs ?? []).slice() as unknown as { isReady(): boolean }[], start = performance.now();
  while (!programs.every((one) => one.isReady()) && performance.now() - start < 20000) { await frame(); if (gone()) return; }
  const eye = new THREE.PerspectiveCamera(), given = new Set<THREE.BufferGeometry>(), lights: THREE.Light[] = [];
  scene.traverse((o) => { if (o instanceof THREE.Light) lights.push(o); });
  for (let k = 0; k < list.length;) {
    const undo: (() => void)[] = [], some = k; let fresh = false;
    for (let sum = 0; k < list.length && (k === some || sum < LOAD); k++) {
      const kind = kindOf(list[k]);
      if (!news.has(kind)) { if (fresh || k > some) break; news.add(kind); fresh = true; }
      const one = list[k], { frustumCulled, visible, layers: { mask } } = one, count = one instanceof THREE.InstancedMesh ? one.count : 0;
      if (!given.has(one.geometry)) { given.add(one.geometry); sum += weight(one); }
      one.frustumCulled = false; one.visible = true; one.layers.set(ASIDE); if (one instanceof THREE.InstancedMesh && !count) one.count = 1;
      const many = one.geometry instanceof THREE.InstancedBufferGeometry ? one.geometry : null, people = many?.instanceCount ?? 0; if (many) many.instanceCount = Math.max(1, Math.min(4, people));
      undo.push(() => { one.frustumCulled = frustumCulled; one.visible = visible; one.layers.mask = mask; if (one instanceof THREE.InstancedMesh) one.count = count; if (many) many.instanceCount = people; });
    }
    await frame();
    if (gone()) { for (const back of undo) back(); return; }
    const scissor = renderer.getScissor(new THREE.Vector4()), cut = renderer.getScissorTest(), { autoClear, shadowMap } = renderer, moving = shadowMap.autoUpdate, masks = lights.map(({ layers }) => layers.mask), shown = group.visible;
    eye.copy(camera as THREE.PerspectiveCamera); eye.layers.set(ASIDE);
    for (const { layers } of lights) layers.enable(ASIDE);
    renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true); renderer.autoClear = false; shadowMap.autoUpdate = false; group.visible = true;
    try { renderer.render(scene, eye); } finally {
      renderer.setScissor(scissor); renderer.setScissorTest(cut); renderer.autoClear = autoClear; shadowMap.autoUpdate = moving; group.visible = shown;
      lights.forEach(({ layers }, n) => { layers.mask = masks[n]; });
      for (const back of undo) back();
    }
  }
}

/** bytes of the light volume given to the card in one image: all of it at once, 20 to 28 MB, holds one for 100 ms. */
const POUR = 1.5e6;
async function pour(renderer: THREE.WebGLRenderer, texture: THREE.Data3DTexture | null, frame: () => Promise<void>, gone: () => boolean): Promise<void> {
  if (!texture || pace.budget === Infinity) return;
  const { data, width, height, depth } = texture.image, from = new THREE.Data3DTexture(data as Uint8Array<ArrayBuffer>, width, height, depth), step = Math.max(1, Math.floor(POUR / (width * height * 4))), to = new THREE.Vector3();
  from.format = texture.format;
  // Its room first, empty; then slice after slice.
  texture.source.dataReady = false;
  renderer.initTexture(texture);
  texture.source.dataReady = true;
  for (let z = 0; z < depth && !gone(); z += step) { await frame(); if (!gone()) renderer.copyTextureToTexture(from, texture, new THREE.Box3(new THREE.Vector3(0, 0, z), new THREE.Vector3(width, height, Math.min(depth, z + step))), to.set(0, 0, z)); }
}

/** What the canton asks of a finished place, whichever it is. */
class Settled implements Near {
  private wanted = false;
  private ready = false;
  private gone = false;
  private readonly bumps: ThrongBumps;
  private readonly passer: { at: THREE.Vector3; velocity: THREE.Vector3; driving: boolean };
  constructor(private readonly stage: Stage, readonly town: Ensemble, private readonly deck: (x: number, z: number, y: number) => number | undefined, private readonly own: { live?(dt: number, eye: THREE.Vector3): void; /** Nobody sees it any more. */ leave?(): void; power?(street: number): number }) {
    this.passer = { at: stage.focus.clone(), velocity: new THREE.Vector3(), driving: false };
    this.bumps = new ThrongBumps(stage.world, town.throng, town.origin);
    town.group.visible = false;
    stage.scene.add(town.group);
    stage.ground.decks.push(deck);
  }
  get triangles(): number { return this.town.triangles; }
  get whole(): boolean { return this.ready; }
  async warm(frame: () => Promise<void>): Promise<this> { await this.town.crowd.prepare(); await pour(this.stage.renderer, this.town.mood.uniforms.uVolume.value, frame, () => this.gone); await warm(this.stage, this.town.group, frame, () => this.gone); this.ready = true; if (!this.gone) this.town.group.visible = this.wanted; return this; }
  show(on: boolean): void { if (this.wanted && !on) this.own.leave?.(); this.wanted = on; if (this.ready) this.town.group.visible = on; }
  update(dt: number): void {
    const { stage, town, passer, own } = this, { daylight, camera, focus } = stage, { uClock, uPower } = town.mood.uniforms, street = lampPower(daylight.hour, daylight.night);
    uClock.value = (uClock.value + dt) % 3600;
    uPower.value = own.power?.(street) ?? street;
    if (!this.wanted) return;
    town.watch(camera);
    own.live?.(dt, camera.position);
    const { origin } = town, reach = Math.hypot(camera.position.x - origin.x, camera.position.z - origin.z);
    if (reach < 700 && town.mood.uniforms.uNightFill) { TOWN_NIGHT.uTownFill.value.copy(town.mood.uniforms.uNightFill.value); TOWN_NIGHT.uTown.value.set(origin.x, origin.z, 262); }
    passer.velocity.copy(focus).sub(origin).sub(passer.at).divideScalar(Math.max(dt, 1e-3));
    passer.at.copy(focus).sub(origin);
    passer.driving = stage.mode === 'drive';
    this.bumps.follow(passer.at.x, passer.at.z);
    town.crowd.update(dt, town.eye(camera), daylight.hour, stage.mode === 'orbit' ? null : passer);
  }
  settle(): void { const { town, stage: { camera, focus } } = this; town.watch(camera); this.bumps.follow(focus.x - town.origin.x, focus.z - town.origin.z, true); }
  dispose(): void {
    this.gone = true;
    this.own.leave?.();
    const { decks } = this.stage.ground, k = decks.indexOf(this.deck);
    if (k >= 0) decks.splice(k, 1);
    this.bumps.dispose();
    this.town.dispose();
  }
}
const at = (id: string): THREE.Vector3 => { const { x, y, z } = ESTATES.find((one) => one.id === id)!; return new THREE.Vector3(x, y, z); };

/** La Corolle: the street of the Clock, the collector, the ring and all the houses of the hill. At the origin of the canton. */
export async function corolle({ stage, frame }: Kit): Promise<Near> {
  const [{ Quarter }, { deck }] = await Promise.all([import('../quarter/quarter'), import('../quarter/plan')]), mood = new Mood().set({ uGrime: 0.2, uSandy: 0.12, uMoss: 0.3, uGrow: 1, uLife: 1 });
  await frame();
  const town = await Quarter.open(mood, stage.world);
  await town.light();
  return new Settled(stage, town, deck, {}).warm(frame);
}
/** Les Balcons, in their gorge. */
export async function balcons({ stage, frame }: Kit): Promise<Near> {
  const [{ Balconies }, { EDGE, roadLevel, roadZ }] = await Promise.all([import('../cliff/town'), import('../cliff/plan')]), mood = new Mood().set({ uGrime: 0.24, uSandy: 0.2, uMoss: 0.1, uGrow: 1, uLife: 1 }), origin = at('balcons');
  await frame();
  const town = await Balconies.open(mood, stage.world, { origin });
  await town.light();
  return new Settled(stage, town, (x, z, y) => { const u = x - origin.x, off = z - origin.z - roadZ(u); if (Math.abs(u) > 326 || off < -EDGE || off > 6) return undefined; const level = origin.y + roadLevel(u, off); return y > level - 1.2 ? level : undefined; }, { live: () => { for (const [name, one] of Object.entries(GORGE_AIR)) one.value = town.echo.uniforms[name as keyof typeof GORGE_AIR].value; }, leave: () => { GORGE_AIR.uAirShare.value = 0; GORGE_AIR.uEcho.value = new THREE.Color(0); GORGE_AIR.uFill.value = new THREE.Color(0); } }).warm(frame);
}
/** Port-à-Sec, on the shore of Le Miroir. */
export async function port({ stage, frame }: Kit): Promise<Near> {
  const [{ Harbour }, { floorAt }] = await Promise.all([import('../harbour/harbour'), import('../harbour/plan')]), mood = new Mood().set({ uGrime: 0.26, uSandy: 0.12, uMoss: 0, uGrow: 1, uLife: 1 }), origin = at('port-a-sec');
  await frame();
  const town = await Harbour.open(mood, stage.world, origin);
  await town.light();
  return new Settled(stage, town, (x, z, y) => { const level = floorAt(x - origin.x, z - origin.z); return level !== undefined && y > origin.y + level - 1.2 ? origin.y + level : undefined; }, { live: (dt, eye) => town.live(dt, eye) }).warm(frame);
}
/** What the truck wears was taken from there, and shares its paints: it is built once, and only hidden when one leaves. */
const kept = new WeakMap<Stage, Promise<Near>>();
export function garage(kit: Kit): Promise<Near> { let one = kept.get(kit.stage); if (!one) kept.set(kit.stage, (one = furnish(kit))); return one; }
/** The garage of Pete, and what one can set on the truck there. */
async function furnish({ stage, canton, site, memory, frame }: Kit): Promise<Near> {
  const [{ Home }, { Rig, underLamps }] = await Promise.all([import('../home/home'), import('../home/rig')]), mood = new Mood(), { land } = canton.country, y = ESTATES.find(({ id }) => id === site.id)!.y;
  await frame();
  const town = await Home.open(mood, stage.world, { at: { x: site.at.x, y, z: site.at.z }, heading: site.heading, ground: (x, z) => land.height(x, z), state: memory.get<0 | 1 | 2>('state', 1) }), rig = await Rig.open(town, stage.vehicle);
  await town.light();
  rig.actions((one) => stage.actions.add(one), (line) => stage.say(line));
  // The truck and Pete under its lamps. Their programs change: behind the veil of the start, like the rest.
  underLamps(mood, stage.vehicle.body, stage.hero.figure.root);
  const near: Near = await new Settled(stage, town, town.deck, { live: (dt) => { town.live(dt); rig.live(dt); }, power: (street) => town.lamps(street) }).warm(frame);
  near.dispose = () => near.show!(false);
  return Object.assign(near, { home: town, rig });
}
