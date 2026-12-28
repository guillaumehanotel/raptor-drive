import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Arena } from '../../labs/contract';
import { SEEN } from '../../player/character';
import type { Intent } from '../../player/locomotion';
import type { Hold } from '../../player/player';
import { GRAVITY } from '../../vehicle';
import type { Belt, Target, Tool } from './belt';
import { RopeLine } from './line';

/** Everything that decides how the grapple feels. The panel of the lab writes here. */
export const GRAPPLE = {
  reach: 26, flight: 78, // m, m/s of the hook
  shortest: 1.7, clearance: 0.6, // m of rope at least, m under his feet at the lowest of the swing
  haul: 10, reel: 6.5, // m/s: when it catches, then while the trigger is held
  tug: 4.5, // m/s towards the ring when it catches
  pump: 9, drag: 0.03, most: 23, // m/s² of the legs, 1/s, m/s
  stretch: 0, // 0 = a cable, 1 = a rubber band
  hop: 3.4, // m/s up when he lets go
  fling: 3.2, // m/s more along his way, let go on the rise: the whole reason to wait for it
  keep: 0.92, // of the speed he came with, turned along the swing when the rope goes taut
  straighten: 1.2, // 1/s: what goes round the ring dies out
  zip: 14, // m/s, all the way to a perch
};
const GRIP = 1.28; // m from his feet to his hands
const STUCK = 0.3; // m of rope asked over what the walls allow
const SLACK = 0.03;
const { EXCLUDE_SENSORS } = RAPIER.QueryFilterFlags;
const HOOK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2"/><path d="M12 6.5V20M5 12.5c0 4.5 3 7.5 7 7.5s7-3 7-7.5M5 12.5l-2 2.6M5 12.5l2.8 1.8M19 12.5l2 2.6M19 12.5l-2.8 1.8"/></svg>';

type Phase = 'idle' | 'shot' | 'hung' | 'back';

/**
 * A hook thrown at a ring, and Pete at the end of its rope. His body is moved by its velocity (src/player/character.ts): the rope
 * is a distance he may not exceed, taken from that velocity before he moves. The walls then have their say.
 */
export class Grapple implements Tool, Hold {
  readonly takes = 'anchor';
  readonly icon = HOOK;
  readonly pose = 'hang';
  readonly line = new THREE.Vector3(0, 1, 0);
  on = true;
  phase: Phase = 'idle';
  target: Target | null = null;
  /** m of rope out. */
  length = 0;
  /** What it was when he let go, m/s: for the panel and the tests. */
  released = 0;
  /** m/s² that the rope holds. */
  load = 0;
  taut = false;
  /** Asked when he lets go of a ring, or when a rope brings him somewhere. */
  onRelease: () => void = () => {};
  private wanted = 0;
  private held = false;
  private since = 0;
  private ground = 0; // s with his feet on it
  private hopping = false;
  private caught = false; // the rope has pulled at least once
  private readonly meant = new THREE.Vector3(); // his velocity before the walls had their say
  private readonly hook = new THREE.Vector3();
  private readonly hookBefore = new THREE.Vector3();
  private readonly aim = new THREE.Vector3();
  private readonly hand = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly drawn = new THREE.Vector3();
  private readonly rope: RopeLine;
  private readonly model: THREE.Group;
  private readonly down = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });

  constructor(private readonly belt: Belt, private readonly arena: Arena = belt.arena) {
    belt.add(this);
    this.rope = new RopeLine(arena.scene, (x, z) => arena.terrain.height(x, z));
    this.model = hookModel();
    this.model.visible = false;
    arena.scene.add(this.model);
    arena.add({ step: (dt) => this.travel(dt), update: (dt, alpha) => this.update(dt, alpha), dispose: () => this.dispose() });
  }

  get reach(): number { return GRAPPLE.reach; }
  get busy(): boolean { return this.phase === 'shot' || this.phase === 'hung'; }

  fire(target: Target | null): void {
    const { arena: { hero, sound, camera }, aim, hook } = this;
    if (target) aim.copy(target.at);
    else camera.getWorldDirection(aim).multiplyScalar(0.6 * GRAPPLE.reach).add(camera.position);
    this.leave();
    this.target = target;
    this.phase = 'shot';
    this.since = 0;
    this.handAt(hook);
    this.hookBefore.copy(hook);
    this.rope.wave = 0.35;
    if (hero.state === 'walking' && target) hero.walk.heading = Math.atan2(aim.x - hero.position.x, aim.z - hero.position.z);
    sound.play('whoosh', null, 0.34, 20, 1.7);
  }

  squeeze(held: boolean, tapped: boolean): void {
    this.held = held;
    if (this.phase !== 'hung' || !tapped) return;
    const { aimed } = this.belt;
    if (aimed && aimed !== this.target) this.fire(aimed); // from one ring to the next
  }

  /** From the feet of the simulation, not of the picture. */
  private handAt(target: THREE.Vector3): THREE.Vector3 { const { at } = this.arena.hero.character; return target.set(at.x, at.y + GRIP, at.z); }

  /** Before the player moves: the hook flies, or the ring moves. */
  private travel(dt: number): void {
    const { hook, hookBefore, aim, target, way, arena: { hero, sound } } = this;
    if (this.phase === 'idle') return;
    this.since += dt;
    if (target && !this.belt.targets.has(target)) { this.drop(); return; }
    if (target) aim.copy(target.at);
    if (this.phase === 'hung') { hookBefore.copy(hook); hook.copy(aim); return; }
    hookBefore.copy(hook);
    const goal = this.phase === 'back' ? this.handAt(this.hand) : aim;
    way.copy(goal).sub(hook);
    const far = way.length(), step = GRAPPLE.flight * (this.phase === 'back' ? 1.4 : 1) * dt;
    if (far > step) { hook.addScaledVector(way, step / far); return; }
    hook.copy(goal);
    if (this.phase === 'back') { this.phase = 'idle'; return; }
    if (!target || !hero.afoot || !hero.seize(this)) { this.phase = 'back'; return; }
    sound.play('latch', hook, 0.6, 26, 0.8);
    sound.play('gun-metal-2', hook, 0.25, 26, 1.3);
    this.catch();
  }

  private catch(): void {
    const { hero } = this.arena, { character, walk } = hero, { velocity } = character, { target, line } = this;
    this.phase = 'hung';
    this.belt.taken = target;
    this.since = this.ground = 0;
    this.hopping = this.caught = false;
    velocity.add(character.carry);
    character.carry.set(0, 0, 0);
    line.copy(this.hook).sub(this.handAt(this.hand));
    this.length = line.length();
    this.wanted = target!.perch ? 0 : Math.max(GRAPPLE.shortest, Math.min(this.length, this.room()));
    velocity.addScaledVector(line, GRAPPLE.tug / Math.max(1, this.length));
    velocity.y = Math.max(velocity.y, Math.min(2.5, velocity.y + 5)); // off the ground, but a fall is speed to swing with
    walk.heading = Math.atan2(line.x, line.z);
    this.rope.wave = 0.12;
    hero.jolt = Math.max(hero.jolt, 0.35);
  }

  /** m of rope with which he does not touch the ground on his way: looked for under the ring and on both sides of it. */
  private room(): number {
    const { hook, line, down, arena: { world, hero, terrain } } = this, flat = Math.hypot(line.x, line.z) || 1, reach = Math.min(6, 0.6 * flat);
    let low = 60;
    for (let i = -2; i <= 2; i++) {
      const x = hook.x + (line.x / flat) * reach * i * 0.5, z = hook.z + (line.z / flat) * reach * i * 0.5;
      down.origin.x = x; down.origin.z = z; down.origin.y = hook.y - 1.4;
      const hit = world.castRay(down, 60, true, EXCLUDE_SENSORS, SEEN, hero.character.collider, this.target?.body);
      low = Math.min(low, hit ? 1.4 + hit.timeOfImpact : hook.y - terrain.height(x, z));
    }
    return low - GRIP - GRAPPLE.clearance;
  }

  /** What he does at the end of it. Called by the player instead of his legs. */
  step(intent: Intent, yaw: number, dt: number): void {
    const { arena: { hero }, line, hand, hook, target, meant } = this, { character, walk } = hero, { velocity } = character;
    if (!target) { hero.fly(); return; }
    if (intent.jump) { this.release(); return; }
    // A wall has taken some of his speed: what he really did is what he keeps, and he pushes himself off with his feet.
    if (this.since > 1.5 * dt && character.real.distanceToSquared(meant) > 0.6) {
      const nx = character.real.x - meant.x, nz = character.real.z - meant.z, hard = Math.hypot(nx, nz);
      velocity.copy(character.real);
      if (hard > 2.5) { velocity.x += (nx / hard) * Math.min(3, 0.35 * hard); velocity.z += (nz / hard) * Math.min(3, 0.35 * hard); hero.effects.say('thud', character.at, Math.min(0.4, 0.04 * hard), 1.2); hero.jolt = Math.max(hero.jolt, 0.03 * hard); }
    }
    this.handAt(hand);
    line.copy(hook).sub(hand);
    if (target.perch) { this.zip(target.perch, dt, target.drift); meant.copy(velocity); return; }

    const far = line.length();
    if (this.held) this.wanted = Math.max(GRAPPLE.shortest, Math.min(this.wanted, this.length) - GRAPPLE.reel * dt);
    if (this.length > this.wanted) this.length = Math.max(this.wanted, this.length - (this.held && this.since > 0.8 ? GRAPPLE.reel : GRAPPLE.haul) * dt);
    // On his way down the first time, no loop of rope that would stop him dead at the bottom.
    if (this.since < 1.6 && velocity.y < 0) this.length = Math.min(this.length, Math.max(GRAPPLE.shortest, far));
    this.length = Math.max(this.length, far - STUCK);

    velocity.y -= GRAVITY * dt;
    velocity.multiplyScalar(1 - GRAPPLE.drag * dt);
    // His legs push along the swing, never up the rope.
    const nx = line.x / far, ny = line.y / far, nz = line.z / far, sin = Math.sin(yaw), cos = Math.cos(yaw);
    let wx = sin * intent.y - cos * intent.x, wz = cos * intent.y + sin * intent.x;
    const along = wx * nx + wz * nz, wy = -ny * along;
    wx -= nx * along; wz -= nz * along;
    if (velocity.length() < GRAPPLE.most || velocity.x * wx + velocity.z * wz < 0) { velocity.x += wx * GRAPPLE.pump * dt; velocity.y += wy * GRAPPLE.pump * dt; velocity.z += wz * GRAPPLE.pump * dt; }

    // Taken a little from the side, a swing turns into a merry-go-round he cannot leave the right way: what goes round the ring dies out, unless he asks for it.
    const flatLine = Math.hypot(line.x, line.z);
    if (flatLine > 0.8) {
      const tx = line.z / flatLine, tz = -line.x / flatLine, round = velocity.x * tx + velocity.z * tz;
      if ((wx * tx + wz * tz) * round <= 0.35 * Math.abs(round)) { const less = round * (1 - Math.exp(-GRAPPLE.straighten * dt)); velocity.x -= tx * less; velocity.z -= tz * less; }
    }

    // Where he would be, from where the ring will be: what exceeds the rope is taken back.
    const px = hook.x - hand.x - velocity.x * dt, py = hook.y - hand.y - velocity.y * dt, pz = hook.z - hand.z - velocity.z * dt, d = Math.hypot(px, py, pz), over = d - this.length;
    this.taut = over > -SLACK;
    this.load = 0;
    const came = velocity.length();
    if (over > 0) {
      const share = GRAPPLE.stretch > 0.01 ? 10 ** (-0.9 - 1.1 * GRAPPLE.stretch) : 1, k = (over / dt) * share / d;
      velocity.x += px * k; velocity.y += py * k; velocity.z += pz * k;
      this.load = (over / dt / dt) * share;
      if (share < 1) { const out = -(velocity.x * px + velocity.y * py + velocity.z * pz) / d; if (out > 0) { const calm = (0.06 * out) / d; velocity.x += px * calm; velocity.y += py * calm; velocity.z += pz * calm; } }
    }
    // The first pull of the rope turns a fall, or a car at full speed, into a swing.
    if (over > 0 && !this.caught) { this.caught = true; const goes = velocity.length(), wanted = Math.min(GRAPPLE.keep * came, GRAPPLE.most); if (goes > 2 && (goes < wanted || goes > GRAPPLE.most)) velocity.multiplyScalar(wanted / goes); }
    meant.copy(velocity);
    // He faces the way he swings, and keeps facing it on the way back.
    const flat = Math.hypot(velocity.x, velocity.z);
    if (flat > 2 && velocity.x * Math.sin(walk.heading) + velocity.z * Math.cos(walk.heading) > -0.25 * flat) walk.toward(Math.atan2(velocity.x, velocity.z), 5, dt);

    // Standing under the ring with a rope too long to lift him: he is on his feet again.
    this.ground = character.grounded ? this.ground + dt : 0;
    if (this.ground > 0.3 && this.since > 0.7 && this.length <= this.wanted + 0.05) { this.drop(); hero.land(); }
  }

  /** Straight to the edge, up along it, then onto it. */
  private zip(perch: THREE.Vector3, dt: number, drift?: THREE.Vector3): void {
    const { arena: { hero }, line } = this, { character, walk } = hero, { velocity, at } = character, dx = perch.x - at.x, dz = perch.z - at.z, flat = Math.hypot(dx, dz);
    this.length = line.length();
    this.taut = true;
    this.hopping ||= this.length < 1.5 || (at.y > perch.y + 0.1 && flat < 3);
    if (this.hopping) {
      const above = at.y - perch.y;
      if (above < 0.12) velocity.set(velocity.x * 0.8, 7, velocity.z * 0.8);
      else {
        const go = Math.min(6.5, 5 + flat);
        velocity.set((dx / Math.max(0.05, flat)) * go, THREE.MathUtils.clamp(velocity.y - GRAVITY * dt, -4, 2.4), (dz / Math.max(0.05, flat)) * go);
        if (flat < (drift ? 0.22 : 0.8) || character.grounded) { if (drift) { velocity.x = drift.x; velocity.z = drift.z; } this.finish(); hero.land(); return; }
      }
    } else {
      const speed = Math.min(GRAPPLE.zip, velocity.length() + 60 * dt);
      velocity.copy(line).multiplyScalar(speed / this.length);
      // Along the wall and not into it.
      if (this.since > 0.2 && character.real.lengthSq() < 1) velocity.y = 6;
    }
    if (flat > 0.5) walk.toward(Math.atan2(dx, dz), 12, dt);
    if (this.since > 3.5) this.release();
  }

  /** Lets go: everything he has, and a kick of the legs. */
  release(): void {
    const { hero, sound } = this.arena, { velocity } = hero.character;
    if (this.phase !== 'hung') { this.leave(); return; }
    const speed = velocity.length();
    if (speed > 6 && velocity.y > -1) velocity.multiplyScalar(1 + (GRAPPLE.fling * THREE.MathUtils.clamp((velocity.y + 1) / 4, 0, 1)) / speed);
    velocity.y += GRAPPLE.hop * THREE.MathUtils.clamp(1 + velocity.y / 6, 0.4, 1);
    this.released = velocity.length();
    this.finish();
    hero.fly();
    sound.play('cloth', null, 0.3, 20, 1.2);
    this.onRelease();
  }

  /** The hook comes back by itself. */
  private finish(): void {
    this.belt.taken = null;
    this.phase = 'back';
    this.target = null;
    this.taut = this.held = false;
    this.load = 0;
  }

  /** Without a word: he was hanging, he is not any more. */
  private leave(): void {
    if (this.phase !== 'hung') return;
    this.finish();
    this.arena.hero.fly();
  }
  drop(): void { if (this.phase === 'hung') this.leave(); else if (this.phase === 'shot') this.phase = 'back'; }
  /** The player is elsewhere. */
  dropped(): void { if (this.phase === 'hung') this.finish(); }

  update(dt: number, alpha: number): void {
    const { rope, model, drawn, hookBefore, hook, hand, arena: { hero, sound } } = this;
    model.visible = this.phase !== 'idle';
    if (this.phase === 'idle') { rope.hide(); return; }
    drawn.lerpVectors(hookBefore, hook, alpha);
    const { hand_R } = hero.figure.bones;
    hand_R.updateWorldMatrix(true, false);
    hand.setFromMatrixPosition(hand_R.matrixWorld);
    const straight = hand.distanceTo(drawn);
    rope.draw(hand, drawn, this.phase === 'hung' && !this.taut ? Math.max(straight, this.length) : straight * (this.phase === 'hung' ? 1 : 1.02), 0, dt);
    model.position.copy(drawn);
    model.quaternion.setFromUnitVectors(UP, this.way.copy(hand).sub(drawn).normalize());
    if (this.phase !== 'hung') return;
    const speed = hero.velocity.length();
    sound.loop('grapple wind', 'sail', null, 0.24 * Math.min(1, speed / 16), 20, 0.8 + speed / 30);
    if (this.length > this.wanted + 0.05 && !this.target?.perch) sound.loop('grapple reel', 'whirr', null, 0.12, 20, 1.6);
  }

  dispose(): void { this.drop(); this.rope.dispose(); this.arena.scene.remove(this.model); }
}
const UP = new THREE.Vector3(0, 1, 0);

/** Three bent fingers on a shank, its point down. */
function hookModel(): THREE.Group {
  const group = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ name: 'Grappin', color: 0x8b8f91, metalness: 0.55, roughness: 0.45 });
  const finger = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.16, 0), new THREE.Vector3(0.07, -0.19, 0), new THREE.Vector3(0.13, -0.11, 0), new THREE.Vector3(0.14, -0.03, 0)]), 8, 0.012, 5);
  for (let i = 0; i < 3; i++) { const one = new THREE.Mesh(finger, steel); one.rotation.y = (i * Math.PI * 2) / 3; one.castShadow = true; group.add(one); }
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.18, 6).translate(0, -0.08, 0), steel));
  return group;
}
