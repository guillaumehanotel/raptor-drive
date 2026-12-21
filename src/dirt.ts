import * as THREE from 'three';
import { WHEEL_NAMES } from './vehicle';

// Per second. Rolling on loose ground covers the truck in a few minutes, sliding in about one.
const ROLLING = 0.006; // at 30 m/s
const SLIDING = 0.013; // per unit of thrown sand
const TINT = 0.08; // how fast a new ground takes over the color, against the amount it adds

/** How much of the dust a material holds, by the start of its name. Unlisted ones take all of it. */
const HOLD: [string, number][] = [
  ['Interieur', 0], ['Miroir', 0], ['Phare', 0.45], ['Feux', 0.45], ['Vitre', 0.5], ['Logo', 0.7], ['Pneus', 0.85],
];
const holdOf = (name: string): number => HOLD.find(([start]) => name.startsWith(start))?.[1] ?? 1;

const REACH = 4; // m, the truck fits in ± this

/**
 * Stores on each vertex its place and direction on the truck at rest, before the model is taken apart:
 * the dust then turns with the wheels and does not swim over the body. Parts that spin are measured from
 * their hub and flagged, as their dust has to look the same all around.
 */
export async function bakeDirtMap(model: THREE.Object3D, pause?: () => Promise<void> | undefined) {
  model.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const wheels = WHEEL_NAMES.map((name) => model.getObjectByName(name)).filter((w): w is THREE.Object3D => !!w);
  const hubs = wheels.map((wheel) => new THREE.Vector3().setFromMatrixPosition(wheel.matrixWorld));
  const toNormal = new THREE.Matrix3();
  const done = new Set<THREE.BufferGeometry>();
  const meshes: THREE.Mesh[] = [];
  model.traverse(o => { if (o instanceof THREE.Mesh) meshes.push(o); });
  let remaining = 24000;
  for (const o of meshes) {
    if (done.has(o.geometry)) o.geometry = o.geometry.clone(); // left and right share some parts
    done.add(o.geometry);
    const { position, normal } = o.geometry.attributes;
    const place = new Int16Array(position.count * 4); // 4 × 2 bytes: kept aligned for the GPU
    const facing = new Int8Array(position.count * 4);
    toNormal.getNormalMatrix(o.matrixWorld);
    const wheel = wheels.findIndex((w) => w === o || w.getObjectById(o.id));
    const hub = hubs[wheel];
    const axle = hub ? Math.round(hub.z / REACH * 32767) : 0;
    for (let i = 0; i < position.count; i++) {
      if (pause && --remaining === 0) {
        await pause();
        remaining = 24000;
      }
      v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      if (hub) v.set(v.x, v.y - hub.y, v.z - hub.z);
      v.divideScalar(REACH).clampScalar(-1, 1).multiplyScalar(32767);
      place[i * 4] = v.x;
      place[i * 4 + 1] = v.y;
      place[i * 4 + 2] = v.z;
      place[i * 4 + 3] = axle;
      v.fromBufferAttribute(normal, i).applyMatrix3(toNormal).normalize().multiplyScalar(127);
      facing[i * 4] = v.x;
      facing[i * 4 + 1] = v.y;
      facing[i * 4 + 2] = v.z;
    }
    o.geometry.setAttribute('truckPlace', new THREE.BufferAttribute(place, 4, true));
    o.geometry.setAttribute('truckFacing', new THREE.BufferAttribute(facing, 4, true));
  }
}

/** Dust settling on the truck, in the color of the grounds it went through. */
export class Dirt {
  private cursor = 0;
  private readonly stains = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0));
  private readonly count = { value: 0 };

  splatter(local: THREE.Vector3, radius: number): void {
    this.stains[this.cursor++ % this.stains.length].set(local.x, local.y, local.z, radius);
    this.count.value = Math.min(this.cursor, this.stains.length);
  }

  clearBlood(): void {
    this.cursor = this.count.value = 0;
  }

  readonly uniforms = { uDirt: { value: 0 }, uDirtBlur: { value: 0 }, uDirtColor: { value: new THREE.Color(0.6, 0.36, 0.17) } };

  get level(): number {
    return this.uniforms.uDirt.value;
  }

  /** `thrown` is what the tires throw, `loose` the share of loose ground under them. */
  gather(thrown: number, speed: number, loose: number, color: THREE.Color, dt: number): void {
    const { uDirt, uDirtColor } = this.uniforms;
    const added = (ROLLING * Math.min(Math.abs(speed) / 30, 1.5) * loose + SLIDING * thrown) * dt;
    uDirtColor.value.lerp(color, Math.min(1, added / (uDirt.value * 0.6 + TINT)));
    uDirt.value += added * (1 - uDirt.value);
  }

  /** The grain on a wheel melts as it spins, instead of flickering from one image to the next. */
  spin(speed: number): void {
    this.uniforms.uDirtBlur.value = THREE.MathUtils.smoothstep(Math.abs(speed), 0.5, 5);
  }

  wash(): void {
    this.clearBlood();
    this.uniforms.uDirt.value = 0;
  }

  /** Adds the dust to a standard or physical material. */
  apply(shader: THREE.WebGLProgramParametersWithUniforms, material: THREE.Material): void {
    const hold = holdOf(material.name);
    if (!hold) return;
    Object.assign(shader.uniforms, this.uniforms, { uDirtHold: { value: hold }, uStains: { value: this.stains }, uStainCount: this.count, uGlass: { value: material.name === 'Vitres' ? 1 : 0 } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 truckPlace;
        attribute vec4 truckFacing;
        varying vec4 vTruckPlace;
        varying vec3 vTruckFacing;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTruckPlace = vec4(truckPlace.xyz * ${REACH.toFixed(1)}, truckPlace.w * ${REACH.toFixed(1)});
        vTruckFacing = truckFacing.xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${FUNCTIONS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool onWheel = abs(vTruckPlace.w) > 0.05;
        float dirt = uDirtHold * (onWheel ? dirtOnWheel(vTruckPlace.xyz) : dirtAmount(vTruckPlace.xyz, normalize(vTruckFacing)));
        float dirtGrain = mix(dirtNoise(vTruckPlace.xyz * 38.0), 0.5, onWheel ? uDirtBlur : 0.0);
        vec3 dirtTone = uDirtColor * (0.78 + 0.3 * dirtGrain);
        diffuseColor.rgb = mix(diffuseColor.rgb, dirtTone, dirt);
        diffuseColor.a = mix(diffuseColor.a, 1.0, dirt * 0.8);
        if (uStainCount > 0) {
          float coverage = 0.0, seed = 0.0;
          for (int i = 0; i < 6; i++) {
            if (i >= uStainCount) break;
            vec3 delta = vTruckPlace.xyz - uStains[i].xyz;
            if (onWheel) { delta.z += vTruckPlace.w; delta.y += 0.33; }
            float amount = 1.0 - length(delta) / uStains[i].w;
            if (amount > coverage) { coverage = amount; seed = uStains[i].w * 57.0; }
          }
          if (coverage > 0.0) {
            vec3 cell = seed + vTruckPlace.xyz * vec3(26.0, 13.0, 25.0);
            float flecks = dirtNoise(cell) * 0.65 + dirtNoise(cell * 2.9) * 0.35;
            float stain = smoothstep(0.73, 0.79, flecks + coverage * 0.65);
            stain *= smoothstep(0.0, 0.18, coverage) * mix(0.94, 0.48, uGlass);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.002, 0.006) * (0.6 + flecks), stain);
            diffuseColor.a = min(mix(1.0, 0.50, uGlass), diffuseColor.a + 0.25 * stain);
          }
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 1.0, min(1.0, dirt * 1.5));`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - dirt;`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat *= 1.0 - min(1.0, dirt * 1.5); // dust is what kills the shine first
        #endif`);
  }

  static takes(material: THREE.Material): boolean {
    return holdOf(material.name) > 0;
  }
}

// Truck space: x to the left, y up from the ground, z to the front, in meters.
const FUNCTIONS = `
  uniform vec4 uStains[6];
  uniform int uStainCount;
  uniform float uGlass;
  uniform float uDirt;
  uniform float uDirtHold;
  uniform float uDirtBlur;
  uniform vec3 uDirtColor;
  varying vec4 vTruckPlace;
  varying vec3 vTruckFacing;
  float dirtHash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float dirtNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(dirtHash(i), dirtHash(i + vec3(1, 0, 0)), f.x), mix(dirtHash(i + vec3(0, 1, 0)), dirtHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(dirtHash(i + vec3(0, 0, 1)), dirtHash(i + vec3(1, 0, 1)), f.x), mix(dirtHash(i + vec3(0, 1, 1)), dirtHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  // Two fine layers turned away from the axes: a single one shows its square cells.
  float dirtSpeckle(vec3 p) {
    vec3 q = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * p;
    return 0.55 * dirtNoise(q * 110.0) + 0.45 * dirtNoise(q.yzx * 230.0 + p * 40.0);
  }
  // Rings around the hub, the same at every angle, with a light grain that only shows at rest.
  float dirtOnWheel(vec3 p) {
    float rings = dirtNoise(vec3(length(p.yz) * 26.0, p.x * 9.0, 3.0));
    float grain = mix(0.6 * dirtNoise(p * 22.0) + 0.4 * dirtSpeckle(p), 0.5, uDirtBlur);
    float pattern = 0.4 * rings + 0.6 * grain;
    return 0.88 * smoothstep(0.0, 0.9, uDirt + (pattern - 0.5) * 0.5 * smoothstep(0.0, 0.3, uDirt));
  }
  // Behind a wheel: what it throws goes back and up.
  float dirtSpray(vec3 p, float axle) {
    float back = axle - p.z;
    return smoothstep(-0.35, 0.35, back) * smoothstep(1.9, 0.5, back) * smoothstep(1.25, 0.5, p.y - back * 0.12);
  }
  float dirtAmount(vec3 p, vec3 n) {
    float low = smoothstep(1.25, 0.2, p.y);
    float spray = max(dirtSpray(p, 1.8), dirtSpray(p, -1.45));
    float tail = smoothstep(-0.3, -0.9, n.z) * smoothstep(-1.0, -2.6, p.z); // the truck drags its own cloud
    float settled = smoothstep(0.35, 1.0, n.y);
    float exposed = 0.22 + 0.75 * low + 0.55 * spray + 0.6 * tail + 0.3 * settled;
    // Large patches, streaks along the air flow, then grain.
    float pattern = 0.45 * dirtNoise(p * vec3(2.6, 3.2, 2.0)) + 0.33 * dirtNoise(p * vec3(11.0, 17.0, 4.5) + 7.0) + 0.22 * dirtSpeckle(p);
    float amount = uDirt * exposed;
    float crust = smoothstep(0.3, 0.95, amount + (pattern - 0.5) * 0.9);
    float film = 0.45 * min(1.0, amount);
    return min(0.93, max(crust, film) * smoothstep(0.0, 0.2, uDirt));
  }
`;
