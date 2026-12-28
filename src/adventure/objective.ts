import * as THREE from 'three';
import type { Arena, Part } from '../labs/contract';
import './objective.css';

/** What is to be done now, in a few words, and a mark over the place, with its distance. */
export class Objective implements Part {
  private readonly box = document.createElement('div');
  private readonly mark = document.createElement('div');
  private readonly far = document.createElement('span');
  private readonly spot = new THREE.Vector3();
  private at: THREE.Vector3 | null = null;
  private text = '';
  private shown = '';

  constructor(private readonly arena: Arena) {
    this.box.id = 'goal';
    this.box.hidden = this.mark.hidden = true;
    this.mark.id = 'goal-mark';
    this.mark.append(this.far);
    document.body.append(this.box, this.mark);
    arena.add(this);
  }
  /** `at` is read at each image: it may move. */
  set(text: string, at: THREE.Vector3 | null = null): void {
    this.at = at;
    if (text === this.text) return;
    this.text = text;
    this.box.textContent = text;
    this.box.hidden = !text;
    this.box.getAnimations().forEach((one) => one.cancel());
    if (text) this.box.animate([{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: 'ease-out' });
  }
  /** What is written, '' for nothing: whoever only has something small to say waits for its turn. */
  get said(): string { return this.text; }
  update(): void {
    const { at, spot, mark, arena: { camera, focus } } = this, away = at ? at.distanceTo(focus) : 0;
    if (!at || away < 2.2) { mark.hidden = true; return; }
    spot.copy(at).project(camera);
    // What is behind stays on the edge of the screen.
    if (spot.z > 1) { spot.x = -spot.x * 9; spot.y = -0.8; }
    const x = THREE.MathUtils.clamp(spot.x, -0.94, 0.94), y = THREE.MathUtils.clamp(spot.y, -0.86, 0.8);
    mark.hidden = false;
    mark.style.translate = `${((x + 1) / 2) * innerWidth}px ${((1 - y) / 2) * innerHeight}px`;
    const text = away < 1000 ? `${Math.round(away)} m` : `${(away / 1000).toFixed(1).replace('.', ',')} km`;
    if (text !== this.shown) this.far.textContent = this.shown = text;
  }
  dispose(): void { this.box.remove(); this.mark.remove(); }
}
