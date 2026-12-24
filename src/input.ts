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

export type Command = 'reset' | 'recenter' | 'view' | 'newWorld' | 'help' | 'horn' | 'map' | 'radio';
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
const COMMAND_KEYS: Record<string, Command> = { KeyR: 'reset', KeyC: 'recenter', KeyV: 'view', KeyN: 'newWorld', KeyH: 'help', KeyG: 'horn' };
const RADIO_KEY = 'KeyE';
const held = new Set(Object.values(DRIVE_KEYS).flat()).add(RADIO_KEY);

/** Merges the keyboard, the gamepad and the touch screen: all work at any time, without a setting. */
export class Controls {
  readonly drive: DriveInput = { throttle: 0, reverse: 0, steer: 0, handbrake: false, boost: false };
  readonly pad = new XboxPad();
  readonly touch: TouchControls;
  readonly tilt = new Tilt();
  /** Where to look, like the right stick of a gamepad. */
  readonly look = { x: 0, y: 0 };
  /** The radio button is down. */
  radio = false;
  private radioTapped = false; // since the last poll: a quick press may start and end between two frames
  /** The menu is open: it has the keys and the buttons. */
  enabled = false;
  /** The large map or the help is open: same thing, for a moment. */
  paused = false;
  private readonly down = new Set<string>();
  private readonly stale = new Set<string>(); // held since the help was open: they wait to be pressed again
  private device: Device = 'keys';

  constructor(private readonly commands: Record<Command, () => void>, scene: HTMLElement, private readonly onDevice: (device: Device) => void) {
    this.touch = new TouchControls(commands, scene);
    if (matchMedia('(hover: none) and (pointer: coarse)').matches) this.use('touch');
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') this.use('touch');
      else if (this.device === 'touch' && e.pointerType === 'mouse') this.use('keys');
    }, true);
    window.addEventListener('keydown', (e) => {
      if (!/^(Audio|Media|Power)/.test(e.key)) this.use('keys'); // the volume buttons of a tablet
      const command = isMapKey(e) ? 'map' : COMMAND_KEYS[e.code];
      if (!this.enabled && command !== 'newWorld') return;
      if (held.has(e.code)) {
        e.preventDefault();
        if (e.repeat && this.stale.has(e.code)) return;
        this.stale.delete(e.code);
        this.down.add(e.code);
        if (e.code === RADIO_KEY && !e.repeat) this.radioTapped = true;
      } else if (!e.repeat && command) this.commands[command]();
    });
    window.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
      this.stale.delete(e.code);
      if (this.enabled && e.code === 'AltLeft') e.preventDefault(); // otherwise the browser goes to its own menu
    });
    window.addEventListener('blur', () => this.down.clear());
  }

  /** Nothing is pressed any more, until it is pressed again. */
  release(held: string[]): void {
    this.down.clear();
    this.radioTapped = false;
    this.stale.clear();
    for (const code of held) this.stale.add(code);
  }

  /** Once per drawn frame, before the physics. */
  poll(): void {
    const { pad, drive, touch, look } = this;
    const pressed = pad.poll();
    this.tilt.update();
    if (pad.active) this.use('pad');
    if (!this.enabled || this.paused) {
      touch.release();
      look.x = look.y = 0;
      Object.assign(drive, { throttle: 0, reverse: 0, steer: 0, handbrake: true, boost: false });
      return;
    }
    for (const command of pressed) this.commands[command]();

    const key = (name: keyof typeof DRIVE_KEYS) => (DRIVE_KEYS[name].some((code) => this.down.has(code)) ? 1 : 0);
    drive.throttle = Math.max(key('throttle'), pad.throttle, touch.throttle);
    drive.reverse = Math.max(key('reverse'), pad.brake, touch.reverse);
    drive.steer = Math.min(1, Math.max(-1, key('left') - key('right') - pad.steer - touch.steer - (this.device === 'touch' ? this.tilt.steer : 0)));
    this.radio = this.down.has(RADIO_KEY) || this.radioTapped || pad.radio;
    this.radioTapped = false;
    drive.handbrake = key('handbrake') === 1 || pad.handbrake || touch.handbrake;
    drive.boost = key('boost') === 1 || pad.boost || touch.boost;
    look.x = Math.min(1, Math.max(-1, pad.look.x + touch.look.x));
    look.y = Math.min(1, Math.max(-1, pad.look.y + touch.look.y));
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
