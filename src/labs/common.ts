import { layGround } from '../architecture/ground';
import type { Mood } from '../architecture/material';
import { receiveVolume } from '../architecture/material';
import type { Part } from './contract';
import type { LabGround } from './ground';
import type { Panel } from './ui';
import type { Mode, Stage } from './stage';

/** The ground takes the shade of the roofs and the light of the lamps. Before the first image. */
export function shadeGround(ground: LabGround, mood: Mood): void {
  const { material } = ground, before = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
  material.onBeforeCompile = (shader, renderer) => { before.call(material, shader, renderer); layGround(shader, mood, { lay: 'vec4(0.0, 0.5 * vKind.w, 0.0, 0.0)', steep: 'vKind.x' }); receiveVolume(shader, mood); };
  material.customProgramCacheKey = () => `${key}-volume`;
  material.defines = { ...material.defines, LAMPLIT: 1 };
  material.needsUpdate = true;
}

/** Lamps lit at nightfall, wind in the leaves. `power`: 0 where nothing works. */
export function liveMood(stage: Stage, mood: Mood, power: () => number = () => 1): Part {
  return { update(dt) {
    const { uClock, uPower } = mood.uniforms;
    uClock.value = (uClock.value + dt) % 3600;
    uPower.value = Math.min(1, 0.22 + stage.daylight.night * 0.95) * power(); // by day the shops keep a lamp on
  } };
}

/** On foot, at the wheel, from above: the same three buttons in every lab. */
export function modeButtons(panel: Panel, stage: Stage, value: Mode): { set(mode: string): void } {
  return panel.choice({ key: 'mode', label: 'Regarder', value, options: [['walk', 'À pied'], ['drive', 'Au volant'], ['orbit', 'Vue libre']], change: (mode) => stage.setMode(mode as Mode) });
}
export function hourSlide(panel: Panel, stage: Stage, value: number): void {
  panel.slide({ key: 'hour', label: 'Heure', min: 0, max: 24, step: 0.25, value, unit: 'h', change: (hour) => { stage.daylight.hour = hour % 24; } });
}
