import * as THREE from 'three';
import type { WorldAudio, WorldSound } from '../audio/world';
import { dustColor } from '../ground';
import { MUD, type Matter, type Spray, WATER } from '../spray';
import type { Terrain } from '../terrain';
import type { Tracks } from '../tracks';
import type { Locomotion } from './locomotion';

const GRAINS: Matter = { size: [0.05, 0.15], life: [0.25, 0.6], grow: 3.5, opacity: 0.42 };
const HALF = 14; // m at which a step has lost half
const BOOT = { width: 0.13, length: 0.24, apart: 0.09 }; // m
const TRAIL = { width: 0.42, length: 0.5 }; // m, what the ball leaves
const LEVEL = { step: 0.2, hard: 0.26, land: 0.55, cloth: 0.12, sail: 0.32, roll: 0.42 };

/** What Pete makes heard and thrown around him: always on something that happens to him, never on a clock. */
export class Effects {
  /** Light of the hour, for the sand in the air. */
  readonly light = new THREE.Color(1, 1, 1);
  sun = 1;
  private readonly dust = new THREE.Color();
  private readonly water = new THREE.Color();
  private readonly at = new THREE.Vector3();
  private readonly push = new THREE.Vector3();
  private readonly last = new THREE.Vector3(Infinity, 0, 0);
  private rustle = 0;

  constructor(private readonly sound: WorldAudio, private readonly spray: Spray, private readonly tracks: Tracks, private readonly terrain: Terrain, private readonly walk: Locomotion) {}

  /** Of the sand of the place, as it flies. */
  color(x: number, z: number): THREE.Color {
    return dustColor(this.terrain.surface(x, z), this.dust).multiplyScalar((0.35 + 0.65 * this.sun) * (1 - 0.45 * this.walk.ground.wet)).multiply(this.light);
  }

  private under(): WorldSound {
    const { ground } = this.walk;
    return ground.metal > 0.5 ? 'stepMetal' : ground.wet > 0.45 ? 'stepWet' : ground.hard > 0.5 ? 'stepHard' : 'stepSand';
  }

  /** One foot touches the ground. `side`: 1 = left. */
  step(feet: THREE.Vector3, heading: number, speed: number, side: number): void {
    const { ground } = this.walk, { at, push } = this, sin = Math.sin(heading), cos = Math.cos(heading), force = Math.min(1, speed / 7);
    at.set(feet.x + cos * side * BOOT.apart, feet.y, feet.z - sin * side * BOOT.apart);
    const name = this.under(), level = (name === 'stepSand' || name === 'stepWet' ? LEVEL.step : LEVEL.hard) * (0.45 + 0.75 * force);
    this.sound.play(name, at, level * (0.85 + 0.3 * Math.random()), HALF, 0.86 + 0.24 * Math.random() + 0.08 * force);
    const loose = Math.max(0, 1 - ground.hard);
    if (loose > 0.3) this.tracks.stamp(at.x, at.z, heading, BOOT.width, BOOT.length);
    const wet = ground.wet;
    if (wet > 0.45) {
      this.water.setRGB(0.74, 0.78, 0.82).multiply(this.light);
      this.spray.emit(at, push.set(sin * speed * 0.2, 0.7 + 1.1 * force, cos * speed * 0.2), 1 + 3 * force, 0.6, this.water, WATER);
      if (loose > 0.4) this.spray.emit(at, push.set(-sin * 0.6, 0.8 + force, -cos * 0.6), 2 * force, 0.5, this.color(at.x, at.z), MUD);
    } else if (loose > 0.25 && speed > 1) {
      // Thrown behind by the toes.
      this.spray.emit(at, push.set(-sin * speed * 0.16, 0.35 + 0.9 * force, -cos * speed * 0.16), loose * (1 + 5 * force), 0.3 + 0.4 * force, this.color(at.x, at.z), GRAINS);
      if (speed > 5.5) this.spray.emit(at, push.set(0, 0.35, 0), 0.5 * loose, 0.3, this.dust);
    }
    if ((this.rustle += 1) % 3 === 0) this.sound.play('cloth', feet, LEVEL.cloth * (0.3 + 0.7 * force), 8, 0.9 + 0.3 * Math.random());
  }

  jump(feet: THREE.Vector3): void {
    this.sound.play('cloth', feet, LEVEL.cloth * 1.7, 10, 1.15);
    this.sound.play(this.under(), feet, LEVEL.step * 1.2, HALF, 1.15);
    this.puff(feet, 4, 0.8);
  }

  /** `impact`: m/s. */
  land(feet: THREE.Vector3, impact: number): void {
    const hard = THREE.MathUtils.clamp((impact - 4) / 14, 0, 1);
    this.sound.play(this.under(), feet, LEVEL.hard * (0.7 + 0.8 * hard), HALF, 0.85);
    if (hard > 0.12) this.sound.play('thud', feet, LEVEL.land * (0.3 + 0.7 * hard), 22, 1.1 - 0.25 * hard);
    this.puff(feet, 4 + 34 * hard, 0.9 + 1.7 * hard);
  }

  /** A ring of sand around the feet. */
  puff(feet: THREE.Vector3, count: number, out: number): void {
    const loose = 1 - this.walk.ground.hard;
    if (loose < 0.15) return;
    const color = this.color(feet.x, feet.z), some = Math.min(40, Math.round(count * loose));
    for (let i = 0; i < some; i++) {
      const a = (i / some) * Math.PI * 2 + Math.random() * 0.4, sin = Math.sin(a), cos = Math.cos(a);
      this.at.set(feet.x + 0.2 * sin, feet.y, feet.z + 0.2 * cos);
      this.spray.emit(this.at, this.push.set(sin * out, 0.45 + 0.35 * out * Math.random(), cos * out), 1, 0.25, color, i % 4 ? GRAINS : undefined);
    }
  }

  /** Down a slope on his heels. Once per step of the physics. */
  slide(feet: THREE.Vector3, velocity: THREE.Vector3): void {
    const speed = Math.hypot(velocity.x, velocity.z);
    if (speed < 1) return;
    this.spray.emit(feet, this.push.set(-velocity.x * 0.12, 0.8, -velocity.z * 0.12), 0.06 * speed * (1 - this.walk.ground.hard), 0.6, this.color(feet.x, feet.z), GRAINS);
    this.furrow(feet, velocity);
  }

  /** The ball on the ground: its furrow, and the sand it raises. */
  roll(middle: THREE.Vector3, velocity: THREE.Vector3, radius: number, touching: boolean): void {
    const speed = Math.hypot(velocity.x, velocity.z);
    if (!touching || speed < 1.2) return;
    this.at.set(middle.x, middle.y - radius, middle.z);
    const loose = 1 - this.walk.ground.hard;
    if (loose > 0.2) {
      this.spray.emit(this.at, this.push.set(-velocity.x * 0.1, 0.5 + 0.05 * speed, -velocity.z * 0.1), Math.min(1.6, 0.07 * speed) * loose, 0.5, this.color(middle.x, middle.z), speed > 9 ? undefined : GRAINS);
      this.furrow(this.at, velocity);
    }
  }

  private furrow(at: THREE.Vector3, velocity: THREE.Vector3): void {
    if (at.distanceToSquared(this.last) < (0.7 * TRAIL.length) ** 2) return;
    this.last.copy(at);
    if (this.walk.ground.hard < 0.6) this.tracks.stamp(at.x, at.z, Math.atan2(velocity.x, velocity.z), TRAIL.width, TRAIL.length);
  }

  bounce(at: THREE.Vector3, shock: number, perfect: boolean): void {
    if (perfect) {
      this.sound.play('boing', at, 0.6, 26, 0.95 + 0.15 * Math.random());
      this.puff(at, 26, 2.4);
    } else if (shock > 2.5) {
      this.sound.play('thud', at, Math.min(0.5, 0.05 * shock), 20, 1.25);
      this.puff(at, 1.4 * shock, 1.2);
    }
  }

  say(name: WorldSound, at: THREE.Vector3 | null, level: number, rate = 1, half = 18): void { this.sound.play(name, at, level, half, rate); }

  /** What goes on, asked at each image. */
  hum(rolling: number, gliding: number, falling: number): void {
    if (rolling > 0.5) this.sound.loop('pete rolls', 'tumble', null, LEVEL.roll * Math.min(1, rolling / 12), 20, 0.75 + 0.05 * Math.min(12, rolling));
    if (gliding > 0) this.sound.loop('pete glides', 'sail', null, LEVEL.sail * (0.35 + gliding / 16), 20, 0.75 + gliding / 28);
    else if (falling > 7) this.sound.loop('pete glides', 'sail', null, LEVEL.sail * Math.min(1, (falling - 7) / 20), 20, 1.1);
  }

  /** The furrow does not start again from where it stopped. */
  forget(): void { this.last.set(Infinity, 0, 0); }
}
