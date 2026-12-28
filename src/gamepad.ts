import type { Command } from './input';

// Button numbers of the "standard" layout, which browsers give to every Xbox controller.
const BUTTON = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, LEFT_STICK: 10, RIGHT_STICK: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const PAD_KEYS = { A: BUTTON.A, B: BUTTON.B, X: BUTTON.X, Y: BUTTON.Y, LB: BUTTON.LB, RB: BUTTON.RB, LT: BUTTON.LT, RT: BUTTON.RT,
  LeftStickClick: BUTTON.LEFT_STICK, RightStickClick: BUTTON.RIGHT_STICK, Up: BUTTON.UP, Down: BUTTON.DOWN, Left: BUTTON.LEFT, Right: BUTTON.RIGHT, Menu: BUTTON.MENU, View: BUTTON.VIEW };
const COMMANDS: [number, Command][] = [
  [BUTTON.RIGHT_STICK, 'recenter'],
  [BUTTON.B, 'view'],
  [BUTTON.VIEW, 'newWorld'],
  [BUTTON.LEFT, 'help'],
  [BUTTON.RIGHT, 'horn'],
  [BUTTON.LEFT_STICK, 'map'],
];
const SHORT = 350; // ms: beyond, Y opens the door instead of putting the vehicle back
const STICK_DEADZONE = 0.14; // worn sticks do not come back exactly to the center
const TRIGGER_DEADZONE = 0.05;
const FIRE = { on: 0.35, off: 0.2 }; // of the trigger: a finger that trembles does not shoot twice
const STEER_CURVE = 1.5; // above 1: finer around the center, same full lock
const RUMBLE_PERIOD = 0.1; // s between two orders to the motors

const rescale = (value: number, deadzone: number): number =>
  Math.sign(value) * Math.min(1, Math.max(0, (Math.abs(value) - deadzone) / (1 - deadzone)));

export class XboxPad {
  throttle = 0;
  brake = 0;
  steer = 0; // positive = right
  handbrake = false;
  boost = false;
  radio = false; // held
  /** Pete walks. */
  afoot = false;
  door = false; // held
  sprint = false;
  jump = false;
  jumpTap = false;
  abilityTap = false;
  fire = false;
  fireTap = false;
  look = { x: 0, y: 0 }; // right stick, y positive = pulled down
  stick = { x: 0, y: 0 }; // left stick, y positive = pulled down
  /** Sticks pushed in since last time. */
  clicked = { left: false, right: false };
  zoom = 0; // 1 = closer, -1 = farther
  /** One step per press, for the title screen. `pause` opens it from the road, and leaves it. */
  menu = { move: 0, change: 0, page: 0, confirm: false, choose: false, back: false, pause: false };
  /** What is pressed or tilted, by name, for the help. */
  readonly held = new Set<string>();
  /** Same names, only what was pressed since last time. */
  readonly pressed = new Set<string>();
  private leaned = { x: 0, y: 0 };
  /** Something is pressed or tilted right now. */
  active = false;
  private pad: Gamepad | null = null;
  private before = new Set<number>();
  private hit = 0;
  private wait = 0;
  private humming = false;
  /** Held while Pete got in or out: nothing until they are let go. */
  private readonly muted = new Set<number>();
  private stickMuted = false;
  private doorSince = 0;

  /** `stick`: it goes on counting. */
  hush(stick = false): void {
    for (const button of this.before) this.muted.add(button);
    if (this.throttle) this.muted.add(BUTTON.RT);
    if (this.brake) this.muted.add(BUTTON.LT);
    this.stickMuted = !stick && Math.hypot(this.stick.x, this.stick.y) > 0.05;
    this.doorSince = 0;
  }

  /** Reads the controller and returns the commands pressed since last time. */
  poll(): Command[] {
    // The browser gives a snapshot: it has to be asked again every time.
    const pads = navigator.getGamepads().filter((p): p is Gamepad => p !== null && p.connected && p.mapping === 'standard');
    this.pad = pads.reduce<Gamepad | null>((latest, p) => (latest && latest.timestamp >= p.timestamp ? latest : p), null);
    for (const button of this.muted) if ((this.pad?.buttons[button]?.value ?? 0) < 0.1) this.muted.delete(button);
    const value = (button: number) => (this.muted.has(button) ? 0 : this.pad?.buttons[button]?.value ?? 0);
    const raw = (index: number) => rescale(this.pad?.axes[index] ?? 0, STICK_DEADZONE);
    if (this.stickMuted && Math.hypot(raw(0), raw(1)) < 0.25) this.stickMuted = false;
    const axis = (index: number) => (index < 2 && this.stickMuted ? 0 : raw(index));

    const stick = axis(0);
    this.steer = Math.sign(stick) * Math.abs(stick) ** STEER_CURVE;
    this.throttle = rescale(value(BUTTON.RT), TRIGGER_DEADZONE);
    this.brake = rescale(value(BUTTON.LT), TRIGGER_DEADZONE);
    this.handbrake = value(BUTTON.A) > 0.5 || value(BUTTON.RB) > 0.5;
    this.boost = value(BUTTON.X) > 0.5;
    this.radio = value(BUTTON.LB) > 0.5;
    this.look = { x: axis(2), y: axis(3) };
    this.zoom = value(BUTTON.UP) - value(BUTTON.DOWN);

    const down = new Set<number>();
    this.pad?.buttons.forEach((_, i) => { if (value(i) > 0.5) down.add(i); });
    this.held.clear();
    this.pressed.clear();
    for (const [name, button] of Object.entries(PAD_KEYS)) {
      if (value(button) > 0.1) this.held.add(name);
      if (down.has(button) && !this.before.has(button)) this.pressed.add(name);
    }
    if (Math.abs(stick) > 0.1) this.held.add('LeftStick').add(stick < 0 ? 'StickLeft' : 'StickRight');
    if (Math.hypot(this.look.x, this.look.y) > 0.1) this.held.add('RightStick');
    this.active = down.size > 0 || this.throttle > 0 || this.brake > 0 || Math.abs(stick) > 0.1 || Math.hypot(this.look.x, this.look.y) > 0.1;
    const pressed = COMMANDS.filter(([button]) => down.has(button) && !this.before.has(button) && !(this.afoot && button === BUTTON.B)).map(([, command]) => command);
    const fresh = (button: number) => Number(down.has(button) && !this.before.has(button));
    // At the wheel, Y says two things: a short press puts the vehicle back on its wheels, a long one opens the door.
    this.door = down.has(BUTTON.Y);
    if (fresh(BUTTON.Y)) this.doorSince = performance.now();
    if (!this.door && this.doorSince) {
      if (!this.afoot && performance.now() - this.doorSince < SHORT) pressed.push('reset');
      this.doorSince = 0;
    }
    this.sprint = value(BUTTON.X) > 0.5;
    const pulled = this.afoot && value(BUTTON.RT) > (this.fire ? FIRE.off : FIRE.on);
    this.fireTap = pulled && !this.fire;
    this.fire = pulled;
    this.jump = down.has(BUTTON.A);
    this.jumpTap = fresh(BUTTON.A) > 0;
    this.abilityTap = fresh(BUTTON.B) > 0;
    const lean = (v: number) => (Math.abs(v) > 0.5 ? Math.sign(v) : 0);
    const [x, y] = [lean(stick), lean(axis(1))];
    this.menu = {
      move: fresh(BUTTON.DOWN) - fresh(BUTTON.UP) || (y === this.leaned.y ? 0 : y),
      change: fresh(BUTTON.RIGHT) - fresh(BUTTON.LEFT) || (x === this.leaned.x ? 0 : x),
      page: Math.sign(fresh(BUTTON.RB) + fresh(BUTTON.RT) - fresh(BUTTON.LB) - fresh(BUTTON.LT)),
      confirm: fresh(BUTTON.A) > 0,
      choose: fresh(BUTTON.X) > 0,
      back: fresh(BUTTON.B) > 0,
      pause: fresh(BUTTON.MENU) > 0,
    };
    this.stick = { x: stick, y: axis(1) };
    this.clicked = { left: fresh(BUTTON.LEFT_STICK) > 0, right: fresh(BUTTON.RIGHT_STICK) > 0 };
    this.leaned = { x, y };
    this.active ||= this.stick.y !== 0;
    this.before = down;
    return pressed;
  }

  /** `hit`: a knock, fades by itself. `buzz`: kept up for as long as it is asked. Both 0..1. */
  rumble(hit: number, buzz: number, dt: number): void {
    this.hit = Math.max(this.hit * Math.exp(-dt / 0.12), Math.min(hit, 1));
    this.wait -= dt;
    if (this.wait > 0 && hit < 0.2) return;
    const strong = this.hit > 0.04 ? this.hit : 0;
    const weak = Math.max(Math.min(buzz, 1), strong * 0.6);
    const silent = weak < 0.03;
    if (silent && !this.humming) return;
    this.wait = RUMBLE_PERIOD;
    this.humming = !silent;
    // Missing in Firefox. Orders overlap a little, and stop by themselves if the game does.
    this.pad?.vibrationActuator
      ?.playEffect('dual-rumble', { duration: silent ? 0 : 160, strongMagnitude: strong, weakMagnitude: silent ? 0 : weak })
      .catch(() => {});
  }
}
