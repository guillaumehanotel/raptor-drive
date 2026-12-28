import * as THREE from 'three';
import type { Stage } from '../../labs/stage';
import type { Prop } from './set';
import { FLOWER } from './plan';

/** Degrees across the picture in the lens; rad one may turn it, to each side and up; where it was left pointing, from the flower. */
const LENS = 7.5, WIDE = 0.24, HIGH = 0.05, LEFT = 0.15;
/** Rad of a pixel of the mouse, of a finger, and per second of a stick or an arrow. */
const MOUSE = 0.00022, STICK = 0.11;

/** The telescope on the rise: one puts an eye to it, and looks for something. Until then, nobody says there is anything to see. */
export class Scope {
  /** An eye is in it. */
  open = false;
  /** s the flower has been in the picture, this time. */
  seen = 0;
  /** Both eyes away from it, after having looked. */
  onLeave: () => void = () => {};
  private yaw = 0;
  private pitch = 0;
  private k = 0;
  private readonly eye = new THREE.Vector3();
  private readonly target = new THREE.Vector3();
  private readonly back = { at: new THREE.Vector3(), turn: new THREE.Quaternion(), fov: 60 };
  private readonly spot = new THREE.Vector3();
  private readonly keys = new Set<string>();
  private finger: { x: number; y: number } | null = null;
  private readonly ring = document.createElement('div');
  private readonly undo: (() => void)[] = [];
  private pressed = true;

  constructor(private readonly stage: Stage, prop: Prop, private readonly height: (x: number, z: number) => number) {
    prop.group.updateMatrixWorld(true);
    this.eye.set(0.35, 1.36, -0.45).applyMatrix4(prop.group.matrixWorld);
    const stand = new THREE.Vector3(0.35, 0, 0.75).applyMatrix4(prop.group.matrixWorld);
    stage.actions.add({ at: stand, reach: 2.7, label: 'Regarder', ready: () => !this.open && this.k === 0, run: () => this.enter() });
    this.ring.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%,transparent 0 min(38vw,43vh),#120c08 min(39vw,44.5vh))';
    stage.renderer.domElement.after(this.ring); // under all that is written
    const on = <K extends keyof WindowEventMap>(name: K, run: (e: WindowEventMap[K]) => void) => { addEventListener(name, run, true); this.undo.push(() => removeEventListener(name, run, true)); };
    on('keydown', (e) => { if (!this.open) return; if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'KeyX' || e.code === 'Space') { if (!e.repeat) this.leave(); e.stopPropagation(); } else this.keys.add(e.code); });
    on('keyup', (e) => { this.keys.delete(e.code); });
    on('mousemove', (e) => { if (this.open) this.turn(-e.movementX * MOUSE, -e.movementY * MOUSE); });
    on('pointerdown', (e) => { if (!this.open || e.pointerType !== 'touch') return; if (e.clientY > innerHeight * 0.86) this.leave(); else this.finger = { x: e.clientX, y: e.clientY }; });
    on('pointermove', (e) => { if (!this.open || !this.finger) return; this.turn((e.clientX - this.finger.x) * MOUSE * 1.6, (e.clientY - this.finger.y) * MOUSE * 1.6); this.finger = { x: e.clientX, y: e.clientY }; });
    on('pointerup', () => { this.finger = null; });
  }
  private turn(yaw: number, pitch: number): void { this.yaw = THREE.MathUtils.clamp(this.yaw + yaw, -WIDE, WIDE); this.pitch = THREE.MathUtils.clamp(this.pitch + pitch, -HIGH, HIGH); }

  enter(): void {
    const { stage: { camera, controls, sound }, back } = this;
    this.open = true; document.body.classList.add('watching'); this.seen = 0; this.pressed = true;
    this.yaw = LEFT; this.pitch = 0;
    this.keys.clear();
    back.at.copy(camera.position); back.turn.copy(camera.quaternion); back.fov = camera.fov;
    controls.enabled = false;
    sound.play('latch', this.eye, 0.5, 10, 1.7);
  }
  leave(): void { if (!this.open) return; this.open = false; document.body.classList.remove('watching'); this.finger = null; this.stage.sound.play('latch', this.eye, 0.4, 10, 1.3); }

  /** Whether the great flower is in the picture of anybody, large enough for the eye and before no hill. */
  shows(): boolean {
    const { stage: { camera }, spot, height } = this, { position: from } = camera;
    spot.set(FLOWER.x, FLOWER.y, FLOWER.z).project(camera);
    if (spot.z > 1 || Math.hypot(spot.x * camera.aspect, spot.y) > (this.open ? 0.5 : 0.8)) return false;
    const away = Math.hypot(FLOWER.x - from.x, FLOWER.z - from.z), tall = FLOWER.half / away / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    if (tall < 0.03) return false;
    for (let d = 60; d < away - 300; d += 45) { const t = d / away; if (height(from.x + (FLOWER.x - from.x) * t, from.z + (FLOWER.z - from.z) * t) > from.y + (FLOWER.y - from.y) * t) return false; }
    return true;
  }

  update(dt: number): void {
    const { stage: { camera, controls, hero }, back, eye, target, ring, keys } = this;
    if (!this.open && this.k === 0) return;
    this.k = THREE.MathUtils.clamp(this.k + (this.open ? dt : -dt) / 0.35, 0, 1);
    if (this.open) {
      const pad = navigator.getGamepads?.().find((one) => one?.connected), dead = (v = 0) => (Math.abs(v) > 0.16 ? v : 0), held = (...codes: string[]) => (codes.some((code) => keys.has(code)) ? 1 : 0), down = !!pad && [0, 1, 2, 3].some((k) => pad.buttons[k]?.pressed);
      this.turn(-STICK * dt * (held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA', 'KeyQ') + dead(pad?.axes[0]) + dead(pad?.axes[2])), -STICK * 0.5 * dt * (held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW', 'KeyZ') + dead(pad?.axes[1]) + dead(pad?.axes[3])));
      if (down && !this.pressed) this.leave();
      this.pressed = down;
    }
    const k = this.k * this.k * (3 - 2 * this.k);
    ring.style.opacity = String(Math.max(0, k * 2 - 1));
    const course = Math.atan2(FLOWER.x - eye.x, FLOWER.z - eye.z) + this.yaw, rise = Math.atan2(FLOWER.y - 6 - eye.y, Math.hypot(FLOWER.x - eye.x, FLOWER.z - eye.z)) + this.pitch;
    target.set(Math.sin(course) * Math.cos(rise), Math.sin(rise), Math.cos(course) * Math.cos(rise)).add(eye);
    if (k > 0) {
      const fov = THREE.MathUtils.lerp(back.fov, LENS, k);
      camera.position.lerpVectors(back.at, eye, Math.min(1, k * 1.4));
      camera.up.set(0, 1, 0);
      camera.lookAt(target);
      if (k < 1) { const own = camera.quaternion.clone(); camera.quaternion.slerpQuaternions(back.turn, own, k); }
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      hero.figure.show(k < 0.7);
    }
    if (this.open) { this.seen = this.k === 1 && this.shows() ? this.seen + dt : Math.max(0, this.seen - dt); return; }
    if (this.k > 0) return;
    ring.style.opacity = '0';
    camera.fov = back.fov;
    camera.updateProjectionMatrix();
    hero.figure.show(true);
    controls.enabled = true;
    this.onLeave();
  }
  dispose(): void { for (const undo of this.undo) undo(); this.ring.remove(); }
}
