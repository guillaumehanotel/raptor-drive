import * as THREE from 'three';
import type { Field } from './field';
import type { ShapeName } from './shapes';

/** How a light thing takes the wind: m/s of wind that moves it, how fast it follows, how much it rises, how it lies. */
interface Nature { shape: ShapeName; hold: number; follow: number; lift: number; bounce: number; radius: number; rolls: boolean; flutter: number }
export const NATURES = {
  paper: { shape: 'paper', hold: 5, follow: 2.6, lift: 0.5, bounce: 0.1, radius: 0.02, rolls: false, flutter: 0.07 },
  bag: { shape: 'bag', hold: 4, follow: 1.8, lift: 0.62, bounce: 0.2, radius: 0.16, rolls: false, flutter: 0.05 },
  weed: { shape: 'tumbleweed', hold: 3, follow: 0.7, lift: 0.18, bounce: 0.62, radius: 0.46, rolls: true, flutter: 0 },
  can: { shape: 'can', hold: 6, follow: 0.5, lift: 0.02, bounce: 0.45, radius: 0.04, rolls: true, flutter: 0 },
  cloth: { shape: 'cloth', hold: 9, follow: 1.1, lift: 0.4, bounce: 0.1, radius: 0.05, rolls: false, flutter: 0.2 },
} as const satisfies Record<string, Nature>;
export type NatureName = keyof typeof NATURES;

const air = new THREE.Vector3(), turn = new THREE.Quaternion(), axis = new THREE.Vector3(), lean = new THREE.Quaternion(), matrix = new THREE.Matrix4(), size = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Air moved by the truck at a point: pushed aside in front, sucked along and upward behind. m/s */
export function draught(field: Field, x: number, y: number, z: number, target: THREE.Vector3): THREE.Vector3 {
  const { truck } = field, dx = x - truck.x, dy = y - truck.y, dz = z - truck.z, reach = 2.6 + 0.085 * truck.speed;
  const d2 = dx * dx + dz * dz + dy * dy * 2;
  if (truck.speed < 5 || d2 > reach * reach * 7) return target.set(0, 0, 0);
  const force = Math.exp(-d2 / (reach * reach)) * Math.min(1.6, truck.speed / 28), away = Math.hypot(dx, dz) + 0.3;
  return target.set((dx / away) * 9 * force + truck.vx * 0.34 * force, 6.5 * force, (dz / away) * 9 * force + truck.vz * 0.34 * force);
}

/** A light thing: the wind takes it, the truck blows it away or knocks it, the ground keeps it. */
export class Blown {
  readonly p = new THREE.Vector3();
  readonly v = new THREE.Vector3();
  readonly q = new THREE.Quaternion();
  private readonly spin = new THREE.Vector3();
  readonly nature: Nature;
  /** s left against the windscreen. */
  stuck = 0;
  resting = false;
  private phase: number;
  /** Extra air, set by a whirl. */
  readonly pull = new THREE.Vector3();

  constructor(name: NatureName, x: number, y: number, z: number, private readonly chance: number, readonly scale = 1) {
    this.nature = NATURES[name];
    this.p.set(x, y, z);
    this.phase = chance * 50;
    this.q.setFromAxisAngle(UP, chance * 6.28);
  }

  update(field: Field, dt: number, wind = 1): void {
    const { p, v, nature, spin } = this, { weather, truck, time } = field;
    if (this.stuck > 0) {
      this.stuck -= dt;
      const { heading } = truck, ahead = truck.half.z * 0.34;
      p.set(truck.x + Math.sin(heading) * ahead + Math.cos(heading) * (this.chance - 0.5) * 0.9, truck.y + truck.half.y + 0.32, truck.z + Math.cos(heading) * ahead - Math.sin(heading) * (this.chance - 0.5) * 0.9);
      this.q.setFromAxisAngle(UP, heading);
      v.set(truck.vx, 4, truck.vz).multiplyScalar(0.75);
      this.draw(field, 0.05);
      return;
    }
    draught(field, p.x, p.y, p.z, air).add(this.pull);
    this.pull.set(0, 0, 0);
    const gust = weather.gust * wind * (0.75 + 0.45 * Math.sin(time * 0.9 + this.phase) * Math.sin(time * 0.37 + this.phase * 2)), blow = 4.2 * gust;
    air.x += weather.direction.x * blow;
    air.z += weather.direction.y * blow;
    const ground = field.height(p.x, p.z) + nature.radius * this.scale, low = p.y < ground + 0.05, strong = Math.hypot(air.x, air.z);
    if (low && strong < nature.hold && v.lengthSq() < 0.6) {
      p.y = ground;
      v.set(0, 0, 0);
      this.resting = true;
      this.draw(field, nature.flutter * 0.35 * Math.max(0, gust - 0.4));
      return;
    }
    this.resting = false;
    const k = 1 - Math.exp(-dt * nature.follow * (low && !nature.rolls ? 0.6 : 1));
    v.x += (air.x - v.x) * k;
    v.z += (air.z - v.z) * k;
    // Light things ride the gusts, up and down.
    const rise = nature.lift * strong * (0.55 + 0.65 * Math.sin(time * 1.9 + this.phase) + 0.4 * Math.sin(time * 4.3 + this.phase * 3));
    v.y += (air.y * 1.4 + rise * 1.6 - (nature.rolls ? 9.8 : 3.4 + 0.6 * Math.max(0, v.y))) * dt;
    if (!nature.rolls) v.y = Math.max(v.y, -1.9);
    p.addScaledVector(v, dt);
    if (p.y < ground) {
      p.y = ground;
      if (v.y < 0) v.y = nature.rolls ? -v.y * nature.bounce + (strong > nature.hold ? 0.8 * this.chance * Math.min(2, strong / 6) : 0) : 0;
      const grip = Math.exp(-dt * (nature.rolls ? 0.5 : 2.2));
      v.x *= grip; v.z *= grip;
    }
    this.knock(field);
    if (nature.rolls) spin.set(v.z, 0, -v.x).multiplyScalar(1 / (nature.radius * this.scale));
    else spin.set(v.z * 0.9 + Math.sin(this.phase + time * 2) * 2, Math.sin(time * 1.3 + this.phase) * 3, -v.x * 0.9);
    const speed = spin.length();
    if (speed > 0.01) this.q.premultiply(turn.setFromAxisAngle(axis.copy(spin).divideScalar(speed), Math.min(speed, 30) * dt));
    this.draw(field, nature.flutter);
  }

  /** Against the bodywork. */
  private knock(field: Field): void {
    const { truck } = field, { p, v } = this;
    if (Math.abs(p.x - truck.x) > 5 || Math.abs(p.z - truck.z) > 5 || p.y > truck.y + 1.6) return;
    const dx = p.x - truck.x, dz = p.z - truck.z, s = Math.sin(truck.heading), c = Math.cos(truck.heading), along = dx * s + dz * c, side = dx * c - dz * s;
    const r = this.nature.radius * this.scale;
    if (Math.abs(side) > truck.half.x + r || Math.abs(along) > truck.half.z + r) return;
    if (this.nature === NATURES.bag && along > 0 && truck.speed > 11 && this.chance > 0.45) { this.stuck = 0.7 + this.chance; field.sound.play('flap', p, 0.5, 6); return; }
    if (truck.speed > 4) field.sound.play(this.nature === NATURES.can ? 'bang' : 'flap', p, 0.18, 8, 1.8);
    v.set(truck.vx * 1.08 + dx * 2, 2.5 + truck.speed * 0.16 * (0.5 + this.chance), truck.vz * 1.08 + dz * 2);
    p.y = Math.max(p.y, truck.y + 0.2 + this.chance * 0.7);
    p.x += c * Math.sign(side || 1) * 0.15; p.z -= s * Math.sign(side || 1) * 0.15;
  }

  private draw(field: Field, flutter: number): void {
    const { nature, p, q } = this;
    if (field.from(p.x, p.y, p.z) > 230) return;
    if (this.resting && !nature.rolls) {
      lean.setFromUnitVectors(UP, field.terrain.normal(p.x, p.z, axis)).multiply(turn.setFromAxisAngle(UP, this.phase));
      matrix.compose(p, lean, size.setScalar(this.scale));
    } else matrix.compose(p, q, size.setScalar(this.scale));
    field.stage.shape(nature.shape, matrix, [flutter * this.scale, field.time * (this.resting ? 5 : 13) + this.phase, 0, 0]);
  }
}
