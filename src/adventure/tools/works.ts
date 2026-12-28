import * as THREE from 'three';
import type { Arena } from '../../labs/contract';

/** A wheel turned for as long as the key is held. Released, it stays where it is. */
export class Valve {
  /** 0 closed, 1 open. */
  open = 0;
  private wanted = 1;
  private left = 0;

  constructor(private readonly arena: Arena, private readonly wheel: THREE.Object3D, at: THREE.Vector3, private readonly change: (open: number) => void, time = 2.6, turns = 2.5) {
    arena.actions.add({ at, reach: 1.7, weight: 0.4, label: () => (this.wanted ? 'Ouvrir la vanne' : 'Fermer la vanne'), run() {}, during: (dt) => { this.left = 0.12; this.turn(dt / time); } });
    arena.add({ update: (dt) => {
      const { guard } = arena.hero.animator, busy = (this.left -= dt) > 0;
      if (busy) { guard.push = Math.max(guard.push ?? 0, 0.8); arena.sound.loop('valve', 'creak', at, 0.3, 18, 0.7 + 0.3 * this.open); }
      else if (this.open === this.wanted) this.wanted = 1 - this.wanted;
      wheel.rotation.z = this.open * turns * Math.PI * 2;
    } });
  }
  private turn(part: number): void {
    const next = THREE.MathUtils.clamp(this.open + (this.wanted ? part : -part), 0, 1);
    if (next === this.open) return;
    this.open = next;
    if (next === this.wanted) this.arena.sound.play('latch', null, 0.4, 20, 0.7);
    this.change(next);
  }
  set(open: number): void { this.open = open; this.wanted = open < 1 ? 1 : 0; this.change(open); }
}

/** On, off. */
export class Lever {
  on = false;
  private angle = 0;
  constructor(private readonly arena: Arena, private readonly stick: THREE.Object3D, private readonly at: THREE.Vector3, private readonly label: () => string, private readonly change: (on: boolean) => void) {
    arena.actions.add({ at, reach: 1.7, weight: 0.4, label, run: () => this.set(!this.on) });
    arena.add({ update: (dt) => { this.angle += (Number(this.on) - this.angle) * (1 - Math.exp(-14 * dt)); stick.rotation.x = 0.7 - 1.4 * this.angle; } });
  }
  set(on: boolean): void {
    if (on === this.on) return;
    this.on = on;
    this.arena.sound.play('latch', this.at, 0.6, 24, on ? 0.8 : 1);
    this.change(on);
  }
}

/** A look at something: one line, said by the place. */
export function inspect(arena: Arena, at: THREE.Vector3, text: string | (() => string), reach = 1.9): void {
  arena.actions.add({ at, reach, label: 'Regarder', run: () => arena.say(typeof text === 'string' ? text : text(), 5) });
}
