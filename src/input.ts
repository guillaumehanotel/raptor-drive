import { XboxPad } from './gamepad';
import { Tilt } from './tilt';
import { TouchControls } from './touch';
import { isMapKey } from './world-map';

/** What the driver asks for. Keys give all or nothing, a gamepad or a finger anything in between. */
export interface DriveInput {
  throttle: number; // 0..1
  reverse: number; // 0..1, brakes first when rolling forward
  steer: number; // -1..1, positive = left
  handbrake: boolean;
  boost: boolean;
}

/** What Pete is asked to do, in the axes of the view. */
export interface WalkInput {
  x: number; // -1..1, positive = right
  y: number; // -1..1, positive = away from the camera
  sprint: boolean;
  slow: boolean;
  /** `Tap`: pressed since the last poll, even if it is already up. */
  jump: boolean;
  jumpTap: boolean;
  abilityTap: boolean;
  fire: boolean;
  fireTap: boolean;
}

export type Command = 'reset' | 'recenter' | 'view' | 'newWorld' | 'help' | 'horn' | 'map' | 'radio' | 'pause' | 'photo';
/** What is in the hands of the player: the labels follow. */
export type Device = 'keys' | 'pad' | 'touch';

// Read by physical key position (e.code) so ZQSD on AZERTY and WASD on QWERTY both work.
const DRIVE_KEYS = {
  throttle: ['KeyW', 'ArrowUp'],
  reverse: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  handbrake: ['Space'],
  boost: ['ShiftLeft', 'AltLeft'],
};
const COMMAND_KEYS: Record<string, Command> = { KeyR: 'reset', KeyC: 'recenter', KeyV: 'view', KeyN: 'newWorld', KeyH: 'help', KeyG: 'horn', KeyP: 'photo' };
const RADIO_KEY = 'KeyE';
const WALK_KEYS = {
  sprint: ['ShiftLeft', 'ShiftRight'],
  slow: ['AltLeft'],
  jump: ['Space'],
  ability: ['ControlLeft', 'KeyQ'],
  fire: ['KeyJ'], // and the mouse, which belongs to Pete
};
const DOOR_KEY = 'KeyX';
const WAYS = new Set([...DRIVE_KEYS.throttle, ...DRIVE_KEYS.reverse, ...DRIVE_KEYS.left, ...DRIVE_KEYS.right]);
const held = new Set([...Object.values(DRIVE_KEYS).flat(), ...Object.values(WALK_KEYS).flat(), RADIO_KEY, DOOR_KEY]);
export const DOOR_HOLD = 0.35; // s the button of the gamepad is held to open the door: a short press puts the vehicle back

/** Merges the keyboard, the gamepad and the touch screen: all work at any time, without a setting. */
export class Controls {
  readonly drive: DriveInput = { throttle: 0, reverse: 0, steer: 0, handbrake: false, boost: false };
  readonly walk: WalkInput = { x: 0, y: 0, sprint: false, slow: false, jump: false, jumpTap: false, abilityTap: false, fire: false, fireTap: false };
  /** In or out: pressed just now, and for how long (s). */
  readonly door = { tap: false, held: 0 };
  /** Pete walks: the same keys, sticks and buttons mean something else. */
  afoot = false;
  readonly pad = new XboxPad();
  readonly touch: TouchControls;
  readonly tilt = new Tilt();
  /** Where to look, like the right stick of a gamepad. */
  readonly look = { x: 0, y: 0 };
  /** The radio button is down. */
  radio = false;
  private readonly tapped = new Set<string>(); // since the last poll: a quick press may start and end between two frames
  private doorSince = 0; // ms, 0 = up
  private doorServed = false;
  /** On a QWERTY keyboard, Ctrl and the key that walks forward close the tab. The first press of that key tells. */
  ctrlSafe = true;
  /** Adventure: getting out, the directions held go on counting. */
  fluid = false;
  /** The menu is open: it has the keys and the buttons. */
  enabled = false;
  /** The large map, the help, the pause or the photo mode is open: same thing, for a moment. */
  paused = false;
  /** Physically down, whatever the game makes of it, mouse button included: for the keys drawn on the screen. */
  private readonly hands = new Set<string>();
  private readonly struck = new Set<string>(); // since `forgetStruck`
  private readonly down = new Set<string>();
  private readonly stale = new Set<string>(); // held since the help was open: they wait to be pressed again
  device: Device = 'keys';

  constructor(private readonly commands: Record<Command, () => void>, scene: HTMLElement, private readonly onDevice: (device: Device) => void) {
    this.touch = new TouchControls(commands, scene);
    if (matchMedia('(hover: none) and (pointer: coarse)').matches) this.use('touch');
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') this.use('touch');
      else if (e.pointerType === 'mouse') this.use('keys');
    }, true);
    // Not a pointer event: those only tell the first of several buttons.
    window.addEventListener('mousedown', (e) => { if (e.button === 0) this.touched('LeftClick'); }, true);
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.hands.delete('LeftClick'); }, true);
    window.addEventListener('keydown', (e) => {
      if (!/^(Audio|Media|Power)/.test(e.key)) this.use('keys'); // the volume buttons of a tablet
      if (!e.repeat) this.touched(e.code);
      const command = isMapKey(e) ? 'map' : COMMAND_KEYS[e.code];
      if (e.code === 'KeyW' && !e.ctrlKey) this.ctrlSafe = e.key.toLowerCase() !== 'w';
      if (this.paused || (!this.enabled && command !== 'newWorld')) return;
      if (e.code === 'ControlLeft' && !this.ctrlSafe) return;
      if (held.has(e.code)) {
        e.preventDefault();
        if (e.repeat && this.stale.has(e.code)) return;
        this.stale.delete(e.code);
        this.down.add(e.code);
        if (!e.repeat) this.tapped.add(e.code);
      } else if (!e.repeat && command) this.commands[command]();
    });
    window.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
      this.stale.delete(e.code);
      this.hands.delete(e.code);
      if (this.enabled && e.code === 'AltLeft') e.preventDefault(); // otherwise the browser goes to its own menu
    });
    window.addEventListener('blur', () => { this.down.clear(); this.hands.clear(); });
  }

  /** Nothing is pressed any more, until it is pressed again. */
  release(held: string[]): void {
    this.down.clear();
    this.tapped.clear();
    this.stale.clear();
    for (const code of held) this.stale.add(code);
  }

  /** Pete gets in or out: what is held was meant for the other one, and waits to be let go. */
  hush(): void {
    // Thrown out at full speed, the thumb stays on the stick: it moves him at once.
    const on = this.fluid && this.afoot, kept = on ? [...this.down].filter((code) => WAYS.has(code)) : [];
    this.release([...this.down, ...this.stale].filter((code) => !kept.includes(code)));
    for (const code of kept) this.down.add(code);
    this.pad.hush(on);
    this.touch.release(on);
    this.doorServed = true;
  }

  get usesMouse(): boolean { return this.device === 'keys'; }

  private touched(code: string): void {
    if (!this.enabled || this.paused || this.device !== 'keys') return;
    this.hands.add(code);
    this.struck.add(code);
  }
  /** One of these keys, mouse or gamepad buttons is down, as the help names them. */
  isDown(codes: readonly string[]): boolean {
    for (const code of codes) if (this.hands.has(code) || this.pad.held.has(code)) return true;
    return false;
  }
  /** Or was pressed since `forgetStruck`: a short press may start and end between two images. */
  wasStruck(codes: readonly string[]): boolean {
    for (const code of codes) if (this.struck.has(code) || this.pad.pressed.has(code)) return true;
    return false;
  }
  forgetStruck(): void { this.struck.clear(); }

  /** Once per drawn frame, before the physics. */
  poll(): void {
    const { pad, drive, touch, look, walk, tapped } = this;
    pad.afoot = touch.afoot = this.afoot;
    const pressed = pad.poll();
    this.tilt.update();
    // A worn trigger, or a gamepad lying on something, does not take over from the hands on the keyboard: a new press does.
    if (pad.active && (this.device === 'pad' || !this.hands.size || pad.pressed.size)) this.use('pad');
    if (!this.enabled || this.paused) {
      touch.release();
      look.x = look.y = 0;
      Object.assign(drive, { throttle: 0, reverse: 0, steer: 0, handbrake: true, boost: false });
      Object.assign(walk, { x: 0, y: 0, sprint: false, slow: false, jump: false, jumpTap: false, abilityTap: false, fire: false, fireTap: false });
      this.door.tap = false;
      this.door.held = 0;
      tapped.clear();
      return;
    }
    for (const command of pressed) this.commands[command]();
    this.pollDoor();

    const key = (name: keyof typeof DRIVE_KEYS) => (DRIVE_KEYS[name].some((code) => this.down.has(code)) ? 1 : 0);
    if (this.afoot) {
      const on = (name: keyof typeof WALK_KEYS) => WALK_KEYS[name].some((code) => this.down.has(code)), hit = (name: keyof typeof WALK_KEYS) => WALK_KEYS[name].some((code) => tapped.has(code));
      const taps = touch.takeTaps();
      Object.assign(drive, { throttle: 0, reverse: 0, steer: 0, handbrake: false, boost: false });
      walk.x = Math.min(1, Math.max(-1, key('right') - key('left') + pad.stick.x + touch.walk.x));
      walk.y = Math.min(1, Math.max(-1, key('throttle') - key('reverse') - pad.stick.y + touch.walk.y));
      walk.sprint = on('sprint') || pad.sprint || touch.sprint;
      walk.slow = on('slow');
      walk.jump = on('jump') || pad.jump || touch.jump;
      walk.jumpTap = hit('jump') || pad.jumpTap || taps.jump;
      walk.abilityTap = hit('ability') || pad.abilityTap || taps.ability;
      walk.fire = on('fire') || pad.fire || touch.fire;
      walk.fireTap = hit('fire') || pad.fireTap || taps.fire;
      look.x = pad.look.x;
      look.y = pad.look.y;
      this.radio = false;
      tapped.clear();
      return;
    }
    drive.throttle = Math.max(key('throttle'), pad.throttle, touch.throttle);
    drive.reverse = Math.max(key('reverse'), pad.brake, touch.reverse);
    drive.steer = Math.min(1, Math.max(-1, key('left') - key('right') - pad.steer - touch.steer - (this.device === 'touch' ? this.tilt.steer : 0)));
    this.radio = this.down.has(RADIO_KEY) || tapped.has(RADIO_KEY) || pad.radio;
    tapped.clear();
    drive.handbrake = key('handbrake') === 1 || pad.handbrake || touch.handbrake;
    drive.boost = key('boost') === 1 || pad.boost || touch.boost;
    look.x = Math.min(1, Math.max(-1, pad.look.x + touch.look.x));
    look.y = Math.min(1, Math.max(-1, pad.look.y + touch.look.y));
  }

  /** On foot any press opens the door. At the wheel, that of the gamepad has to last: a short one puts the vehicle back. */
  private pollDoor(): void {
    const { door, pad, touch } = this, now = performance.now();
    const quick = this.tapped.has(DOOR_KEY) || this.down.has(DOOR_KEY) || touch.takeDoor(), down = quick || pad.door;
    door.tap = false;
    if (!down) {
      this.doorSince = door.held = 0;
      this.doorServed = false;
      return;
    }
    this.doorSince ||= now;
    door.held = (now - this.doorSince) / 1000;
    if (this.doorServed || (!quick && !this.afoot && door.held < DOOR_HOLD)) return;
    door.tap = this.doorServed = true;
  }

  /** Vibrates only when the gamepad is the one being used. */
  rumble(hit: number, buzz: number, dt: number): void {
    const using = this.device === 'pad';
    this.pad.rumble(using ? hit : 0, using ? buzz : 0, dt);
  }

  private use(device: Device): void {
    if (device === this.device) return;
    this.device = device;
    this.onDevice(device);
  }
}
