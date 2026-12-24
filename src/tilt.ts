const LEAN = { full: 28, deadzone: 0.06, curve: 1.25 }; // degrees to full lock, share of it, above 1: finer around the center
const RATE = 22; // 1/s, how fast the wheels follow: hands shake
const RAD = Math.PI / 180;

type Asking = typeof DeviceOrientationEvent & { requestPermission?(): Promise<string> };

/** The device itself as a steering wheel. Without a sensor nothing comes, and the stick stays on the screen. */
export class Tilt {
  steer = 0; // positive = right
  private asked = 0; // by the last reading: none comes while the device is still
  private before = 0; // ms
  private wanted = false;

  /** iPhones only answer during a press: call it again from one. */
  async set(wanted: boolean): Promise<void> {
    this.wanted = wanted;
    window.removeEventListener('deviceorientation', this.read);
    if (!wanted) {
      this.steer = this.asked = 0;
      document.body.classList.remove('tilting');
      return;
    }
    const ask = (window.DeviceOrientationEvent as Asking | undefined)?.requestPermission;
    if (ask && await ask.call(DeviceOrientationEvent).catch(() => '') !== 'granted') return;
    if (this.wanted) window.addEventListener('deviceorientation', this.read);
  }

  /** Once per drawn frame. */
  update(): void {
    const now = performance.now(), dt = Math.min(0.1, (now - this.before) / 1000);
    this.before = now;
    this.steer += (this.asked - this.steer) * (1 - Math.exp(-RATE * dt));
  }

  private readonly read = ({ beta, gamma }: DeviceOrientationEvent): void => {
    if (beta === null || gamma === null) return;
    // How far the right side of the picture is under its left side, however the device leans back.
    const turn = (screen.orientation?.angle ?? 0) * RAD, [b, g] = [beta * RAD, gamma * RAD];
    const down = Math.cos(b) * Math.sin(g) * Math.cos(turn) + Math.sin(b) * Math.sin(turn);
    const lean = Math.asin(Math.min(1, Math.max(-1, down))) / (LEAN.full * RAD), far = Math.min(1, Math.abs(lean));
    this.asked = Math.sign(lean) * (Math.max(0, far - LEAN.deadzone) / (1 - LEAN.deadzone)) ** LEAN.curve;
    document.body.classList.add('tilting');
  };
}
