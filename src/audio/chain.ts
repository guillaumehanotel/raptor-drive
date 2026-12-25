import { Filter, lerp, type Noise } from './math';

const LINKS = { pedalling: 14, coasting: 9 }; // per meter
const LOUD = { pedalling: 0.065, coasting: 0.135 };
/** The legs during the boost: turns of the crank per second, as drawn by vehicle.ts, and teeth of its sprocket. */
const MAD = { turns: 4.1, teeth: 48, uneven: 0.35, links: 0.42, ring: 0.6, slap: 2.6 };

/** The engine of the bike. Pawls ratchet when coasting, links pass the sprocket when pedalling; during the boost they fly, and the chain whips the frame. */
export class Chain {
  private link = 0;
  private stroke = 0; // half a turn: one push of a leg
  private slap = 0;
  private bounced = false;
  private readonly links: Filter;
  private readonly ring: Filter;
  private readonly frame: Filter;
  private readonly fade: number;

  constructor(private readonly rate: number, private readonly noise: Noise) {
    this.links = new Filter(rate, 2100, 3);
    this.ring = new Filter(rate, 4700, 6);
    this.frame = new Filter(rate, 820, 5);
    this.fade = 1 - 1 / (0.016 * rate);
  }

  /** One sample. `boost`: 0..1 */
  next(speed: number, load: number, boost: number): number {
    const { noise, rate } = this, pedalling = load > 0 || boost > 0.1, way = pedalling ? 'pedalling' : 'coasting';
    let pace = speed * LINKS[way], loud = Math.min(speed / 3, 1) * LOUD[way];
    if (boost > 0.001) {
      this.stroke += (2 * MAD.turns * boost) / rate;
      if (this.stroke >= 1) { this.stroke -= 1; this.slap = 0.65 + 0.35 * noise.unit(); this.bounced = false; }
      if (!this.bounced && this.stroke > 0.3) { this.slap += 0.45 * noise.unit(); this.bounced = true; }
      pace = lerp(pace, MAD.turns * MAD.teeth * (1 + MAD.uneven * Math.sin(2 * Math.PI * this.stroke)), Math.min(1, boost));
      loud = lerp(loud, MAD.links, Math.min(1, boost));
    }
    this.link = (this.link + pace / rate) % 1;
    const hit = Math.exp(-this.link * 13);
    this.links.run(noise.next());
    let y = this.links.band * hit * loud;
    if (boost > 0.001) {
      this.slap *= this.fade;
      this.ring.run(noise.next() * (hit + this.slap));
      this.frame.run(noise.next() * this.slap);
      y += (this.ring.band * MAD.ring + this.frame.band * MAD.slap) * Math.min(1, boost);
    }
    return y;
  }
}
