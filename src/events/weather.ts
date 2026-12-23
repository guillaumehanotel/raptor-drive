import * as THREE from 'three';
import { WIND } from '../worldgen';
import { smooth } from './climate';

/** What the sky does around the truck. Everything is 0 on an ordinary day, but the wind which is 1. */
export interface Sky {
  wind: number; // times the usual breeze, up to about 5
  sand: number; // veil in the air, 0..1
  storm: number; // inside a wall of sand, 0..1
  rain: number;
  hail: number;
  dark: number; // light taken away
  red: number;
  ash: number;
  mist: number;
  eclipse: number;
}
const CALM: Sky = { wind: 1, sand: 0, storm: 0, rain: 0, hail: 0, dark: 0, red: 0, ash: 0, mist: 0, eclipse: 0 };
const PACE: Partial<Record<keyof Sky, number>> = { wind: 0.8, storm: 0.9, rain: 0.5, hail: 0.8 }; // 1/s
const USUAL = Math.atan2(WIND.z, WIND.x);
const TURN = 0.12; // rad/s
const KEYS = Object.keys(CALM) as (keyof Sky)[];

/** Each event says what it adds, the air follows slowly. */
export class Weather implements Sky {
  wind = 1; sand = 0; storm = 0; rain = 0; hail = 0; dark = 0; red = 0; ash = 0; mist = 0; eclipse = 0;
  /** What the ground keeps of the rain, 0..1. */
  wet = 0;
  /** Direction the wind blows to. */
  readonly direction = new THREE.Vector2(WIND.x, WIND.z).normalize();
  /** Where it turns to, slowly: the usual one unless a front says otherwise. */
  private toward = USUAL;
  /** Strength at this moment, gusts included. */
  gust = 1;
  private readonly asked: Sky = { ...CALM, wind: 0 };

  begin(): void {
    for (const key of KEYS) this.asked[key] = 0;
    this.toward = USUAL;
  }

  add(sky: Partial<Sky>): void {
    for (const key of KEYS) this.asked[key] = Math.max(this.asked[key], sky[key] ?? 0);
  }

  blow(x: number, z: number): void { this.toward = Math.atan2(z, x); }

  update(dt: number, time: number, hour: number): void {
    const now = Math.atan2(this.direction.y, this.direction.x), turn = Math.atan2(Math.sin(this.toward - now), Math.cos(this.toward - now)), to = now + Math.sign(turn) * Math.min(Math.abs(turn), TURN * dt);
    this.direction.set(Math.cos(to), Math.sin(to));
    // Afternoons are windier.
    this.asked.wind += 0.75 + 0.5 * smooth(11, 17, hour) * (1 - smooth(18, 21, hour));
    for (const key of KEYS) this[key] += (this.asked[key] - this[key]) * (1 - Math.exp(-dt * (PACE[key] ?? 0.35)));
    this.gust = this.wind * (0.8 + 0.28 * Math.sin(time * 0.53) * Math.sin(time * 0.21 + 1) + 0.16 * Math.sin(time * 1.7 + 2 * Math.sin(time * 0.4)));
    this.wet += this.rain > 0.05 ? dt * this.rain * 0.09 : -dt * 0.012;
    this.wet = Math.min(1, Math.max(0, this.wet));
  }

  /** How much the headlights are needed, whatever the hour. */
  get gloom(): number { return Math.min(1, Math.max(this.dark * 0.9, this.storm, this.ash, this.eclipse, this.red * 0.8, this.mist * 0.7)); }

  /** Share of the usual sight left. */
  get sight(): number {
    const { sand, storm, mist, rain, ash, red } = this;
    return (1 - 0.62 * sand) * (1 - 0.6 * mist) * (1 - 0.4 * rain) * (1 - 0.6 * ash) * (1 - 0.5 * red) * 0.05 ** storm;
  }

  clear(): void {
    Object.assign(this, CALM, { wet: 0 });
    this.direction.set(Math.cos(USUAL), Math.sin(USUAL));
    this.begin();
  }
}
