import * as THREE from 'three';
import type { Arena } from '../../labs/contract';
import type { Hold } from '../../player/player';

export const AGILITY = {
  roll: 0.46, // s of a dodge: a tap. Held, he stays a ball
  push: 7.5, // m/s he has at least in it
  up: 0.3, // s on the ground before he gets up from a landing that rolled him over
  rest: 0.18, // s between two dodges
  wind: 30, brake: 1.6, // m/s, 1/s: thrown out faster than that, the air brings him back to it
  drop: 3.4, // 1/s: the poncho closed above a place, stick released, he comes down there and not ten metres farther
  run: 7.4, // m/s at which he touches down after that
};
const KEYS = ['ControlLeft', 'KeyQ'];
/** Takes him for one step: he leaves it on his feet. */
const feet: Hold = { pose: 'climb', line: new THREE.Vector3(0, 1, 0), progress: 1, step() {}, dropped() {} };

/**
 * One tap of the ability is a dodge: a short roll where he is going, which a blow slides off, and he runs on. Held, he stays a ball, as in the desert.
 * Standing still on sand it is still for taking root. And he gets up at once from the landings that roll him over.
 */
export class Agility {
  on = true;
  dodges = 0;
  private held = false;
  private rolling = 0; // s left of a dodge
  private down = 0;
  private rest = 0;
  private before = '';
  private folded = false;
  private way = 0;
  private speed = 0;
  private readonly offs: (() => void)[] = [];

  constructor(private readonly arena: Arena) {
    const listen = (name: 'keydown' | 'keyup', yes: boolean) => { const run = (e: KeyboardEvent) => { if (KEYS.includes(e.code)) this.held = yes; }; addEventListener(name, run); this.offs.push(() => removeEventListener(name, run)); };
    listen('keydown', true); listen('keyup', false);
    arena.add({ step: (dt) => this.step(dt), dispose: () => { for (const off of this.offs) off(); } });
  }

  private get holds(): boolean { const { controls } = this.arena; return this.held || controls.pad.held.has('B') || !!document.querySelector('#touch-ability.lit'); }

  private step(dt: number): void {
    const { arena: { hero } } = this, { character, walk, intent, state } = hero;
    if (!this.on) return;
    if (state === 'thrown') {
      const { velocity: v } = character, flat = Math.hypot(v.x, v.z);
      if (flat > AGILITY.wind) { const k = (AGILITY.wind + (flat - AGILITY.wind) * Math.exp(-AGILITY.brake * dt)) / flat; v.x *= k; v.z *= k; }
    }
    if (this.before === 'gliding' && state === 'walking') this.folded = true;
    else if (state !== 'walking' || (character.grounded && this.folded)) {
      if (this.folded && state === 'walking') { const { velocity: v } = character, flat = Math.hypot(v.x, v.z); if (flat > AGILITY.run) { v.x *= AGILITY.run / flat; v.z *= AGILITY.run / flat; } }
      this.folded = false;
    }
    if (this.folded && intent.y < 0.3) { const { velocity: v } = character, k = Math.exp(-AGILITY.drop * dt); v.x *= k; v.z *= k; }
    this.rest -= dt;
    // Pushed one way at the very moment he rolls: he goes that way, at once.
    if (hero['ability'] && state === 'walking' && character.grounded && Math.hypot(intent.x, intent.y) > 0.4) {
      if (this.rest > 0) { hero['ability'] = false; return; }
      const sin = Math.sin(hero.camera.yaw), cos = Math.cos(hero.camera.yaw), x = sin * intent.y - cos * intent.x, z = cos * intent.y + sin * intent.x, long = Math.hypot(x, z);
      this.speed = Math.max(AGILITY.push, Math.hypot(character.velocity.x, character.velocity.z) + 1);
      this.way = Math.atan2(x, z);
      character.velocity.set((x / long) * this.speed, 0, (z / long) * this.speed);
      walk.heading = this.way;
      this.rolling = AGILITY.roll;
      this.dodges++;
    }
    if (state === 'ball') {
      const { ball } = hero;
      if (this.before !== 'ball') this.down = 0;
      this.down = ball.touching ? this.down + dt : this.down;
      if (this.rolling > 0 && (this.rolling -= dt) <= 0 && !this.holds && ball.touching) this.rise(this.speed * 0.85);
      else if (this.rolling <= 0 && hero.rolledByFall && this.down > AGILITY.up && ball.velocity.length() < 9) this.rise(ball.velocity.length());
    } else if (state !== 'walking') this.rolling = 0;
    this.before = hero.state;
  }

  /** On his feet, running. */
  private rise(speed: number): void {
    const { hero } = this.arena, { velocity } = hero.ball, heading = velocity.length() > 1 ? Math.atan2(velocity.x, velocity.z) : hero.walk.heading;
    this.rolling = 0;
    if (!hero.seize(feet)) return;
    hero.land();
    hero.walk.heading = heading;
    hero.character.velocity.set(Math.sin(heading), 0, Math.cos(heading)).multiplyScalar(Math.min(speed, 7.5));
    this.rest = AGILITY.rest;
  }
}
