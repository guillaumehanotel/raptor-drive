import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import type { P3 } from '../architecture/mesh';
import type { Act } from '../folk/acts';
import type { Thing, Who } from '../folk/species';
import { Ensemble } from '../quarter/ensemble';
import type { Dweller } from '../quarter/house';
import { threads } from '../quarter/threads';
import { SUN } from '../sun';
import { Air } from './air';
import { beside, DRINKERS, RIDERS } from './corniche';
import { DECKERS } from './deck';
import { HANGERS, KEEPERS, ROADMEN } from './east';
import { GROCERS } from './grocer';
import { NEIGHBOURS } from './morning';
import { along, BRIDGE, CAFE, CATWALK, CATWALK_2, CLIMBS, cliffLand, EDGE, GLASS, HANG, LIFT, onBridge, onTerrace, placeOf, PLACES, POST, QUAY, roadLevel, roadZ, SPOUT, WAY, WHEEL } from './plan';
import { FERRY, MENDERS, TICKETS } from './places';
import { PORTERS } from './porch';
import { road } from './road';
import { ROCKS } from './rock';

const ACROSS_GORGE = new Set(['dens-west', 'dens-east', 'gardens', 'heights', 'middle', 'two-doors', 'glasshouse', 'hanging', 'bottom', 'wheelhouse', 'round', 'stairways', 'post', 'wheel', 'deck-south', 'deck-north', 'tavern', 'laundry']);
const ZERO = new THREE.Vector3(), TINT = new THREE.Color();
/**
 * Light that goes from one wall of the gorge to the other: the red rock in the sun lights the shade across. Two uniforms
 * for the whole town, no light of the scene.
 */
class Echo {
  readonly uniforms = { uEcho: { value: new THREE.Color(0) }, uEchoWay: { value: new THREE.Vector3(1, 0, 0) }, uAir: { value: new THREE.Color() }, uAirHigh: { value: new THREE.Color() }, uAirSun: { value: new THREE.Color() }, uSunWay: { value: new THREE.Vector3(0, 1, 0) }, /** y of the corniche. */ uAirBase: { value: 0 } };
  private hour = -9;
  wear(material: THREE.Material): void {
    const before = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      Object.assign(shader.uniforms, this.uniforms);
      // The rock of the gorge is drawn larger than that of the hills: its beds are seen from across.
      shader.fragmentShader = `uniform float uAirBase;\nuniform vec3 uEcho, uEchoWay, uAir, uAirHigh, uAirSun, uSunWay;\n${shader.fragmentShader}`.replace('vec4(ROCK, 5.0, 5.0, 1.15)', 'vec4(ROCK, 9.5, 7.0, 0.7)').replace('paint *= mix(1.0, value, 1.05) *', 'paint *= mix(1.0, value, 0.5) *')
        // The light under the roofs is worked out up to a height: above it the sky comes back slowly, not at a line.
        .replace('* step(0.0, rim.y);', '* step(0.0, p.y) * smoothstep(0.0, 9.0, (1.0 - p.y) * uBoxSize.y);').replace('#include <opaque_fragment>', `
        // The air of the gorge: violet at the bottom, rose above, gold toward the sun. It thickens with the distance and the depth.
        vec3 airWay = (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
        float airFar = length(airWay), airDepth = clamp(-(cameraPosition.y - uAirBase + 0.5 * airWay.y) / 60.0, -0.8, 1.0);
        float air = 1.0 - exp(-max(0.0, airFar - 34.0) * (0.0031 + 0.0024 * airDepth));
        float airSun = pow(max(0.0, dot(airWay / airFar, uSunWay)), 9.0);
        vec3 airTone = mix(mix(uAirHigh, uAir, clamp(0.5 + 0.8 * airDepth, 0.0, 1.0)), uAirSun, airSun * 0.6);
        outgoingLight = mix(outgoingLight, airTone, min(0.9, air * (1.0 + 0.25 * airSun)));
        #include <opaque_fragment>`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 echoSide = inverseTransformDirection(normal, viewMatrix);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uEcho * (0.45 + 0.55 * clamp(0.5 + 0.5 * dot(echoSide, uEchoWay), 0.0, 1.0)) * (1.0 - 0.35 * max(0.0, echoSide.y));`);
    };
    material.customProgramCacheKey = () => `${key}-echo`;
  }
  /** Once per image, no more than a comparison when nothing has moved. */
  turn(): boolean {
    if (Math.abs(SUN.y - this.hour) < 0.002) return false;
    this.hour = SUN.y;
    const day = THREE.MathUtils.smoothstep(SUN.y, -0.02, 0.16), low = 1 - THREE.MathUtils.smoothstep(SUN.y, 0.25, 0.8), { uEcho, uEchoWay, uAir, uAirHigh, uAirSun, uSunWay } = this.uniforms;
    uEcho.value.setRGB(0.92, 0.72, 0.66).multiplyScalar(day * (0.32 + 0.7 * low));
    const lit = day, dark = 1 - day;
    uAir.value.setHex(0x3f3072).lerp(TINT.setHex(0xa98a9c), 1 - low).multiplyScalar(lit).add(TINT.setHex(0x1a2250).multiplyScalar(dark * 0.6));
    uAirHigh.value.setHex(0x70518e).lerp(TINT.setHex(0xd8c6c4), 1 - low).multiplyScalar(lit).add(TINT.setHex(0x2a2f68).multiplyScalar(dark * 0.6));
    uAirSun.value.setHex(0xe89f68).multiplyScalar(lit * (0.45 + 0.4 * low));
    uSunWay.value.set(SUN.x, SUN.y, SUN.z);
    // It comes from the side away from the sun, where the lit wall is.
    uEchoWay.value.set(-SUN.x, -0.25, -SUN.z).normalize();
    return true;
  }
}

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
  static async open(mood: Mood, world: RAPIER.World): Promise<Balconies> {
    const self = new Balconies(mood, world, standing);
    for (const material of [self.materials.wall, self.materials.plant]) self.echo.wear(material);
    const way = road(mood, world);
    self.echo.wear(way.material as THREE.Material);
    self.air = new Air(mood, CHIMNEYS, FLOCKS);
    self.group.add(way, threads(mood, FALLS), self.glow, self.air.group);
    await Promise.all([
      ...Object.entries(ROCKS).map(([name, { sharp }]) => self.whole(`cliff.rock-${name}`, ZERO, 0, { sharp, lit: sharp })),
      self.whole('cliff.floor', ZERO, 0, { sharp: false, lit: false, solid: false }), self.whole('cliff.horizon', ZERO, 0, { sharp: false, lit: false, solid: false }),
      self.whole('cliff.bridge', new THREE.Vector3(BRIDGE.x, BRIDGE.y, BRIDGE.z), BRIDGE.yaw, { lit: false, sharp: false }),
      ...['deck-south', 'deck-north', 'laundry'].map((name) => self.whole(`cliff.${name}`, new THREE.Vector3(...onBridge(0, 0, 0)), BRIDGE.yaw)), self.whole('cliff.tavern', new THREE.Vector3(...onBridge(52.9, 0, 0)), BRIDGE.yaw),
      ...['rim-0', 'rim-1', 'rim-2', 'rim-3', 'rim-4', 'rim-5', 'rim-6', 'lift', 'heights', 'middle', 'two-doors', 'wheelhouse', 'round', 'stairways', 'bottom', 'dens-west', 'dens-east', 'gardens'].map((name) => self.whole(`cliff.${name}`, ZERO, 0)),
      self.seat('landing', placeOf(PLACES.landing), MENDERS), self.seat('hanging', HANG, HANGERS), self.seat('mender', placeOf(PLACES.mender), ROADMEN), self.seat('keeper', placeOf(PLACES.keeper), KEEPERS), self.seat('glasshouse', GLASS, TICKETS), self.seat('wheel', WHEEL), self.seat('post', POST),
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
    this.settle(FERRY, { x: QUAY[0], y: QUAY[1], z: QUAY[2] }, 0.1);
    this.settle(DECKERS, { x: BRIDGE.x, y: BRIDGE.y, z: BRIDGE.z }, BRIDGE.yaw);
    this.settle(RIDERS, LIFT, yaw + Math.PI);
  }
  override watch(camera: THREE.Camera): void {
    if (this.echo.turn()) this.air.shine(THREE.MathUtils.smoothstep(SUN.y, -0.05, 0.12), 1 - THREE.MathUtils.smoothstep(SUN.y, 0.25, 0.8));
    // Farther than all that is built, nearer than the end of the sight.
    const { glow } = this, low = SUN.y > -0.02 && SUN.y < 0.5;
    glow.visible = low;
    if (low) { glow.position.set(SUN.x, SUN.y, SUN.z).multiplyScalar(1500).add(camera.position); glow.scale.setScalar(420); glow.quaternion.copy(camera.quaternion); (glow.material as THREE.ShaderMaterial).uniforms.uTone.value.setRGB(1, 0.72, 0.42).multiplyScalar(THREE.MathUtils.smoothstep(SUN.y, -0.02, 0.08) * (1 - THREE.MathUtils.smoothstep(SUN.y, 0.3, 0.5))); }
    super.watch(camera);
  }
  /** Before the first image. */
  light(): Promise<void> { return this.bake((x, z) => floorAt(x, z), 0.45); }
}
/** Water that falls: the breach of the bridge, the spout beside the wheel, the pool of the ledge. */
const FALLS = [...[82.9, 83.5, 84.1, 84.7, 85.2].map((x, k) => ({ from: onBridge(x, 0.12, 5.75 + 0.16 * (k % 3)), to: -60.5, wide: 1.7 })), { from: SPOUT, to: -24, wide: 1.5 }, { from: SPOUT, to: -24, wide: 1 }, { from: onTerrace(5, -0.46, 1.03, 0.3), to: -60, wide: 1.3 }];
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
