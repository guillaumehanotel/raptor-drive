import * as THREE from 'three';
import type { Controls } from '../input';

/** A camera that belongs to nobody: around a point one pushes along the ground. Mouse, fingers, keys, gamepad. */
export class Orbit {
  enabled = false;
  readonly target = new THREE.Vector3();
  distance = 90;
  yaw = 0.6;
  pitch = 0.62;
  /** m over the ground, the point one turns around. */
  lift = 1.5;
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private readonly keys = new Set<string>();
  private readonly goal = new THREE.Vector3();
  private spread = 0;
  private wantedDistance = 90;

  constructor(private readonly camera: THREE.PerspectiveCamera, canvas: HTMLElement, private readonly height: (x: number, z: number) => number) {
    canvas.addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
    canvas.addEventListener('pointerdown', (e) => { if (this.enabled) { canvas.setPointerCapture(e.pointerId); this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.spread = 0; } });
    canvas.addEventListener('pointermove', (e) => {
      const finger = this.fingers.get(e.pointerId);
      if (!finger || !this.enabled) return;
      const dx = e.clientX - finger.x, dy = e.clientY - finger.y, several = this.fingers.size > 1;
      finger.x = e.clientX; finger.y = e.clientY;
      if (several) {
        const [a, b] = [...this.fingers.values()], spread = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.spread) this.zoom(this.spread / spread);
        this.spread = spread;
        this.push(dx / 2, dy / 2);
      } else if (e.pointerType === 'mouse' && (e.buttons & 6 || e.shiftKey)) this.push(dx, dy);
      else { this.yaw -= dx * 0.005; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.03, 1.55); }
    });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => { this.fingers.delete((e as PointerEvent).pointerId); this.spread = 0; });
    canvas.addEventListener('wheel', (e) => { if (this.enabled) this.zoom(Math.exp(THREE.MathUtils.clamp(e.deltaY, -200, 200) * 0.0013)); }, { passive: true });
    addEventListener('keydown', (e) => { if (this.enabled && !(e.target instanceof HTMLInputElement)) this.keys.add(e.code); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.fingers.clear(); });
  }

  /** From where the player is, or from where it was left. */
  start(at: THREE.Vector3 | null): void {
    this.enabled = true;
    if (at) this.goal.copy(this.target.copy(at));
  }

  /** At once, for a view given by an address or a button. */
  look(x: number, z: number, distance = this.distance, yaw = this.yaw, pitch = this.pitch, y = this.height(x, z)): void {
    this.goal.copy(this.target.set(x, y, z));
    this.distance = this.wantedDistance = distance;
    this.yaw = yaw;
    this.pitch = pitch;
  }

  private zoom(factor: number): void { this.wantedDistance = THREE.MathUtils.clamp(this.wantedDistance * factor, 1.5, 30000); }

  private push(dx: number, dy: number): void {
    const scale = this.distance * 0.0016, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    this.goal.x -= (dx * cos + dy * sin) * scale;
    this.goal.z -= (-dx * sin + dy * cos) * scale;
  }

  update(dt: number, controls?: Controls): void {
    const on = (...codes: string[]) => (codes.some((code) => this.keys.has(code)) ? 1 : 0), stick = controls?.pad.stick, look = controls?.pad.look;
    const x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + (stick?.x ?? 0), y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') - (stick?.y ?? 0);
    if (x || y) this.push(-x * dt * 520, y * dt * 520);
    if (look) { this.yaw -= look.x * dt * 2; this.pitch = THREE.MathUtils.clamp(this.pitch + look.y * dt * 1.4, 0.03, 1.55); }
    this.zoom(Math.exp((on('KeyQ', 'PageDown') - on('KeyE', 'PageUp')) * dt * 1.5));
    const ease = 1 - Math.exp(-14 * dt);
    this.distance += (this.wantedDistance - this.distance) * ease;
    this.goal.y = this.height(this.goal.x, this.goal.z);
    this.target.lerp(this.goal, ease);
    const { camera, target, distance, yaw, pitch } = this, flat = Math.cos(pitch) * distance;
    camera.position.set(target.x + Math.sin(yaw) * flat, target.y + this.lift + Math.sin(pitch) * distance, target.z + Math.cos(yaw) * flat);
    camera.position.y = Math.max(camera.position.y, this.height(camera.position.x, camera.position.z) + 0.6);
    camera.lookAt(target.x, target.y + this.lift, target.z);
  }
}
