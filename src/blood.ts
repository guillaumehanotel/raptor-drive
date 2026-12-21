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
    this.color(0, 0); // colours change the shader: have them before it is prepared (warmup.ts), not at the first hit
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
  }
  add(at: THREE.Vector3, axis: THREE.Vector3, spin: number, x: number, y: number, z: number, intensity: number, index = this.mesh.count++) {
    const o = this.pose;
    o.position.copy(at);
    o.quaternion.setFromUnitVectors(up, axis);
    if (spin) o.rotateY(spin);
    o.scale.set(x, y, z);
    o.updateMatrix();
    this.mesh.setMatrixAt(index, o.matrix);
    this.color(index,intensity);
  }
  color(index: number, intensity: number) {
    this.mesh.setColorAt(index, this.tint.setRGB(intensity, intensity * 0.009, intensity * 0.017));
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
      at: new V(), normal: new V(), age: 100, angle: 0, width: 0, length: 0,
    }));
  }
  put(terrain: Terrain, at: THREE.Vector3, width: number, length: number, angle: number) {
    const index = this.cursor++ % this.marks.length;
    const m = this.marks[index];
    this.batch.mesh.count = Math.max(this.batch.mesh.count,index+1);
    this.dirty = true;
    m.at.copy(at);
    const { x, y, z } = at;
    const h = (dx: number, dz: number) => floorAt(terrain, x + dx, z + dz, y);
    m.at.y = h(0, 0) + 0.019;
    m.normal.set(h(-0.2, 0) - h(0.2, 0), 0.4, h(0, -0.2) - h(0, 0.2)).normalize();
    this.batch.add(m.at,m.normal,angle,width,1,length,0.225,index);
    m.width = width; m.length = length; m.angle = angle; m.age = 0;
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
      const intensity = 0.045 + 0.18 * Math.exp(-m.age / 25);
      if (m.age > 82) {
        const fade = Math.max(0,(90-m.age)/8);
        this.batch.add(m.at,m.normal,m.angle,m.width*fade,1,m.length*fade,intensity,i);
        this.dirty = true;
      } else if (tint) this.batch.color(i,intensity);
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
    at: new V(), velocity: new V(), life: 0, size: 0, splat: false, mist: false,
  }));
  private next = 0;
  private live = 0;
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
    this.pools = batch(480);
    this.prints = batch(420);
  }

  burst(at: THREE.Vector3, velocity: THREE.Vector3, strength: number, secondary = false) {
    this.active = 94;
    const heading = Math.atan2(velocity.x,velocity.z) + random(0.45);
    const scale = (0.82 + strength + random(0.24)) * (secondary ? 0.73 : 0.78);
    const jets = Array.from({ length: THREE.MathUtils.randInt(3,8) }, () => {
      const angle = heading + random(2.4);
      const ray = new V(Math.sin(angle),0,Math.cos(angle));
      const center = at.clone().addScaledVector(ray,scale * Math.random() * 0.72);
      this.pools.put(this.terrain,center,scale*(0.2+Math.random()*0.42),scale*(0.55+Math.random()),angle);
      return ray.multiplyScalar(scale*(1+Math.random()*3));
    });
    this.pools.put(this.terrain,at,scale*1.25,scale*1.65,heading);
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
    }
  }

  land(at: THREE.Vector3, velocity = new V(), strength = 0.5) {
    this.burst(at,new V(velocity.x*0.48,0,velocity.z*0.48),strength,true);
  }

  slide(from: THREE.Vector3, to: THREE.Vector3) {
    this.active = 94;
    const d = to.clone().sub(from);
    this.prints.put(this.terrain,from.clone().lerp(to,0.5),0.45+random(0.14),d.length()*2.6,Math.atan2(d.x,d.z));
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
        d.velocity.y -= GRAVITY * dt;
        d.at.addScaledVector(d.velocity, dt);
        const { x, y, z } = d.at;
        if (d.velocity.y >= 0 || y > floorAt(this.terrain, x, z, y)) continue;
        if (d.splat) this.pools.put(this.terrain, d.at, 0.3 + Math.random() * 0.5, 0.9, random(Math.PI));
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
    for (let i=0; i<this.live; i++) {
      const d = this.drops[i];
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
    this.live = this.next = 0;
    this.pools.clear(); this.prints.clear();
    this.draw(0);
    this.active = 0;
  }
}
