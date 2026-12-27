import * as THREE from 'three';
import type { Arena, Part } from '../../labs/contract';
import { setHidden, setText } from '../../svg';
import './round.css';

export interface Stop { x: number; z: number; name: string }
export interface RoundPlan {
  id: string;
  name: string;
  start: { x: number; z: number; heading: number };
  /** In order. A parcel is thrown at each of them, on the way through. */
  stops: Stop[];
  /** s, to beat as long as nothing better was done. */
  par: number;
}
interface Best { time: number; splits: number[] }

const KEY = 'jpl-driving:round:';
const REACH = 13, TALL = 9; // m around a stop, and above or below it
const OFF = 1.5; // m/s that start the clock
const THROW = 0.9; // s in the air
const LIT = new THREE.Color(0xffb04a);

export const clock = (s: number): string => { const tenths = Math.round(s * 10), m = Math.floor(tenths / 600); return `${m}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')},${tenths % 10}`; };
const gap = (s: number): string => `${s < 0 ? '−' : '+'}${Math.abs(s).toFixed(1).replace('.', ',')} s`;
/** `category`: only times made in the same conditions are compared. */
export function bestOf(id: string, category: string): Best | null {
  try { const best = JSON.parse(localStorage.getItem(`${KEY}${id}:${category}`) ?? 'null') as Best | null; return best && Number.isFinite(best.time) ? best : null; } catch { return null; }
}

/** Parcels to deliver, one place after the other, against the clock. It starts when the vehicle does. */
export class Round implements Part {
  state: 'ready' | 'running' | 'done' = 'ready';
  time = 0;
  next = 0;
  readonly splits: number[] = [];
  onStop: ((index: number) => void) | null = null;
  onDone: ((time: number, record: boolean) => void) | null = null;
  /** The buttons of the last screen. `onAgain`: instead of `restart`, when more than the round starts again. */
  onAgain: (() => void) | null = null;
  onNext: (() => void) | null = null;
  private best: Best | null;
  private readonly hud = document.createElement('div');
  private readonly timer = document.createElement('b');
  private readonly goal = document.createElement('span');
  private readonly away = document.createElement('span');
  private readonly arrow = document.createElement('i');
  private readonly split = document.createElement('em');
  private readonly card = document.createElement('section');
  private readonly mark = new THREE.Group();
  private readonly beam: THREE.Mesh;
  private readonly ring: THREE.Mesh;
  private readonly parcels: THREE.Mesh[] = [];
  private readonly flying: { mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; age: number }[] = [];
  private readonly at = new THREE.Vector3();
  private news = 0;

  constructor(private readonly arena: Arena, readonly plan: RoundPlan, private category: string) {
    this.best = bestOf(plan.id, category);
    this.hud.id = 'round-hud';
    const line = document.createElement('p');
    line.append(this.arrow, this.goal, this.away);
    this.hud.append(this.timer, line, this.split);
    this.card.id = 'round-card';
    this.card.hidden = true;
    document.body.append(this.hud, this.card);

    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(REACH, REACH, 1, 40, 1, true), new THREE.ShaderMaterial({
      uniforms: { uColor: { value: LIT } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying float vUp;\nvoid main() { vUp = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uColor;\nvarying float vUp;\nvoid main() { float fade = 1.0 - vUp; gl_FragColor = vec4(uColor, 0.62 * fade * fade + 0.3 * smoothstep(0.93, 1.0, fade)); }',
    }));
    this.beam.position.y = 60;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(REACH, 0.16, 6, 56).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: LIT, fog: false }));
    this.mark.add(this.beam, this.ring);
    arena.scene.add(this.mark);
    this.load();
    this.aim();
  }

  private get key(): string { return `${KEY}${this.plan.id}:${this.category}`; }
  private get player(): THREE.Vector3 { const { hero, vehicle } = this.arena; return hero.out ? hero.position : this.at.copy(vehicle.chassis.translation() as THREE.Vector3); }

  /** Back to the start, at rest, everything still to deliver. */
  restart(category = this.category): void {
    const { arena: { vehicle, terrain }, plan: { start } } = this;
    this.category = category;
    this.best = bestOf(this.plan.id, category);
    this.state = 'ready';
    this.time = this.next = this.news = 0;
    this.splits.length = 0;
    this.card.hidden = true;
    vehicle.deliver(start.x, start.z, start.heading, terrain.height(start.x, start.z));
    vehicle.boosting = false;
    vehicle.boostLevel = 0;
    vehicle.capture();
    vehicle.capture();
    vehicle.sync(1);
    this.load();
    this.aim();
  }

  /** The parcels on the roof, where there is one. */
  private load(): void {
    this.unload();
    const { vehicle } = this.arena, count = this.plan.stops.length, shape = new THREE.BoxGeometry(0.44, 0.34, 0.44);
    vehicle.shell.updateMatrixWorld(true);
    const inverse = vehicle.shell.matrixWorld.clone().invert(), down = new THREE.Vector3(0, -1, 0).transformDirection(vehicle.shell.matrixWorld), ray = new THREE.Raycaster(), point = new THREE.Vector3();
    ray.camera = this.arena.camera; // the flames are sprites
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(shape, new THREE.MeshLambertMaterial({ color: [0xb98a56, 0xa87443, 0xc79c66][i % 3] })), tape = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.345, 0.09), new THREE.MeshLambertMaterial({ color: [0xe5533d, 0x3a8f86, 0xe9a34b][i % 3] }));
      mesh.add(tape);
      mesh.castShadow = true;
      if (vehicle.rider) mesh.visible = false; // no roof on two wheels
      else {
        point.set(((i % 3) - 1) * 0.47, 6, -0.35 - 0.47 * Math.floor(i / 3));
        ray.set(vehicle.shell.localToWorld(point.clone()), down);
        const hit = ray.intersectObject(vehicle.shell, true).find(({ object }) => !this.parcels.includes(object as THREE.Mesh));
        point.y = (hit ? hit.point.applyMatrix4(inverse).y : 1.4) + 0.18;
        mesh.position.copy(point);
        mesh.rotation.y = 0.3 * Math.sin(i * 2.4);
      }
      vehicle.shell.add(mesh);
      this.parcels.push(mesh);
    }
  }
  private unload(): void {
    for (const mesh of [...this.parcels, ...this.flying.map((one) => one.mesh)]) this.drop(mesh);
    this.parcels.length = this.flying.length = 0;
  }
  private drop(mesh: THREE.Mesh): void {
    mesh.removeFromParent();
    mesh.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  }

  private aim(): void {
    const stop = this.plan.stops[this.next];
    this.mark.visible = !!stop;
    if (stop) this.mark.position.set(stop.x, this.arena.terrain.height(stop.x, stop.z), stop.z);
    if (stop) setText(this.goal, stop.name);
  }

  after(dt: number): void {
    const { arena: { vehicle, hero }, plan: { stops } } = this;
    if (this.state === 'done') return;
    if (this.state === 'ready') { if (Math.abs(vehicle.speed) < OFF || hero.out) return; this.state = 'running'; }
    this.time += dt;
    const at = this.player, { mark } = this;
    if (Math.hypot(at.x - mark.position.x, at.z - mark.position.z) > REACH || Math.abs(at.y - mark.position.y) > TALL) return;
    this.splits.push(this.time);
    this.throwOne(mark.position);
    this.arena.sound.play('latch', null, 0.6, 1, 1.5);
    const before = this.best?.splits[this.next];
    if (before !== undefined) { setText(this.split, gap(this.time - before)); this.split.className = this.time < before ? 'ahead' : 'behind'; this.news = 3; }
    this.onStop?.(this.next);
    this.next++;
    this.aim();
    if (this.next === stops.length) this.finish();
  }

  private throwOne(to: THREE.Vector3): void {
    const mesh = this.parcels.pop();
    if (!mesh) return;
    const from = mesh.getWorldPosition(new THREE.Vector3());
    this.arena.scene.attach(mesh);
    mesh.visible = true;
    const side = new THREE.Vector3(to.x, to.y + 0.17, to.z);
    this.flying.push({ mesh, from, to: side, age: 0 });
  }

  private finish(): void {
    const { time, best, plan } = this, record = !best || time < best.time;
    this.state = 'done';
    if (record) try { localStorage.setItem(this.key, JSON.stringify({ time: +time.toFixed(2), splits: this.splits.map((s) => +s.toFixed(2)) })); } catch { /* private window: the time is only shown */ }
    const title = document.createElement('h2'), big = document.createElement('b'), note = document.createElement('p'), list = document.createElement('ol'), buttons = document.createElement('div');
    title.textContent = plan.name;
    big.textContent = clock(time);
    const reference = best?.time ?? plan.par;
    note.textContent = `${record && best ? 'Record battu' : best ? `Record ${clock(best.time)}` : `Temps à battre ${clock(plan.par)}`} · ${gap(time - reference)}`;
    plan.stops.forEach((stop, i) => {
      const row = document.createElement('li'), name = document.createElement('span'), at = document.createElement('span');
      name.textContent = stop.name;
      at.textContent = clock(this.splits[i]);
      row.append(name, at);
      list.append(row);
    });
    for (const [label, run] of [['Recommencer', this.onAgain ?? (() => this.restart())], ['Tournée suivante', this.onNext]] as const) {
      if (!run) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => { button.blur(); run(); });
      buttons.append(button);
    }
    this.card.replaceChildren(title, big, note, list, buttons);
    this.card.hidden = false;
    this.onDone?.(time, record);
  }

  update(dt: number): void {
    const { arena: { camera }, plan: { stops } } = this, stop = stops[this.next];
    setHidden(this.hud, this.state === 'done');
    setText(this.timer, clock(this.time));
    if (stop) {
      const at = this.player, dx = stop.x - at.x, dz = stop.z - at.z, away = Math.hypot(dx, dz), e = camera.matrixWorld.elements;
      setText(this.away, `${this.next + 1}/${stops.length} · ${away >= 1000 ? `${(away / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(away / 10) * 10} m`}`);
      // The camera looks along minus its third axis; the screen turns clockwise.
      const turn = Math.atan2(-e[8], -e[10]) - Math.atan2(dx, dz);
      this.arrow.style.rotate = `${Math.round((Math.atan2(Math.sin(turn), Math.cos(turn)) * 180) / Math.PI)}deg`;
      // Close by it would only blind.
      this.beam.visible = away > REACH * 1.2;
      // Seen from far as well as from near.
      const wide = Math.min(1, 0.25 + away / 1800);
      this.beam.scale.set(wide, 124, wide);
      this.ring.position.y = 0.7 + 0.25 * Math.sin(performance.now() / 420);
    }
    if (this.news > 0 && (this.news -= dt) <= 0) setText(this.split, '');
    if (!this.news && this.state === 'ready' && this.split.textContent !== '') setText(this.split, '');
    for (const one of this.flying) {
      if (one.age >= THROW) continue;
      one.age = Math.min(THROW, one.age + dt);
      const t = one.age / THROW;
      one.mesh.position.lerpVectors(one.from, one.to, t).y += 14 * t * (1 - t);
      one.mesh.rotation.set(5 * (1 - t), one.mesh.rotation.y, 0);
      if (t === 1) this.arena.sound.play('thud', one.to, 0.6, 30);
    }
  }

  dispose(): void {
    this.unload();
    this.hud.remove();
    this.card.remove();
    this.mark.removeFromParent();
    for (const mesh of [this.beam, this.ring]) { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }
  }
}
