import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Arena } from '../../labs/contract';
import { BODY, SEEN } from '../../player/character';
import type { Intent } from '../../player/locomotion';
import type { Hold } from '../../player/player';

export const CLIMB = {
  least: 0.07, stride: 1.25, high: 1.7, // m over his feet: the lip of a wall that holds him back, a ledge he climbs from the ground, one he catches in the air
  reach: 0.3, deep: 0.34, // m before him, m of flat ground needed
  push: 0.09, chest: 0.16, // s against the wall before he climbs, and over 0.85 m
  time: 0.17, slower: 0.17, // s, s per m
  keep: 0.75, // of the speed he came with
};
const HEAVY = 120; // kg: he does not climb on what would roll away, and what he can push he pushes: a jump tells that he wants to be on it
const FEELERS = [0.05, 0.3, 0.75, 1.15, 1.5]; // m over his feet
const { EXCLUDE_SENSORS } = RAPIER.QueryFilterFlags;
const ease = (t: number) => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** Over what stands in his way: he only has to walk, or jump, towards it. */
export class Climb implements Hold {
  readonly pose = 'climb';
  readonly line = new THREE.Vector3(0, 1, 0);
  on = true;
  progress = 0;
  private time = 1;
  private pushing = 0;
  private speed = 0;
  private back = 0; // m he leans away from the wall, to pass a cornice
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private readonly ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  private readonly firm = (other: RAPIER.Collider) => { const body = other.parent(); return !body?.isDynamic() || (body.mass() > HEAVY && !this.arena.hero.character.grounded); };

  constructor(private readonly arena: Arena) { arena.hero.character.steepSlips = true; arena.add({ step: (dt) => this.watch(dt) }); }

  private watch(dt: number): void {
    const { hero } = this.arena, { character, walk, intent } = hero;
    // Thrown at a roof he missed by a hand: he takes its edge.
    const flies = hero.state === 'thrown' || hero.state === 'gliding';
    if (!this.on || !(hero.state === 'walking' ? walk.wanted >= 1 : flies && Math.hypot(intent.x, intent.y) > 0.3) || hero.tug || intent.slow) { this.pushing = 0; return; }
    const { at, velocity, grounded } = character;
    if (!grounded && velocity.y > 3.2) return; // still going up: he may pass over it
    const top = this.ledge(grounded ? CLIMB.stride : CLIMB.high);
    if (top === null) { this.pushing = 0; return; }
    if (grounded && (Math.hypot(character.real.x, character.real.z) > 0.5 * walk.wanted || (this.pushing += dt) < (top - at.y > 0.85 ? CLIMB.chest : CLIMB.push))) return;
    this.pushing = 0;
    this.speed = Math.max(2, Math.hypot(velocity.x, velocity.z));
    this.time = CLIMB.time + CLIMB.slower * (top - at.y);
    this.progress = 0;
    this.from.copy(at);
    if (hero.seize(this)) hero.effects.say('cloth', at, 0.25, 1.1);
  }

  /** Height of the edge before him, and `to` on it, or null. */
  private ledge(most: number): number | null {
    const { ray, to, arena: { hero, world } } = this, { at, collider } = hero.character, sin = Math.sin(hero.walk.heading), cos = Math.cos(hero.walk.heading);
    let far = -1;
    for (const h of FEELERS) {
      if (h > most) break;
      ray.origin.x = at.x; ray.origin.y = at.y + h; ray.origin.z = at.z;
      ray.dir.x = sin; ray.dir.y = 0; ray.dir.z = cos;
      const hit = world.castRayAndGetNormal(ray, BODY.radius + CLIMB.reach, true, EXCLUDE_SENSORS, SEEN, collider, undefined, this.firm);
      if (hit && hit.normal.x * sin + hit.normal.z * cos < -0.6 && Math.abs(hit.normal.y) < 0.4) { far = hit.timeOfImpact; break; }
    }
    if (far < 0) return null;
    to.set(at.x + sin * (far + CLIMB.deep), 0, at.z + cos * (far + CLIMB.deep));
    ray.origin.x = to.x; ray.origin.y = at.y + most + 0.02; ray.origin.z = to.z;
    ray.dir.x = 0; ray.dir.y = -1; ray.dir.z = 0;
    const ground = world.castRayAndGetNormal(ray, most, true, EXCLUDE_SENSORS, SEEN, collider, undefined, this.firm);
    if (!ground || ground.timeOfImpact < 0.01 || ground.normal.y < 0.75) return null;
    to.y = ray.origin.y - ground.timeOfImpact + 0.03;
    // What sticks out under the edge: he goes round it.
    this.back = 0;
    ray.dir.x = sin; ray.dir.y = 0; ray.dir.z = cos; ray.origin.x = at.x - 0.5 * sin; ray.origin.z = at.z - 0.5 * cos;
    for (const under of [0.1, 0.25, 0.4]) {
      if ((ray.origin.y = to.y - under) < at.y + 0.3) break;
      const lip = world.castRay(ray, 0.5 + BODY.radius + CLIMB.reach, true, EXCLUDE_SENSORS, SEEN, collider, undefined, this.firm);
      if (lip) this.back = Math.max(this.back, Math.min(0.45, BODY.radius + 0.05 - (lip.timeOfImpact - 0.5)));
    }
    if (to.y - at.y < CLIMB.least || !hero.character.fits(to)) return null;
    return to.y;
  }

  step(_intent: Intent, _yaw: number, dt: number): void {
    const { from, to, arena: { hero } } = this, { at, velocity } = hero.character;
    this.progress += dt / this.time;
    const t = this.progress, up = ease(t / 0.62), on = ease((t - 0.4) / 0.6), away = this.back * Math.min(1, t / 0.12) * (1 - on), sin = Math.sin(hero.walk.heading), cos = Math.cos(hero.walk.heading);
    if (t >= 1) {
      hero.land();
      velocity.set(Math.sin(hero.walk.heading), 0, Math.cos(hero.walk.heading)).multiplyScalar(this.speed * CLIMB.keep);
      hero.effects.land(at, 3);
      return;
    }
    velocity.set(from.x + (to.x - from.x) * on - away * sin - at.x, from.y + (to.y - from.y) * up + 0.04 - at.y, from.z + (to.z - from.z) * on - away * cos - at.z).divideScalar(dt).clampLength(0, 12);
  }
  dropped(): void {}
}
