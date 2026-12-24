import { XboxPad } from './gamepad';
import { isMapKey } from './world-map';

/** What the driver asks for. Keys give all or nothing, a gamepad anything in between. */
export interface DriveInput {
  throttle: number; // 0..1
  reverse: number; // 0..1, brakes first when rolling forward
  steer: number; // -1..1, positive = left
  handbrake: boolean;
  boost: boolean;
}

export type Command = 'reset' | 'recenter' | 'view' | 'newWorld' | 'help' | 'horn' | 'map';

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

/** Merges the keyboard and the gamepad: both work at any time, without a setting. */
export class Controls {
  readonly drive: DriveInput = { throttle: 0, reverse: 0, steer: 0, handbrake: false, boost: false };
  readonly pad = new XboxPad();
  /** The radio button is down. */
  radio = false;
  private radioTapped = false; // since the last poll: a quick press may start and end between two frames
  /** The menu is open: it has the keys and the buttons. */
  enabled = false;
  /** The large map or the help is open: same thing, for a moment. */
  paused = false;
  private readonly down = new Set<string>();
  private readonly stale = new Set<string>(); // held since the help was open: they wait to be pressed again
  private usingPad = false;

  constructor(private readonly commands: Record<Command, () => void>, private readonly onDevice: (pad: boolean) => void) {
    window.addEventListener('keydown', (e) => {
      this.use(false);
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
    const { pad, drive } = this;
    const pressed = pad.poll();
    if (pad.active) this.use(true);
    if (!this.enabled || this.paused) {
      Object.assign(drive, { throttle: 0, reverse: 0, steer: 0, handbrake: true, boost: false });
      return;
    }
    for (const command of pressed) this.commands[command]();

    const key = (name: keyof typeof DRIVE_KEYS) => (DRIVE_KEYS[name].some((code) => this.down.has(code)) ? 1 : 0);
    drive.throttle = Math.max(key('throttle'), pad.throttle);
    drive.reverse = Math.max(key('reverse'), pad.brake);
    drive.steer = Math.min(1, Math.max(-1, key('left') - key('right') - pad.steer));
    this.radio = this.down.has(RADIO_KEY) || this.radioTapped || pad.radio;
    this.radioTapped = false;
    drive.handbrake = key('handbrake') === 1 || pad.handbrake;
    drive.boost = key('boost') === 1 || pad.boost;
  }

  /** Vibrates only when the gamepad is the one being used. */
  rumble(hit: number, buzz: number, dt: number): void {
    this.pad.rumble(this.usingPad ? hit : 0, this.usingPad ? buzz : 0, dt);
  }

  private use(pad: boolean): void {
    if (pad === this.usingPad) return;
    this.usingPad = pad;
    this.onDevice(pad);
  }
}
