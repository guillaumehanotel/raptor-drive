import * as THREE from 'three';
import { setHidden, svg } from '../../svg';
import { GUN, type Revolver } from './revolver';
import type { Targeting } from './targeting';

const MARK = { wide: 13, near: 7, far: 34, tighten: 0.13, faint: 0.42 }; // px from the target when it is taken, m, m, s, opacity of the farthest one
const FILL = { from: 0.6, to: 0.72, empty: 0.2 }; // s of a reload of 1.25 s: the rounds fall, the others come in
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** The cylinder seen from behind: six chambers, brass while there is a round in them. */
class Cylinder {
  readonly root = svg('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true', class: 'cylinder' });
  private readonly wheel = svg('g', { class: 'wheel' }, this.root);
  private readonly rounds: SVGElement[] = [];
  private shown = -1;
  private turned = 0;

  constructor(host: HTMLElement) {
    // Its flutes, between the chambers.
    const flutes = Array.from({ length: GUN.rounds }, (_, k) => {
      const a = ((k + 0.5) * Math.PI) / 3, at = (r: number, d: number) => `${(Math.sin(a + d) * r).toFixed(1)} ${(-Math.cos(a + d) * r).toFixed(1)}`;
      return `${k ? 'L' : 'M'}${at(45, -0.36)}A45 45 0 0 1 ${at(45, -0.14)}Q${at(36, 0)} ${at(45, 0.14)}A45 45 0 0 1 ${at(45, 0.36)}`;
    });
    svg('path', { d: `${flutes.join('')}Z`, class: 'steel' }, this.wheel);
    for (let k = 0; k < GUN.rounds; k++) {
      const a = (-k * Math.PI) / 3, chamber = svg('g', { class: 'round', transform: `translate(${(Math.sin(a) * 26).toFixed(2)} ${(-Math.cos(a) * 26).toFixed(2)})` }, this.wheel);
      svg('circle', { r: 10.5, class: 'hole' }, chamber);
      svg('circle', { r: 9.5, class: 'case' }, chamber);
      svg('circle', { r: 3.4, class: 'primer' }, chamber);
      this.rounds.push(chamber);
    }
    svg('circle', { r: 5, class: 'hole' }, this.wheel);
    host.append(this.root);
  }

  /** `left`: rounds; `turned`: notches gone by. */
  update(left: number, turned: number): void {
    if (turned !== this.turned) {
      this.turned = turned;
      this.wheel.style.transform = `rotate(${60 * turned}deg)`;
    }
    if (left === this.shown) return;
    this.shown = left;
    // The one that just went off is at the top; those left come after it.
    this.rounds.forEach((round, k) => round.classList.toggle('spent', (((k - turned) % 6) + 6) % 6 >= left));
  }

  kick(): void { if (!still.matches) this.root.animate([{ scale: '1.16' }, { scale: '1' }], { duration: 150, easing: 'ease-out' }); }
}

/** What the player reads of the gun, only while it is out: the rounds left, and whom he aims at. */
export class CombatHud {
  private readonly box = document.getElementById('cylinder')!;
  private readonly flawless = document.getElementById('flawless')!;
  private readonly mark = document.getElementById('mark')!;
  private readonly sides = Array.from(this.mark.querySelectorAll('g'));
  private readonly cylinders: Cylinder[];
  private readonly at = new THREE.Vector3();
  private turned = 0;
  private filled = true;
  private struck = 9;
  private praise = 0;
  private gap = -1;

  constructor() { this.cylinders = [this.box, document.getElementById('touch-fire')!].map((host) => new Cylinder(host)); }

  shot(): void {
    this.turned++;
    for (const one of this.cylinders) one.kick();
  }
  /** One of them was hit. */
  hit(): void { this.struck = 0; }
  /** Six rounds, six of them. */
  six(): void { this.praise = 1.7; }

  /** Once per image. `target`: null when nobody has to be shown. */
  update(gun: Revolver, target: Targeting | null, camera: THREE.PerspectiveCamera, dt: number): void {
    const { box, mark } = this;
    setHidden(box, !gun.out);
    this.praise -= dt;
    setHidden(this.flawless, this.praise <= 0);
    let { rounds } = gun;
    if (gun.state === 'reloading') {
      const t = (gun.age * GUN.reload) / gun.length;
      if (!gun.tidy || t > FILL.from) rounds = Math.max(gun.tidy ? rounds : 0, Math.min(6, Math.floor((6 * (t - FILL.from)) / (FILL.to - FILL.from))));
      if (t > 0.78 && !this.filled) { this.filled = true; this.turned += 12; }
    } else this.filled = false;
    for (const one of this.cylinders) one.update(rounds, this.turned);

    this.struck += dt;
    const { at } = this;
    let shown = !!target?.has && gun.out && gun.state !== 'holstering';
    if (shown) {
      const { foe, since } = target!;
      at.copy(foe.at).y += 0.56 * foe.tall;
      const distance = at.distanceTo(camera.position);
      at.project(camera);
      shown = at.z < 1 && Math.abs(at.x) < 1.05 && Math.abs(at.y) < 1.05;
      if (shown) {
        const fresh = still.matches ? 0 : Math.max(0, 1 - since / MARK.tighten), hit = Math.max(0, 1 - this.struck / 0.11);
        const body = (foe.wide * innerHeight) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distance), far = THREE.MathUtils.smoothstep(distance, MARK.near, MARK.far);
        mark.style.transform = `translate(${(((at.x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - at.y) / 2) * innerHeight).toFixed(1)}px)`;
        mark.style.opacity = ((1 - 0.75 * fresh) * THREE.MathUtils.lerp(0.95, MARK.faint, far)).toFixed(2);
        const gap = Math.round(2 * (Math.min(90, body) + 7 + 22 * fresh * fresh + 7 * hit)) / 2;
        if (gap !== this.gap) {
          this.gap = gap;
          this.sides[0].setAttribute('transform', `translate(${-gap} 0)`);
          this.sides[1].setAttribute('transform', `translate(${gap} 0) scale(-1 1)`);
        }
        mark.classList.toggle('hit', hit > 0);
      }
    }
    setHidden(mark, !shown);
  }

  forget(): void {
    this.praise = 0;
    setHidden(this.box, true);
    setHidden(this.flawless, true);
    setHidden(this.mark, true);
  }
}
