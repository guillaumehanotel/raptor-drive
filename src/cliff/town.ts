import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import type { P3 } from '../architecture/mesh';
import type { Act } from '../folk/acts';
import type { Thing, Who } from '../folk/species';
import { Ensemble } from '../quarter/ensemble';
import type { Dweller } from '../quarter/house';
import { SUN } from '../sun';
import { Air } from './air';
import { beside, DRINKERS, RIDERS } from './corniche';
import { DECKERS } from './deck';
import { Echo } from './echo';
import { floors } from './floors';
import { HANGERS, KEEPERS, ROADMEN } from './east';
import { GROCERS } from './grocer';
import { NEIGHBOURS } from './morning';
import { BED, along, BRIDGE, CAFE, CATWALK, CATWALK_2, CLIMBS, cliffLand, EDGE, GLASS, HANG, LIFT, onBridge, onTerrace, placeOf, PLACES, POST, QUAY, RIM, roadLevel, roadZ, SPOUT, WAY, WHEEL } from './plan';
import { FERRY, MENDERS, TICKETS } from './places';
import { PORTERS } from './porch';
import { road } from './road';
import { ROCKS } from './rock';
import { WALKERS } from './street';
import { WAYFARERS } from './wayside';
import { GARDENERS } from './yards';
import { falls, runs, type Fall } from './waters';

const ACROSS_GORGE = new Set(['dens-west', 'dens-east', 'yards', 'heights', 'middle', 'two-doors', 'glasshouse', 'hanging', 'bottom', 'wheelhouse', 'round', 'stairways', 'deck-south', 'deck-north', 'tavern', 'laundry']);
const ZERO = new THREE.Vector3();
/** The dazzle around the low sun, behind all that is built: one square, turned to the eye. */
function dazzle(): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { uTone: { value: new THREE.Color() } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform vec3 uTone;
      void main() {
        float r = length(vAt), a = atan(vAt.y, vAt.x), rays = 0.75 + 0.25 * sin(a * 9.0 + 0.6) * sin(a * 5.0);
        float light = 1.6 * smoothstep(0.075, 0.05, r) + 0.55 * exp(-r * 7.0) * mix(1.0, rays, smoothstep(0.05, 0.3, r)) * smoothstep(1.0, 0.4, r);
        gl_FragColor = vec4(uTone * light, 1.0);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 2;
  return mesh;
}
/** Les Balcons: the gorge, its road, its bridge and those who live on its walls. */
export class Balconies extends Ensemble {
  /** Worn by all it draws; by the land around too, if one wants the same air over it. */
  readonly echo = new Echo();
  private readonly glow = dazzle();
  private air!: Air;
  /** `origin`: where its zero, the corniche before the Porch, stands in the world. `alone`: no country around, it draws its own horizon. */
  static async open(mood: Mood, world: RAPIER.World, { origin, alone = !origin }: { origin?: THREE.Vector3; alone?: boolean } = {}): Promise<Balconies> {
    const self = new Balconies(mood, world, standing, origin);
    self.echo.uniforms.uAirBase.value = self.origin.y;
    for (const material of [self.materials.wall, self.materials.plant]) self.echo.wear(material);
    const way = road(mood, self);
    self.echo.wear(way.material as THREE.Material);
    const water = falls(mood, FALLS), stream = runs(mood), under = floors(mood);
    for (const { material } of [water, stream, under]) self.echo.wear(material as THREE.Material);
    self.air = new Air(mood, CHIMNEYS, FLOCKS);
    self.group.add(way, water, stream, under, self.glow, self.air.group);
    await Promise.all([
      ...Object.entries(ROCKS).map(([name, { sharp }]) => self.whole(`cliff.rock-${name}`, ZERO, 0, { sharp, lit: sharp })),
      self.whole('cliff.floor', ZERO, 0, { sharp: false, lit: false, solid: false }), self.whole('cliff.scree', ZERO, 0, { sharp: false, lit: false, solid: false }), self.whole(alone ? 'cliff.horizon' : 'cliff.beyond', ZERO, 0, { sharp: false, lit: false, solid: false }),
      self.whole('cliff.bridge', new THREE.Vector3(BRIDGE.x, BRIDGE.y, BRIDGE.z), BRIDGE.yaw, { lit: false, sharp: false }),
      ...['deck-south', 'deck-north', 'laundry'].map((name) => self.whole(`cliff.${name}`, new THREE.Vector3(...onBridge(0, 0, 0)), BRIDGE.yaw)), self.whole('cliff.tavern', new THREE.Vector3(...onBridge(52.9, 0, 0)), BRIDGE.yaw),
      ...['rim-0', 'rim-1', 'rim-2', 'rim-3', 'rim-4', 'rim-5', 'rim-6', 'lift', 'heights', 'middle', 'two-doors', 'wheelhouse', 'round', 'stairways', 'bottom', 'dens-west', 'dens-east', 'way-west', 'way-east', 'yards'].map((name) => self.whole(`cliff.${name}`, ZERO, 0)),
      self.seat('landing', placeOf(PLACES.landing), MENDERS), self.seat('hanging', HANG, HANGERS), self.seat('mender', placeOf(PLACES.mender), ROADMEN), self.seat('keeper', placeOf(PLACES.keeper), KEEPERS), self.seat('glasshouse', GLASS, TICKETS),
      self.seat('grocer', placeOf(PLACES.grocer), GROCERS, 6), self.seat('porch', placeOf(PLACES.porch), PORTERS), self.seat('cafe', { at: [CAFE.x, CAFE.y, CAFE.z], yaw: CAFE.yaw }, DRINKERS),
    ].map((one) => one.catch((error) => console.warn(String(error)))));
    // The steps are high and worn, the planks have gaps: a slope along them, which nobody sees, lets one run on it.
    for (const [[ax, ay, az], [cx, cy, cz], wide] of CLIMBS) { const back = 1 / Math.max(2, Math.round((cy - ay) / 0.3)), at = (t: number): P3 => [ax + (cx - ax) * t, ay + (cy - ay) * (t + back) + 0.02, az + (cz - az) * t]; self.slope(at(-back), at(1 - back), wide); }
    for (const [[a, c], sag] of [[CATWALK, 0.55], [CATWALK_2, 1.1]] as const) for (let k = 0; k < 10; k++) { const at = (t: number): P3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t) + 0.05, a[2] + (c[2] - a[2]) * t]; self.slope(at(k / 10), at((k + 1) / 10), 1.1, 0.06); }
    self.passers();
    return self;
  }
  /** A plank nobody sees, its top from a point to another. */
  private slope(a: P3, c: P3, wide: number, thick = 0.2): void {
    const go = Math.hypot(c[0] - a[0], c[2] - a[2]), rise = c[1] - a[1], turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan2(rise, go), Math.atan2(c[0] - a[0], c[2] - a[2]), 0, 'YXZ')), at = new THREE.Vector3(0, -thick, 0).applyQuaternion(turn);
    this.stop(RAPIER.ColliderDesc.cuboid(wide / 2, thick, Math.hypot(go, rise) / 2 + 0.03).setTranslation(at.x + (a[0] + c[0]) / 2, at.y + (a[1] + c[1]) / 2, at.z + (a[2] + c[2]) / 2).setRotation(turn).setFriction(0.9));
  }
  /** A part that is never cut in lengths: a gorge is many parts already, each one drawing. */
  private async whole(name: string, at: THREE.Vector3, yaw: number, how: { sharp?: boolean; lit?: boolean; solid?: boolean; /** m toward +x, for what must be fine when seen from the arrival. */ lean?: number } = {}): Promise<void> {
    const part = await this.part(name, at, yaw, { ...how, reach: 14 }), sphere = (part.group.children[0] as THREE.Mesh).geometry.boundingSphere!;
    part.middle.copy(sphere.center).applyMatrix4(part.group.matrixWorld); part.middle.x += how.lean ?? 0;
    // Across the gorge the shade of a leaf is less than a dot: that of the walls is enough.
    if (ACROSS_GORGE.has(name.slice(6))) part.group.traverse((o) => { if ((o as THREE.Mesh).material === this.materials.plant) o.castShadow = false; });
  }
  /** A building with those who live there. */
  private async seat(name: string, { at, yaw }: { at: P3; yaw: number }, folk: readonly Dweller[] = [], lean = 0): Promise<void> {
    await this.whole(`cliff.${name}`, new THREE.Vector3(...at), yaw, { lean });
    this.settle(folk, { x: at[0], y: at[1], z: at[2] }, yaw);
  }
  /** Those who go about on the corniche. */
  private passers(): void {
    const at = (x: number, off: number, up = 0): [number, number, number] => { const [px, pz] = WAY.beside(along(x), off); return [px, pz, roadLevel(px, off) + up]; }, go = (who: Who, stops: [x: number, off: number, act?: Act, time?: number, holds?: Thing, up?: number][], pace = 0.9, size = 1) => this.folk.push(this.crowd.add({ who, pace, size, stops: stops.map(([x, off, act, time = 0, holds, up]) => ({ at: at(x, off, up), act, time, holds })) }));
    go('mushroom', [[-15.6, 3.1, 'sweep', 20, 'broom'], [-17.2, 2.7, 'sweep', 14, 'broom'], [-14.4, 2.6, 'sweep', 16, 'broom']], 0.4, 1.12);
    go('onion', [[-31, 0.9, 'carry', 0, 'crate'], [-23, 0.7, 'carry', 0, 'crate'], [-15, 1.4, 'carry', 0, 'crate'], [-38, -0.6]], 0.8, 1.1);
    const { yaw } = beside(along(LIFT.x), 0);
    for (const { at: [x, y, z], yaw: turn, folk } of NEIGHBOURS) this.settle([folk], { x, y, z }, turn);
    for (const { at: [x, y, z], yaw: turn, folk } of GARDENERS) this.settle(folk, { x, y, z }, turn);
    for (const { x, off, folk } of WAYFARERS) { const { at: [px, py, pz], yaw: turn } = beside(along(x), off); this.settle(folk, { x: px, y: py, z: pz }, turn); }
    this.settle(FERRY, { x: QUAY[0], y: QUAY[1], z: QUAY[2] }, 0.1);
    for (const { who, pace, size, stops } of WALKERS) this.folk.push(this.crowd.add({ who, pace, size, level: true, stops: stops.map(([x, z, act, time = 0, holds]) => { const [px, py, pz] = onBridge(x, 0.02, z); return { at: [px, pz, py], act, time, holds }; }) }));
    this.settle(DECKERS, { x: BRIDGE.x, y: BRIDGE.y, z: BRIDGE.z }, BRIDGE.yaw);
    this.settle(RIDERS, LIFT, yaw + Math.PI);
  }
  override watch(camera: THREE.Camera): void {
    if (this.echo.turn()) this.air.shine(THREE.MathUtils.smoothstep(SUN.y, -0.05, 0.12), 1 - THREE.MathUtils.smoothstep(SUN.y, 0.25, 0.8));
    // The gorge keeps its air for who is in it: from the plateau its walls are of the same rock as the country.
    if (this.origin.lengthSq()) { const { x, y } = this.origin; this.echo.uniforms.uAirShare.value = THREE.MathUtils.smoothstep(330 - Math.abs(camera.position.x - x), 0, 130) * (1 - THREE.MathUtils.smoothstep(camera.position.y - y, RIM, RIM + 45)); }
    // Farther than all that is built, nearer than the end of the sight.
    const { glow } = this, low = SUN.y > -0.02 && SUN.y < 0.5;
    glow.visible = low;
    if (low) { glow.position.set(SUN.x, SUN.y, SUN.z).multiplyScalar(1500).add(camera.position).sub(this.origin); glow.scale.setScalar(420); glow.quaternion.copy(camera.quaternion); (glow.material as THREE.ShaderMaterial).uniforms.uTone.value.setRGB(1, 0.72, 0.42).multiplyScalar(THREE.MathUtils.smoothstep(SUN.y, -0.02, 0.08) * (1 - THREE.MathUtils.smoothstep(SUN.y, 0.3, 0.5))); }
    super.watch(camera);
  }
  /** Before the first image. */
  light(): Promise<void> { return this.bake((x, z) => floorAt(x, z), 0.45); }
}
/** Water that falls: the breach of the bridge, the spout beside the wheel, the basin of the ledge that runs over. */
const FALLS: readonly Fall[] = [
  { from: onBridge(84, 0.1, 5.6), to: BED + 1.6, wide: 3.6, lip: -BRIDGE.yaw, push: 1.7, strands: 5, mist: 7 },
  { from: SPOUT, to: onTerrace(7, 0, 0)[1] + 0.6, wide: 1.5, lip: 0.15, push: 0.7, strands: 4, mist: 2.2 },
];
const { at: PORCH, yaw: ACROSS } = placeOf(PLACES.porch), overPorch = (x: number, y: number, z: number): P3 => [PORCH[0] + x * Math.cos(ACROSS) + z * Math.sin(ACROSS), PORCH[1] + y, PORCH[2] - x * Math.sin(ACROSS) + z * Math.cos(ACROSS)];
const CHIMNEYS: { at: P3; size: number }[] = [{ at: onBridge(28.4, 4.9, 3.6), size: 1.5 }, { at: onBridge(51.5, 8.6, -3.3), size: 1.7 }, { at: onBridge(64.4, 5.4, 3.4), size: 1.6 }, { at: overPorch(1.55, 10.5, -1.3), size: 0.8 }];
const FLOCKS: { at: P3; r: number; n: number }[] = [{ at: [-74, 11, -22], r: 15, n: 5 }, { at: [-190, 6, -30], r: 30, n: 6 }, { at: [30, 24, -30], r: 16, n: 4 }];
/** The lowest floor of the town at a place: road, or land. */
export function floorAt(x: number, z: number): number {
  const off = z - roadZ(x);
  return off > -EDGE && off < 6 ? roadLevel(x, off) : cliffLand(x, z);
}
/** Where one stands, for somebody who is about at `y`. */
export function standing(x: number, z: number, y: number): number { const floor = floorAt(x, z); return Math.abs(floor - y) < 3 ? floor : y; }
