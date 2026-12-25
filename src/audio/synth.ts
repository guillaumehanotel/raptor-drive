import { Acoustics, type Place } from './acoustics';
import { EngineSound, type Voice as EngineVoice } from './engine';
import { GLASS_FROM, Impact, Takes, type Material } from './impacts';
import { clamp, Filter, lerp, Noise } from './math';
import { type Motor, MOTORS } from './motors';
import type { Samples } from './samples';
import type { Simulated } from './simulated';

// Against the wind and the blows.
const ENGINE_LEVEL = 0.5;
const GROUND_LEVEL = 0.45; // tires rolling and sliding
const BOOST_LEVEL = 0.9;
const SHELL = { hz: 900, share: 0.8 }; // what a closed cabin lets in of the tires and the wind

/** Everything the sound needs to know, sent once per frame by the game. */
export interface Telemetry extends Place {
  motor: Motor;
  rpm: number;
  running: number; // 0 = engine off
  cranking: number; // 1 = starter motor
  load: number;
  gear: number;
  shifting: boolean;
  cut: boolean; // no ignition for an instant, throttle open
  limiting: boolean; // on the limiter
  speed: number; // m/s
  contact: number; // share of the wheels on the ground
  slide: number; // 0..1, sideways or digging
  sand: number; // ground under the wheels, the three add up to about 1
  gravel: number;
  firm: number; // rock, salt and asphalt
  wet: number;
  suspension: number; // m/s, how fast the dampers move
  brake: number; // 0..1, on wheels that still turn
  scrape: number; // 0..1, bodywork rubbing
  boost: number; // 0..1
  approach: number; // m/s toward the listener
  solo?: boolean; // the engine alone, to judge it: neither tires, nor wind, nor flames
}

type Fall = 'landing' | 'bottom' | 'soft';
export type HitKind = Fall | Material;
export interface Hit {
  kind: HitKind;
  strength: number; // 0..1
  pan: number; // negative on the left of the screen
}

const SILENT: Telemetry = {
  motor: 'ranger', rpm: MOTORS.ranger.idle, running: 0, cranking: 0, load: 0, gear: 1, shifting: false, cut: false, limiting: false, speed: 0, contact: 1, slide: 0, sand: 1, gravel: 0, firm: 0, wet: 0,
  suspension: 0, brake: 0, scrape: 0, boost: 0, front: 0, distance: 9, pan: 0, cabin: 0, hidden: 0, approach: 0,
};

/** The names as this file writes them. One that came in a message is compared letter by letter, thousands of times a second. */
const NAMES = Object.fromEntries(Object.keys(MOTORS).map((name) => [name, name])) as Record<Motor, Motor>;

/** Heard after a landing, on top of the blow itself, and the boost catching fire. */
type Layer = 'weight' | 'rattle' | 'shower' | 'ignite' | 'flare';

// Struck objects ring at a few frequencies: [Hz, share, seconds to fade].
const MODES: Record<Fall | Layer, [number, number, number][]> = {
  landing: [[51, 0.95, 0.12], [94, 0.65, 0.075], [184, 0.4, 0.05], [410, 0.18, 0.03]],
  bottom: [[72, 0.72, 0.085], [155, 0.45, 0.065], [610, 0.17, 0.04], [1370, 0.14, 0.05], [2240, 0.08, 0.04]],
  soft: [[52, 0.94, 0.115], [104, 0.54, 0.065], [168, 0.25, 0.04]],
  weight: [[41, 1.1, 0.16], [67, 0.9, 0.13], [118, 0.75, 0.09], [196, 0.4, 0.06]], // the last two are for small speakers
  rattle: [[268, 0.3, 0.05], [731, 0.3, 0.035], [1490, 0.26, 0.028], [2630, 0.16, 0.02]],
  shower: [],
  ignite: [[46, 0.8, 0.16], [83, 0.5, 0.1]],
  flare: [[128, 0.5, 0.09], [262, 0.3, 0.14]], // the podracer's afterburners crack open
};
const THUMP: Record<Fall | Layer, [number, number, number]> = { // noise: low-pass Hz, level, fade in s
  landing: [1450, 0.85, 0.085],
  bottom: [1900, 0.56, 0.045],
  soft: [720, 0.72, 0.18],
  weight: [300, 1.1, 0.12],
  rattle: [3400, 0.3, 0.03],
  shower: [3000, 0.3, 0.32],
  ignite: [1300, 1, 0.2],
  flare: [4600, 0.6, 0.07],
};

interface Voice {
  modes: { phase: number; step: number; level: number; keep: number }[];
  noise: number;
  keep: number;
  filter: Filter;
  pan: number;
  age: number;
  duration: number;
  bend: number;
}

export class VehicleSynth {
  private target: Telemetry = { ...SILENT };
  private readonly now: Telemetry = { ...SILENT };
  private ratchet = 0;
  private readonly engine: EngineSound;
  private readonly noise = new Noise(7331);
  private readonly voices: Voice[] = [];
  private readonly impacts: Impact[] = [];
  private readonly takes = new Takes(() => this.noise.unit());
  private readonly acoustics: Acoustics;
  private readonly shell: Filter[]; // of the cabin: tires and wind come through it
  private readonly roll: Filter[];
  private readonly hiss: Filter[];
  private readonly plough: Filter[];
  private readonly wind: Filter[];
  private readonly stone: Filter[];
  private readonly jet: Filter[];
  private readonly damper: Filter;
  private readonly starter: Filter;
  private starterTurn = 0;
  private readonly pads: Filter;
  private readonly rub: Filter;
  private readonly rumbleCut: Filter[];
  private tread = 0;
  private gust = 0;
  private churn = 0;
  private duck = 0;
  private readonly stones = new Float64Array(2);
  private readonly blows = new Float64Array(2);
  private control = 0;

  constructor(private readonly rate: number) {
    const pair = (f: number, q: number) => [new Filter(rate, f, q), new Filter(rate, f * 1.07, q)];
    this.engine = new EngineSound(rate);
    this.acoustics = new Acoustics(rate);
    this.shell = pair(12000, 0.6);
    this.roll = pair(300, 0.6);
    this.hiss = pair(2400, 0.7);
    this.plough = pair(420, 0.9);
    this.wind = pair(400, 0.6);
    this.stone = pair(2600, 4);
    this.jet = pair(260, 0.8);
    this.damper = new Filter(rate, 240, 0.8);
    this.starter = new Filter(rate, 900, 1.6);
    this.pads = new Filter(rate, 2100, 3);
    this.rub = new Filter(rate, 1300, 1.2);
    this.rumbleCut = [new Filter(rate, 28, 0.7), new Filter(rate, 28, 0.7)];
  }

  set(t: Telemetry): void {
    if (t.boost > 0.2 && this.target.boost <= 0.2 && !t.solo) {
      this.strike('ignite', 0.75, 0, 0);
      if (t.motor === 'teemto') this.strike('flare', 0.8, 0, 0);
    }
    t.motor = NAMES[t.motor];
    this.target = t;
  }

  /** The engine simulator, once compiled. Without it, or after null, engines are those of RawCommit. */
  simulate(simulated: Simulated | null): void {
    this.engine.simulated = simulated;
  }

  speak(voice: EngineVoice): void {
    this.engine.voice = voice;
  }

  get simulating(): boolean {
    return this.engine.simulating;
  }

  /** The recorded blows arrive once decoded; until then they are silent. */
  load(samples: Samples): void {
    this.takes.samples = samples;
  }

  hit({ kind, strength, pan }: Hit): void {
    const s = clamp(strength, 0, 1);
    if (kind === 'landing' || kind === 'soft') {
      this.land(kind, s, pan);
      return;
    }
    if (kind === 'bottom') {
      this.strike(kind, s, pan, 0);
      return;
    }
    this.play(kind, s, pan);
    if (kind === 'metal' && s > GLASS_FROM) this.play('glass', (s - GLASS_FROM) / (1 - GLASS_FROM), pan * 0.5, 0.03);
  }

  private play(kind: Material | 'glass', strength: number, pan: number, delay = 0): void {
    const take = this.takes.pick(kind);
    if (!take) return;
    if (this.impacts.length > 11) this.impacts.shift();
    this.impacts.push(new Impact(this.rate, this.noise, take, kind, strength, pan, delay));
  }

  /** The harder the fall, the longer and the richer: tires, then the weight, the sand falling back, the bodywork. */
  private land(kind: Fall, s: number, pan: number): void {
    this.strike(kind, Math.sqrt(s) * 0.9, pan, 0, 0.8 + 1.2 * s);
    this.strike('weight', s ** 0.7 * 1.1, pan, 0.035, 0.7 + 1.9 * s);
    const hard = clamp((s - 0.2) / 0.8, 0, 1);
    if (!hard) return;
    if (kind === 'soft') this.strike('shower', hard, pan, 0.13, 0.7 + 0.8 * hard);
    // Everything loose jumps as the springs throw the body back up, then once more.
    this.strike('rattle', hard * 0.9, pan, 0.07);
    this.strike('rattle', hard * 0.7, pan, 0.3 + 0.05 * this.noise.unit());
    this.strike('rattle', hard * 0.4, pan, 0.42 + 0.1 * this.noise.unit());
  }

  private strike(kind: Fall | Layer, s: number, pan: number, delay: number, stretch = 1): void {
    const detune = 1 + 0.08 * this.noise.next();
    const [cutoff, level, fade] = THUMP[kind];
    // Harder blows are louder and brighter.
    this.voices.push({
      modes: MODES[kind].map(([f, share, seconds]) => ({
        phase: 0, step: (f * detune * 2 * Math.PI) / this.rate, level: share * s * (f > 300 ? s : 1), keep: 1 - 1 / (seconds * stretch * this.rate),
      })),
      noise: level * s,
      keep: 1 - 1 / (fade * stretch * this.rate),
      filter: new Filter(this.rate, cutoff * (0.5 + 0.8 * s), 0.7),
      pan,
      age: -Math.round(delay * this.rate),
      duration: this.rate * 1.8,
      bend: kind === 'landing' || kind === 'soft' || kind === 'weight' ? 0.72 * s : 0,
    });
    if (this.voices.length > 14) this.voices.shift();
  }

  process(left: Float32Array, right: Float32Array): void {
    const { noise, rate, now, blows } = this;
    const ease = 1 - Math.exp(-1 / (0.018 * rate));
    const out = [left, right];
    const t = this.target;
    // Stronger than in the air of this world, as films do.
    const bend = 1 / (1 - clamp(t.approach, -60, 60) / 140);
    // A stopped engine costs nothing.
    const turning = t.running > 0 || now.running > 0.001;
    if (turning) this.engine.render(t, left.length, bend);
    else this.engine.rest();
    const { idle, redline } = MOTORS[t.motor], [quiet, loud] = this.engine.levels, climb = 0.52 * (redline - idle), others = t.solo ? 0 : 1;
    for (let i = 0; i < left.length; i++) {
      now.rpm += (t.rpm - now.rpm) * ease;
      now.running += (t.running - now.running) * ease;
      now.cranking += (t.cranking - now.cranking) * ease;
      now.load += (t.load - now.load) * ease;
      now.speed += (t.speed - now.speed) * ease;
      now.contact += (t.contact - now.contact) * ease;
      now.slide += (t.slide - now.slide) * ease;
      now.sand += (t.sand - now.sand) * ease;
      now.gravel += (t.gravel - now.gravel) * ease;
      now.wet += (t.wet - now.wet) * ease;
      now.firm += (t.firm - now.firm) * ease;
      now.suspension += (t.suspension - now.suspension) * ease;
      now.brake += (t.brake - now.brake) * ease;
      now.scrape += (t.scrape - now.scrape) * ease;
      now.boost += (t.boost - now.boost) * ease;
      now.front += (t.front - now.front) * ease;
      now.distance += (t.distance - now.distance) * ease;
      now.pan += (t.pan - now.pan) * ease;
      now.cabin += (t.cabin - now.cabin) * ease;
      now.hidden += (t.hidden - now.hidden) * ease;

      const raw = now.speed / 30;
      const pace = raw < 1.4 ? raw : Math.min(1.4 + (raw - 1.4) * 0.5, 1.8); // still rises past 150 km/h, but less
      if (this.control-- <= 0) {
        this.control = 63;
        // Slow random swells: steady noise sounds like a radio, not like a desert.
        this.gust += (noise.next() - this.gust) * 0.004;
        this.churn += (noise.next() - this.churn) * 0.03;
        this.acoustics.aim(now);
        for (const f of this.shell) f.set(12000 * (SHELL.hz / 12000) ** now.cabin, 0.6);
        for (const f of this.roll) f.set(110 + 330 * pace + 260 * now.gravel, 0.6);
        for (const f of this.hiss) f.set(940 + 1050 * pace + now.gravel * 1800, 0.8);
        // Loose material rasps over a broad band. Rubber on rock approaches a squeal.
        const scrape = (320 + 370 * pace + 270 * now.gravel) * (1 + 1.8 * this.churn);
        const squeal = 670 + 410 * now.slide + 160 * pace + 560 * this.churn;
        for (const f of this.plough) f.set(lerp(scrape, squeal, now.firm), 0.95 + 12 * now.firm * now.slide);
        for (const f of this.wind) f.set(240 + 520 * pace * (1 + 2 * this.gust), 0.6);
        for (const f of this.jet) f.set(210 + 190 * now.boost + 90 * pace + 260 * this.churn, 0.8);
        this.damper.set(150 + 260 * Math.min(now.suspension, 2), 0.8);
      }

      // Chunky tires hum on hard ground: one beat per tread block.
      this.tread = (this.tread + now.speed * (1 + this.churn * 0.32) / 0.085 / rate) % 1;
      const hum = Math.sin(this.tread * 2 * Math.PI) * now.firm * pace * now.contact * (1 - now.slide) * 0.028;

      this.damper.run(noise.next());
      const damping = this.damper.band * Math.min(now.suspension, 2.5) * 0.07;
      let cranking = 0;
      if (now.cranking > 0.001) {
        // A small electric motor that labors at each compression: whine and gear noise, about eleven beats a second.
        this.starterTurn = (this.starterTurn + 11 / rate) % 1;
        const effort = Math.sin(this.starterTurn * 2 * Math.PI);
        const whine = (this.starterTurn * 21 + 0.12 * effort) % 1;
        this.starter.run((whine * 2 - 1) * 0.7 + noise.next() * 0.5);
        cranking = (this.starter.band * 0.5 + this.starter.low * 0.35) * (0.55 + 0.45 * effort) * now.cranking * 0.3;
      }
      this.pads.run(noise.next());
      let chain = 0;
      if (t.motor === 'verona') {
        // Pawls ratchet when coasting, chain links pass the sprocket when pedalling.
        this.ratchet = (this.ratchet + now.speed * (t.load > 0 ? 14 : 9) / rate) % 1;
        chain = this.pads.band * Math.exp(-this.ratchet * 13) * Math.min(now.speed / 3, 1) * (t.load > 0 ? 0.065 : 0.135);
      }
      const braking = this.pads.band * now.brake * now.contact * Math.min(now.speed / 7, 1) * 0.085;
      this.rub.run(noise.next() * (0.5 + 0.5 * Math.abs(noise.next())));
      const rubbing = this.rub.band * now.scrape * 0.3;

      blows[0] = blows[1] = 0;
      for (const v of this.voices) {
        if (++v.age <= 0) continue;
        v.noise *= v.keep;
        v.filter.run(noise.next());
        let y = v.filter.low * v.noise * 1.6 * Math.min(1, v.age / (0.001 * rate));
        v.bend *= 1 - 52 / rate;
        for (const m of v.modes) {
          m.phase += m.step * (1 + v.bend);
          m.level *= m.keep;
          y += Math.sin(m.phase) * m.level * 0.55;
        }
        blows[0] += y * (1 - v.pan);
        blows[1] += y * (1 + v.pan);
      }
      for (const hit of this.impacts) {
        const y = hit.next();
        blows[0] += y * (1 - hit.pan);
        blows[1] += y * (1 + hit.pan);
      }
      // Make room for a hard hit without turning down the whole scene.
      const impact = Math.min(1, Math.max(Math.abs(blows[0]), Math.abs(blows[1])) * 2);
      this.duck += (impact - this.duck) * (impact > this.duck ? 620 : 10) / rate;

      const rolling = pace * now.contact;
      const slip = now.slide * now.contact * Math.min(1, now.speed / 7 + 0.4 * now.load);
      const spray = slip * (1 + 2.4 * this.churn);
      const stoneRate = now.gravel * (now.speed * now.contact + 24 * slip) / rate;
      const closeness = 1 / (1 + Math.max(0, now.distance - 9) / 16);
      // Keep the idle quiet and ease the gain up with the tachometer.
      const level = lerp(quiet, loud, clamp((now.rpm - idle) / climb, 0, 1));
      const { maker } = this.engine;
      if (turning && maker) this.acoustics.hear(maker, i, this.engine.gain() * now.running * ENGINE_LEVEL * level, now);
      else this.acoustics.left = this.acoustics.right = 0;
      for (let c = 0; c < 2; c++) {
        // Pebbles thrown against the floor and the wheel arches, one by one.
        if (noise.unit() < stoneRate) {
          this.stones[c] += 0.45 + 1.9 * noise.unit() ** 3;
          this.stone[c].set(820 + 3000 * noise.unit(), 4);
        }
        this.stone[c].run(this.stones[c] * noise.next());
        this.stones[c] *= 1 - 215 / rate;

        this.roll[c].run(noise.next());
        this.hiss[c].run(noise.next());
        this.plough[c].run(noise.next());
        this.wind[c].run(noise.next());
        this.jet[c].run(noise.next());
        const ground = this.roll[c].low * rolling * (0.5 + 0.25 * now.gravel)
          + this.hiss[c].band * (rolling * (0.24 * now.wet + 0.09 * now.sand + 0.13 * now.gravel + 0.04 * now.firm)
            + spray * (0.35 * now.wet + 0.17 * now.sand + 0.13 * now.gravel + 0.08 * now.firm))
          + this.plough[c].band * spray * (0.67 * now.sand + 0.41 * now.gravel + 1.15 * now.firm)
          + this.stone[c].band * 0.86;
        const burn = (this.jet[c].low * 0.8 + this.jet[c].band * 0.35) * now.boost * BOOST_LEVEL * lerp(1, 0.7, now.front);
        const air = this.wind[c].low * (0.024 + 0.26 * pace * pace * (1 + 2.5 * this.gust));
        const road = t.motor === 'teemto' ? 0 : GROUND_LEVEL * (ground + hum) + chain + damping + braking;
        let around = (cranking + (road + rubbing + burn) * others) * closeness + air * others * lerp(0.6, 1, closeness);
        if (now.cabin > 0.001) {
          this.shell[c].run(around);
          around = lerp(around, this.shell[c].low * SHELL.share, now.cabin);
        }
        const engine = c ? this.acoustics.right : this.acoustics.left;
        const mixed = this.rumbleCut[c].run((engine * (1 - 0.48 * this.duck) + blows[c]) * closeness + around);
        // Loud moments are squeezed, as an ear would: never a hard clip.
        out[c][i] = Math.tanh(mixed * 1.15) * 0.8;
      }
    }
    for (let k = this.impacts.length - 1; k >= 0; k--) if (this.impacts[k].over) this.impacts.splice(k, 1);
    for (let v = this.voices.length - 1; v >= 0; v--) {
      if (this.voices[v].age > this.voices[v].duration) this.voices.splice(v, 1);
    }
  }
}
