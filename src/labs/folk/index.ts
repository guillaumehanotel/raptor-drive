import { liveMood, hourSlide, modeButtons, shadeGround } from '../common';
import { Mood } from '../../architecture/material';
import type { Car } from '../../vehicle';
import type { Act } from '../../folk/acts';
import { Crowd, type Life, type Passer } from '../../folk/crowd';
import type { Thing, Who } from '../../folk/species';
import { photoMode } from '../photo';
import { Stage } from '../stage';
import { Panel, asked, askedNumber } from '../ui';
import * as THREE from 'three';

const PEOPLE: [Who, string][] = [['mushroom', 'La boulangère'], ['onion', 'L’ancien'], ['beet', 'La tricoteuse'], ['pumpkin', 'Le mécano'], ['leek', 'Le jardinier'], ['tomato', 'La maraîchère'], ['garlic', 'La marinière'], ['carrot', 'Le facteur'], ['aubergine', 'Le voyageur'], ['potato', 'Le docker'], ['pear', 'Le petit']];
const ACTS: [Act, string, Thing | null][] = [['stand', 'Attend', null], ['walk', 'Marche', null], ['carry', 'Porte', 'crate'], ['talk', 'Discute', null], ['wave', 'Salue', null], ['knead', 'Pétrit', null], ['serve', 'Sert', 'loaf'], ['wrench', 'Répare', 'wrench'], ['sweep', 'Balaie', 'broom'], ['water', 'Arrose', 'watering'], ['bathe', 'Bain de racines', null], ['watch', 'Regarde', null], ['fret', 'Panique', null], ['cheer', 'Fête', null], ['sleep', 'Dort', null]];

export async function open(): Promise<void> {
  const stage = await Stage.open({ land: { height: () => 0, tint: () => [0.62, 0.45, 0.28, 1], biome: 5, sight: 300 }, hour: askedNumber('hour', 16.5), car: asked('car', 'oldtimer') as Car, start: { x: 0, z: -7, heading: 0 }, mode: 'orbit', shade: 24 });
  const mood = new Mood().set({ uGrime: 0.2, uSandy: 0.2 });
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood, () => 0));
  const passer: Passer = { at: stage.focus, velocity: new THREE.Vector3(), driving: false };
  let crowd = new Crowd(mood, () => 0), act = asked('act', 'all');
  const fill = (): void => {
    crowd.dispose();
    crowd = new Crowd(mood, () => 0);
    stage.scene.add(crowd.group);
    PEOPLE.forEach(([who], k) => {
      const x = 5.5 - k * 1.1, [does, , holds] = act === 'all' ? ACTS[[6, 11, 3, 7, 9, 2, 8, 2, 4, 5, 13][k]] : ACTS.find(([one]) => one === act)!, life: Life = { who, stops: act === 'walk' || act === 'carry' ? [{ at: [x, 0], holds }, { at: [x, 5] }] : [{ at: [x, 0], face: 0, act: does, holds: act === 'all' && who === 'carrot' ? 'letters' : holds, seat: does === 'bathe' ? 0.45 : 0 }] };
      crowd.add(life);
    });
  };
  fill();
  stage.add({ update(dt) { const v = stage.vehicle.chassis.linvel(); passer.driving = !stage.hero.out; passer.velocity.set(v.x, v.y, v.z); crowd.update(dt, stage.camera, stage.daylight.hour, stage.mode === 'orbit' ? null : passer); } });
  const panel = new Panel('Habitants');
  panel.choice({ key: 'act', label: 'Que font-ils ?', value: act, options: [['all', 'Chacun son métier'], ...ACTS.map(([one, name]) => [one, name] as [string, string])], change: (next) => { act = next; fill(); } });
  modeButtons(panel, stage, 'orbit');
  hourSlide(panel, stage, askedNumber('hour', 16.5));
  photoMode(panel, stage);
  stage.setMode('orbit');
  stage.orbit.lift = 0.6;
  stage.orbit.look(0, 0, 8, 0, 0.16);
  Object.assign(window, { __lab: { stage, get crowd() { return crowd; } } });
  stage.run();
}
