import * as THREE from 'three';
import { AGILITY, AWNING, FOES, GRAPPLE, limitBoost, outfit, Quarry, settingsOf, type Style } from '../../adventure';
import { boulder, rubble } from '../../architecture/clay/masonry';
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
  for (const [x, z, r] of [[-15, -5, 2.4], [-18.5, -3.4, 1.3], [16, -7, 2.8], [20, -5, 1.4], [27, -10, 1.9], [-24, 57, 2.2], [24, 72, 2], [-14, 131, 2.2], [17, 132, 2.9], [21.5, 130, 1.3], [-30, 138, 2], [-35, -15, 2.2], [-9.8, -46, 1.1], [10.4, -58, 1.5], [12.4, -56.6, 0.7], [-11, -88, 1.7]] as const) b.at([x, height(x, z) - 0.25 * r, z], b.between(0, 6), () => boulder(b, r));
  for (const [x, z] of [[-17, -6.4], [13.4, -8.4], [-12.6, 133], [14, 134], [9.4, -57], [-22, 59.5]]) b.at([x, height(x, z), z], 0, () => rubble(b, 1.9, 10, 0.3));
  for (let k = 0; k < 420; k++) {
    // Thick along the road and the rims, thin elsewhere.
    const near = k < 230, x = near ? (b.random() < 0.5 ? -1 : 1) * b.between(6.2, 19) : b.between(-105, 105), z = b.between(-150, 215), m = depthIn(x, z);
    if (m > -1.2 || Math.abs(x) < 6 || !(near ? free(x + Math.sign(x) * 4, z, 0) : free(x, z, 1.5))) continue;
    const at: [number, number, number] = [x, height(x, z) - 0.05, z], what = b.random();
    if (what < 0.16) parts.agave(b, at, b.between(0.45, 1.2)); else if (what < 0.84) parts.tuft(b, at, b.between(0.3, 0.85), b.pick([parts.PAINT.sage, parts.PAINT.bread, parts.PAINT.lime])); else if (what < 0.92 && Math.abs(x) > 9) parts.cactus(b, at, b.between(1.3, 3.2)); else b.at(at, b.between(0, 6), () => rock.stack(b, b.between(0.25, 0.5), b.between(0.2, 0.4), { beds: 2, sides: 8 }));
  }
}

export async function openCanyon(): Promise<void> {
  const hour = askedNumber('hour', 17.4), at = asked('at', 'saut'), quarry = new Quarry(), start = at === 'auvents' ? ALLEY : at === 'pompe' ? PUMP : { x: 0, z: -110 };
  const stage = await Stage.open({ land: CANYON_LAND, hour, start: { x: start.x + (at === 'saut' ? 0 : 6), z: at === 'saut' ? -110 : start.z - 26, heading: 0 }, armed: true, foes: quarry.zombies, shade: 60 });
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
  /** A slider for one number, kept in the address: two links compare two feels. */
  const tune = <T extends object>(group: string, of: T, name: keyof T & string, label: string, [min, max, step]: [number, number, number], unit = '') => {
    const key = `${group}.${name}`, value = askedNumber(key, of[name] as number), change = (n: number) => { (of as Record<string, unknown>)[name] = n; };
    change(value);
    panel.slide({ key, label, min, max, step, value, unit, change });
  };
  const suit = (style: string) => { boost.endless = style === 'free'; if (style !== 'free') boost.settings = settingsOf(style as Style); boost.fit(); boost.left = boost.settings.tank; };
  panel.group('Boost', false);
  panel.choice({ key: 'boost', label: '', options: [['toy', 'Joueur'], ['sober', 'Sobre'], ['generous', 'Généreux'], ['earned', 'Au mérite'], ['free', 'Sans limite']], value: asked('boost', 'toy'), change: suit });
  suit(asked('boost', 'toy'));
  panel.group('Réglages', false);
  tune('grapple', GRAPPLE, 'fling', 'Élan donné au lâcher', [0, 8, 0.2], 'm/s');
  tune('grapple', GRAPPLE, 'pump', 'Élan donné par les jambes', [0, 20, 0.5], 'm/s²');
  tune('grapple', GRAPPLE, 'reach', 'Portée du grappin', [12, 40, 1], 'm');
  tune('agility', AGILITY, 'push', 'Vitesse de la roulade', [4, 14, 0.5], 'm/s');
  tune('agility', AGILITY, 'drop', 'Poncho refermé : freinage', [0, 8, 0.2]);
  tune('awning', AWNING, 'give', 'Rebond des auvents', [0.2, 1.2, 0.02]);
  tune('foes', FOES, 'windup', 'Élan des créatures', [0.4, 2, 0.05], 's');
  hourSlide(panel, stage, hour);
  begin(at);
  Object.assign(window, { __lab: { stage, ...kit, kit, quarry, leap, alley, ambush, boost, gauge, begin, models, CANYON, ISLE, THREE } });
  await stage.renderer.compileAsync(stage.scene, stage.camera);
  stage.run();
}
