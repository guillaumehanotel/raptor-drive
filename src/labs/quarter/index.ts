import * as THREE from 'three';
import { floorGeometry, floorMaterial } from '../../architecture/ground';
import { Mood } from '../../architecture/material';
import { Builder } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { Crowd, type Person } from '../../folk/crowd';
import type { House } from '../../quarter/house';
import { HOUSES } from '../../quarter/houses';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { Stage, type Mode } from '../stage';
import { Panel, asked, askedNumber } from '../ui';

/** One house alone on its piece of street: to be worked on, and looked at from where a player stands. */
export async function open(): Promise<void> {
  if (asked('house', 'street') === 'street') return (await import('./street')).openStreet();
  const mode = asked('mode', 'orbit') as Mode, hour = askedNumber('hour', 15.75), names = Object.keys(HOUSES), wanted = asked('house', 'bakery');
  let id = names.includes(wanted) ? wanted : names[0];
  // The front looks to the west-south-west: in the sun all afternoon, as the left side of the street of the Clock.
  const TURN = -Math.PI / 2 + 0.35, stage = await Stage.open({ land: { height: () => 0, surface: () => ({ gravel: 0.4, heat: 0.4 }), biome: 1, sight: 700 }, hour, start: { x: -9, z: 6, heading: 0.4 }, mode, shade: 42 });
  const mood = new Mood().set({ uGrime: 0.2, uSandy: 0.12, uMoss: 0.3 });
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood));
  const smooth = THREE.MathUtils.smoothstep, street = new THREE.Mesh(floorGeometry({ x0: -12, x1: 12, z0: -1.4, z1: 12, step: 0.4, height: () => 0.02, lay: (x, z) => [1 - Math.max(smooth(Math.abs(x), 9, 11.6), smooth(z, 9, 11.6)), 0.25 * (1 - smooth(z, 0, 1.2)), 0.14 + 0.5 * smooth(z, 7, 12), 0] }), floorMaterial(mood));
  street.receiveShadow = true;
  street.rotation.y = TURN;
  stage.scene.add(street);
  const crowd = new Crowd(mood, () => 0);
  stage.scene.add(crowd.group);
  let model: Model | null = null, folk: Person[] = [];
  const place = (x: number, z: number): [number, number] => [x * Math.cos(TURN) + z * Math.sin(TURN), -x * Math.sin(TURN) + z * Math.cos(TURN)];
  const panel = new Panel('La rue de l’Horloge');
  const build = async (): Promise<House> => {
    const house = await HOUSES[id](), b = new Builder(asked('far', '0') === '1', 0.08), start = performance.now();
    b.at([0, 0, 0], TURN, () => house.draw(b.reseed(5)));
    const drawn = performance.now() - start;
    model?.dispose(stage.world);
    model = new Model(b, mood);
    stage.scene.add(model.group);
    model.solidify(stage.world);
    for (const one of folk) crowd.remove(one);
    folk = (house.folk ?? []).map(({ at: [x, y, z], face = 0, act, holds, who, size, hours }) => { const [px, pz] = place(x, z); return crowd.add({ who, size, hours, stops: [{ at: [px, pz, y], face: TURN + face, act, holds }] }); });
    await model.bake(() => 0, 0.22);
    facts.textContent = `${model.triangles.toLocaleString('fr-FR')} triangles, ${Math.round(drawn)} ms à sculpter`;
    return house;
  };
  panel.choice({ key: 'house', label: 'Maison', value: id, options: names.map((key) => [key, key]), change: (next) => { id = next; void build(); } });
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  const facts = panel.facts(), passer = { at: new THREE.Vector3(), velocity: new THREE.Vector3(), driving: false };
  await build();
  /** `at` and `to` in the frame of the house: the eye of a picture. Before the people, who are only drawn where it looks. */
  let eye: { at: THREE.Vector3; to: THREE.Vector3 } | null = null;
  stage.add({ update() { if (eye && stage.mode === 'orbit') { stage.camera.position.copy(eye.at); stage.camera.lookAt(eye.to); stage.camera.updateMatrixWorld(); } } });
  stage.add({ update(dt) { passer.at.copy(stage.focus); passer.driving = stage.mode === 'drive'; crowd.update(dt, stage.camera, stage.daylight.hour, stage.mode === 'orbit' ? null : passer); } });
  const look = (at: [number, number, number], to: [number, number, number]) => { const [ax, az] = place(at[0], at[2]), [bx, bz] = place(to[0], to[2]); eye = { at: new THREE.Vector3(ax, at[1], az), to: new THREE.Vector3(bx, to[1], bz) }; };
  if (mode === 'orbit') look([1.2, 1.9, 13.5], [0, 2.7, 0]);
  for (const event of ['pointerdown', 'wheel', 'keydown']) addEventListener(event, () => { eye = null; }, { passive: true });
  Object.assign(window, { __lab: { stage, mood, look, place, turn: TURN, crowd, facts, model: () => model } });
  stage.run();
}
