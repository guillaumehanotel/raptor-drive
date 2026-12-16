// Shared with the audio thread: no DOM, no three.js.
export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** White noise, -1..1, from a tiny generator (Math.random is slower on the audio thread). */
export class Noise {
  constructor(private state = 22222) {}
  next(): number {
    let s = this.state;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    this.state = s;
    return s / 2147483648;
  }
  /** 0..1 */
  unit(): number {
    return this.next() * 0.5 + 0.5;
  }
}

/** State-variable filter (Zavalishin): stays stable while its frequency moves. */
export class Filter {
  low = 0;
  band = 0;
  private s1 = 0;
  private s2 = 0;
  private g = 0;
  private k = 1;
  private a = 1;

  constructor(private readonly rate: number, frequency = 1000, q = 0.7) {
    this.set(frequency, q);
  }

  set(frequency: number, q = 0.7): void {
    this.g = Math.tan((Math.PI * clamp(frequency, 10, this.rate * 0.45)) / this.rate);
    this.k = 1 / q;
    this.a = 1 / (1 + this.g * (this.g + this.k));
  }

  /** Feeds one sample; read `low`, `band` (unit gain at its peak) or the returned high-pass. */
  run(x: number): number {
    const high = (x - (this.g + this.k) * this.s1 - this.s2) * this.a;
    const band = this.g * high + this.s1;
    this.s1 = this.g * high + band;
    this.low = this.g * band + this.s2;
    this.s2 = this.g * band + this.low;
    this.band = band * this.k;
    return high;
  }
}
