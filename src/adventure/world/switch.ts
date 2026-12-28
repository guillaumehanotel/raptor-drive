import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Builder } from '../../architecture/mesh';
import { PAINT } from '../../architecture/parts';
import type { Arena } from '../../labs/contract';
import type { Belt, Mark } from '../tools/belt';
import type { Hitch, Winch } from '../tools/winch';
import { moving } from './skin';

export interface SwitchPlan {
  /** The foot of its post, or the wall behind it with `bare`. */
  at: THREE.Vector3;
  heading?: number;
  /** m, from `at` to the middle of the disc. */
  high?: number;
  radius?: number;
  /** No post: it hangs on something of the place. */
  bare?: boolean;
  /** It can be worked again: `onSwitch` is then told on and off. */
  again?: boolean;
  /** What works it from afar: anything, only his spines (by a bounce for example), or only the lasso. */
  by?: 'all' | 'spine' | 'pull';
  /** What the key says, when he stands next to it. Without it, the key does nothing there. */
  label?: string;
  onSwitch(on: boolean): void;
}
export interface Switch { on: boolean; readonly at: THREE.Vector3; readonly mark: Mark; set(on: boolean, quiet?: boolean): void }
const PULL = 220; // N, of the lasso

/** A disc on a hinge: a bullet, a spine, something thrown at it, a pull of the lasso, or his hand turn it over. */
export function switchAt({ arena, belt, winch }: { arena: Arena; belt: Belt; winch: Winch }, plan: SwitchPlan): Switch {
  const { at, heading = 0, high = 1.7, radius = 0.55, bare = false, again = false, label } = plan, middle = at.clone().setY(at.y + high), root = new THREE.Group();
  const post = new Builder().reseed(3), disc = new Builder().reseed(5);
  if (!bare) {
    post.box(0.7, 0.22, 0.7, { color: PAINT.stone, kind: 'stone', bevel: 0.06 });
    post.tube([[0, 0.1, -0.16], [0, high * 0.55, -0.2], [0, high + 0.05, -0.14]], (t) => 0.1 - 0.03 * t, 8, { color: PAINT.wood, kind: 'wood', wear: 0.2 });
  }
  post.at([0, high, 0], 0, () => { post.tube([[0, 0, -0.16], [0, 0, 0.02]], 0.07, 8, { color: PAINT.iron, kind: 'metal', ghost: true }); post.box(0.5, 0.1, 0.1, { color: PAINT.iron, kind: 'metal', bevel: 0.02, ghost: true }); });
  // Yellow with a red zigzag on one face, the turquoise fan of what works on the other.
  const face = (side: 1 | -1) => {
    disc.at([0, 0, 0], side > 0 ? 0 : Math.PI, () => {
      if (side > 0) for (let k = -1; k <= 1; k++) disc.at([0, k * radius * 0.52 - radius * 0.08, 0.045], 0, () => disc.slab([[-0.62, -0.1], [-0.31, 0.16], [0, -0.1], [0.31, 0.16], [0.62, -0.1], [0.62, 0.1], [0.31, 0.36], [0, 0.1], [-0.31, 0.36], [-0.62, 0.1]].map(([x, y]) => [x * radius * (k ? 0.95 : 1.25), y * radius * 0.75] as [number, number]), 0.025, { color: PAINT.red, kind: 'plain', bevel: 0.006, ghost: true }));
      else for (let k = -2; k <= 2; k++) disc.at([0, -radius * 0.5, 0.045], 0, () => disc.slab([[-0.05, 0.1], [0.05, 0.1], [0.14, 0.75], [0, 1.15], [-0.14, 0.75]].map(([x, y]) => [x * radius * 1.4, y * radius] as [number, number]), 0.02, { color: PAINT.chalk, kind: 'plain', bevel: 0.006, ghost: true }), 0, -k * 0.42);
    });
  };
  disc.at([0, 0, -0.045], 0, () => disc.slab(Array.from({ length: 26 }, (_, k) => [Math.cos((k / 26) * 6.2832) * radius, Math.sin((k / 26) * 6.2832) * radius] as [number, number]), 0.045, { color: PAINT.gold, kind: 'metal', bevel: 0.015 }));
  disc.at([0, 0, -0.06], 0, () => disc.slab(Array.from({ length: 26 }, (_, k) => [Math.cos((k / 26) * 6.2832) * radius * 0.98, Math.sin((k / 26) * 6.2832) * radius * 0.98] as [number, number]), 0.02, { color: PAINT.turquoise, kind: 'metal', bevel: 0.005 }));
  face(1); face(-1);
  const plate = moving(disc), stand = moving(post);
  plate.position.set(0, high, 0.1);
  root.add(stand, plate);
  root.position.copy(at);
  root.rotation.y = heading;
  arena.scene.add(root);
  middle.add(new THREE.Vector3(Math.sin(heading) * 0.1, 0, Math.cos(heading) * 0.1));
  const post0 = bare ? null : arena.world.createCollider(RAPIER.ColliderDesc.cylinder(high / 2, 0.16).setTranslation(at.x - Math.sin(heading) * 0.16, at.y + high / 2, at.z - Math.cos(heading) * 0.16));

  let angle = 0, rate = 0, wanted = 0, rest = 0;
  const one: Switch = {
    on: false, at: middle,
    mark: { kind: 'mark', at: middle, radius: radius + 0.12, collider: post0 ?? undefined, by: plan.by === 'spine' ? 'spine' : 'all', ready: () => rest <= 0 && (again || !one.on), struck: () => one.set(!one.on) },
    set(on, quiet = false) {
      if (on === one.on) return;
      one.on = on;
      wanted += Math.PI;
      rest = 0.6;
      if (quiet) { angle = wanted; return; }
      rate += 9;
      arena.sound.play('gun-metal-2', middle, 0.8, 60, 0.6);
      arena.sound.play('latch', middle, 0.6, 50, 0.7, 0.18);
      plan.onSwitch(on);
    },
  };
  if (plan.by !== 'pull') belt.aim(one.mark);
  const hitch: Hitch = { kind: 'loose', at: middle.clone(), name: 'au disque', grasp: 0.01, ready: () => rest <= 0 && (again || !one.on), pulled(force) { if (force > PULL && rest <= 0 && (again || !one.on)) { one.set(!one.on); if (winch.holding) winch.untie(winch.holding); } } };
  // Aimed at a little lower than the mark: near it one is shown or the other, never both on the same dot.
  if (plan.by !== 'pull') hitch.at.y -= radius * 0.6;
  winch.hitch(hitch);
  if (label) arena.actions.add({ at: middle, reach: 2.2, weight: 0.5, label, ready: () => rest <= 0 && (again || !one.on), run: () => one.set(!one.on) });
  arena.add({
    step(dt) { rest -= dt; },
    update(dt) { const h = Math.min(dt, 0.03); rate += (70 * (wanted - angle) - 6 * rate) * h; angle += rate * h; plate.rotation.y = angle; },
    dispose() { root.removeFromParent(); if (post0) arena.world.removeCollider(post0, true); winch.unhitch(hitch); belt.forget(one.mark); },
  });
  return one;
}
