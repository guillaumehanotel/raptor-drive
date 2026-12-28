import * as THREE from 'three';
import { outfit, Quarry, limitBoost, settingsOf } from '../../adventure';
import { Mood } from '../../architecture/material';
import { Builder } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import * as parts from '../../architecture/parts';
import * as rock from '../../architecture/rock';
import { hourSlide, liveMood, shadeGround } from '../common';
import { Stage } from '../stage';
import { asked, askedNumber, Panel } from '../ui';
import { Alley, drawAlley } from './alley';
import { Ambush, drawPump } from './ambush';
import { ALLEY, CANYON, CANYON_LAND, depthIn, ISLE, PUMP } from './canyon-land';
import { drawLeap, Leap, TOWER } from './leap';

export const CANYON_STARTS = ['saut', 'auvents', 'pompe'] as const;

/** Rocks, plants and wrecks where nobody walks nor drives: the rims first, they are the foreground of every picture. */
function dress(b: Builder): void {
  const { height } = CANYON_LAND, free = (x: number, z: number, room: number) => Math.abs(x) > 8.5 + room && Math.hypot(x - ALLEY.x, z - ALLEY.z) > 21 + room && Math.hypot(x - PUMP.x, z - PUMP.z) > 14 + room && Math.hypot(x - TOWER.x, z - TOWER.z) > 7 + room && Math.hypot(x - 15, z - 55) > 5 + room;
  b.reseed(77);
  for (const [x, z, r, h] of [[-15, -4, 2.6, 3.4], [16, -6, 3.2, 4.6], [27, -9, 2.2, 2.6], [-24, 57, 2.6, 4.4], [24, 72, 2.4, 3.2], [-14, 130, 2.8, 4], [17, 131, 3.4, 5.6], [-30, 137, 2.4, 3], [-35, -14, 2.6, 3.8]] as const) b.at([x, height(x, z) - 0.3, z], b.between(0, 6), () => rock.stack(b, r, h, { beds: 5 }));
  for (let k = 0; k < 130; k++) {
    const x = b.between(-105, 105), z = b.between(-150, 215), m = depthIn(x, z);
    if (m > -1.4 || !free(x, z, 1.5)) continue;
    const at: [number, number, number] = [x, height(x, z) - 0.05, z], what = b.random();
    if (what < 0.34) parts.agave(b, at, b.between(0.5, 1.25)); else if (what < 0.72) parts.tuft(b, at, b.between(0.35, 0.8), b.pick([parts.PAINT.sage, parts.PAINT.bread])); else if (what < 0.86) parts.cactus(b, at, b.between(1.3, 3)); else b.at(at, b.between(0, 6), () => rock.stack(b, b.between(0.4, 1.1), b.between(0.4, 1.2), { beds: 3, sides: 9 }));
  }
}

export async function openCanyon(): Promise<void> {
  const hour = askedNumber('hour', 17.4), at = asked('at', 'saut'), quarry = new Quarry(), start = at === 'auvents' ? ALLEY : at === 'pompe' ? PUMP : { x: 0, z: -110 };
  const stage = await Stage.open({ land: CANYON_LAND, hour, start: { x: start.x + (at === 'saut' ? 0 : 6), z: at === 'saut' ? -110 : start.z - 26, heading: 0 }, car: 'landcruiser', armed: true, foes: quarry.zombies, shade: 60 });
  const mood = new Mood().set({ uGrime: 0.35, uSandy: 0.3 }), models: Model[] = [];
  for (const [draw, x, z] of [[drawLeap, 0, 60], [drawAlley, ALLEY.x, ALLEY.z], [drawPump, PUMP.x, PUMP.z], [dress, 0, 0]] as const) {
    const own = draw === dress ? mood : new Mood().set({ uGrime: 0.35, uSandy: 0.3 }), b = new Builder().reseed(x + z);
    draw(b);
    const model = new Model(b, own);
    stage.scene.add(model.group);
    model.solidify(stage.world);
    models.push(model);
    if (draw === drawAlley || draw === drawPump) { await model.bake((px, pz) => CANYON_LAND.height(px, pz)); stage.add(liveMood(stage, own)); if (draw === drawAlley && at === 'auvents') shadeGround(stage.ground, own); }
  }
  const kit = await outfit(stage, { quarry, foes: ['leek', 'pepper', 'pumpkin'] }), leap = new Leap(stage, kit), alley = new Alley(stage, kit), ambush = new Ambush(stage, kit), { boost, gauge } = limitBoost(stage, settingsOf('toy'));
  const begin = (which: string) => {
    leap.on = alley.on = ambush.on = false;
    for (const one of [leap, alley, ambush]) one.goal.set('');
    kit.health.forgetWay();
    if (which === 'auvents') alley.start(); else if (which === 'pompe') ambush.start(); else leap.start();
    kit.health.home.copy(stage.focus); kit.health.homeHeading = 0;
  };
  const panel = new Panel('Pete à pied');
  panel.choice({ key: 'at', label: '', options: [['saut', 'Le saut du convoyeur'], ['auvents', 'Les auvents'], ['pompe', 'La pompe']], value: at, change: (which) => begin(which) });
  let which = at;
  panel.button('Recommencer', () => begin(which = asked('at', which)));
  panel.group('Réglages', false);
  hourSlide(panel, stage, hour);
  begin(at);
  Object.assign(window, { __lab: { stage, ...kit, kit, quarry, leap, alley, ambush, boost, gauge, begin, models, CANYON, ISLE, THREE } });
  await stage.renderer.compileAsync(stage.scene, stage.camera);
  stage.run();
}
