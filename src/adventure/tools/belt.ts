import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Arena, Part } from '../../labs/contract';
import { SEEN } from '../../player/character';
import type { Game, Quarry } from '../foes/quarry';
import './tools.css';

/** What a target is for: a ring one hangs from, a thing one throws the lasso at, a thing one shoots at. */
export type Kind = 'anchor' | 'loose' | 'mark';

/** A thing of the place that a tool can catch. Its owner keeps `at` where it is, before each step if it moves. */
export interface Target {
  kind: Kind;
  at: THREE.Vector3;
  /** What it is fixed to, if that moves by the physics: then the belt keeps `at` up to date from `local`. */
  body?: RAPIER.RigidBody;
  local?: THREE.Vector3;
  /** m: instead of the reach of the tool. */
  reach?: number;
  /** Not to be seen as in its own way. */
  collider?: RAPIER.Collider;
  ready?(): boolean;
  /** Of an anchor: he is pulled all the way, and put down there. */
  perch?: THREE.Vector3;
  /** Of a perch that moves, or is narrow: its velocity. He is put down with that one, and nothing of his own to run off it. */
  drift?: THREE.Vector3;
  /** Of an anchor or a loose thing: what holds gives way over this pull, N. */
  bears?: number;
}
/** What a bullet, a spine or something thrown can strike: a bell, a switch, a dummy. */
export interface Mark extends Target {
  kind: 'mark';
  radius: number;
  /** The spine stays in it. */
  keeps?: boolean;
  /** `spine`: only his spines reach it, by a bounce for example. The gun does not look at it. */
  by?: 'all' | 'spine';
  struck(way: THREE.Vector3, bounces: number): void;
}

/** What the trigger works. One at a time has it: `busy` until it is done. */
export interface Tool {
  readonly takes: Kind;
  readonly reach: number;
  readonly icon: string;
  on: boolean;
  readonly busy: boolean;
  /** `target`: the one shown, or null: nothing to catch. */
  fire(target: Target | null): void;
  /** While it is busy: what the trigger does. */
  squeeze(held: boolean, tapped: boolean): void;
}

const LOOK = {
  every: 0.05, aside: 0.55, up: 0.9, over: 1.4, near: 0.014, keep: 0.09, tries: 4, // s, rad, rad, rad for a ring over his head, rad per m, rad in favour of the one shown, rays per look
  air: { aside: 0.85, up: 1.15, from: 7, ahead: 0.24 }, // rad, rad, m/s, m of reach more for each m/s: thrown over a canyon he takes what he can, on his way as well as in the middle of the picture
  threat: 0.3, // rad in favour of a creature about to strike
  fight: 0.45, // rad against ropes while one of them is awake: the trigger belongs to the gun
  eager: 0.3, // s: a press just before a ring comes within reach is not lost
};
const SECOND = 'KeyK', TRIGGER = 0.35; // the other trigger of a gamepad
const { EXCLUDE_SENSORS } = RAPIER.QueryFilterFlags;
const COLORS: Record<Kind, string> = { anchor: '#ffc53d', loose: '#ffc53d', mark: '#ff6a3d' };

/** Drawn over what the trigger would catch. */
function drawing(kind: Kind): THREE.SpriteMaterial {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!;
  canvas.width = canvas.height = 96;
  const stroke = (color: string, width: number) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    if (kind === 'anchor') { g.arc(48, 48, 30, 0, 7); g.moveTo(53, 48); g.arc(48, 48, 5, 0, 7); }
    else if (kind === 'loose') { g.ellipse(48, 40, 32, 17, 0, 0, 7); g.moveTo(48, 57); g.quadraticCurveTo(44, 72, 56, 86); }
    else for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(48 + 32 * x, 48 + 16 * y); g.lineTo(48 + 32 * x, 48 + 32 * y); g.lineTo(48 + 16 * x, 48 + 32 * y); }
    g.stroke();
  };
  stroke('rgba(20,22,24,0.75)', 13);
  stroke(COLORS[kind], 7);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map, sizeAttenuation: false, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
}

/**
 * The trigger of Pete: J or the click, the right trigger, the large button on a screen. One button, and what it does is what is shown:
 *   a ring or a hook over there: the grapple; a crate, a lever: the lasso; a creature, a switch, or nothing: the revolver, with its own help to aim;
 *   in the air, where he cannot hold the gun: his spines. The other trigger (K, the right click, the left trigger) is always the spines.
 */
export class Belt implements Part {
  readonly targets = new Set<Target>();
  /** The one shown. */
  aimed: Target | null = null;
  /** The one he hangs from: not to be proposed again. */
  taken: Target | null = null;
  /** The one he just let go, and s before it is shown again: he goes on to the next one. */
  private past: Target | null = null;
  private pastFor = 0;
  /** What else may take the trigger first: a crate in his arms. True: it did. */
  first: ((held: boolean, tapped: boolean) => boolean) | null = null;
  private readonly tools: Tool[] = [];
  private readonly sprite: THREE.Sprite;
  private readonly drawings: Record<Kind, THREE.SpriteMaterial>;
  private readonly button = document.getElementById('touch-fire')!;
  private readonly view = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  private readonly blind = new Set<Target>();
  private lookIn = 0;
  private icon = '';
  private grow = 0;
  private stale = false; // held since something else had it
  private given = false; // this press went to a tool: the gun waits for the next one
  private eager = 0;
  private second = false;
  private bySecond = false;
  private readonly heading = new THREE.Vector3();
  private readonly gunIcon: ChildNode[];
  private readonly games = new Map<Target, Game>();
  private readonly offs: (() => void)[] = [];

  constructor(readonly arena: Arena, readonly quarry: Quarry | null = null) {
    this.drawings = { anchor: drawing('anchor'), loose: drawing('loose'), mark: drawing('mark') };
    this.sprite = new THREE.Sprite(this.drawings.anchor);
    this.sprite.renderOrder = 20;
    this.sprite.visible = false;
    arena.scene.add(this.sprite);
    this.gunIcon = Array.from(this.button.childNodes);
    arena.hero.equip(this);
    arena.add(this);
    const on = <K extends keyof WindowEventMap>(name: K, run: (e: WindowEventMap[K]) => void) => { addEventListener(name, run); this.offs.push(() => removeEventListener(name, run)); };
    const free = () => arena.controls.enabled && !arena.controls.paused;
    on('keydown', (e) => { if (e.code === SECOND && free()) this.second = true; });
    on('keyup', (e) => { if (e.code === SECOND) this.second = false; });
    on('mousedown', (e) => { if (e.button === 2 && free() && e.target instanceof HTMLCanvasElement) this.second = true; });
    on('mouseup', (e) => { if (e.button === 2) this.second = false; });
    on('contextmenu', (e) => { if (e.target instanceof HTMLCanvasElement) e.preventDefault(); });
    on('blur', () => { this.second = false; });
  }

  add<T extends Tool>(tool: T): T { this.tools.push(tool); return tool; }
  aim(target: Target): Target {
    this.targets.add(target);
    if (target.kind === 'mark' && this.quarry && (target as Mark).by !== 'spine') {
      const mark = target as Mark, low = new THREE.Vector3();
      // The gun goes for six tenths of its height: that is the middle of the mark.
      this.games.set(target, this.quarry.add({ get at() { return low.copy(mark.at).setY(mark.at.y - 1.2 * mark.radius); }, tall: 2 * mark.radius, wide: mark.radius, menace: 0, hits: 1, ready: () => !mark.ready || mark.ready(), struck: (way) => { mark.struck(way, 0); return 'hurt'; } }));
    }
    return target;
  }
  forget(target: Target): void {
    this.targets.delete(target);
    if (this.aimed === target) this.aimed = null;
    const game = this.games.get(target);
    if (game) { this.quarry!.remove(game); this.games.delete(target); }
  }
  private toolFor(kind: Kind): Tool | undefined { return this.tools.find((tool) => tool.on && tool.takes === kind); }
  /** The one the trigger works. Spines shot by the other trigger are nobody's business. */
  get busy(): Tool | undefined { return this.tools.find((tool) => tool.busy && !(this.bySecond && tool.takes === 'mark')); }

  control(active: boolean, held: boolean, tapped: boolean): void {
    const { arena: { hero, controls }, aimed } = this, { combat, state } = hero;
    if (!held) this.stale = this.given = false;
    if (!active) { this.stale = held; this.second = this.bySecond = false; this.eager = 0; this.busy?.squeeze(false, false); combat?.control(false, false, false); return; }
    if (this.first?.(held, tapped)) { this.stale = true; combat?.control(true, false, false); return; }
    const second = this.second || (controls.device === 'pad' && controls.pad.brake > TRIGGER), { busy } = this, spines = this.toolFor('mark');
    if (this.stale) held = tapped = false;
    let shoots = false;
    if (this.bySecond) { spines?.squeeze(second, false); this.bySecond = second; }
    else if (second && spines && busy !== spines) { this.bySecond = true; combat?.drop(true); spines.fire(null); }
    if (busy) { this.given = true; busy.squeeze(held, tapped); }
    else if (tapped && aimed && aimed.kind !== 'mark') this.give(this.toolFor(aimed.kind), aimed);
    else if (combat && (state === 'walking' || state === 'ball')) shoots = true;
    else if (tapped && !combat) (aimed ? this.toolFor(aimed.kind) : spines ?? this.toolFor('anchor'))?.fire(aimed);
    else if (tapped && (state === 'thrown' || state === 'gliding')) { if (aimed) spines?.fire(aimed); else this.eager = LOOK.eager; }
    combat?.control(true, shoots && held && !this.given && !this.bySecond, shoots && tapped, state === 'walking' || state === 'ball');
  }

  private give(tool: Tool | undefined, target: Target): void {
    this.eager = 0;
    this.given = true;
    this.arena.hero.combat?.drop();
    tool?.fire(target);
  }

  step(): void {
    for (const one of this.targets) if (one.body && one.local) place(one.body, one.local, one.at);
  }

  update(dt: number): void {
    if (this.taken) { this.past = this.taken; this.pastFor = 0.9; } else this.pastFor -= dt;
    if ((this.lookIn -= dt) <= 0) { this.lookIn = LOOK.every; this.look(); }
    const { aimed, sprite, arena: { hero } } = this;
    if (this.eager > 0) {
      const { state } = hero, flies = state === 'thrown' || state === 'gliding';
      if (aimed?.kind === 'anchor' && flies) this.give(this.toolFor('anchor'), aimed);
      else if ((this.eager -= dt) <= 0 && flies && !this.busy) { const spines = this.toolFor('mark'); spines?.fire(null); spines?.squeeze(false, false); }
    }
    sprite.visible = !!aimed;
    if (aimed) {
      if (sprite.material !== this.drawings[aimed.kind]) { sprite.material = this.drawings[aimed.kind]; this.grow = 1; }
      this.grow *= Math.exp(-12 * dt);
      sprite.position.copy(aimed.at);
      sprite.scale.setScalar(0.062 * (1 + 0.7 * this.grow));
    }
    const gun = hero.combat && (hero.state === 'walking' || hero.state === 'ball') && (!aimed || aimed.kind === 'mark') && !this.busy;
    const icon = gun ? 'gun' : (this.busy ?? (aimed ? this.toolFor(aimed.kind) : this.toolFor('mark') ?? this.toolFor('anchor')))?.icon ?? '';
    if (icon !== this.icon) {
      this.icon = icon;
      if (gun) this.button.replaceChildren(...this.gunIcon); else this.button.innerHTML = icon;
      this.button.classList.toggle('tool', !!icon && !gun);
    }
    this.button.classList.toggle('ready', !!aimed);
  }

  /** The closest to the middle of the picture, that nothing hides from him. A creature that is a better choice leaves nothing aimed: the gun has it. */
  private look(): void {
    const { arena: { hero, camera }, view, way, blind, heading } = this, before = this.aimed;
    this.aimed = null;
    if (!hero.afoot || hero.state === 'rooted') return;
    camera.getWorldDirection(view);
    blind.clear();
    const { velocity } = hero.character, speed = Math.hypot(velocity.x, velocity.z), fast = !hero.character.grounded && hero.state !== 'walking' && speed > LOOK.air.from, { aside: wide, up: high } = fast ? LOOK.air : LOOK;
    if (fast) heading.copy(velocity);
    // What the gun would rather have.
    let foe = Infinity, fight = 0;
    if (this.quarry && hero.combat && !this.busy) this.quarry.each((game) => {
      if (game.menace <= 0) return;
      way.copy(game.at).sub(hero.position);
      const away = way.length(), aside = Math.abs(turnBetween(way, view));
      if (away < 16 && game.menace > 0.3) fight = LOOK.fight;
      if (away < 26 && (aside < 0.8 || away < 5)) foe = Math.min(foe, (away < 5 ? 0.3 : 1) * aside + LOOK.near * away - LOOK.threat * game.menace);
    });
    for (let i = 0; i < LOOK.tries; i++) {
      let best: Target | null = null, score = foe;
      for (const one of this.targets) {
        if (one === this.taken || (one === this.past && this.pastFor > 0) || blind.has(one) || (one.ready && !one.ready())) continue;
        const tool = this.toolFor(one.kind);
        if (!tool || (this.busy && this.busy !== tool)) continue;
        const away = way.copy(one.at).sub(hero.position).length();
        if (away > (one.reach ?? tool.reach) + (fast && one.kind === 'anchor' ? LOOK.air.ahead * speed : 0) || away < 1.2) continue;
        // A ring behind him and lower is no help to who falls.
        if (fast && one.kind === 'anchor' && way.y < -2) continue;
        way.copy(one.at).sub(camera.position);
        // What is higher or lower than the middle of the picture counts less: nobody looks up while he swings.
        let aside = Math.abs(turnBetween(way, view));
        const up = Math.abs(Math.asin(way.y / way.length()) - Math.asin(view.y));
        if (fast) aside = Math.min(aside, Math.abs(turnBetween(way.copy(one.at).sub(hero.position), heading)) + 0.08);
        // Thrown under a ring: he throws his hook at it, even when he has just passed it.
        if (fast && one.kind === 'anchor' && way.y > 4 && way.x ** 2 + way.z ** 2 < (1.3 * way.y) ** 2) aside = Math.min(aside, 0.5);
        if (aside > wide || up > (one.kind === 'anchor' ? LOOK.over : high)) continue;
        const value = Math.hypot(aside, 0.45 * up) + LOOK.near * away - (one === before ? LOOK.keep : 0) + (one.kind === 'loose' ? fight : 0);
        if (value < score) [best, score] = [one, value];
      }
      if (!best) return;
      if (this.sees(best)) {
        if (best !== before) this.grow = 1;
        this.aimed = best;
        return;
      }
      blind.add(best);
    }
  }

  /** From his head to it. */
  sees(target: Target): boolean {
    const { arena: { hero, world }, way, ray } = this, { x, y, z } = hero.position;
    way.set(target.at.x - x, target.at.y - y - 1.25, target.at.z - z);
    const far = way.length();
    way.divideScalar(far);
    ray.origin.x = x; ray.origin.y = y + 1.25; ray.origin.z = z;
    ray.dir.x = way.x; ray.dir.y = way.y; ray.dir.z = way.z;
    return !world.castRay(ray, Math.max(0, far - ((target as Mark).by === 'spine' ? 0.05 : 0.6)), true, EXCLUDE_SENSORS, SEEN, target.collider, target.body);
  }

  dispose(): void {
    this.arena.scene.remove(this.sprite);
    for (const off of this.offs) off();
    if (this.icon && this.icon !== 'gun') this.button.replaceChildren(...this.gunIcon);
    this.arena.hero.equip(null);
  }
}

const turnBetween = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z);
const SPIN = new THREE.Quaternion();
/** Where a point of a body is in the world. */
export function place(body: RAPIER.RigidBody, local: THREE.Vector3, target: THREE.Vector3): THREE.Vector3 {
  const t = body.translation(), r = body.rotation();
  return target.copy(local).applyQuaternion(SPIN.set(r.x, r.y, r.z, r.w)).add(t as THREE.Vector3);
}
