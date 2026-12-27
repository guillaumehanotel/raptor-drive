import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Arena, Part } from '../../labs/contract';
import { SEEN } from '../../player/character';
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
  /** Of an anchor or a loose thing: what holds gives way over this pull, N. */
  bears?: number;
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

const LOOK = { every: 0.05, aside: 0.5, up: 0.85, near: 0.02, keep: 0.09, tries: 3 }; // s, rad, rad, rad per m, rad in favour of the one shown, rays per look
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
 * The trigger of Pete when he has no gun: J or the click, the right trigger, the large button on a screen.
 * It looks for what stands before the camera, shows it, and gives the press to the tool that takes such things.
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

  constructor(readonly arena: Arena) {
    this.drawings = { anchor: drawing('anchor'), loose: drawing('loose'), mark: drawing('mark') };
    this.sprite = new THREE.Sprite(this.drawings.anchor);
    this.sprite.renderOrder = 20;
    this.sprite.visible = false;
    arena.scene.add(this.sprite);
    arena.hero.equip(this);
    arena.add(this);
  }

  add<T extends Tool>(tool: T): T { this.tools.push(tool); return tool; }
  aim(target: Target): Target { this.targets.add(target); return target; }
  forget(target: Target): void { this.targets.delete(target); if (this.aimed === target) this.aimed = null; }
  private toolFor(kind: Kind): Tool | undefined { return this.tools.find((tool) => tool.on && tool.takes === kind); }
  get busy(): Tool | undefined { return this.tools.find((tool) => tool.busy); }

  control(active: boolean, held: boolean, tapped: boolean): void {
    if (!held) this.stale = false;
    if (!active) { this.stale = held; this.busy?.squeeze(false, false); return; }
    if (this.first?.(held, tapped)) { this.stale = true; return; }
    if (this.stale) held = false;
    const { busy } = this;
    if (busy) busy.squeeze(held, tapped);
    else if (tapped) {
      const tool = this.aimed ? this.toolFor(this.aimed.kind) : this.toolFor('mark') ?? this.toolFor('anchor');
      tool?.fire(this.aimed);
    }
  }

  step(): void {
    for (const one of this.targets) if (one.body && one.local) place(one.body, one.local, one.at);
  }

  update(dt: number): void {
    if (this.taken) { this.past = this.taken; this.pastFor = 0.9; } else this.pastFor -= dt;
    if ((this.lookIn -= dt) <= 0) { this.lookIn = LOOK.every; this.look(); }
    const { aimed, sprite } = this;
    sprite.visible = !!aimed;
    if (aimed) {
      if (sprite.material !== this.drawings[aimed.kind]) { sprite.material = this.drawings[aimed.kind]; this.grow = 1; }
      this.grow *= Math.exp(-12 * dt);
      sprite.position.copy(aimed.at);
      sprite.scale.setScalar(0.062 * (1 + 0.7 * this.grow));
    }
    const icon = (this.busy ?? (aimed ? this.toolFor(aimed.kind) : this.toolFor('mark') ?? this.toolFor('anchor')))?.icon ?? '';
    if (icon !== this.icon) { this.icon = icon; this.button.innerHTML = icon; this.button.classList.toggle('tool', !!icon); }
    this.button.classList.toggle('ready', !!aimed);
  }

  /** The closest to the middle of the picture, that nothing hides from him. */
  private look(): void {
    const { arena: { hero, camera }, view, way, blind } = this, before = this.aimed;
    this.aimed = null;
    if (!hero.afoot || hero.state === 'rooted') return;
    camera.getWorldDirection(view);
    blind.clear();
    for (let i = 0; i < LOOK.tries; i++) {
      let best: Target | null = null, score = Infinity;
      for (const one of this.targets) {
        if (one === this.taken || (one === this.past && this.pastFor > 0) || blind.has(one) || (one.ready && !one.ready())) continue;
        const tool = this.toolFor(one.kind);
        if (!tool || (this.busy && this.busy !== tool)) continue;
        const away = way.copy(one.at).sub(hero.position).length();
        if (away > (one.reach ?? tool.reach) || away < 1.2) continue;
        way.copy(one.at).sub(camera.position);
        // What is higher or lower than the middle of the picture counts less: nobody looks up while he swings.
        const aside = Math.abs(turnBetween(way, view)), up = Math.abs(Math.asin(way.y / way.length()) - Math.asin(view.y));
        if (aside > LOOK.aside || up > LOOK.up) continue;
        const angle = Math.hypot(aside, 0.45 * up);
        const value = angle + LOOK.near * away - (one === before ? LOOK.keep : 0);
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
    return !world.castRay(ray, Math.max(0, far - 0.35), true, EXCLUDE_SENSORS, SEEN, target.collider, target.body);
  }

  dispose(): void {
    this.arena.scene.remove(this.sprite);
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
