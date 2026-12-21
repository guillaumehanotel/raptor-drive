import { clamp, Filter, lerp, Noise } from './math';

// Set from measurements of the podracers of the film: a chopped rumble at rest, a wavering wail at speed.
const IDLE = 990, FULL = 5890; // rpm
const TONE = { idle: 114, full: 262, boost: 0.22 }; // Hz of the wail, then the share the boost adds
const HARMONICS = { idle: [0.1, 0.5, 0.32, 0.26, 0.08], full: [0.75, 1, 0.8, 0.28, 0.14] };
const BEAT = { idle: 10.5, full: 25 }; // chops per second
const RUMBLE = { idle: 11, full: 6.5, center: 70 };
const WHISTLE = { harmonic: 12, idle: 0.045, full: 0.018, boost: 0.07 };
const AIR = { idle: 0.12, full: 0.3, boost: 0.3 };
const SPREAD = 0.021; // the second turbine is that much sharper
const LEVEL = 0.4;
const TAU = 2 * Math.PI;

/** One of the two engines of the podracer. */
export class Turbine {
  private rpm = 0;
  private phase = 0;
  private chop = 0;
  private boost = 0;
  private load = 0;
  private bend = 1;
  private waver = 0;
  private count = 0;
  private readonly noise: Noise;
  private readonly swell = HARMONICS.idle.map(() => 0); // each harmonic comes and goes on its own
  private readonly drift = HARMONICS.idle.map(() => 0);
  private readonly rumble: Filter;
  private readonly body: Filter;
  private readonly air: Filter;

  constructor(private readonly rate: number, private readonly side: 0 | 1) {
    this.noise = new Noise(side ? 90217 : 4111);
    this.rumble = new Filter(rate, RUMBLE.center, 1.4);
    this.body = new Filter(rate, 230, 0.8);
    this.air = new Filter(rate, 1500, 0.6);
  }

  /** `bend` multiplies the pitch: a pod coming closer sounds sharper. */
  render(out: Float32Array, frames: number, rpm: number, load: number, boost: number, bend: number): void {
    const { rate, noise, swell, drift } = this;
    // The second one lights up a little later, then they run together.
    const follow = 1 - Math.exp(-1 / ((this.side && rpm < IDLE ? 0.24 : 0.04) * rate));
    const ease = 1 - Math.exp(-1 / (0.06 * rate));
    for (let i = 0; i < frames; i++) {
      this.rpm += (rpm - this.rpm) * follow;
      this.load += (load - this.load) * ease;
      this.boost += (boost - this.boost) * ease;
      this.bend += (bend - this.bend) * ease;
      const lit = clamp(this.rpm / IDLE, 0, 1);
      const power = clamp((this.rpm - IDLE) / (FULL - IDLE), 0, 1);
      if (this.count-- <= 0) {
        this.count = 63;
        this.waver += (noise.next() - this.waver) * 0.02;
        for (let k = 0; k < swell.length; k++) {
          drift[k] += (noise.next() - drift[k]) * 0.006;
          swell[k] = clamp(1 + 9 * drift[k], 0.25, 1.75);
        }
        this.body.set(lerp(210, 420, power), 0.8);
        this.air.set(lerp(1100, 2300, power) * this.bend * (0.4 + 0.6 * lit), 0.6);
      }

      const tone = lerp(TONE.idle, TONE.full, power) * (0.25 + 0.75 * lit) * (1 + TONE.boost * this.boost) * (1 + SPREAD * this.side) * this.bend;
      this.phase = (this.phase + tone * (1 + 0.12 * this.waver) / rate) % 1;
      this.chop = (this.chop + lerp(BEAT.idle, BEAT.full, power) * (0.3 + 0.7 * lit) * (1 + 0.07 * this.side) * (1 + 0.8 * this.waver) / rate) % 1;
      // A sharp blow, then the fall until the next one.
      const blow = Math.min(1, this.chop * 14) * Math.exp(-3.2 * this.chop);

      let wail = 0;
      for (let k = 0; k < swell.length; k++) {
        wail += Math.sin(TAU * this.phase * (k + 1)) * lerp(HARMONICS.idle[k], HARMONICS.full[k], power) * swell[k];
      }
      wail *= 1 - lerp(0.25, 0.5, power) * (1 - blow);
      const drive = 1 + 1.2 * this.load + 1.6 * this.boost;
      wail = Math.tanh(wail * drive * 0.8) * (0.75 + 0.25 * this.load);

      const hiss = noise.next();
      this.rumble.run(hiss);
      this.body.run(hiss);
      this.air.run(noise.next());
      const roar = Math.tanh((this.rumble.band * lerp(RUMBLE.idle, RUMBLE.full, power) + this.body.band * (0.35 + 0.5 * this.load + 0.7 * this.boost)) * (0.25 + 1.5 * blow) * drive);
      const whistle = Math.sin(TAU * this.phase * WHISTLE.harmonic) * (lerp(WHISTLE.idle, WHISTLE.full, power) + WHISTLE.boost * this.boost);
      const air = this.air.band * (lerp(AIR.idle, AIR.full, power) + AIR.boost * this.boost) * (0.5 + 0.8 * blow);
      out[i] = (wail * lerp(0.32, 0.85, power) + roar + whistle + air) * lit * LEVEL;
    }
  }
}
