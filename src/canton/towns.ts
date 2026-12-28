import * as THREE from 'three';
import { lampPower, Mood } from '../architecture/material';
import { pace } from '../architecture/pace';
import type { Stage } from '../labs/stage';
import { ThrongBumps } from '../quarter/bumps';
import type { Ensemble } from '../quarter/ensemble';
import { ESTATES } from './estates';
import { GORGE_AIR, TOWN_NIGHT } from './ground';
import type { Kit, Near } from './sites';
import { warm } from './warm';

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
export async function corolle(kit: Kit): Promise<Near> {
  const { stage, frame } = kit, [{ Quarter }, { deck }, { street }] = await Promise.all([import('../quarter/quarter'), import('../quarter/plan'), import('../stories/street')]), mood = new Mood().set({ uGrime: 0.2, uSandy: 0.12, uMoss: 0.3, uGrow: 1, uLife: 1 });
  await frame();
  const town = await Quarter.open(mood, stage.world);
  await town.light();
  // Some of its people wait for a letter.
  const mail = street(kit, town.seated, town.origin), near = await new Settled(stage, town, deck, mail).warm(frame), { dispose } = near;
  near.dispose = () => { mail.dispose(); dispose.call(near); };
  return near;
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
