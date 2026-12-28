import * as THREE from 'three';
import type { Stage } from '../../labs/stage';

/** One picture held for the player: from where to where the eye goes, what it looks at, for how long. In the frame of the world. */
export interface View { from: THREE.Vector3; to: THREE.Vector3; at: THREE.Vector3; /** s. */ long: number; fov?: number; /** Cut to that one at the end. */ then?: View }

const EASE = 0.75, LEAST = 0.6; // s to go there and back, s before a key gives the hand back
const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

/**
 * The great moments happen behind his back, or behind a wheel as large as he is: the picture leaves his shoulder, shows them, and
 * comes back. Pete stands still meanwhile; any new key, button or finger ends it.
 */
export class Shot {
  private view: View | null = null;
  private time = 0;
  private ending = 0;
  private pressed = true;
  /** It began while another one was on: a cut, and not from his shoulder. */
  private cut = false;
  private readonly eye = new THREE.Vector3();
  private readonly own = new THREE.Quaternion();
  private readonly undo: (() => void)[] = [];

  constructor(private readonly stage: Stage) {
    const on = (name: 'keydown' | 'pointerdown') => { const run = (e: Event) => { if (!(e as KeyboardEvent).repeat) this.skip(); }; addEventListener(name, run, true); this.undo.push(() => removeEventListener(name, run, true)); };
    on('keydown'); on('pointerdown');
  }
  get on(): boolean { return !!this.view; }
  play(view: View): void { if (this.stage.mode === 'orbit') return; this.cut = this.on; this.view = view; this.time = 0; this.ending = view.long; this.pressed = true; this.stage.controls.enabled = false; document.body.classList.add('watching'); }
  /** After the one that is on, by a cut; at once when there is none. */
  queue(view: View): void { if (this.view) this.view = { ...this.view, then: view }; else this.play(view); }
  private skip(): void { if (this.view && (this.cut || this.time > LEAST)) { this.view = { ...this.view, then: undefined }; this.ending = Math.min(this.ending, this.time + EASE); } }

  /** After the camera of Pete has moved: it is where the picture comes from and goes back to. */
  update(dt: number): void {
    const { view, stage: { camera, mode }, eye, own } = this;
    if (!view) return;
    this.time += dt;
    const down = !!navigator.getGamepads?.().some((pad) => pad?.connected && [0, 1, 2, 3].some((k) => pad.buttons[k]?.pressed));
    if (down && !this.pressed) this.skip();
    this.pressed = down;
    if (this.time >= this.ending && view.then && mode !== 'orbit') { this.play(view.then); this.update(0); return; }
    if (this.time >= this.ending || mode === 'orbit') { this.stop(); return; }
    const k = (this.cut ? 1 : smooth(this.time / EASE)) * (view.then ? 1 : smooth((this.ending - this.time) / EASE));
    own.copy(camera.quaternion); eye.copy(camera.position);
    camera.position.lerpVectors(view.from, view.to, smooth(this.time / view.long)); camera.up.set(0, 1, 0); camera.lookAt(view.at);
    camera.position.lerpVectors(eye, camera.position, k); camera.quaternion.slerpQuaternions(own, camera.quaternion.clone(), k);
    camera.fov = THREE.MathUtils.lerp(camera.fov, view.fov ?? camera.fov, k); // the camera of Pete sets its own again at each image
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  private stop(): void { if (!this.view) return; this.view = null; this.stage.controls.enabled = true; document.body.classList.remove('watching'); }
  dispose(): void { this.stop(); for (const undo of this.undo) undo(); }
}
