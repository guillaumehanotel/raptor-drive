import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import lassoIcon from '@tabler/icons/outline/lasso.svg?raw';
import type { Action } from '../../labs/actions';
import type { Arena } from '../../labs/contract';
import { type Belt, place, type Target, type Tool } from './belt';
import { RopeLine } from './line';

/** Everything that decides how the ropes pull. The panel of the lab writes here. */
export const WINCH = {
  throw: 13, flight: 34, // m of the lasso, m/s of its loop
  cable: 28, // m on the drum
  hand: 2.4, reel: 1.4, // m/s, pulled in by hand, by the motor
  arm: 1900, motor: 15000, // N
  hemp: 9000, steel: 26000, // N they bear
  firm: 3, calm: 0.8, // Hz and damping of the pull: low = a rubber band
  snap: 0.07, // s over what it bears
  tap: 0.22, // s: a shorter press lets the lasso go
};

/** Where a rope can be made fast: a crate, a wreck, a post, a vehicle. */
export interface Hitch extends Target {
  /** « Attacher … ». */
  name: string;
  /** Only by hand: the lasso does not go for it. */
  shy?: boolean;
  /** m from his feet where the key works. */
  grasp?: number;
  /** A drum of cable with a motor. */
  drum?: boolean;
  /** Something alive: it gives before the rope breaks. */
  supple?: boolean;
  /** N, at each step where something pulls it. */
  pulled?(force: number, way: THREE.Vector3): void;
}

/** One end: a hitch, or the hand of Pete. */
interface End { hitch: Hitch | null; readonly at: THREE.Vector3; readonly before: THREE.Vector3 }

export class Tie {
  length = 0;
  /** N, during the last step. */
  tension = 0;
  /** Of what it bears, 0..1, eased for the eye. */
  strain = 0;
  over = 0; // s over it
  reeling = 0; // s left of the motor
  constructor(readonly a: End, readonly b: End, readonly line: RopeLine, readonly bears: number) {}
  get held(): boolean { return !this.a.hitch || !this.b.hitch; }
}
interface Tail { line: RopeLine; from: End; tip: THREE.Vector3; fall: number; left: number; length: number }

const GRIP = 0.85; // m over his feet
const ORIGIN = { x: 0, y: 0, z: 0 };

/**
 * Ropes between two things. A spring that only pulls, solved for where the two ends will be: as steady as the rope joint of Rapier,
 * and it says how much it pulls, which that joint does not (docs/aventure/lots/tools.md).
 */
export class Winch implements Tool {
  readonly takes = 'loose';
  readonly icon = lassoIcon;
  readonly ties = new Set<Tie>();
  /** Told what broke. */
  onSnap: (tie: Tie) => void = () => {};
  /** What breaks is multiplied by it. */
  strength = 1;
  private enabled = true;
  private readonly hitches = new Map<Hitch, Action>();
  private readonly tails: Tail[] = [];
  private flying: { hitch: Hitch; loop: THREE.Vector3; before: THREE.Vector3; line: RopeLine } | null = null;
  private inHand: Tie | null = null;
  private pressed = -1; // s the trigger has been down
  private pulling = false;
  private readonly way = new THREE.Vector3();
  private readonly spare = new THREE.Vector3();
  private readonly hand = new THREE.Vector3();
  private readonly gauge = document.createElement('div');
  private readonly bar = document.createElement('i');
  private readonly tug = (velocity: THREE.Vector3) => this.hinder(velocity);

  constructor(private readonly belt: Belt, private readonly arena: Arena = belt.arena) {
    belt.add(this);
    this.gauge.id = 'strain';
    this.gauge.innerHTML = lassoIcon;
    this.gauge.append(this.bar);
    this.gauge.hidden = true;
    document.body.append(this.gauge);
    arena.add({ step: (dt) => this.pull(dt), after: () => this.follow(), update: (dt, alpha) => this.draw(dt, alpha), dispose: () => this.dispose() });
    // From the seat, the motor is at hand wherever the hook of the vehicle is.
    arena.actions.add({ at: arena.focus, reach: 1, who: 'vehicle', label: 'Enrouler', ready: () => this.driven() !== null, run() {}, during: () => { this.driven()!.reeling = 0.1; } });
  }

  get reach(): number { return WINCH.throw; }
  get on(): boolean { return this.enabled; }
  set on(yes: boolean) { this.enabled = yes; if (!yes) this.clear(); }
  get busy(): boolean { return !!this.flying || !!this.inHand; }
  /** The rope he holds. */
  get holding(): Tie | null { return this.inHand; }

  /** Somewhere a rope can be tied: the lasso takes it, and the key offers to do and undo. */
  hitch(hitch: Hitch): Hitch {
    if (!hitch.shy) this.belt.aim(hitch);
    this.hitches.set(hitch, this.arena.actions.add({
      at: hitch.at, reach: hitch.grasp ?? (hitch.drum ? 2.3 : 1.9), weight: 0.35, ready: () => this.enabled && this.offer(hitch) !== '', label: () => this.offer(hitch), run: () => this.handle(hitch),
      ...(hitch.drum ? { during: () => this.handle(hitch) } : null),
    }));
    return hitch;
  }
  unhitch(hitch: Hitch): void {
    for (const tie of [...this.ties]) if (tie.a.hitch === hitch || tie.b.hitch === hitch) this.untie(tie);
    this.belt.forget(hitch);
    const action = this.hitches.get(hitch);
    if (action) this.arena.actions.remove(action);
    this.hitches.delete(hitch);
  }

  private at(hitch: Hitch): Tie | undefined { for (const tie of this.ties) if (tie.a.hitch === hitch || tie.b.hitch === hitch) return tie; }
  private driven(): Tie | null { for (const tie of this.ties) if (tie.a.hitch?.drum && tie.b.hitch) return tie; return null; }

  /** What the key does at this place, or nothing. */
  private offer(hitch: Hitch): string {
    const { inHand } = this, tie = this.at(hitch);
    if (inHand) return tie === inHand ? (hitch.drum ? 'Ranger le câble' : '') : tie && hitch.drum ? '' : `Attacher ${hitch.name}`;
    if (tie) return hitch.drum ? 'Enrouler' : 'Décrocher';
    return hitch.drum ? 'Prendre le câble' : '';
  }

  private handle(hitch: Hitch): void {
    const { inHand } = this, tie = this.at(hitch), motor = !inHand && tie && hitch.drum;
    // A press that winds is spent: when the load comes free under it, he does not take the cable again without having asked.
    if (motor) { tie.reeling = 0.1; this.servedAt = performance.now(); this.servedIn = this.images; return; }
    if (hitch.drum) { // one press, not each image
      const now = performance.now(), fresh = now - this.servedAt > 250 && this.images - this.servedIn > 2; // the clock alone would take an image that froze for a key let go
      this.servedAt = now; this.servedIn = this.images;
      if (!fresh) return;
    }
    const { sound, hero } = this.arena;
    if (inHand && tie === inHand) this.untie(inHand);
    else if (inHand) { this.take(null); this.join(inHand, hitch); sound.play('latch', hitch.at, 0.5, 20, 0.9); }
    else if (tie) { this.untie(tie); sound.play('latch', hitch.at, 0.4, 20, 1.2); }
    else if (hitch.drum) { this.take(this.tie(hitch, null, WINCH.steel, 0.8)); sound.play('latch', hitch.at, 0.4, 20, 1); }
    hero.animator.gesture = -1;
  }
  private servedAt = 0;
  private servedIn = -9;
  private images = 0;

  /** A rope from one thing to another, or to his hand. Also for a place that wants one already tied. */
  tie(from: Hitch, to: Hitch | null, bears: number = WINCH.hemp, slack = 0.15): Tie {
    const end = (hitch: Hitch | null): End => ({ hitch, at: new THREE.Vector3(), before: new THREE.Vector3() });
    const tie = new Tie(end(from), end(to), new RopeLine(this.arena.scene, (x, z) => this.arena.terrain.height(x, z), bears > WINCH.hemp ? 0.8 : 1.15), bears);
    if (bears > WINCH.hemp) { tie.line.mesh.material.map = null; tie.line.color.set('#34383b'); }
    this.locate(tie.a); this.locate(tie.b);
    tie.a.before.copy(tie.a.at); tie.b.before.copy(tie.b.at);
    tie.length = tie.a.at.distanceTo(tie.b.at) + slack;
    this.ties.add(tie);
    return tie;
  }

  private join(tie: Tie, hitch: Hitch): void {
    // The drum is always the first end: it is the one that winds.
    const free = tie.a.hitch ? tie.b : tie.a;
    free.hitch = hitch;
    if (hitch.drum) { const { a } = tie, other = a.hitch; a.hitch = hitch; tie.b.hitch = other; }
    for (const one of [tie.a, tie.b]) { this.locate(one); one.before.copy(one.at); }
    tie.length = tie.a.at.distanceTo(tie.b.at) + 0.1;
  }

  untie(tie: Tie): void {
    if (this.inHand === tie) this.take(null);
    if (this.ties.delete(tie)) tie.line.dispose();
  }
  /** Everything loose again. */
  clear(): void {
    this.land();
    for (const tie of [...this.ties]) this.untie(tie);
  }

  private take(tie: Tie | null): void {
    const { hero } = this.arena;
    this.inHand = tie;
    this.pressed = -1;
    this.pulling = false;
    if (tie) hero.tug = this.tug; else if (hero.tug === this.tug) hero.tug = null;
  }

  // --- The lasso --------------------------------------------------------------------------------------------------

  fire(target: Target | null): void {
    if (!target || this.arena.hero.state !== 'walking') return;
    const { hero, sound, scene, terrain } = this.arena, loop = this.handAt(new THREE.Vector3());
    hero.walk.heading = Math.atan2(target.at.x - loop.x, target.at.z - loop.z);
    this.flying = { hitch: target as Hitch, loop, before: loop.clone(), line: new RopeLine(scene, (x, z) => terrain.height(x, z), 1.15) };
    this.flying.line.wave = 0.5;
    sound.play('whoosh', null, 0.3, 20, 1.3);
  }
  private land(): void { this.flying?.line.dispose(); this.flying = null; }

  squeeze(held: boolean, tapped: boolean): void {
    if (!this.inHand) return;
    if (tapped) this.pressed = 0;
    else if (held && this.pressed < 0) this.pressed = WINCH.tap; // pressed since the loop was in the air: he pulls as soon as it holds, and letting go is no tap
    if (!held && this.pressed >= 0) {
      const short = this.pressed < WINCH.tap;
      this.pressed = -1;
      if (short) { this.untie(this.inHand); this.arena.sound.play('cloth', null, 0.25, 20, 1.3); return; }
    }
    this.pulling = held && this.pressed >= WINCH.tap;
  }

  private handAt(target: THREE.Vector3): THREE.Vector3 { const { at } = this.arena.hero.character; return target.set(at.x, at.y + GRIP, at.z); }
  private locate(end: End): void {
    const { hitch, at } = end;
    if (!hitch) this.handAt(at);
    else if (hitch.body && hitch.local) place(hitch.body, hitch.local, at);
    else at.copy(hitch.at);
  }

  // --- Each step --------------------------------------------------------------------------------------------------

  private pull(dt: number): void {
    const { hero, sound } = this.arena, { flying, way } = this;
    for (const hitch of this.hitches.keys()) if (hitch.body && hitch.local) place(hitch.body, hitch.local, hitch.at);
    if (this.pressed >= 0) this.pressed += dt;
    if (flying) {
      flying.before.copy(flying.loop);
      const far = way.copy(flying.hitch.at).sub(flying.loop).length(), step = WINCH.flight * dt;
      if (hero.state !== 'walking') this.land();
      else if (far > step) flying.loop.addScaledVector(way, step / far);
      else {
        this.land();
        this.take(this.tie(flying.hitch, null));
        sound.play('thud', flying.hitch.at, 0.3, 20, 1.5);
      }
    }
    if (this.inHand && hero.state !== 'walking') this.untie(this.inHand);
    for (const tie of this.ties) this.strainOf(tie, dt);
  }

  private strainOf(tie: Tie, dt: number): void {
    const { way, spare } = this, { a, b } = tie, own = tie.held;
    if ((a.hitch?.body && !a.hitch.body.isEnabled()) || (b.hitch?.body && !b.hitch.body.isEnabled())) { this.untie(tie); return; } // left too far behind
    const bodyA = moving(a), bodyB = moving(b), drum = !!a.hitch?.drum;
    way.copy(a.at).sub(b.at);
    const far = way.length();
    way.divideScalar(Math.max(1e-4, far));
    if (own && drum) tie.length = Math.min(WINCH.cable, Math.max(far + 0.4, 1)); // it runs off the drum behind him
    const most = own ? WINCH.arm : drum && tie.reeling > 0 ? WINCH.motor : Infinity;
    // Neither his arms nor the motor pull more than they can: then the rope does not come.
    if (own ? this.pulling : tie.reeling > 0) {
      if (tie.tension < 0.92 * most) tie.length = Math.max(own ? 1.3 : 1.6, Math.min(tie.length, far + 0.05) - (own ? WINCH.hand : WINCH.reel) * dt);
      tie.reeling -= dt;
    }
    tie.tension = 0;
    const stretch = far - tie.length;
    if (stretch > 0) {
      const heavy = 1 / Math.max(1e-6, (bodyA ? 1 / bodyA.mass() : 0) + (bodyB ? 1 / bodyB.mass() : 0));
      if (bodyA || bodyB) {
        const omega = 2 * Math.PI * WINCH.firm, k = heavy * omega * omega, c = 2 * WINCH.calm * heavy * omega, soft = 1 / (dt * (c + dt * k));
        const apart = speedAt(bodyA, a, way) - speedAt(bodyB, b, way) + (a.hitch ? 0 : this.handSpeed(way)) - (b.hitch ? 0 : this.handSpeed(way));
        let push = Math.max(0, (apart + stretch * dt * k * soft) / (1 / heavy + soft));
        if (own) push = Math.min(push, WINCH.arm * dt);
        tie.tension = push / dt;
        bodyA?.applyImpulseAtPoint(spare.copy(way).multiplyScalar(-push), a.at, true);
        bodyB?.applyImpulseAtPoint(spare.copy(way).multiplyScalar(push), b.at, true);
      } else tie.tension = own ? WINCH.arm * Math.min(1, stretch * 4) : 0;
      a.hitch?.pulled?.(tie.tension, spare.copy(way).negate());
      b.hitch?.pulled?.(tie.tension, spare.copy(way));
    }
    const bears = tie.bears * this.strength, load = own ? tie.tension / WINCH.arm * 0.6 : tie.tension / bears;
    tie.strain += (Math.min(1, load) - tie.strain) * 0.25;
    tie.over = !own && load > 1 && !a.hitch?.supple && !b.hitch?.supple ? tie.over + dt : 0;
    if (tie.over > WINCH.snap) this.snap(tie);
  }

  private handSpeed(way: THREE.Vector3): number { const { velocity, carry } = this.arena.hero.character; return (velocity.x + carry.x) * way.x + (velocity.z + carry.z) * way.z; }

  /** What he holds slows him down, and stops him at the end of the rope. */
  private hinder(velocity: THREE.Vector3): void {
    const { inHand: tie, way } = this;
    if (!tie) return;
    const load = Math.min(1, tie.tension / WINCH.arm), other = tie.a.hitch ? tie.a : tie.b;
    way.copy(this.handAt(this.hand)).sub(other.at).setY(0);
    const flat = way.length() || 1;
    way.divideScalar(flat);
    const out = velocity.x * way.x + velocity.z * way.z, beyond = this.hand.distanceTo(other.at) - tie.length;
    if (out <= 0 || beyond < 0.02) return;
    const slowed = Math.min(out, Math.max(0, 2.6 * (1 - load)) + (beyond > 0.35 ? -1.5 : 0));
    velocity.x += way.x * (slowed - out);
    velocity.z += way.z * (slowed - out);
  }

  private snap(tie: Tie): void {
    const { sound, hero, scene, terrain } = this.arena, middle = tie.a.at.clone().lerp(tie.b.at, 0.5);
    for (const from of [tie.a, tie.b]) this.tails.push({ line: new RopeLine(scene, (x, z) => terrain.height(x, z), 1), from, tip: middle.clone(), fall: 3, left: 0.9, length: tie.length / 2 });
    sound.play('bang', middle, 0.55, 40, 1.9);
    sound.play('whoosh', middle, 0.6, 30, 1.5);
    hero.jolt = Math.max(hero.jolt, 0.4);
    this.untie(tie);
    this.onSnap(tie);
  }

  private follow(): void {
    for (const tie of this.ties) for (const end of [tie.a, tie.b]) { end.before.copy(end.at); this.locate(end); }
  }

  private draw(dt: number, alpha: number): void {
    this.images++;
    const { arena: { hero, sound }, hand, way, spare, flying, gauge, bar } = this, { hand_R } = hero.figure.bones;
    if (this.busy) { hand_R.updateWorldMatrix(true, false); hand.setFromMatrixPosition(hand_R.matrixWorld); }
    let strain = 0;
    for (const tie of this.ties) {
      const from = tie.a.hitch ? way.lerpVectors(tie.a.before, tie.a.at, alpha) : hand, to = tie.b.hitch ? spare.lerpVectors(tie.b.before, tie.b.at, alpha) : hand;
      tie.line.draw(from, to, tie.length, tie.strain, dt);
      if (tie.tension > 0 || tie.reeling > 0) strain = Math.max(strain, tie.strain);
      if (tie.reeling > 0) sound.loop('winch', 'whirr', tie.a.at, 0.32, 22, 0.7 + 0.25 * (1 - tie.strain));
      if (tie.strain > 0.6) sound.loop('rope creaks', 'creak', tie.b.at, 0.3 * tie.strain, 20, 0.8 + 0.5 * tie.strain);
    }
    if (flying) flying.line.draw(hand, spare.lerpVectors(flying.before, flying.loop, alpha), 0, 0, dt);
    for (let i = this.tails.length - 1; i >= 0; i--) {
      const tail = this.tails[i];
      tail.fall -= 14 * dt;
      tail.tip.y = Math.max(this.arena.terrain.height(tail.tip.x, tail.tip.z) + 0.03, tail.tip.y + tail.fall * dt);
      tail.tip.lerp(tail.from.at, 1 - Math.exp(-3.5 * dt));
      this.locate(tail.from);
      tail.line.draw(tail.from.at, tail.tip, tail.length, 0, dt);
      if ((tail.left -= dt) <= 0) { tail.line.dispose(); this.tails.splice(i, 1); }
    }
    const shown = strain > 0.04;
    if (gauge.hidden === shown) gauge.hidden = !shown;
    if (shown) { bar.style.scale = `${strain.toFixed(3)} 1`; bar.classList.toggle('hot', strain > 0.75); }
  }

  dispose(): void { this.clear(); this.gauge.remove(); for (const { line } of this.tails) line.dispose(); }
}

const moving = (end: End): RAPIER.RigidBody | null => { const body = end.hitch?.body; return body?.isDynamic() ? body : null; };
const speedAt = (body: RAPIER.RigidBody | null, end: End, way: THREE.Vector3): number => { const v = body ? body.velocityAtPoint(end.at) : ORIGIN; return v.x * way.x + v.y * way.y + v.z * way.z; };
