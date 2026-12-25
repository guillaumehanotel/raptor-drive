import { DRIVES, type Motor, IDLE_RPM, LIMITER_RPM, RATIOS, REDLINE } from './drivetrain';
import { EngineDSP, STEMS } from './vendor/rawcommit.js';
import { Turbine } from './turbine';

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

// A compact turbo triple with a quieter exhaust and more intake at high rpm.
const TRIPLE = {
  ...V6,
  'engine.cylinders': 3, 'engine.firingOrder': '1,3,2', 'engine.bankA': '1,2,3',
  'engine.cylLevels': '1,0.96,1.03', 'engine.idle': DRIVES.peugeot.idle,
  'engine.basePitch': 78, 'engine.pitchRise': 10, 'engine.decay': 17,
  'engine.harmonics': 0.43, 'engine.click': 0.22, 'engine.idleRough': 0.6,
  'exhaust.length': 1.85, 'exhaust.diameter': 47, 'exhaust.muffler': 0.64,
  'exhaust.resonatorFreq': 245, 'exhaust.noise': 0.15,
  'turbo.twin': false, 'turbo.lag': 0.24, 'turbo.level': 0.36,
  'turbo.whistleMax': 6200, 'turbo.bovLevel': 0.31,
  'trans.ratios': DRIVES.peugeot.ratios.join(','), 'trans.clunk': 0.22,
  'pops.backfire': 0.02, 'pops.crackle': 0.05, 'vib.panels': 0.12,
};

// Uneven firing over two crank revolutions, with short, separate pipes.
const TWIN = {
  ...V6,
  'engine.cylinders': 2, 'engine.firingOrder': '1,2', 'engine.bankA': '1',
  'engine.intervals': '315,405', 'engine.cylLevels': '1.12,0.91', 'engine.idle': DRIVES.sv650.idle,
  'engine.basePitch': 49, 'engine.pitchRise': 5, 'engine.decay': 34,
  'engine.sweepStart': 3.2, 'engine.idleWobble': 27, 'engine.idleRough': 2,
  'engine.bankInterval': 1.6, 'engine.harmonics': 0.36, 'engine.click': 0.48,
  'exhaust.length': 0.95, 'exhaust.diameter': 45, 'exhaust.muffler': 0.14,
  'exhaust.crossover': 0, 'exhaust.resonatorFreq': 108, 'exhaust.resonatorGain': 4,
  'exhaust.width': 0.31, 'exhaust.noise': 0.36, 'exhaust.decelGain': -4,
  'turbo.enabled': false, 'turbo.twin': false, 'turbo.bov': 'none',
  'trans.ratios': DRIVES.sv650.ratios.join(','), 'trans.clunk': 0.68,
  'pops.crackle': 0.32, 'acc.chain': 0.43, 'vib.panels': 0.06,
};

const SINGLE = {
  ...TRIPLE, 'engine.cylinders': 1, 'engine.firingOrder': '1', 'engine.bankA': '1',
  'engine.idle': DRIVES.tuktuk.idle, 'engine.basePitch': 94, 'engine.decay': 24,
  'engine.idleWobble': 34, 'engine.click': 0.58, 'exhaust.muffler': 0.22,
  'exhaust.length': 0.72, 'exhaust.diameter': 32, 'turbo.enabled': false,
  'trans.ratios': DRIVES.tuktuk.ratios.join(','),
};
const BOXER = {
  ...V6, 'engine.cylinders': 4, 'engine.firingOrder': '1,4,3,2', 'engine.bankA': '1,2',
  'engine.cylLevels': '1.04,0.94,1.08,0.97', 'engine.idle': DRIVES.vw.idle,
  'engine.basePitch': 55, 'engine.click': 0.46, 'engine.decay': 26, 'turbo.enabled': false,
  'exhaust.length': 1.24, 'exhaust.muffler': 0.52, 'trans.ratios': DRIVES.vw.ratios.join(','),
};

// A light four with two open megaphones.
const FOUR = {
  ...BOXER, 'engine.idle': DRIVES.sandshark.idle, 'engine.basePitch': 72, 'engine.pitchRise': 9, 'engine.decay': 21, 'engine.idleRough': 1.4,
  'exhaust.length': 0.8, 'exhaust.diameter': 58, 'exhaust.muffler': 0.12, 'exhaust.noise': 0.34, 'pops.backfire': 0.24, 'pops.crackle': 0.34,
  'trans.ratios': DRIVES.sandshark.ratios.join(','),
};
// Six throttle bodies, no turbo, hardly any silencer.
const RACING_V6 = {
  ...V6, 'engine.idle': DRIVES.hopper.idle, 'engine.basePitch': 58, 'engine.decay': 24, 'engine.idleRough': 1.5, 'turbo.enabled': false, 'turbo.twin': false, 'turbo.bov': 'none',
  'exhaust.length': 1.1, 'exhaust.muffler': 0.18, 'exhaust.noise': 0.3, 'pops.crackle': 0.3, 'trans.ratios': DRIVES.hopper.ratios.join(','),
};
// The 1.9 JTD: a clattering turbo diesel.
const DIESEL = {
  ...TRIPLE, 'engine.cylinders': 4, 'engine.firingOrder': '1,3,4,2', 'engine.bankA': '1,2,3,4', 'engine.cylLevels': '1.06,0.95,1.04,0.97',
  'engine.idle': DRIVES.multipla.idle, 'engine.basePitch': 60, 'engine.pitchRise': 6, 'engine.click': 0.72, 'engine.idleRough': 1.7,
  'exhaust.muffler': 0.7, 'turbo.level': 0.3, 'acc.injectors': 0.6, 'trans.ratios': DRIVES.multipla.ratios.join(','),
};
// The 4.2 straight-six diesel: slow, deep and even, with a clatter on top.
const STRAIGHT_SIX = {
  ...DIESEL, 'engine.cylinders': 6, 'engine.firingOrder': '1,4,2,6,3,5', 'engine.bankA': '1,2,3,4,5,6', 'engine.cylLevels': '1.05,0.96,1.03,0.95,1.04,0.97',
  'engine.idle': DRIVES.landcruiser.idle, 'engine.basePitch': 44, 'engine.pitchRise': 4, 'engine.click': 0.68, 'engine.idleRough': 1.4,
  'exhaust.length': 2.6, 'exhaust.diameter': 60, 'exhaust.muffler': 0.55, 'turbo.level': 0.2, 'vib.panels': 0.4, 'trans.ratios': DRIVES.landcruiser.ratios.join(','), 'trans.clunk': 0.55,
};
// A big-block V8 with two long pipes: the uneven bank firing makes the burble.
const V8 = {
  ...V6, 'engine.cylinders': 8, 'engine.firingOrder': '1,8,4,3,6,5,7,2', 'engine.bankA': '1,3,5,7', 'engine.cylLevels': '1.12,0.9,1.06,0.94,1.1,0.88,1.02,0.96',
  'engine.idle': DRIVES.impala.idle, 'engine.basePitch': 40, 'engine.pitchRise': 5, 'engine.decay': 27, 'engine.idleRough': 2.1, 'engine.idleWobble': 22, 'engine.bankInterval': 1.3,
  'turbo.enabled': false, 'turbo.twin': false, 'turbo.bov': 'none', 'exhaust.length': 2.6, 'exhaust.muffler': 0.24, 'exhaust.crossover': 0.05,
  'pops.crackle': 0.24, 'trans.ratios': DRIVES.impala.ratios.join(','),
};
// The same number of cylinders, supercharged by a turbine.
const TURBINE_V8 = {
  ...V8, 'engine.idle': DRIVES.batmobile.idle, 'engine.basePitch': 34, 'engine.decay': 20, 'engine.idleRough': 1.2, 'engine.harmonics': 0.42,
  'turbo.enabled': true, 'turbo.twin': true, 'turbo.level': 0.62, 'turbo.lag': 0.7, 'turbo.whistleMax': 3600, 'exhaust.length': 1.3, 'exhaust.diameter': 90, 'exhaust.muffler': 0.1,
  'pops.backfire': 0.3, 'trans.ratios': DRIVES.batmobile.ratios.join(','),
};
// The PRV: a plain V6 without a turbo, well silenced.
const PRV = {
  ...V6, 'engine.firingOrder': '1,6,3,5,2,4', 'engine.idle': DRIVES.delorean.idle, 'engine.basePitch': 52, 'engine.idleRough': 1.1, 'turbo.enabled': false, 'turbo.twin': false, 'turbo.bov': 'none',
  'exhaust.length': 1.6, 'exhaust.muffler': 0.46, 'pops.crackle': 0.1, 'trans.ratios': DRIVES.delorean.ratios.join(','),
};

// The 602 cm³ flat twin: two cylinders firing evenly, fan and tappets louder than the exhaust.
const FLAT_TWIN = {
  ...TWIN, 'engine.intervals': '360,360', 'engine.cylLevels': '1.03,0.96', 'engine.idle': DRIVES.citroen.idle,
  'engine.basePitch': 76, 'engine.pitchRise': 7, 'engine.decay': 25, 'engine.click': 0.66, 'engine.idleWobble': 30, 'engine.idleRough': 1.8,
  'exhaust.length': 1.5, 'exhaust.diameter': 34, 'exhaust.muffler': 0.5, 'exhaust.resonatorFreq': 170, 'exhaust.noise': 0.2,
  'pops.crackle': 0.06, 'pops.backfire': 0.04, 'acc.chain': 0.1, 'vib.panels': 0.5, 'trans.ratios': DRIVES.citroen.ratios.join(','), 'trans.clunk': 0.55,
};
// The 90° V-twin: uneven, quick and tight.
const SPORT_TWIN = {
  ...TWIN, 'engine.intervals': '270,450', 'engine.cylLevels': '1.07,0.95', 'engine.idle': DRIVES.sv650.idle,
  'engine.basePitch': 64, 'engine.pitchRise': 9, 'engine.decay': 25, 'engine.idleWobble': 14, 'engine.idleRough': 1.1, 'engine.harmonics': 0.44,
  'exhaust.length': 1.2, 'exhaust.diameter': 42, 'exhaust.muffler': 0.26, 'exhaust.resonatorFreq': 150,
  'trans.ratios': DRIVES.sv650.ratios.join(','), 'trans.clunk': 0.4,
};
// The 1.9 injected four, free-breathing and eager.
const XU9 = {
  ...BOXER, 'engine.firingOrder': '1,3,4,2', 'engine.bankA': '1,2,3,4', 'engine.cylLevels': '1.03,0.97,1.02,0.98', 'engine.idle': DRIVES.gti.idle,
  'engine.basePitch': 67, 'engine.pitchRise': 10, 'engine.decay': 20, 'engine.click': 0.3, 'engine.idleRough': 1, 'engine.harmonics': 0.46,
  'exhaust.length': 1.9, 'exhaust.diameter': 50, 'exhaust.muffler': 0.34, 'exhaust.resonatorFreq': 190, 'pops.crackle': 0.26, 'trans.ratios': DRIVES.gti.ratios.join(','), 'trans.clunk': 0.3,
};
// The CA18DET: a 1.8 with one turbo that breathes in late, whistles, then sneezes when the foot lifts.
const TURBO_FOUR = {
  ...XU9, 'engine.cylLevels': '1.05,0.96,1.04,0.95', 'engine.idle': DRIVES.nissan.idle, 'engine.basePitch': 58, 'engine.pitchRise': 8, 'engine.decay': 23, 'engine.idleRough': 1.3,
  'turbo.enabled': true, 'turbo.twin': false, 'turbo.lag': 0.62, 'turbo.level': 0.5, 'turbo.whistleMax': 5600, 'turbo.bovLevel': 0.74,
  'exhaust.length': 2.3, 'exhaust.diameter': 70, 'exhaust.muffler': 0.2, 'exhaust.resonatorFreq': 140, 'pops.backfire': 0.26, 'pops.crackle': 0.36, 'trans.ratios': DRIVES.nissan.ratios.join(','), 'trans.clunk': 0.36,
};
// A small industrial four on gas: soft, with the hydraulic pump whining along.
const GAS_FOUR = {
  ...BOXER, 'engine.firingOrder': '1,3,4,2', 'engine.bankA': '1,2,3,4', 'engine.idle': DRIVES.forklift.idle,
  'engine.basePitch': 62, 'engine.pitchRise': 5, 'engine.click': 0.36, 'engine.idleRough': 0.9, 'exhaust.length': 0.9, 'exhaust.muffler': 0.62,
  'acc.alternator': 0.55, 'acc.fuelPump': 0.5, 'pops.crackle': 0.04, 'pops.backfire': 0.02, 'trans.ratios': DRIVES.forklift.ratios.join(','),
};
// The boom lift's three-cylinder diesel, hardly silenced.
const SITE_DIESEL = {
  ...DIESEL, 'engine.cylinders': 3, 'engine.firingOrder': '1,3,2', 'engine.bankA': '1,2,3', 'engine.cylLevels': '1.08,0.94,1.03', 'engine.idle': DRIVES.boomlift.idle,
  'engine.basePitch': 53, 'engine.pitchRise': 4, 'engine.click': 0.85, 'engine.idleRough': 2, 'exhaust.length': 0.7, 'exhaust.muffler': 0.45, 'turbo.enabled': false,
  'acc.fuelPump': 0.5, 'vib.panels': 0.5, 'trans.ratios': DRIVES.boomlift.ratios.join(','),
};

const buffers = (size: number) => STEMS.map(() => [new Float32Array(size), new Float32Array(size)]);

/** Render RawCommit's separate tracks in the same worklet as the road and collisions. */
export class EngineSound {
  private readonly engines: Record<Motor, EngineDSP | null>;
  private active: Motor = 'ranger';
  private fade = 0;
  private readonly fadeStep: number;
  private tracks = buffers(128);

  private readonly turbines: Turbine[];
  constructor(private rate: number) {
    // Allocate once outside the real-time render loop. Only the selected engine runs.
    const build = (params: Record<string, number | string | boolean>) =>
      new EngineDSP(rate, { params, rpm: Number(params['engine.idle']), gear: 1 });
    this.engines = { ranger: build(V6), peugeot: build(TRIPLE), landcruiser: build(STRAIGHT_SIX), tuktuk: build(SINGLE), vw: build(BOXER), sandshark: build(FOUR), hopper: build(RACING_V6), multipla: build(DIESEL), batmobile: build(TURBINE_V8), impala: build(V8), delorean: build(PRV), citroen: build(FLAT_TWIN), sv650: build(SPORT_TWIN), gti: build(XU9), nissan: build(TURBO_FOUR), forklift: build(GAS_FOUR), boomlift: build(SITE_DIESEL), verona: null, teemto: null };
    this.turbines = [new Turbine(rate, 0), new Turbine(rate, 1)];
    this.fadeStep = 1 / (0.025 * rate);
  }

  render(motor: Motor, frames: number, rpm: number, load: number, gear: number, shifting: boolean, boost: number, bend: number): void {
    if (frames > this.tracks[0][0].length) this.tracks = buffers(frames);
    if (motor !== this.active && this.fade === 0) this.active = motor;
    const dsp = this.engines[this.active];
    if (this.active === 'teemto') {
      this.turbines.forEach((turbine, side) => turbine.render(this.tracks[0][side], frames, rpm, load, boost, bend));
      return;
    }
    if (!dsp) return;
    if (shifting && gear !== dsp.gear) dsp.trigger('shift', gear);
    else dsp.gear = gear;
    dsp.render(this.tracks, frames, rpm, load, shifting);
  }

  gain(motor: Motor): number {
    this.fade = this.active === motor ? Math.min(1, this.fade + this.fadeStep) : Math.max(0, this.fade - this.fadeStep);
    return this.fade;
  }

  sample(channel: number, i: number, front: number): number {
    if (this.active === 'teemto') return this.tracks[0][channel][i] + 0.32 * this.tracks[0][1-channel][i];
    if (this.active === 'verona') return 0;
    // STEMS order. The supercharger track is silent on the twin-turbo V6.
    const [block, exhaust, intake, turbo, , gearbox, pops, chassis] = this.tracks;
    const bay = block[channel][i] * 0.8 + intake[channel][i] * 0.7 + turbo[channel][i] * 0.8;
    const pipes = exhaust[channel][i] + pops[channel][i];
    const mechanical = gearbox[channel][i] * 0.63 + chassis[channel][i];
    if (this.active === 'peugeot') return bay * (1.1 + 0.38 * front) + pipes * (0.74 - 0.32 * front) + mechanical * 0.65;
    return bay * (0.9 + 0.4 * front) + pipes * (1 - 0.48 * front) + mechanical;
  }
}
