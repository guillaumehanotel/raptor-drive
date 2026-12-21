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
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'white';
  for (let i = 0; i < 250; i++) {
    const a = random(Math.PI);
    const d = Math.random() ** 1.7 * 117;
    const r = (1 - d / 120) ** 3 * 44 + 1 + Math.random() * 3;
    ctx.beginPath();
    ctx.ellipse(128 + d * Math.cos(a), 128 + d * Math.sin(a), r * 1.4, r, a, 0, 7);
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

// Fixed-size batches. One draw each for drops, mist, pools and tyre prints.
class Batch {
  readonly mesh: THREE.InstancedMesh;
  private pose = new THREE.Object3D();
  private tint = new THREE.Color();
  constructor(scene: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, size: number) {
    this.mesh = new THREE.InstancedMesh(geometry, material, size);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
  }
  add(at: THREE.Vector3, axis: THREE.Vector3, spin: number, x: number, y: number, z: number, intensity: number) {
    const o = this.pose;
    o.position.copy(at);
    o.quaternion.setFromUnitVectors(up, axis);
    if (spin) o.rotateY(spin);
    o.scale.set(x, y, z);
    o.updateMatrix();
    const index = this.mesh.count++;
    this.mesh.setMatrixAt(index, o.matrix);
    this.mesh.setColorAt(index, this.tint.setRGB(intensity, intensity * 0.009, intensity * 0.017));
  }
  flush() {
    this.mesh.visible = this.mesh.count > 0;
    if (this.mesh.visible) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.instanceColor!.needsUpdate = true;
    }
  }
}

class Marks {
  private cursor = 0;
  readonly marks;
  constructor(readonly batch: Batch, size: number) {
    this.marks = Array.from({ length: size }, () => ({
      at: new V(), normal: new V(), age: 100, angle: 0, width: 0, length: 0,
    }));
  }
  put(terrain: Terrain, at: THREE.Vector3, width: number, length: number, angle: number) {
    const m = this.marks[this.cursor++ % this.marks.length];
    m.at.copy(at);
    const { x, y, z } = at;
    const h = (dx: number, dz: number) => floorAt(terrain, x + dx, z + dz, y);
    m.at.y = h(0, 0) + 0.019;
    m.normal.set(h(-0.2, 0) - h(0.2, 0), 0.4, h(0, -0.2) - h(0, 0.2)).normalize();
    m.width = width; m.length = length; m.angle = angle; m.age = 0;
  }
  draw(dt: number) {
    this.batch.mesh.count = 0;
    for (const m of this.marks) {
      if ((m.age += dt) >= 90) continue;
      const fade = Math.min(1, (90 - m.age) / 8);
      this.batch.add(m.at, m.normal, m.angle, m.width * fade, 1, m.length * fade, 0.045 + 0.18 * Math.exp(-m.age / 25));
    }
    this.batch.flush();
  }
  clear() {
    for (const m of this.marks) m.age = 100;
    this.draw(0);
  }
}

export class Blood {
  private readonly drops = Array.from({ length: 1200 }, () => ({
    at: new V(), velocity: new V(), life: 0, size: 0, splat: false, mist: false,
  }));
  private next = 0;
  private active = 0;
  private readonly spray: Batch;
  private readonly cloud: Batch;
  private readonly pools: Marks;
  private readonly prints: Marks;
  private readonly tires = Array.from({ length: 4 }, () => ({ left: 0, last: new V() }));
  private previous?: Vehicle;
  private readonly direction = new V();

  constructor(scene: THREE.Object3D, private terrain: Terrain) {
    const ball = new THREE.IcosahedronGeometry(1, 0);
    this.spray = new Batch(scene, ball, new THREE.MeshLambertMaterial(), this.drops.length);
    this.cloud = new Batch(scene, ball, new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.105, depthWrite: false }), this.drops.length);
    const plane = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
    const paint = new THREE.MeshStandardMaterial({ map: stainMap(), alphaTest: 0.35, roughness: 0.57,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const batch = (n: number) => new Marks(new Batch(scene, plane, paint, n), n);
    this.pools = batch(192);
    this.prints = batch(420);
  }

  burst(at: THREE.Vector3, velocity: THREE.Vector3, strength: number) {
    this.active = 94;
    this.pools.put(this.terrain, at, 1.6 + strength, 2.1 + strength, random(Math.PI));
    for (let i = 0; i < 55 + strength * 100; i++) {
      const d = this.drops[this.next++ % this.drops.length];
      d.at.copy(at);
      d.at.y += 0.33 + random(0.35);
      d.mist = i < 12;
      d.splat = !d.mist && i % 9 === 0;
      // Some of the spray travels with the bonnet. The rest falls behind.
      d.velocity.copy(velocity).clampLength(0, 48).multiplyScalar(i % 3 ? (0.52 + Math.random() * 0.56) : 0.15);
      d.velocity.x += random(2 + 5 * strength);
      d.velocity.y += 1 + Math.random() * (5 + strength * 7);
      d.velocity.z += random(2 + 5 * strength);
      d.life = d.mist ? 0.35 : 2;
      d.size = d.mist ? 0.36 : 0.018 + Math.random() * 0.046;
    }
  }

  land(at: THREE.Vector3) {
    this.active = 94;
    this.pools.put(this.terrain, at, 2.8, 2.1, random(Math.PI));
  }

  step(dt: number, vehicle: Vehicle) {
    if (this.active <= 0) return;
    if (vehicle !== this.previous) {
      this.previous = vehicle;
      this.wash();
    }
    for (const d of this.drops) {
      if (d.life <= 0) continue;
      d.life -= dt;
      d.velocity.y -= GRAVITY * dt;
      d.at.addScaledVector(d.velocity, dt);
      if (d.velocity.y >= 0) continue;
      const { x, y, z } = d.at;
      if (y > floorAt(this.terrain, x, z, y)) continue;
      d.life = 0;
      if (d.splat) this.pools.put(this.terrain, d.at, 0.3 + Math.random() * 0.5, 0.9, random(Math.PI));
    }
    for (let i = 0; i < 4; i++) {
      const t = this.tires[i], p = vehicle.contact(i);
      if (!p) { t.left = 0; continue; }
      const at = this.direction.set(p.x, p.y, p.z);
      const distance = at.distanceTo(t.last);
      if (distance < 0.18) continue;
      if (distance > 4) t.left = 0;
      for (const m of this.pools.marks) {
        if (m.age < 55 && m.at.distanceToSquared(at) < (m.width * 0.36) ** 2) { t.left = 7; break; }
      }
      if (t.left > 0) {
        const length = Math.min(2, distance);
        if (distance < 4) at.lerp(t.last, 0.5);
        this.active = 91;
        this.prints.put(this.terrain, at, (vehicle.rider ? 0.15 : 0.38) * Math.min(1, t.left / 3), length * 1.9, p.heading);
        t.left -= length;
      }
      t.last.set(p.x, p.y, p.z);
    }
  }

  draw(dt: number, eye?: THREE.Vector3) {
    if (this.active <= 0) return;
    this.active -= dt;
    this.spray.mesh.count = this.cloud.mesh.count = 0;
    for (const d of this.drops) {
      if (d.life <= 0) continue;
      // Keep projected drops out of the driver's eyes. Glass has its own persistent stains.
      const distance = eye ? eye.distanceTo(d.at) : 5;
      if (distance < 1.15) continue;
      const r = d.size * THREE.MathUtils.smoothstep(distance, 1.15, 3.1);
      if (d.mist) this.cloud.add(d.at, up, 0, r, r, r, 0.45 * d.life);
      else this.spray.add(d.at, this.direction.copy(d.velocity).normalize(), 0, r, r * 2.8, r, 0.31);
    }
    this.spray.flush(); this.cloud.flush();
    this.pools.draw(dt); this.prints.draw(dt);
  }

  wash() { for (const t of this.tires) t.left = 0; }

  clear() {
    this.wash();
    for (const d of this.drops) d.life = 0;
    this.pools.clear(); this.prints.clear();
    this.draw(0);
    this.active = 0;
  }
}
