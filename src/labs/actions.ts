import type * as THREE from 'three';
import handIcon from '@tabler/icons/outline/hand-stop.svg?raw';
import type { Controls } from '../input';
import { onTap } from '../touch';

/** Something that can be done at a place. One key for all of them: the closest one in front is offered. */
export interface Action {
  at: THREE.Vector3;
  /** m from the feet of Pete, or from the middle of the vehicle. */
  reach: number;
  /** Written beside the key: a verb. A function when it changes. */
  label: string | (() => string);
  run(): void;
  /** s the key is held. 0 or nothing: a press. */
  hold?: number;
  /** Instead of `run`: at each image for as long as the key is held. A valve, a winch. */
  during?(dt: number): void;
  /** Who can: Pete on foot unless said otherwise. */
  who?: 'pete' | 'vehicle' | 'both';
  ready?(): boolean;
  /** Goes first over what is closer. */
  weight?: number;
}

const KEY = 'KeyE', BUTTON = 2; // X on a gamepad
const RUN = { stick: 0.3, tap: 0.3 }; // X also runs: pressed with the stick pushed, only a short press acts (s)

/** The contextual key: E, X on a gamepad (on foot), or the button that appears on a touch screen. */
export class Actions {
  private readonly all = new Set<Action>();
  private readonly box = document.getElementById('lab-action')!;
  private readonly text = document.createElement('span');
  private readonly bar = document.createElement('i');
  private down = false;
  private tapped = false;
  private finger = false;
  private held = 0;
  private served = false;
  private runs = false;
  private padFor = 0; // s the button of the gamepad has been down
  current: Action | null = null;

  constructor(private readonly controls: Controls) {
    const key = document.createElement('kbd');
    key.className = 'keys';
    key.textContent = 'E';
    const pad = document.createElement('kbd');
    pad.className = 'buttons';
    pad.textContent = 'X';
    const icon = document.createElement('b');
    icon.className = 'touches';
    icon.innerHTML = handIcon;
    this.box.append(key, pad, icon, this.text, this.bar);
    onTap(this.box, () => { this.tapped = true; });
    this.box.addEventListener('pointerdown', () => { this.finger = true; });
    addEventListener('pointerup', () => { this.finger = false; });
    addEventListener('pointercancel', () => { this.finger = false; });
    addEventListener('keydown', (e) => { if (e.code === KEY && !e.repeat && !(e.target instanceof HTMLInputElement && e.target.type === 'text')) this.down = this.tapped = true; });
    addEventListener('keyup', (e) => { if (e.code === KEY) this.down = false; });
    addEventListener('blur', () => { this.down = this.finger = false; });
  }

  add(action: Action): Action { this.all.add(action); return action; }
  remove(action: Action): void { this.all.delete(action); if (this.current === action) this.current = null; }

  /** Once per image. `heading`: where the player faces. */
  update(dt: number, at: THREE.Vector3, heading: number, afoot: boolean, active: boolean): void {
    let best: Action | null = null, score = Infinity;
    if (active) for (const one of this.all) {
      const who = one.who ?? 'pete';
      if ((who === 'pete' && !afoot) || (who === 'vehicle' && afoot)) continue;
      const dx = one.at.x - at.x, dy = one.at.y - at.y, dz = one.at.z - at.z, away = Math.hypot(dx, dy, dz);
      if (away > one.reach || (one.ready && !one.ready())) continue;
      const facing = (dx * Math.sin(heading) + dz * Math.cos(heading)) / Math.max(0.3, Math.hypot(dx, dz));
      const value = away - 0.8 * facing - 3 * (one.weight ?? 0);
      if (value < score) [best, score] = [one, value];
    }
    const pressed = navigator.getGamepads?.().some((pad) => pad?.buttons[BUTTON]?.pressed) && this.controls.device === 'pad' && afoot;
    const { x, y } = this.controls.pad.stick, pushed = Math.hypot(x, y) > RUN.stick;
    if (pressed) { if (!this.padFor) this.runs = pushed; this.padFor += dt; }
    else { if (this.runs && this.padFor > 0 && this.padFor < RUN.tap) this.tapped = true; this.padFor = 0; this.runs = false; }
    // Running up to a valve, then standing there: it turns.
    const now = this.down || this.finger || (!!pressed && (!this.runs || (!pushed && !!(best?.hold || best?.during))));
    if (!now || this.tapped) { this.served = false; this.held = 0; }
    // What was held for one thing does not act on the next; a press that has just begun is meant for what is there now.
    if (best !== this.current) { this.current = best; this.held = 0; if (now && !this.tapped) this.served = true; }
    this.box.hidden = !best;
    if (best) {
      const label = typeof best.label === 'string' ? best.label : best.label();
      if (this.text.textContent !== label) this.text.textContent = label;
      const wait = best.hold ?? 0;
      if (best.during) { if ((now || this.tapped) && !this.served) best.during(dt); } // a press shorter than an image counts too
      else if (!this.served && (now || (this.tapped && !wait))) {
        this.held += dt;
        if (this.held >= wait) { this.served = true; this.held = 0; best.run(); }
      }
      this.bar.style.scale = `${wait && !this.served ? Math.min(1, this.held / wait) : 0} 1`;
    }
    this.tapped = false;
  }
}
