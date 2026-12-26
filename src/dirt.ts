import * as THREE from 'three';
import { random } from './noise';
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

const STAINS = 8; // the latest impacts, each with its own shape. Older ones only remain in the soak.
/** What a stain is made of, fresh: blood, then the saps of the Chiendent (the Flétri, the Betterave, the Mygale). */
const SAPS = [new THREE.Color(0.14, 0.007, 0.003), new THREE.Color(0.075, 0.105, 0.016), new THREE.Color(0.15, 0.008, 0.055), new THREE.Color(0.13, 0.062, 0.012), new THREE.Color(0.15, 0.115, 0.045)];
const SOAKING = 0.085; // share of the clean surface each impact adds to its side, per meter of stain
const DRYING = 60; // s, for blood to turn brown and dull

const RINSING = 1 / 55; // per second of heavy rain, at rest
const DRAINING = 1 / 45; // per second, for a wet body to dry

const REACH = 4; // m, the truck fits in ± this

/** Random values of the noise, one per cell, repeated: a single look there replaces eight calculations. */
const CELLS = 64;
const grain = new THREE.Data3DTexture(Uint8Array.from({ length: CELLS ** 3 }, (_, i) => random(i, 0, 0) * 256), CELLS, CELLS, CELLS);
Object.assign(grain, { format: THREE.RedFormat, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, needsUpdate: true });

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
  private readonly stains = Array.from({ length: STAINS }, () => new THREE.Vector4(0, 0, 0, 0));
  private readonly dryness = this.stains.map(() => 0); // 0 fresh, 1 dry
  private readonly tones = this.stains.map(() => SAPS[0].clone());
  private readonly soakTone = SAPS[0].clone();
  private readonly count = { value: 0 };
  /** Blood built up over all the impacts, 0..1: front, rear, left, right. */
  private readonly soak = new THREE.Vector4(0, 0, 0, 0);
  private readonly soakDryness = { value: 0 };

  /** `sap`: 0 for blood, else which sap of the Chiendent. */
  splatter(local: THREE.Vector3, radius: number, sap = 0): void {
    const index = this.cursor++ % this.stains.length;
    this.stains[index].set(local.x, local.y, local.z, radius);
    this.dryness[index] = 0;
    this.tones[index].copy(SAPS[sap]);
    // What has built up takes the colour of what keeps coming.
    if (this.cursor === 1) this.soakTone.copy(SAPS[sap]); else this.soakTone.lerp(SAPS[sap], 0.35);
    this.soakDryness.value *= 0.5;
    // A share for each side, by how far out the impact is: a corner gets both.
    const { soak } = this;
    const add = (level: number, out: number) => level + (1 - level) * SOAKING * radius * THREE.MathUtils.clamp(out, 0, 1);
    soak.set(add(soak.x, local.z / 1.6), add(soak.y, -local.z / 1.6), add(soak.z, (local.x - 0.3) / 0.5), add(soak.w, (-local.x - 0.3) / 0.5));
    this.count.value = Math.min(this.cursor, this.stains.length);
  }

  dry(dt: number): void {
    this.soakDryness.value = Math.min(1, this.soakDryness.value + dt / DRYING);
    for (let i = 0; i < this.count.value; i++) this.dryness[i] = Math.min(1, this.dryness[i] + dt / DRYING);
  }

  clearBlood(): void {
    this.cursor = this.count.value = 0;
    this.soak.set(0, 0, 0, 0);
  }

  readonly uniforms = { uDirt: { value: 0 }, uDirtBlur: { value: 0 }, uDirtColor: { value: new THREE.Color(0.6, 0.36, 0.17) }, uWet: { value: 0 }, uDrops: { value: new THREE.Vector3() } }; // drops: how many, s, m they have run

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
    this.uniforms.uDirt.value = this.uniforms.uWet.value = 0;
  }

  /** The rain takes the dust and the blood away little by little, faster with the wind of the road. */
  rain(strength: number, speed: number, dt: number): void {
    const { uDirt, uWet, uDrops } = this.uniforms;
    uWet.value = strength > 0.03 ? Math.min(1, uWet.value + strength * dt * 0.4) : Math.max(0, uWet.value - dt * DRAINING * (1 + Math.abs(speed) / 15));
    uDrops.value.set(uWet.value, (uDrops.value.y + dt) % 1000, (uDrops.value.z + dt * (0.05 - 0.02 * Math.min(Math.abs(speed), 30))) % 50);
    if (strength < 0.03) return;
    const kept = Math.exp(-dt * RINSING * strength * (1 + Math.abs(speed) / 25));
    uDirt.value *= kept;
    this.soak.multiplyScalar(kept);
    for (let i = 0; i < this.count.value; i++) this.stains[i].w = Math.max(0.001, this.stains[i].w * kept ** 0.6);
  }

  /** Adds the dust to a standard or physical material. */
  apply(shader: THREE.WebGLProgramParametersWithUniforms, material: THREE.Material): void {
    const hold = holdOf(material.name);
    if (!hold) return;
    Object.assign(shader.uniforms, this.uniforms, { uGrain: { value: grain }, uDirtHold: { value: hold }, uStains: { value: this.stains }, uStainDryness: { value: this.dryness }, uStainTone: { value: this.tones }, uSoakTone: { value: this.soakTone }, uSoak: { value: this.soak }, uSoakDryness: this.soakDryness, uStainCount: this.count, uGlass: { value: material.name === 'Vitres' ? 1 : 0 } });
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
      .replace('#include <common>', `#include <common>${FUNCTIONS}${material.name === 'Vitres' ? DROPS : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool onWheel = abs(vTruckPlace.w) > 0.05;
        float dirt = uDirtHold;
        if (onWheel) dirt *= dirtOnWheel(vTruckPlace.xyz); // never "?:" before a costly call: Direct3D computes both sides
        else dirt *= dirtAmount(vTruckPlace.xyz, normalize(vTruckFacing));
        float dirtGrain = mix(dirtNoise(vTruckPlace.xyz * 38.0), 0.5, onWheel ? uDirtBlur : 0.0);
        vec3 dirtTone = uDirtColor * (0.78 + 0.3 * dirtGrain);
        diffuseColor.rgb = mix(diffuseColor.rgb, dirtTone, dirt);
        diffuseColor.a = mix(diffuseColor.a, 1.0, dirt * 0.8);
        float blood = 0.0, bloodDry = 0.0;
        vec3 bloodHue = vec3(0.0);
        float bloodPixel = length(fwidth(vTruckPlace.xyz)); // derivatives are undefined inside the loop
        for (int i = 0; i < ${STAINS}; i++) {
          if (i >= uStainCount) break;
          vec3 impact = uStains[i].xyz;
          if (onWheel) impact -= vec3(0.0, 0.33, vTruckPlace.w);
          float amount = bloodFrom(vTruckPlace.xyz, impact, uStains[i].w, bloodPixel, onWheel);
          if (amount > 0.0) {
            float share = amount / (amount + blood); // the thicker layer shows
            bloodDry = mix(bloodDry, uStainDryness[i], share);
            bloodHue = mix(bloodHue, uStainTone[i], share);
            blood += amount * (1.0 - blood);
          }
        }
        if (uStainCount > 0) {
          float amount = bloodSoak(vTruckPlace.xyz, bloodPixel, onWheel);
          if (amount > 0.0) {
            float share = amount / (amount + blood);
            bloodDry = mix(bloodDry, uSoakDryness, share);
            bloodHue = mix(bloodHue, uSoakTone, share);
            blood += amount * (1.0 - blood);
          }
        }
        float bloodCover = smoothstep(0.0, 0.4, blood) * mix(0.96, 0.6, uGlass);
        // Thick, it darkens; dry, it turns brown and dull.
        vec3 bloodTone = bloodHue * mix(1.0, 0.43, smoothstep(0.2, 0.9, blood));
        bloodTone = mix(bloodTone, mix(bloodHue * 0.36, vec3(0.05, 0.035, 0.012), 0.3), bloodDry);
        diffuseColor.rgb = mix(diffuseColor.rgb, bloodTone, bloodCover);
        diffuseColor.a = mix(diffuseColor.a, 1.0, bloodCover * mix(1.0, 0.7, uGlass));
        ${material.name === 'Vitres' ? `if (uDrops.x > 0.01) {
          vec2 bead = rainOnGlass(vTruckPlace.xyz, normalize(vTruckFacing));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(bead.y), bead.x);
          diffuseColor.a = mix(diffuseColor.a, 0.62, bead.x);
        }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 1.0, min(1.0, dirt * 1.5) * (1.0 - 0.6 * uWet));
        roughnessFactor = mix(roughnessFactor, 0.18, uWet * 0.55 * step(0.2, vTruckFacing.y + 0.6)); // a film of water over everything that sees the sky
        roughnessFactor = mix(roughnessFactor, mix(mix(0.42, 0.32, blood), 0.8, bloodDry), bloodCover);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= (1.0 - dirt) * (1.0 - bloodCover);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat *= 1.0 - min(1.0, dirt * 1.5); // dust is what kills the shine first
          material.clearcoat *= 1.0 - bloodCover; // blood lies over the varnish
        #endif`);
  }

  static takes(material: THREE.Material): boolean {
    return holdOf(material.name) > 0;
  }
}

// Beads that sit, and others that run: down at rest, up with the wind of the road. Gives how much there is, and how bright.
const DROPS = `
  uniform vec3 uDrops;
  vec2 rainOnGlass(vec3 p, vec3 n) {
    vec2 up = normalize(vec2(abs(n.z), -n.y * sign(n.z)) + vec2(1e-4, 0.0)); // along the slope of the glass, in (y, z)
    vec2 at = vec2(p.x, dot(p.yz, up));
    if (abs(n.x) > 0.6) at = vec2(p.z, p.y);
    vec2 bead = vec2(0.0);
    vec2 q = at / 0.021, cell = floor(q);
    float chance = dirtHash(vec3(cell, 3.0)), lap = uDrops.y * (0.12 + 0.2 * chance) + chance * 7.0;
    vec3 seat = vec3(cell, floor(lap));
    if (dirtHash(seat + 5.0) < 0.62 * uDrops.x) {
      vec2 off = fract(q) - 0.3 - 0.4 * vec2(dirtHash(seat + 11.0), dirtHash(seat + 17.0));
      float radius = (0.1 + 0.17 * dirtHash(seat + 23.0)) * smoothstep(1.0, 0.7, fract(lap)), d = length(off) / radius;
      bead = vec2(smoothstep(1.0, 0.7, d) * (0.55 + 0.45 * d), 0.25 + 0.75 * smoothstep(0.5, -0.7, off.y / radius));
    }
    q = vec2(at.x / 0.047, (at.y + uDrops.z * 1.6) / 0.3);
    float column = floor(q.x);
    q.y += dirtHash(vec3(column, 7.0, 1.0)) * 9.0;
    seat = vec3(column, floor(q.y), 29.0);
    if (dirtHash(seat) < 0.4 * uDrops.x) {
      float along = fract(q.y), wander = 0.5 + 0.22 * sin(along * 9.0 + 6.0 * dirtHash(seat + 3.0)), across = abs(fract(q.x) - wander) / 0.09;
      float trail = smoothstep(1.0, 0.3, across) * smoothstep(0.12, 0.2, along) * smoothstep(0.95, 0.25, along), head = smoothstep(1.0, 0.7, length(vec2(across, (along - 0.13) / 0.045)));
      bead = max(bead, vec2(max(0.34 * trail, head), 0.75));
    }
    return bead;
  }`;

// Truck space: x to the left, y up from the ground, z to the front, in meters.
const FUNCTIONS = `
  uniform highp sampler3D uGrain;
  uniform vec4 uStains[${STAINS}];
  uniform vec4 uSoak;
  uniform float uSoakDryness;
  uniform float uStainDryness[${STAINS}];
  uniform vec3 uStainTone[${STAINS}];
  uniform vec3 uSoakTone;
  uniform int uStainCount;
  uniform float uGlass;
  uniform float uDirt;
  uniform float uDirtHold;
  uniform float uDirtBlur;
  uniform vec3 uDirtColor;
  uniform float uWet;
  varying vec4 vTruckPlace;
  varying vec3 vTruckFacing;
  float dirtHash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float dirtNoise(vec3 p) {
    vec3 i = floor(p), f = p - i;
    return textureLod(uGrain, (i + f * f * (3.0 - 2.0 * f) + 0.5) / ${CELLS.toFixed(1)}, 0.0).r;
  }
  // Two fine layers turned away from the axes: a single one shows its square cells.
  float dirtSpeckle(vec3 p) {
    vec3 q = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * p;
    return 0.55 * dirtNoise(q * 110.0) + 0.45 * dirtNoise(q.yzx * 230.0 + p * 40.0);
  }
  const mat3 BLOOD_TURN = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6); // flat panels would show rows of cells
  // At most one drop per cell, stretched away from the impact. Gives its thickness.
  float bloodDrops(vec3 p, vec3 impact, float size, float density, float pixel) {
    vec3 q = BLOOD_TURN * p / size;
    vec3 cell = floor(q);
    float chance = dirtHash(cell + 11.0);
    if (chance > density) return 0.0;
    vec3 center = 0.32 + 0.36 * vec3(dirtHash(cell + 23.0), dirtHash(cell + 37.0), dirtHash(cell + 53.0));
    float radius = mix(0.13, 0.32, pow(dirtHash(cell + 71.0), 2.0));
    vec3 away = normalize(cell + center - BLOOD_TURN * impact / size);
    vec3 offset = q - cell - center;
    float along = dot(offset, away);
    float across = length(offset - along * away);
    float width = radius * mix(0.35, 0.95, dirtHash(cell + 89.0)) * (1.0 - 0.45 * along / radius); // a tear, thin end outward
    float edge = length(vec2(along / radius, across / max(width, 0.01)));
    float soft = clamp(pixel / (size * radius), 0.12, 1.0);
    return (1.0 - smoothstep(1.0 - soft, 1.0 + soft * 0.5, edge)) * (0.45 + 0.4 * dirtHash(cell + 97.0));
  }
  // Thickness left by one impact: a pool with fingers, then drops, rarer and rarer outward.
  float bloodFrom(vec3 p, vec3 impact, float reach, float pixel, bool wheel) {
    vec3 delta = p - impact;
    float far = length(delta) / reach;
    if (far >= 1.0) return 0.0;
    float left = min(1.0, 1.5 * pow(1.0 - far, 1.6));
    float patches = smoothstep(0.2, 0.75, dirtNoise(p * 7.0 + reach * 57.0));
    float density = left * mix(0.35, 1.0, patches) * (wheel ? 0.4 : 1.0);
    float drops = bloodDrops(p, impact, 0.058, density, pixel);
    // Below a pixel, the finest drops give way to their average instead of flickering.
    float fine = smoothstep(0.012, 0.003, pixel);
    if (fine > 0.0) drops = max(drops, bloodDrops(p + reach, impact + reach, 0.02, density, pixel) * fine);
    drops = max(drops, 0.05 * density * (1.0 - fine));
    if (wheel) return mix(drops, 0.12 * density, uDirtBlur);
    // Heavy drops run into each other near the pool.
    if (far < 0.6) drops = max(drops, bloodDrops(p - reach, impact - reach, 0.12, 1.5 * (0.6 - far), pixel));
    // Two layers turned away from each other: a single one shows its square cells.
    vec3 q = BLOOD_TURN * p + reach * 13.0;
    float ragged = 0.5 * dirtNoise(q * 13.0) + 0.5 * dirtNoise(BLOOD_TURN * q * 21.0);
    float fingers = dirtNoise(BLOOD_TURN * delta / max(length(delta), 0.001) * 9.0 + reach * 31.0);
    float rim = 0.16 + 0.05 * (fingers - 0.5) + 0.26 * (ragged - 0.5);
    float pool = smoothstep(rim + 0.012, rim - 0.1, far) * (0.75 + 0.25 * ragged);
    return max(drops, pool);
  }
  // What all the impacts have left on each side: more and more drops, then stains that join up.
  float bloodSoak(vec3 p, float pixel, bool wheel) {
    vec3 at = wheel ? vec3(p.x, p.y, p.z + vTruckPlace.w) : p;
    vec4 near = smoothstep(vec4(0.2, 0.2, 0.45, 0.45), vec4(2.0, 2.0, 0.85, 0.85), vec4(at.z, -at.z, at.x, -at.x));
    vec4 sides = near * uSoak;
    float level = max(max(sides.x, sides.y), max(sides.z, sides.w)) * (wheel ? 1.0 : smoothstep(2.1, 0.9, p.y));
    if (level < 0.01) return 0.0;
    float drops = bloodDrops(p, vec3(0.0, 0.5, 0.0), 0.085, level, pixel);
    if (wheel) return mix(drops, 0.3 * level, uDirtBlur);
    vec3 q = BLOOD_TURN * p;
    float cloth = 0.4 * dirtNoise(q * 6.0) + 0.34 * dirtNoise(BLOOD_TURN * q * 17.0) + 0.26 * dirtNoise(q.yzx * 44.0);
    float edge = 0.86 - 0.42 * level;
    drops = max(drops, bloodDrops(p + 5.0, vec3(5.0, 5.5, 5.0), 0.034, level, pixel));
    return max(drops, smoothstep(edge, edge + 0.2, cloth));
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
