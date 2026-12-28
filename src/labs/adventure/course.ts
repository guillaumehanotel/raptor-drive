import * as THREE from 'three';
import type { Health } from '../../adventure/health';
import type { Stage } from '../stage';
import './course.css';
import { GORGE, LAND, type Stop } from './yard';

const KEEP = 'jpl-tools.best', TOO_LOW = 0.55; // of the depth of the gorge
const said = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;

/** From the gate to the disc, against the clock. It starts by itself, each time he goes through the gate. */
export class Course {
  /** The next one, or 0: not running. */
  next = 0;
  time = 0;
  best = Number(localStorage.getItem(KEEP)) || 0;
  last = 0;
  private readonly box = document.createElement('div');
  private readonly clock = document.createElement('b');
  private readonly record = document.createElement('span');
  private readonly sign: THREE.Mesh;
  private readonly back = new THREE.Vector3();
  private backHeading = 0;
  private clockwork = 0;
  private away = true;
  private stuck = 0;
  private shown = 0; // s left with the final time

  constructor(private readonly stage: Stage, private readonly stops: Stop[], private readonly health: Health) {
    this.box.id = 'course';
    this.box.append(this.clock, this.record);
    this.box.hidden = true;
    document.body.append(this.box);
    const shape = new THREE.ConeGeometry(0.42, 0.75, 4).rotateX(Math.PI).rotateY(Math.PI / 4);
    this.sign = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ name: 'Repère du parcours', color: '#ffb62e', fog: false, toneMapped: false, depthTest: false, transparent: true, opacity: 0.92 }));
    this.sign.renderOrder = 19;
    this.sign.visible = false;
    stage.scene.add(this.sign);
    this.back.set(0, 0, -4);
    stage.add({ after: (dt) => this.after(dt), update: (dt) => this.update(dt) });
  }

  private inside({ x, y, z, radius }: Stop): boolean {
    const p = this.stage.hero.position;
    return Math.hypot(p.x - x, p.z - z) < radius && Math.abs(p.y - y) < 3.2;
  }

  private after(dt: number): void {
    const { stage: { hero, sound }, stops } = this, gate = stops[0], here = this.inside(gate) && Math.abs(hero.position.z - gate.z) < 1;
    if (!hero.out) { this.next = 0; return; }
    if (here && this.away) { this.next = 1; this.time = this.shown = 0; this.note(0); sound.play('latch', null, 0.5, 20, 1.5); }
    this.away = !here;
    if (this.next) {
      this.time += dt;
      if (this.inside(stops[this.next])) {
        this.note(this.next);
        sound.play('latch', null, 0.55, 20, 1.2 + 0.1 * this.next);
        if (++this.next === stops.length) this.arrive();
      }
    }
    // Down in the gorge: back to the last place he passed.
    const { y, z } = hero.position, deep = Math.abs(z - GORGE.z) < GORGE.half + 4 && y < -GORGE.deep * TOO_LOW && (hero.character.grounded || hero.state === 'ball');
    this.stuck = deep ? this.stuck + dt : 0;
    if (this.stuck > 0.9) { this.stuck = 0; this.stage.putPete(this.back.x, this.back.z, this.backHeading, this.back.y); }
  }

  /** Where he comes back if he falls: on firm ground only, a hoop is none. */
  private note(index: number): void {
    const { x, y, z } = this.stops[index];
    if (index > 4 && index < this.stops.length - 1) return;
    this.back.set(x, Math.max(y, LAND.height(x, z)) + 0.05, z);
    const to = this.stops[Math.min(this.stops.length - 1, index + 1)];
    this.backHeading = index === this.stops.length - 1 ? Math.PI : Math.atan2(to.x - x, to.z - z);
    this.health.home.copy(this.back);
    this.health.homeHeading = this.backHeading;
  }

  private arrive(): void {
    this.next = 0;
    this.last = this.time;
    this.shown = 9;
    if (!this.best || this.time < this.best) { this.best = this.time; localStorage.setItem(KEEP, String(this.time)); this.stage.say('Meilleur temps'); }
  }

  private update(dt: number): void {
    const { stops, next, sign, box } = this;
    this.clockwork += dt;
    this.shown -= dt;
    box.hidden = !next && this.shown <= 0;
    if (!box.hidden) {
      this.clock.textContent = said(next ? this.time : this.last);
      const record = this.best ? `Record ${said(this.best)}` : '';
      if (this.record.textContent !== record) this.record.textContent = record;
    }
    sign.visible = next > 0 && !this.stage.orbit.enabled;
    if (!sign.visible) return;
    const { x, y, z } = stops[next], far = this.stage.camera.position.distanceTo(sign.position);
    sign.position.set(x, y + 3.1 + 0.18 * Math.sin(this.clockwork * 4), z);
    sign.rotation.y = this.clockwork * 1.6;
    sign.scale.setScalar(THREE.MathUtils.clamp(far / 22, 0.55, 4));
  }
}
