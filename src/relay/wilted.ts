import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import { Model } from '../architecture/model';
import { fetchModel } from '../quarter/ensemble';
import { HIP, SHOULDER } from './straw';

/** The one with the bucket, sculpted in src/relay/straw.ts, on its feet. */
export class Wilted {
  readonly group = new THREE.Group();
  private readonly legs: THREE.Group[] = [];
  private readonly arm = new THREE.Group();
  private readonly trunk = new THREE.Group();
  private readonly models: Model[] = [];
  private readonly before = new THREE.Vector3();
  private clock = 0;
  private stride = 0;
  constructor(private readonly mood: Mood, private readonly materials: { wall: THREE.Material; plant: THREE.Material }) {
    this.group.add(this.trunk); this.trunk.add(this.arm); this.arm.position.set(...SHOULDER);
    for (const s of [-1, 1]) { const one = new THREE.Group(); one.position.set(s * 0.075, HIP, 0); this.legs.push(one); this.group.add(one); }
  }
  async load(): Promise<void> {
    const put = async (name: string, ...into: THREE.Group[]) => { const packed = await fetchModel(`relay.${name}`); for (const one of into) { const model = new Model(packed, this.mood, this.materials); this.models.push(model); one.add(model.group); } };
    await Promise.all([put('wilted', this.trunk), put('wilted-leg', ...this.legs), put('wilted-arm', this.arm)]).catch((error) => { console.warn('relay.wilted', error); });
  }
  put(at: THREE.Vector3, heading: number): void { this.group.position.copy(at); this.group.rotation.y = heading; this.before.copy(at); }
  /** Goes by the metres done: small steps, one shoulder low, the bucket a little late. */
  update(dt: number): void {
    const { group, legs, arm, trunk, before } = this, gone = Math.hypot(group.position.x - before.x, group.position.z - before.z), walks = dt > 0 ? Math.min(1, gone / dt / 0.4) : 0;
    before.copy(group.position); this.clock += dt; this.stride += (gone / group.scale.x) * 5.4;
    const swing = Math.sin(this.stride) * 0.42 * walks;
    legs[0].rotation.x = swing; legs[1].rotation.x = -swing;
    trunk.position.y = 0.022 * walks * Math.abs(Math.cos(this.stride)); trunk.rotation.set(0.07 + 0.02 * Math.sin(this.clock * 0.9), 0.05 * swing, -0.055 + 0.03 * Math.sin(this.stride) * walks);
    arm.rotation.set(-0.1 + 0.16 * Math.sin(this.stride - 0.8) * walks, 0, 0.05 + 0.05 * Math.sin(this.clock * 1.3));
  }
  dispose(): void { this.group.removeFromParent(); for (const model of this.models) model.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
}
