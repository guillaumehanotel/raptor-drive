import brakeIcon from '@tabler/icons/outline/arrow-big-down.svg?raw';
import throttleIcon from '@tabler/icons/outline/arrow-big-up.svg?raw';
import boostIcon from '@tabler/icons/outline/flame.svg?raw';
import handbrakeIcon from '@tabler/icons/outline/parking-circle.svg?raw';
import pauseIcon from '@tabler/icons/outline/player-pause.svg?raw';
import radioIcon from '@tabler/icons/outline/radio.svg?raw';
import hornIcon from '@tabler/icons/outline/speakerphone.svg?raw';
import doorIcon from '@tabler/icons/outline/door-exit.svg?raw';
import jumpIcon from '@tabler/icons/outline/arrow-big-up-line.svg?raw';
import abilityIcon from '@tabler/icons/outline/cactus.svg?raw';
import type { Command } from './input';

/** Drawn like the others: the cylinder of a revolver. */
const fireIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="6.8" r="1.5"/><circle cx="16.5" cy="9.4" r="1.5"/><circle cx="16.5" cy="14.6" r="1.5"/><circle cx="12" cy="17.2" r="1.5"/><circle cx="7.5" cy="14.6" r="1.5"/><circle cx="7.5" cy="9.4" r="1.5"/></svg>';

const STICK = { reach: 0.38, deadzone: 0.1, curve: 1.4 }; // share of its width to full lock, share of that, above 1: finer around the center
const LOOK = { x: 0.0025, y: 0.01 }; // share of a full glance per pixel
const TURN = 0.0062; // rad per pixel, for the view of Pete
const SPRINT = 1.3; // times the reach of the stick: a thumb pushed out of the circle runs
const GHOST = 700; // ms, a click this soon after a touch is the same press

type Pedal = 'throttle' | 'reverse' | 'handbrake' | 'boost';
const PEDALS: [Pedal, string, string][] = [
  ['handbrake', 'Frein à main', handbrakeIcon], ['boost', 'Boost', boostIcon],
  ['reverse', 'Frein', brakeIcon], ['throttle', 'Gaz', throttleIcon],
];
/** The rest is in the pause: the screen of a phone belongs to the desert. */
const ACTIONS: [Command, string, string][] = [
  ['pause', 'Pause', pauseIcon], ['radio', 'Choisir une radio', radioIcon], ['horn', 'Klaxonner', hornIcon],
];
/** The same drawings for the help. */
export const TOUCH_ICONS = {
  throttle: throttleIcon, reverse: brakeIcon, handbrake: handbrakeIcon, boost: boostIcon,
  pause: pauseIcon, radio: radioIcon, horn: hornIcon,
  door: doorIcon, jump: jumpIcon, ability: abilityIcon, fire: fireIcon,
};
type Move = 'jump' | 'ability' | 'door' | 'fire';
const MOVES: [Move, string, string][] = [['ability', 'Se rouler en boule ou prendre racine', abilityIcon], ['jump', 'Sauter, ouvrir le poncho', jumpIcon], ['fire', 'Tirer', ''], ['door', 'Descendre ou monter', doorIcon]];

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

/** On-screen controls: steering under a thumb, pedals under the other, and the scene itself turns the view. */
export class TouchControls {
  throttle = 0;
  reverse = 0;
  steer = 0; // positive = right
  handbrake = false;
  boost = false;
  look = { x: 0, y: 0 }; // like the right stick of a gamepad
  /** Pete walks: the stick moves him in every direction. */
  afoot = false;
  readonly walk = { x: 0, y: 0 }; // positive = right, up
  sprint = false;
  jump = false;
  private door = false;
  fire = false;
  private readonly taps = { jump: false, ability: false, fire: false, door: false };
  private readonly fingers = new Map<number, Move>();
  private readonly dragged = { x: 0, y: 0 };
  private readonly base = $('touch-stick');
  private readonly knob = $('touch-knob');
  private readonly pedals = new Map<Pedal, HTMLElement>();
  private stick: { id: number; x: number; y: number; reach: number } | null = null; // its center on the screen, px to full lock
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
      button.id = `touch-${pedal}`;
      this.pedals.set(pedal, button);
      $('touch-pedals').append(button);
    }
    for (const [move, label, icon] of MOVES) {
      const button = this.button(label, icon);
      button.id = `touch-${move}`;
      (move === 'door' ? $('touch') : $('touch-moves')).append(button);
      this.listenMove(button, move);
    }
    $('touch').addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on Android
    onTap($('rescue'), commands.reset);
    this.listenStick($('touch-steering'));
    this.listenPedals($('touch-pedals'));
    this.listenScene(scene);
    window.addEventListener('blur', () => this.release());
  }

  /** Lifts every finger: they have to be put down again to count. `keep`: but the one on the stick. */
  release(keep = false): void {
    if (!this.stick && !this.feet.size && !this.eyes.size && !this.fingers.size) return;
    if (!keep) this.stick = null;
    this.fingers.clear();
    this.holdMoves();
    this.feet.clear();
    this.eyes.clear();
    this.look.x = this.look.y = 0;
    if (!keep) this.drawStick(0, 0);
    this.press();
  }

  /** Times the camera distance since last time, 1 when nothing was pinched. */
  takePinch(): number {
    const { spread } = this;
    this.spread = 1;
    return spread;
  }

  /** rad since last time, to the right and down: for the view of Pete. */
  takeDrag(): { x: number; y: number } {
    DRAG.x = this.dragged.x * TURN;
    DRAG.y = this.dragged.y * TURN;
    this.dragged.x = this.dragged.y = 0;
    return DRAG;
  }

  takeTaps(): { jump: boolean; ability: boolean; fire: boolean } {
    TAPS.jump = this.taps.jump;
    TAPS.ability = this.taps.ability;
    TAPS.fire = this.taps.fire;
    this.taps.jump = this.taps.ability = this.taps.fire = false;
    return TAPS;
  }

  /** Held, or tapped since last time: a tap may be shorter than an image. */
  takeDoor(): boolean {
    const down = this.door || this.taps.door;
    this.taps.door = false;
    return down;
  }

  private listenMove(button: HTMLElement, move: Move): void {
    hold(button, (e) => {
      this.fingers.set(e.pointerId, move);
      this.taps[move] = true;
      this.holdMoves();
    }, () => {}, (id) => { if (this.fingers.delete(id)) this.holdMoves(); });
  }

  private holdMoves(): void {
    const down = [...this.fingers.values()];
    this.jump = down.includes('jump');
    this.door = down.includes('door');
    this.fire = down.includes('fire');
    for (const [move] of MOVES) $(`touch-${move}`).classList.toggle('lit', down.includes(move));
  }

  private button(label: string, icon: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1; // the keyboard has its own keys, and the space bar must stay the handbrake
    button.ariaLabel = label;
    button.innerHTML = icon;
    button.querySelector('svg')?.setAttribute('aria-hidden', 'true'); // that of the gun is drawn with its rounds
    return button;
  }

  /** The stick never moves: the thumb learns where it is. A press on its side steers at once. */
  private listenStick(zone: HTMLElement): void {
    const move = (e: PointerEvent) => {
      const { stick } = this;
      if (stick?.id !== e.pointerId) return;
      this.drawStick((e.clientX - stick.x) / stick.reach, (e.clientY - stick.y) / stick.reach);
    };
    hold(zone, (e) => {
      if (this.stick) return;
      const { left, top, width, height } = this.base.getBoundingClientRect();
      this.stick = { id: e.pointerId, x: left + width / 2, y: top + height / 2, reach: width * STICK.reach };
      move(e);
    }, move, (id) => {
      if (this.stick?.id !== id) return;
      this.stick = null;
      this.drawStick(0, 0);
    });
  }

  /** From the center, 1 = full lock. */
  private drawStick(dx: number, dy: number): void {
    const { stick, base, knob } = this, { deadzone, curve } = STICK;
    const push = Math.hypot(dx, dy), share = push > deadzone ? Math.min(1, (push - deadzone) / (1 - deadzone)) / push : 0;
    this.walk.x = dx * share;
    this.walk.y = -dy * share;
    this.sprint = this.afoot && push > SPRINT;
    base.classList.toggle('sprint', this.sprint);
    const x = Math.min(1, Math.max(-1, dx)), far = Math.abs(x), high = Math.sqrt(1 - x * x); // stays in the circle
    this.steer = Math.sign(x) * (Math.max(0, far - deadzone) / (1 - deadzone)) ** curve;
    base.classList.toggle('held', !!stick);
    knob.style.transform = stick ? `translate(${x * stick.reach}px, ${Math.min(high, Math.max(-high, dy)) * stick.reach}px)` : '';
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
        this.dragged.x += e.clientX - eye.x;
        this.dragged.y += e.clientY - eye.y;
        look.x = Math.min(1, Math.max(-1, look.x + (e.clientX - eye.x) * LOOK.x));
        look.y = Math.min(1, Math.max(-1, look.y + (e.clientY - eye.y) * LOOK.y));
      }
      eye.x = e.clientX;
      eye.y = e.clientY;
      if (before) this.spread *= before / gap();
    }, (id) => { if (eyes.delete(id) && !eyes.size) look.x = look.y = 0; });
  }
}

const DRAG = { x: 0, y: 0 }, TAPS = { jump: false, ability: false, fire: false };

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
