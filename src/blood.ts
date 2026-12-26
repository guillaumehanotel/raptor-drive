import * as THREE from 'three';
import type { Terrain } from './terrain';
import { GRAVITY, type Vehicle } from './vehicle';

const V = THREE.Vector3;
const up = new V(0, 1, 0);
const random = (n: number) => (Math.random() * 2 - 1) * n;

/** The deck and the ground under it must not share decals. */
export function floorAt(terrain: Terrain, x: number, z: number, y: number): number {
  const ground = terrain.height(x, z);
  const deck = terrain.deck(x, z, y);
  return deck !== undefined && deck <= y + 0.55 ? Math.max(ground, deck) : ground;
}

function stainMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'white';
  // A soft rim around every drop: the cut of the stain then runs between texels as a curve, not along them as stairs.
  ctx.shadowColor = 'white';
  ctx.shadowBlur = 5;
  for (let i = 0; i < 250; i++) {
    const a = random(Math.PI);
    const d = Math.random() ** 1.7 * 228;
    const r = (1 - d / 240) ** 3 * 88 + 2 + Math.random() * 6;
    ctx.beginPath();
    ctx.ellipse(256 + d * Math.cos(a), 256 + d * Math.sin(a), r * 1.4, r, a, 0, 7);
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

type Tone = readonly [number, number, number];
/** Half the width and half the length of a bit, in times its size. */
type Cut = readonly [number, number];
/**
 * What a body leaves: blood first, then the saps of the Chiendent (the Flétri, the Betterave, the Mygale). Shares of red,
 * green and blue of its stains, of its dust, and of the two kinds of bits it throws, with their cut: dry leaves and green
 * scraps, chunks of flesh and torn leaves, chips of bark and wisps of straw.
 */
const TONES: { stain: Tone; mist: Tone; bits: [Tone, Tone]; cuts: [Cut, Cut] }[] = [
  { stain: [1, 0.05, 0.035], mist: [1, 0.05, 0.035], bits: [[1, 0.05, 0.035], [1, 0.05, 0.035]], cuts: [[1, 1], [1, 1]] },
  { stain: [0.52, 0.66, 0.12], mist: [2.1, 2.0, 1.25], bits: [[1.05, 0.72, 0.34], [0.5, 0.72, 0.24]], cuts: [[0.75, 2.1], [0.7, 1.35]] },
  { stain: [0.86, 0.045, 0.27], mist: [2.1, 1.25, 1.5], bits: [[0.95, 0.1, 0.3], [0.36, 0.7, 0.22]], cuts: [[0.8, 1.05], [0.7, 2.3]] },
  { stain: [0.92, 0.44, 0.085], mist: [2.1, 1.75, 1.2], bits: [[0.6, 0.36, 0.2], [1.5, 1.2, 0.72]], cuts: [[0.72, 1.3], [0.13, 3.4]] },
  // What is dry has no sap: it leaves chaff, bits of straw and a few petals.
  { stain: [0.8, 0.6, 0.26], mist: [2.1, 1.85, 1.3], bits: [[1.5, 1.15, 0.6], [1.1, 0.24, 0.95]], cuts: [[0.12, 3.6], [0.55, 1.2]] },
];

/** A leaf, a strip of peel, a chip of bark: two faces folded along a rib, that catch the light in turn as it tumbles. */
function flake(): THREE.BufferGeometry {
  const tip = [0, 1, 0], tail = [0, -1, 0], left = [-1, 0.14, 0.42], right = [1, 0.14, 0.42];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([...tip, ...left, ...tail, ...tip, ...tail, ...right], 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Fixed-size batches. One draw each for drops, mist, pools and tyre prints.
class Batch {
  readonly mesh: THREE.InstancedMesh;
  private pose = new THREE.Object3D();
  private tint = new THREE.Color();
  constructor(scene: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, size: number) {
    this.mesh = new THREE.InstancedMesh(geometry, material, size);
    this.color(0, 0); // colours change the shader: have them before it is prepared (warmup.ts), not at the first hit
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
  }
  add(at: THREE.Vector3, axis: THREE.Vector3, spin: number, x: number, y: number, z: number, intensity: number, index = this.mesh.count++, tone: Tone = TONES[0].stain) {
    const o = this.pose;
    o.position.copy(at);
    o.quaternion.setFromUnitVectors(up, axis);
    if (spin) o.rotateY(spin);
    o.scale.set(x, y, z);
    o.updateMatrix();
    this.mesh.setMatrixAt(index, o.matrix);
    this.color(index, intensity, tone);
  }
  color(index: number, intensity: number, tone: Tone = TONES[0].stain) {
    this.mesh.setColorAt(index, this.tint.setRGB(intensity * tone[0], intensity * tone[1], intensity * tone[2]));
  }
  flush(matrix = true, color = true) {
    this.mesh.visible = this.mesh.count > 0;
    if (this.mesh.visible) {
      if (matrix) this.mesh.instanceMatrix.needsUpdate = true;
      if (color) this.mesh.instanceColor!.needsUpdate = true;
    }
  }
}

class Marks {
  private cursor = 0;
  private dirty = false;
  private tintIn = 0;
  readonly marks;
  constructor(readonly batch: Batch, size: number) {
    this.marks = Array.from({ length: size }, () => ({
      at: new V(), normal: new V(), age: 100, angle: 0, width: 0, length: 0, sap: 0,
    }));
  }
  put(terrain: Terrain, at: THREE.Vector3, width: number, length: number, angle: number, sap = 0) {
    const index = this.cursor++ % this.marks.length;
    const m = this.marks[index];
    this.batch.mesh.count = Math.max(this.batch.mesh.count,index+1);
    this.dirty = true;
    m.at.copy(at);
    const { x, y, z } = at;
    const h = (dx: number, dz: number) => floorAt(terrain, x + dx, z + dz, y);
    m.at.y = h(0, 0) + 0.019;
    m.normal.set(h(-0.2, 0) - h(0.2, 0), 0.4, h(0, -0.2) - h(0, 0.2)).normalize();
    this.batch.add(m.at, m.normal, angle, width, 1, length, 0.13, index, TONES[sap].stain);
    m.width = width; m.length = length; m.angle = angle; m.age = 0; m.sap = sap;
  }
  draw(dt: number) {
    // Static decals keep their GPU slots. Only fading decals change transforms.
    const tint = (this.tintIn -= dt) <= 0;
    if (tint) this.tintIn = 0.25;
    let live = false;
    for (let i=0; i<this.batch.mesh.count; i++) {
      const m = this.marks[i];
      if (m.age >= 90) continue;
      m.age += dt;
      live ||= m.age < 90;
      if (!tint && m.age <= 82) continue;
      const intensity = 0.035 + 0.095 * Math.exp(-m.age / 25);
      if (m.age > 82) {
        const fade = Math.max(0,(90-m.age)/8);
        this.batch.add(m.at, m.normal, m.angle, m.width * fade, 1, m.length * fade, intensity, i, TONES[m.sap].stain);
        this.dirty = true;
      } else if (tint) this.batch.color(i, intensity, TONES[m.sap].stain);
    }
    if (!live) this.cursor = this.batch.mesh.count = 0;
    this.batch.flush(this.dirty,this.dirty || tint);
    this.dirty = false;
  }
  clear() {
    this.cursor = this.batch.mesh.count = 0;
    for (const m of this.marks) m.age = 100;
    this.draw(0);
  }
}

export class Blood {
  private readonly drops = Array.from({ length: 1200 }, () => ({
    at: new V(), velocity: new V(), life: 0, size: 0, splat: false, mist: false, sap: 0, bit: 0, spin: 0,
  }));
  private next = 0;
  private live = 0;
  private active = 0;
  private readonly spray: Batch;
  private readonly flakes: Batch;
  private readonly cloud: Batch;
  private readonly pools: Marks;
  private readonly prints: Marks;
  private readonly tires = Array.from({ length: 4 }, () => ({ left: 0, last: new V(), sap: 0 }));
  private previous?: Vehicle;
  private readonly direction = new V();

  constructor(scene: THREE.Object3D, private terrain: Terrain) {
    const ball = new THREE.IcosahedronGeometry(1, 0);
    this.spray = new Batch(scene, ball, new THREE.MeshLambertMaterial(), this.drops.length);
    this.flakes = new Batch(scene, flake(), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), this.drops.length);
    // A puff of dust has no edge: a round ball that thins out towards its rim.
    const haze = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.2, depthWrite: false });
    haze.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= pow(clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 1.7);\n#include <opaque_fragment>');
    };
    haze.customProgramCacheKey = () => 'haze';
    this.cloud = new Batch(scene, new THREE.SphereGeometry(1, 12, 8), haze, this.drops.length);
    const plane = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
    const paint = new THREE.MeshStandardMaterial({ map: stainMap(), alphaTest: 0.35, roughness: 0.57,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const batch = (n: number) => new Marks(new Batch(scene, plane, paint, n), n);
    this.pools = batch(480);
    this.prints = batch(420);
  }

  /** `sap`: 0 for blood, else which sap of the Chiendent: less of a pool, and leaves, peel and bark that flutter down. */
  burst(at: THREE.Vector3, velocity: THREE.Vector3, strength: number, secondary = false, sap = 0) {
    this.active = 94;
    const heading = Math.atan2(velocity.x,velocity.z) + random(0.45);
    const scale = (0.82 + strength + random(0.24)) * (secondary ? 0.73 : 0.78);
    const jets = Array.from({ length: THREE.MathUtils.randInt(3,8) }, () => {
      const angle = heading + random(2.4);
      const ray = new V(Math.sin(angle),0,Math.cos(angle));
      const center = at.clone().addScaledVector(ray,scale * Math.random() * 0.72);
      this.pools.put(this.terrain, center, scale * (0.2 + Math.random() * 0.42), scale * (0.55 + Math.random()), angle, sap);
      return ray.multiplyScalar(scale*(1+Math.random()*3));
    });
    this.pools.put(this.terrain, at, scale * (sap ? 0.9 : 1.25), scale * (sap ? 1.2 : 1.65), heading, sap);
    const count = Math.floor((55 + strength * 100 + random(18)) * (secondary ? 0.42 : 0.58));
    for (let i = 0; i < count; i++) {
      const d = this.drops[this.live < this.drops.length ? this.live++ : this.next++ % this.drops.length];
      d.at.copy(at);
      d.at.y += secondary ? 0.09 : 0.16 + random(0.21);
      d.mist = i < count * 0.09;
      d.splat = !d.mist && i % 9 === 0;
      // Some of the spray travels with the bonnet. The rest falls behind.
      d.velocity.copy(velocity).clampLength(0, 48).multiplyScalar(i % 3 ? (0.52 + Math.random() * 0.56) : 0.15);
      d.velocity.addScaledVector(jets[i % jets.length],0.5+Math.random());
      d.velocity.x += random(scale);
      d.velocity.y += 1 + Math.random() * (5 + strength * 7);
      d.velocity.z += random(scale);
      if (secondary) d.velocity.multiplyScalar(0.56);
      else {
        d.velocity.x *= 0.8;
        d.velocity.y *= 0.72;
        d.velocity.z *= 0.8;
      }
      d.life = d.mist ? 0.35 : 2;
      d.size = d.mist ? 0.36 : 0.018 + Math.random() * 0.046;
      if (!secondary) d.size *= d.mist ? 0.72 : 0.85;
      d.sap = sap;
      // Of a plant, two thirds of what flies is not a drop.
      d.bit = sap && !d.mist && i % 3 ? 1 + (i & 1) : 0;
      if (d.bit) {
        d.splat = false;
        d.life = 2.6 + Math.random() * 1.6;
        d.size = 0.02 + Math.random() * 0.03;
        d.spin = random(Math.PI);
        d.velocity.y += 1.5 + Math.random() * 2.5;
      } else if (sap && d.mist) { d.life = 0.6; d.size *= 1.25; }
    }
  }

  land(at: THREE.Vector3, velocity = new V(), strength = 0.5, sap = 0) {
    this.burst(at, new V(velocity.x * 0.48, 0, velocity.z * 0.48), strength, true, sap);
  }

  slide(from: THREE.Vector3, to: THREE.Vector3, sap = 0) {
    this.active = 94;
    const d = to.clone().sub(from);
    this.prints.put(this.terrain, from.clone().lerp(to, 0.5), 0.45 + random(0.14), d.length() * 2.6, Math.atan2(d.x, d.z), sap);
  }

  step(dt: number, vehicle: Vehicle) {
    if (this.active <= 0) return;
    if (vehicle !== this.previous) {
      this.previous = vehicle;
      this.wash();
    }
    // The active prefix stays dense. Swap expired drops with the last live one.
    for (let i=this.live-1; i>=0; i--) {
      const d = this.drops[i];
      if ((d.life -= dt) > 0) {
        if (d.bit) {
          // Light and flat: the air holds it back, it comes down turning.
          d.velocity.multiplyScalar(Math.max(0, 1 - 1.7 * dt));
          d.velocity.y -= GRAVITY * 0.42 * dt;
          d.spin += 7 * dt;
        } else d.velocity.y -= GRAVITY * dt;
        d.at.addScaledVector(d.velocity, dt);
        const { x, y, z } = d.at;
        if (d.velocity.y >= 0 || y > floorAt(this.terrain, x, z, y)) continue;
        if (d.splat) this.pools.put(this.terrain, d.at, 0.3 + Math.random() * 0.5, 0.9, random(Math.PI), d.sap);
      }
      d.life = 0;
      this.drops[i] = this.drops[--this.live];
      this.drops[this.live] = d;
    }
    if (vehicle.pod) return;
    for (let i = 0; i < 4; i++) {
      const t = this.tires[i], p = vehicle.contact(i);
      if (!p) { t.left = 0; continue; }
      const at = this.direction.set(p.x, p.y, p.z);
      const distance = at.distanceTo(t.last);
      if (distance < 0.18) continue;
      if (distance > 4) t.left = 0;
      for (const m of this.pools.marks) {
        if (m.age < 55 && m.at.distanceToSquared(at) < (m.width * 0.36) ** 2) { t.left = 7; t.sap = m.sap; break; }
      }
      if (t.left > 0) {
        const length = Math.min(2, distance);
        if (distance < 4) at.lerp(t.last, 0.5);
        this.active = 91;
        this.prints.put(this.terrain, at, (vehicle.rider ? 0.15 : 0.38) * Math.min(1, t.left / 3), length * 1.9, p.heading, t.sap);
        t.left -= length;
      }
      t.last.set(p.x, p.y, p.z);
    }
  }

  draw(dt: number, eye?: THREE.Vector3) {
    if (this.active <= 0) return;
    this.active -= dt;
    this.spray.mesh.count = this.flakes.mesh.count = this.cloud.mesh.count = 0;
    for (let i=0; i<this.live; i++) {
      const d = this.drops[i];
      // Keep projected drops out of the driver's eyes. Glass has its own persistent stains.
      const distance = eye ? eye.distanceTo(d.at) : 5;
      if (distance < 1.15) continue;
      const r = d.size * THREE.MathUtils.smoothstep(distance, 1.15, 3.1);
      const tones = TONES[d.sap];
      // Blood thins out from the start, as it always did; a sap hangs a moment, then goes.
      if (d.mist) this.cloud.add(d.at, up, 0, r, r, r, 0.3 * (d.sap ? Math.min(1, d.life / 0.35) : d.life), undefined, tones.mist);
      else if (d.bit) {
        // It tumbles about an axis of its own, that wanders: its size tells one bit from the next.
        const [wide, long] = tones.cuts[d.bit - 1], turn = d.spin * 0.37 + d.size * 4000;
        this.flakes.add(d.at, this.direction.set(Math.sin(turn), 0.45 + 0.5 * Math.sin(turn * 0.61), Math.cos(turn * 1.27)).normalize(), d.spin, r * wide, r * long, r * wide, 0.34 * Math.min(1, d.life), undefined, tones.bits[d.bit - 1]);
      }
      else this.spray.add(d.at, this.direction.copy(d.velocity).normalize(), 0, r, r * 2.8, r, 0.2, undefined, tones.stain);
    }
    this.spray.flush(); this.flakes.flush(); this.cloud.flush();
    this.pools.draw(dt); this.prints.draw(dt);
  }

  wash() { for (const t of this.tires) t.left = 0; }

  clear() {
    this.wash();
    this.live = this.next = 0;
    this.pools.clear(); this.prints.clear();
    this.draw(0);
    this.active = 0;
  }
}
