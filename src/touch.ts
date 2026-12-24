import brakeIcon from '@tabler/icons/outline/arrow-big-down.svg?raw';
import throttleIcon from '@tabler/icons/outline/arrow-big-up.svg?raw';
import boostIcon from '@tabler/icons/outline/flame.svg?raw';
import handbrakeIcon from '@tabler/icons/outline/parking-circle.svg?raw';
import pauseIcon from '@tabler/icons/outline/player-pause.svg?raw';
import radioIcon from '@tabler/icons/outline/radio.svg?raw';
import resetIcon from '@tabler/icons/outline/refresh.svg?raw';
import hornIcon from '@tabler/icons/outline/speakerphone.svg?raw';
import viewIcon from '@tabler/icons/outline/steering-wheel.svg?raw';
import type { Command } from './input';

const STICK = { reach: 58, deadzone: 0.1, curve: 1.4 }; // px to full lock, share of it, above 1: finer around the center
const EDGE = 56; // px, the stick never settles closer to the side of the screen
const LOOK = { x: 0.0025, y: 0.01 }; // share of a full glance per pixel
const GHOST = 700; // ms, a click this soon after a touch is the same press

type Pedal = 'throttle' | 'reverse' | 'handbrake' | 'boost';
const PEDALS: [Pedal, string, string][] = [
  ['handbrake', 'Frein à main', handbrakeIcon], ['boost', 'Boost', boostIcon],
  ['reverse', 'Frein', brakeIcon], ['throttle', 'Gaz', throttleIcon],
];
const ACTIONS: [Command, string, string][] = [
  ['help', 'Pause et aide', pauseIcon], ['view', 'Changer de vue', viewIcon], ['radio', 'Choisir une radio', radioIcon],
  ['reset', 'Remettre sur ses roues', resetIcon], ['horn', 'Klaxonner', hornIcon],
];
/** The same drawings for the help. */
export const TOUCH_ICONS = {
  throttle: throttleIcon, reverse: brakeIcon, handbrake: handbrakeIcon, boost: boostIcon,
  help: pauseIcon, view: viewIcon, radio: radioIcon, reset: resetIcon, horn: hornIcon,
};

const $ = (id: string) => document.getElementById(id)!;

/**
 * A press, by finger or by mouse. Browsers only make a click out of a finger that is alone on the screen,
 * and here another one is usually on the throttle.
 */
export function onTap(element: HTMLElement, action: () => void): void {
  let touched = -Infinity;
  element.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no click on what opens under the finger
  element.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    touched = e.timeStamp;
    action();
  });
  element.addEventListener('click', (e) => { if (e.timeStamp - touched > GHOST) action(); });
}

/** On-screen controls: steering under the left thumb, pedals under the right one, and the scene itself turns the view. */
export class TouchControls {
  throttle = 0;
  reverse = 0;
  steer = 0; // positive = right
  handbrake = false;
  boost = false;
  look = { x: 0, y: 0 }; // like the right stick of a gamepad
  private readonly base = $('touch-stick');
  private readonly knob = $('touch-knob');
  private readonly pedals = new Map<Pedal, HTMLElement>();
  private stick: { id: number; x: number; y: number } | null = null; // where its center is
  /** What each finger on the pedals presses. `gas`: it came from the throttle, which stays down. */
  private readonly feet = new Map<number, { pedal: Pedal; gas: boolean }>();
  private readonly eyes = new Map<number, { x: number; y: number }>();
  private spread = 1; // how much closer two fingers brought the view since last time

  constructor(commands: Record<Command, () => void>, scene: HTMLElement) {
    for (const [command, label, icon] of ACTIONS) {
      const button = this.button(label, icon);
      button.id = `touch-${command}`;
      onTap(button, commands[command]);
      (command === 'horn' ? $('touch') : $('touch-actions')).append(button);
    }
    for (const [pedal, label, icon] of PEDALS) {
      const button = this.button(label, icon);
      button.append(Object.assign(document.createElement('span'), { textContent: label }));
      this.pedals.set(pedal, button);
      $('touch-pedals').append(button);
    }
    $('touch').addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on Android
    onTap($('rescue'), commands.reset);
    this.listenStick($('touch-steering'));
    this.listenPedals($('touch-pedals'));
    this.listenScene(scene);
    window.addEventListener('blur', () => this.release());
  }

  /** Lifts every finger: they have to be put down again to count. */
  release(): void {
    if (!this.stick && !this.feet.size && !this.eyes.size) return;
    this.stick = null;
    this.feet.clear();
    this.eyes.clear();
    this.look.x = this.look.y = 0;
    this.drawStick(0, 0);
    this.press();
  }

  /** Times the camera distance since last time, 1 when nothing was pinched. */
  takePinch(): number {
    const { spread } = this;
    this.spread = 1;
    return spread;
  }

  private button(label: string, icon: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1; // the keyboard has its own keys, and the space bar must stay the handbrake
    button.ariaLabel = label;
    button.innerHTML = icon;
    button.querySelector('svg')!.setAttribute('aria-hidden', 'true');
    return button;
  }

  /** The stick comes under the thumb, wherever it lands, and follows it when it goes too far. */
  private listenStick(zone: HTMLElement): void {
    const move = (e: PointerEvent) => {
      const { stick } = this;
      if (stick?.id !== e.pointerId) return;
      const dx = e.clientX - stick.x, dy = e.clientY - stick.y;
      if (Math.abs(dx) > STICK.reach) stick.x += dx - Math.sign(dx) * STICK.reach;
      this.drawStick(e.clientX - stick.x, dy);
    };
    hold(zone, (e) => {
      if (this.stick) return;
      this.stick = { id: e.pointerId, x: Math.max(EDGE, e.clientX), y: e.clientY };
      move(e);
    }, move, (id) => {
      if (this.stick?.id !== id) return;
      this.stick = null;
      this.drawStick(0, 0);
    });
  }

  private drawStick(dx: number, dy: number): void {
    const { stick, base, knob } = this, { reach, deadzone, curve } = STICK;
    const x = Math.min(1, Math.max(-1, dx / reach)), far = Math.abs(x);
    this.steer = Math.sign(x) * (Math.max(0, far - deadzone) / (1 - deadzone)) ** curve;
    base.classList.toggle('held', !!stick);
    if (stick) {
      // offsetLeft ignores the transform: always from the place of rest.
      const home = base.offsetParent!.getBoundingClientRect();
      base.style.transform = `translate(${stick.x - home.left - base.offsetLeft - base.offsetWidth / 2}px, ${stick.y - home.top - base.offsetTop - base.offsetHeight / 2}px)`;
    } else base.style.transform = '';
    const high = Math.sqrt(1 - x * x) * reach; // stays in the circle
    knob.style.transform = `translate(${x * reach}px, ${Math.min(high, Math.max(-high, dy))}px)`;
  }

  /** A thumb slides from one pedal to the next: from the throttle, boost and handbrake come on top of it. */
  private listenPedals(zone: HTMLElement): void {
    const nearest = (e: PointerEvent): Pedal => {
      let found: Pedal = 'throttle', best = Infinity;
      for (const [pedal, element] of this.pedals) {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        const away = Math.hypot(Math.max(left - e.clientX, 0, e.clientX - right), Math.max(top - e.clientY, 0, e.clientY - bottom));
        if (away < best) [best, found] = [away, pedal];
      }
      return found;
    };
    hold(zone, (e) => {
      this.feet.set(e.pointerId, { pedal: nearest(e), gas: false });
      this.press();
    }, (e) => {
      const foot = this.feet.get(e.pointerId), pedal = nearest(e);
      if (!foot || foot.pedal === pedal) return;
      foot.gas = pedal !== 'reverse' && (foot.gas || foot.pedal === 'throttle');
      foot.pedal = pedal;
      this.press();
    }, (id) => { if (this.feet.delete(id)) this.press(); });
  }

  private press(): void {
    const down = new Set<Pedal>();
    for (const { pedal, gas } of this.feet.values()) {
      down.add(pedal);
      if (gas) down.add('throttle');
    }
    this.throttle = Number(down.has('throttle'));
    this.reverse = Number(down.has('reverse'));
    this.handbrake = down.has('handbrake');
    this.boost = down.has('boost');
    for (const [pedal, element] of this.pedals) element.classList.toggle('lit', down.has(pedal));
  }

  /** One finger looks around until it is lifted, two bring the view closer or farther. */
  private listenScene(scene: HTMLElement): void {
    const { eyes, look } = this;
    const gap = () => { const [a, b] = [...eyes.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); };
    hold(scene, (e) => { if (e.pointerType !== 'mouse' && eyes.size < 2) eyes.set(e.pointerId, { x: e.clientX, y: e.clientY }); }, (e) => {
      const eye = eyes.get(e.pointerId);
      if (!eye) return;
      const before = eyes.size === 2 ? gap() : 0;
      if (!before) {
        look.x = Math.min(1, Math.max(-1, look.x + (e.clientX - eye.x) * LOOK.x));
        look.y = Math.min(1, Math.max(-1, look.y + (e.clientY - eye.y) * LOOK.y));
      }
      eye.x = e.clientX;
      eye.y = e.clientY;
      if (before) this.spread *= before / gap();
    }, (id) => { if (eyes.delete(id) && !eyes.size) look.x = look.y = 0; });
  }
}

/** Follows each finger put down on `zone`, even once it has left it. */
function hold(zone: HTMLElement, down: (e: PointerEvent) => void, move: (e: PointerEvent) => void, up: (id: number) => void): void {
  zone.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    zone.setPointerCapture(e.pointerId);
    down(e);
  });
  zone.addEventListener('pointermove', move);
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zone.addEventListener(end, (e) => up(e.pointerId));
  if (zone.tagName !== 'CANVAS') zone.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // neither zoom nor magnifier
}
