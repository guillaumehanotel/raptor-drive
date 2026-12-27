import * as THREE from 'three';
import type { XboxPad } from './gamepad';
import { clock } from './hud';

const REACH = 60; // m around the subject: further, neither the plants nor the shadows are ready
const FLOOR = 0.4; // m above the ground
const SPEED = { usual: 7, fast: 28 }; // m/s
const LENS = { wide: 90, long: 15, usual: 60 }; // degrees
const TILT = 45; // degrees
const DRAG = 0.0035; // rad per pixel, at the usual lens
const STICK = 1.7; // rad/s
const TAP = 6; // px: a finger that moves less only touched
const FAST_KEYS = ['ShiftLeft', 'ShiftRight'];
const MOVES: Record<string, [number, number, number]> = { KeyW: [1, 0, 0], KeyS: [-1, 0, 0], KeyD: [0, 1, 0], KeyA: [0, -1, 0], KeyE: [0, 0, 1], KeyQ: [0, 0, -1] }; // forward, right, up
const SLIDERS = ['hour', 'zoom', 'tilt'] as const;
type Slider = (typeof SLIDERS)[number];

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const { clamp, degToRad } = THREE.MathUtils;

/** A camera of one's own in a game that stands still. It only says where to look from: the game draws. */
export class Photo {
  isOpen = false;
  /** Hour of the picture, not of the game. */
  hour = 12;
  /** The player asks for the picture. */
  wanted = false;
  private readonly root = $('photo');
  private readonly inputs = Object.fromEntries(SLIDERS.map((name) => [name, $<HTMLInputElement>(`photo-${name}`)])) as Record<Slider, HTMLInputElement>;
  private readonly subject = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private readonly turn = new THREE.Euler(0, 0, 0, 'YXZ');
  private yaw = 0;
  private pitch = 0;
  private fov = LENS.usual;
  private start = { at: new THREE.Vector3(), yaw: 0, pitch: 0, fov: LENS.usual, hour: 12 };
  private readonly keys = new Set<string>();
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private travelled = 0; // px, by the finger or the mouse that is down
  private changed = false;
  private saidTimer = 0;

  /** `ground`: height at a place. `onToggle` freezes the game. */
  constructor(private readonly ground: (x: number, z: number) => number, private readonly onToggle: (open: boolean, held: string[]) => void) {
    const { inputs, root } = this;
    inputs.hour.addEventListener('input', () => { this.hour = inputs.hour.valueAsNumber; this.write(); });
    inputs.zoom.addEventListener('input', () => { this.fov = LENS.wide + LENS.long - inputs.zoom.valueAsNumber; this.write(); });
    inputs.tilt.addEventListener('input', () => this.write());
    $('photo-take').addEventListener('click', () => { this.wanted = true; });
    $('photo-reset').addEventListener('click', () => this.reset());
    $('photo-hide').addEventListener('click', () => this.bare(true));
    $('photo-close').addEventListener('click', () => this.close());
    // Clicked with the mouse, a button does not keep the Enter key for itself.
    $('photo-panel').addEventListener('click', (e) => { if (e.detail) (e.target as HTMLElement).closest('button')?.blur(); });

    // Before the game and its menu, which must not hear these keys. Those of the browser and the one of the sound go through.
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen || /^F\d+$/.test(e.key) || e.ctrlKey || e.metaKey || e.code === 'KeyB') return;
      e.stopImmediatePropagation();
      if (e.code in MOVES || FAST_KEYS.includes(e.code)) this.keys.add(e.code);
      else if (e.repeat) return;
      else if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); this.close(); }
      else if (e.code === 'KeyH') this.bare(!root.classList.contains('bare'));
      else if (e.code === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) this.wanted = true; // the browser presses the button in focus
    }, true);
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), true);
    window.addEventListener('blur', () => { this.keys.clear(); this.fingers.clear(); });
    window.addEventListener('resize', () => { this.changed = true; });

    const view = $('photo-view');
    view.addEventListener('pointerdown', (e) => {
      view.setPointerCapture(e.pointerId);
      if (!this.fingers.size) this.travelled = 0;
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    view.addEventListener('pointermove', (e) => this.drag(e));
    view.addEventListener('pointerup', (e) => {
      if (this.fingers.delete(e.pointerId) && !this.fingers.size && this.travelled < TAP) this.bare(false);
    });
    view.addEventListener('pointercancel', (e) => this.fingers.delete(e.pointerId));
    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom(Math.exp(clamp(e.deltaY, -200, 200) * 0.001));
    }, { passive: false });
    view.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** From where the game looked, around `subject`. */
  open(camera: THREE.PerspectiveCamera, subject: THREE.Vector3, hour: number): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.wanted = false;
    this.keys.clear();
    this.fingers.clear();
    this.subject.copy(subject);
    const facing = camera.getWorldDirection(new THREE.Vector3());
    this.start = { at: camera.position.clone(), yaw: Math.atan2(facing.x, facing.z), pitch: Math.asin(clamp(facing.y, -1, 1)), fov: clamp(camera.fov, LENS.long, LENS.wide), hour };
    this.reset();
    this.bare(false);
    this.root.hidden = false;
    $('photo-said').hidden = true;
    document.body.classList.add('photo');
    $('photo-take').focus({ preventScroll: true });
    this.onToggle(true, []);
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.hidden = true;
    document.body.classList.remove('photo');
    (document.activeElement as HTMLElement | null)?.blur();
    this.onToggle(false, [...this.keys]);
  }

  /** Once per image. True when the picture has changed. */
  update(pad: XboxPad, dt: number): boolean {
    if (pad.menu.back || pad.menu.pause) { this.close(); return false; }
    if (pad.menu.confirm) this.wanted = true;
    if (pad.menu.choose) this.reset();
    if (pad.pressed.has('Y')) this.bare(!this.root.classList.contains('bare'));
    // The sticks move and look: only the cross goes through the sliders.
    const row = Number(pad.pressed.has('Down')) - Number(pad.pressed.has('Up'));
    if (row) {
      const now = SLIDERS.findIndex((name) => this.inputs[name] === document.activeElement);
      this.inputs[SLIDERS[now < 0 ? 0 : (now + row + SLIDERS.length) % SLIDERS.length]].focus({ focusVisible: true } as FocusOptions);
    }
    const slide = Number(pad.held.has('Right')) - Number(pad.held.has('Left')), input = SLIDERS.map((name) => this.inputs[name]).find((one) => one === document.activeElement);
    if (slide && input) {
      input.valueAsNumber += slide * dt * (Number(input.max) - Number(input.min)) / 5;
      input.dispatchEvent(new Event('input'));
    }

    const way = [-pad.stick.y, pad.stick.x, pad.throttle - pad.brake];
    for (const key of this.keys) MOVES[key]?.forEach((share, k) => { way[k] += share; });
    if (way.some((share) => share)) this.move(way[0], way[1], way[2], dt * (FAST_KEYS.some((key) => this.keys.has(key)) || pad.held.has('LB') ? SPEED.fast : SPEED.usual));
    if (pad.look.x || pad.look.y) this.look(pad.look.x * STICK * dt, pad.look.y * STICK * dt);
    const { changed } = this;
    this.changed = false;
    return changed;
  }

  place(camera: THREE.PerspectiveCamera): void {
    camera.position.copy(this.at);
    camera.quaternion.setFromEuler(this.turn.set(this.pitch, this.yaw + Math.PI, degToRad(-this.inputs.tilt.valueAsNumber)));
    camera.fov = this.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** The picture is on its way to the player. */
  said(text: string): void {
    const element = $('photo-said');
    element.textContent = text;
    element.hidden = false;
    clearTimeout(this.saidTimer);
    this.saidTimer = window.setTimeout(() => { element.hidden = true; }, 2500);
  }

  /** A white blink, as a shutter. */
  blink(): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $('photo-view').animate([{ background: 'rgb(255 255 255 / 0.7)' }, { background: 'transparent' }], { duration: 260, easing: 'ease-out' });
  }

  private reset(): void {
    const { start } = this;
    this.at.copy(start.at);
    Object.assign(this, { yaw: start.yaw, pitch: start.pitch, fov: start.fov, hour: start.hour });
    this.inputs.tilt.valueAsNumber = 0;
    this.move(0, 0, 0, 0);
    this.write();
  }

  /** Without the settings: nothing but the picture. */
  private bare(yes: boolean): void {
    this.root.classList.toggle('bare', yes);
    if (yes) (document.activeElement as HTMLElement | null)?.blur();
  }

  private move(ahead: number, aside: number, rise: number, length: number): void {
    const { at, subject, yaw, pitch } = this, flat = Math.cos(pitch);
    at.x += length * (ahead * Math.sin(yaw) * flat - aside * Math.cos(yaw));
    at.z += length * (ahead * Math.cos(yaw) * flat + aside * Math.sin(yaw));
    at.y += length * (rise + ahead * Math.sin(pitch));
    at.sub(subject).clampLength(0, REACH).add(subject);
    at.y = Math.max(at.y, this.ground(at.x, at.z) + FLOOR);
    this.changed = true;
  }

  /** rad, right and down. The longer the lens, the slower. */
  private look(right: number, down: number): void {
    const share = this.fov / LENS.usual;
    this.yaw -= right * share;
    this.pitch = clamp(this.pitch - down * share, -1.5, 1.5);
    this.changed = true;
  }

  private zoom(factor: number): void {
    this.fov = clamp(this.fov * factor, LENS.long, LENS.wide);
    this.write();
  }

  /** One finger or the mouse looks around. Two carry the camera, and closer together or apart they send it back or forward: the lens has its slider. */
  private drag(e: PointerEvent): void {
    const finger = this.fingers.get(e.pointerId);
    if (!finger) return;
    const dx = e.clientX - finger.x, dy = e.clientY - finger.y, other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1];
    const before = other ? Math.hypot(finger.x - other.x, finger.y - other.y) : 0;
    finger.x = e.clientX;
    finger.y = e.clientY;
    this.travelled += Math.abs(dx) + Math.abs(dy);
    if (!other) return this.look(-dx * DRAG, -dy * DRAG);
    this.move((Math.hypot(finger.x - other.x, finger.y - other.y) - before) * 3, -dx, dy, 0.012);
  }

  private write(): void {
    const { hour, zoom, tilt } = this.inputs;
    hour.valueAsNumber = this.hour;
    zoom.valueAsNumber = LENS.wide + LENS.long - this.fov;
    $('photo-hour-value').textContent = clock(this.hour);
    $('photo-zoom-value').textContent = `× ${(Math.tan(degToRad(LENS.usual / 2)) / Math.tan(degToRad(this.fov / 2))).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
    $('photo-tilt-value').textContent = `${tilt.valueAsNumber} °`;
    for (const input of [hour, zoom, tilt]) input.style.setProperty('--value', `${((input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min))) * 100}%`);
    this.changed = true;
  }
}

/** To the photos of a phone through its own sheet, to the downloads of a computer. */
export async function keepPicture(blob: Blob, name: string, touch: boolean): Promise<boolean> {
  const file = new File([blob], name, { type: blob.type });
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return false; // closed by the player
    }
  }
  const link = document.createElement('a'), url = URL.createObjectURL(blob);
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}
