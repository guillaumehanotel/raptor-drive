import { IDLE_RPM, LIMITER_RPM, RATIOS, REDLINE } from './drivetrain';
import { EngineDSP, STEMS } from './vendor/rawcommit.js';

// 3.5 L EcoBoost. Use commas because RawCommit parses hyphens as minus signs.
const V6 = {
  'engine.cylinders': 6, 'engine.firingOrder': '1,4,2,5,3,6', 'engine.bankA': '1,2,3',
  'engine.idle': IDLE_RPM, 'engine.redline': REDLINE, 'engine.limiter': LIMITER_RPM,
  'engine.cylLevels': '1.1,1.04,1.12,0.87,0.93,0.84', 'engine.headerSpread': 0.62,
  'engine.cylVariance': 0.06, 'engine.cycleVar': 0.45, 'engine.loadShape': 0.5,
  'engine.idleWobble': 12, 'engine.idleRough': 1.5, 'engine.sweepAdapt': 1,
  'engine.basePitch': 45, 'engine.sweepStart': 2.6, 'engine.decay': 22,
  'engine.bankInterval': 0.7, 'engine.harmonics': 0.25, 'engine.click': 0.3,
  'curve.pitch': 'pow', 'curve.pitchK': 0.85, 'curve.eq': 'smooth',
  'curve.noise': 'pow', 'curve.noiseK': 1.5,
  'eq.gainHi': 4,
  'exhaust.length': 2.2, 'exhaust.diameter': 63, 'exhaust.bankLength': 12, 'exhaust.bankDelay': 0.52,
  'exhaust.crossover': 0.25, 'exhaust.width': 0.17, 'exhaust.muffler': 0.35,
  'exhaust.resonatorGain': 2, 'exhaust.noise': 0.25, 'exhaust.decelGain': -9,
  'turbo.enabled': true, 'turbo.twin': true, 'turbo.lag': 0.5, 'turbo.level': 0.28,
  'turbo.bovLevel': 0.54, 'turbo.whistleMax': 4800,
  'trans.ratios': RATIOS.join(','), 'trans.clunk': 0.45,
  'pops.onShift': 0, 'pops.backfire': 0.16, 'pops.crackle': 0.18,
  'acc.alternator': 0.25, 'acc.injectors': 0.2, 'acc.chain': 0.2, 'acc.fuelPump': 0.2,
  'vib.panels': 0.35, 'vib.exhaust': 0.3, 'vib.lash': 0.3,
};

const buffers = (size: number) => STEMS.map(() => [new Float32Array(size), new Float32Array(size)]);

/** Render RawCommit's separate tracks in the same worklet as the road and collisions. */
export class EngineSound {
  private readonly dsp: EngineDSP;
  private tracks = buffers(128);

  constructor(rate: number) {
    this.dsp = new EngineDSP(rate, { params: V6, rpm: IDLE_RPM, gear: 1 });
  }

  render(frames: number, rpm: number, load: number, gear: number, shifting: boolean): void {
    if (frames > this.tracks[0][0].length) this.tracks = buffers(frames);
    if (shifting && gear !== this.dsp.gear) this.dsp.trigger('shift', gear);
    else this.dsp.gear = gear;
    this.dsp.render(this.tracks, frames, rpm, load, shifting);
  }

  sample(channel: number, i: number, front: number): number {
    // STEMS order. The supercharger track is silent on the twin-turbo V6.
    const [block, exhaust, intake, turbo, , gearbox, pops, chassis] = this.tracks;
    const bay = block[channel][i] * 0.8 + intake[channel][i] * 0.7 + turbo[channel][i] * 0.8;
    const pipes = exhaust[channel][i] + pops[channel][i];
    const mechanical = gearbox[channel][i] * 0.63 + chassis[channel][i];
    return bay * (0.9 + 0.4 * front) + pipes * (1 - 0.48 * front) + mechanical;
  }
}
