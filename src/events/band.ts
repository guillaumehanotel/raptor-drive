import * as THREE from 'three';
import type { Mode } from '../breeds';
import { smooth } from './climate';
import type { Field } from './field';
import type { Happening } from './types';

/** Where one of them is at this moment. */
export interface Stand {
  x: number; z: number; yaw: number;
  /** Height when it is not the ground's. */
  y?: number;
  mode?: Mode;
  /** m/s of its walk, for its feet. */
  pace?: number;
  /** Lying on its back: 1, standing: 0. */
  down?: number;
  /** Stays a picture for now: in the air, asleep, behind something. */
  held?: boolean;
  /** Not to be seen. */
  hidden?: boolean;
}

interface Order { hunt?: number; goal?: { x: number; z: number } | null }

const PER_IMAGE = 3; // bodies woken in one image, no more
const MODES: Record<'walk' | 'chase', (uruk: boolean, pace: number) => number> = {
  walk: (uruk, pace) => (uruk ? pace / 3.96 : pace * 1.8), chase: (uruk, pace) => (uruk ? pace / 5.87 : 2),
};

/**
 * Many of them at once. Far away each is only a picture at a place computed from the clock; close to the truck the ones it
 * could touch become real walkers, with their own will, as long as there is room for them.
 */
export class Band {
  private readonly matrix = new THREE.Matrix4();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly at = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);
  private readonly thrown = new Map<number, { t: number; x: number; y: number; z: number; vx: number; vz: number }>();
  /** Already real, and no longer ours. */
  gone = 0;
  /** The desert it was born in: it keeps its looks wherever it goes. */
  private readonly home: number;

  constructor(private readonly field: Field, private readonly h: Happening, private readonly o: {
    count: number;
    /** Two bands in one event: where the second one keeps who left. */
    key?: string;
    /** Which breed of uruk, or -1 for the others. */
    uruk?: (k: number) => number;
    where: (k: number, age: number) => Stand;
    order?: (k: number, stand: Stand) => Order;
    /** m from the truck at which they become real. */
    wake?: number;
  }) {
    for (let k = 0; k < o.count; k++) if (this.left(k)) this.gone++;
    this.home = field.zombies.climateAt(h.x, h.z);
  }

  private left(k: number): boolean { return ((this.h.data[`${this.o.key ?? 'left'}${k >> 4}`] ?? 0) & (1 << (k & 15))) !== 0; }
  private leave(k: number): void { this.h.data[`${this.o.key ?? 'left'}${k >> 4}`] = (this.h.data[`${this.o.key ?? 'left'}${k >> 4}`] ?? 0) | (1 << (k & 15)); this.gone++; }

  update(age: number, dt: number): void {
    const { field, h, o } = this, { zombies, truck } = field, wake = o.wake ?? 105;
    let woken = 0;
    for (let k = 0; k < o.count; k++) {
      const flying = this.thrown.get(k);
      if (flying) { this.fly(k, flying, dt); continue; }
      if (this.left(k)) continue;
      const s = o.where(k, age);
      if (s.hidden) continue;
      const far = field.away(s.x, s.z), uruk = o.uruk ? o.uruk(k) : -1, y = s.y ?? field.height(s.x, s.z);
      if (!s.held && far < wake && woken < PER_IMAGE && zombies.enabled) {
        const { hunt = 0, goal = null } = o.order?.(k, s) ?? {};
        if (zombies.summon(this.at.set(s.x, y, s.z), { uruk, yaw: s.yaw, hunt, goal, still: s.mode === 'idle', who: k, home: this.home })) { woken++; this.leave(k); continue; }
      }
      // No room left for a real one: the bumper throws a picture away.
      if (far < 3 && truck.speed > 4 && Math.abs(y - truck.y) < 2.5 && zombies.enabled) {
        this.thrown.set(k, { t: 0, x: s.x, y, z: s.z, vx: Math.sin(truck.heading) * truck.speed * 1.05, vz: Math.cos(truck.heading) * truck.speed * 1.05 });
        zombies.count();
        field.sound.play('bang', { x: s.x, y, z: s.z }, 0.5, 14, 0.6);
        this.leave(k);
        continue;
      }
      const mode = s.mode ?? 'walk', own = field.roll(h.seed + k * 7, 5), pace = s.pace ?? (uruk >= 0 ? 3 : 0.7);
      const t = 40 * own + age * (mode === 'walk' || mode === 'chase' ? MODES[mode](uruk >= 0, pace) : 0.85 + 0.3 * own);
      this.stand(uruk, s.x, y + (s.down ? 0.18 * s.down : 0), s.z, s.yaw, -(s.down ?? 0) * Math.PI / 2, mode, t, 0.94 + 0.12 * field.roll(h.seed + k * 7, 6), k, pace);
    }
  }

  private stand(uruk: number, x: number, y: number, z: number, yaw: number, pitch: number, mode: Mode, t: number, scale = 1, who = 0, pace = 0): void {
    this.matrix.compose(this.at.set(x, y, z), this.turn.setFromEuler(this.euler.set(pitch, yaw, 0)), this.one.setScalar(scale));
    this.field.zombies.figure(uruk, this.matrix, mode, t, who, pace, this.home);
  }

  private fly(k: number, f: { t: number; x: number; y: number; z: number; vx: number; vz: number }, dt: number): void {
    f.t += dt;
    const slow = Math.min(f.t, 1.3), x = f.x + f.vx * slow * 0.8, z = f.z + f.vz * slow * 0.8, floor = this.field.height(x, z), up = f.y + 4.2 * f.t - 4.9 * f.t * f.t;
    if (f.t > 14) { this.thrown.delete(k); return; }
    this.stand(this.o.uruk ? this.o.uruk(k) : -1, x, Math.max(floor + 0.2 - 0.5 * smooth(9, 14, f.t), up), z, k, up > floor ? f.t * 7 : -Math.PI / 2, 'idle', 1, 1, k);
  }
}
