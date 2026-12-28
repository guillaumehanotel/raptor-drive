import * as THREE from 'three';
import { floorGeometry, floorMaterial, type Lay } from '../../architecture/ground';
import { Mood } from '../../architecture/material';
import { Builder, KIND, arch, rectangle, type Kind, type Look } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { PAINT } from '../../architecture/parts';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { Stage, type Mode } from '../stage';
import { Panel, asked, askedNumber } from '../ui';

/** Every surface of the towns at three ages, in the sun and in the shade, then a long wall and the floors. */
const SAMPLES: [Kind, string, number][] = [
  ['plaster', 'Enduit', 0xc9bd6e], ['plaster', 'Enduit rouge', PAINT.red], ['stone', 'Pierre', PAINT.stone], ['brick', 'Brique', 0xb4603f], ['paving', 'Dalles', 0xb98f7c], ['terracotta', 'Terre cuite', PAINT.clay], ['wood', 'Bois', PAINT.wood], ['wood', 'Bois peint', PAINT.turquoise],
  ['metal', 'Fonte bleue', 0x3f62a8], ['metal', 'Fonte jaune', PAINT.gold], ['copper', 'Cuivre', PAINT.turquoise], ['cloth', 'Toile', 0xa8382c], ['cloth', 'Toile claire', PAINT.cream], ['rock', 'Falaise', 0xc06a42], ['sand', 'Sel', 0xe6dccd], ['straw', 'Paille', 0xd0a457], ['glass', 'Verre', PAINT.glass], ['plain', 'Lisse', PAINT.bread],
];
const AGES = [0, 0.35, 0.8], ROW = 3.1, PITCH = 2.7;

function sample(b: Builder, kind: Kind, color: number, wear: number): void {
  const look: Look = { color, kind, wear, bevel: 0.05 };
  b.at([-0.62, 0, 0], 0.32, () => b.box(0.85, 1.25, 0.85, look, 0.12));
  b.at([0.5, 0, 0.1], 0, () => {
    if (kind === 'wood') { for (let k = 0; k < 4; k++) b.at([0, 0.02 + k * 0.24, 0], (k - 1.5) * 0.06, () => b.box(1.05, 0.2, 0.3, { ...look, bevel: 0.03 })); return; }
    b.lathe(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return [Math.sin(a) * 0.52, 0.52 - Math.cos(a) * 0.52]; }), 28, look);
  });
  b.at([0.5, kind === 'wood' ? 1.0 : 1.12, 0.05], 0, () => b.tube([[-0.42, 0.12, 0], [0.42, 0.12, 0]], 0.1, 14, look));
}

export async function open(): Promise<void> {
  const mode = asked('mode', 'orbit') as Mode, hour = askedNumber('hour', 15.5);
  const wallAt = 24, shadeAt = 48, floorAt = 90, stage = await Stage.open({ land: { height: () => 0, surface: () => ({ gravel: 0.35, heat: 0.35 }), biome: 1, sight: 700 }, hour, start: { x: 14, z: -20, heading: 0 }, mode, shade: 48 });
  const mood = new Mood().set({ uGrime: askedNumber('grime', 0.2), uSandy: askedNumber('sand', 0.2), uMoss: askedNumber('moss', 0.3), uLife: 1, uGrow: 1 });
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood));

  const b = new Builder(false, 0);
  // Samples: a column a kind, a row an age, once in the open and once under a roof.
  SAMPLES.forEach(([kind, , color], i) => AGES.forEach((wear, j) => {
    const x = (i - (SAMPLES.length - 1) / 2) * PITCH;
    b.at([x, 0, -j * ROW], Math.PI, () => sample(b.reseed(i * 7 + j), kind, color, wear));
    b.at([x, 0, shadeAt - j * ROW], Math.PI, () => sample(b.reseed(i * 7 + j), kind, color, wear));
  }));
  const wide = SAMPLES.length * PITCH + 2;
  b.at([0, 3.6, shadeAt - ROW], 0, () => b.box(wide, 0.25, ROW * 3 + 3, { color: PAINT.cream, bevel: 0.05 }));
  // A long wall, with what the water needs to run: sills, a coping, arches.
  b.at([0, 0, wallAt], Math.PI, () => {
    const eyes = [-7, -3.4, 0.2].map((x) => rectangle(1, 1.3, 0.06, x, 2.3)), gate = arch(2.4, 2.9, 5.5, 0.02);
    b.at([0, 0, -0.45], 0, () => b.slab(rectangle(20, 4.2, 0, 0, 2.1), 0.45, { color: 0xcfc078, wear: 0.3, bevel: 0.07 }, [...eyes, gate]));
    for (const x of [-7, -3.4, 0.2]) { b.at([x, 1.52, 0.02], 0, () => b.box(1.35, 0.13, 0.4, { color: PAINT.cream, kind: 'stone', wear: 0.3, bevel: 0.03 })); b.at([x, 1.65, -0.35], 0, () => b.slab(rectangle(0.98, 1.28, 0, 0, 0.65), 0.03, { color: PAINT.glass, kind: 'glass', bevel: 0 })); }
    b.at([0, 4.2, -0.22], 0, () => b.box(20.3, 0.26, 0.75, { color: PAINT.brick, kind: 'terracotta', wear: 0.4, bevel: 0.05 }));
    b.at([-1.6, 0, 0.02], 0, () => b.box(11.7, 0.5, 0.16, { color: PAINT.red, wear: 0.45, bevel: 0.04 }));
    b.at([8.6, 0, 0.02], 0, () => b.box(3, 0.5, 0.16, { color: PAINT.red, wear: 0.45, bevel: 0.04 }));
    b.tube([[-9, 3.3, 0.35], [3.4, 3.3, 0.35]], 0.18, 18, { color: 0x3f62a8, kind: 'metal', wear: 0.25 });
    for (let k = 0; k < 5; k++) b.tube([[-8.4 + k * 2.8, 3.3, 0.35], [-8.22 + k * 2.8, 3.3, 0.35]], 0.25, 18, { color: 0x6f4a35, kind: 'metal', wear: 0.5 });
    for (let k = 0; k < 7; k++) b.at([-9 + k * 2.2, 3.72, 0.3], 0, () => b.box(0.22, 0.22, 0.6, { color: PAINT.plank, kind: 'wood', wear: 0.35, bevel: 0.03 }));
    b.at([-9.4, 0, 1.2], 0, () => { for (let k = 0; k < 6; k++) b.at([k * 0.62, 0, 0], b.between(-0.05, 0.05), () => b.box(0.6, 0.55, 0.42, { color: PAINT.stone, kind: 'stone', wear: 0.35, bevel: 0.06 }, 0.05)); });
  });
  // Leaves and round plants, against the light and with it.
  for (let k = 0; k < 7; k++) { const x = 11.6 + k * 1.3; for (let n = 0; n < 11; n++) b.blade([x, 0, wallAt - 1.6], n * 2.399, b.between(0.5, 1.4), b.between(0.5, 1.1), 0.09 + 0.03 * k, b.between(0.2, 1), PAINT.green, PAINT.lime, 6); }
  for (const x of [12.2, 14.9, 17.6]) { b.bud([x, 0, wallAt - 0.4], 0.24, 1.5, PAINT.green); b.bud([x + 0.35, 0.55, wallAt - 0.4], 0.13, 0.6, PAINT.green, [x, 0, wallAt - 0.4]); }
  const model = new Model(b, mood);
  stage.scene.add(model.group);
  model.solidify(stage.world);

  // Two floors 30 m long: flagstones along a channel, slabs which end in the earth.
  const smooth = THREE.MathUtils.smoothstep, floors = (['flags', 'setts'] as const).map((paving, k) => {
    const x0 = k ? 1 : -31, geometry = floorGeometry({ x0, x1: x0 + 30, z0: floorAt - 18, z1: floorAt + 14, step: 0.4, height: () => 0.03, lay: (x, z): Lay => {
      const u = x - x0, out = smooth(u, 21, 27), rut = Math.max(0, 1 - Math.abs(Math.abs(u - 24) - 0.8) / 0.3);
      return [1 - out, 0.72 * (1 - smooth(u, 0.3, 2.4)), 0.75 * smooth(z, floorAt + 2, floorAt + 13) + 0.12, Math.max(rut, 0.6 * Math.max(0, 1 - Math.abs(Math.abs(u - 9) - 0.8) / 0.4))];
    } });
    const mesh = new THREE.Mesh(geometry, floorMaterial(mood, { paving }));
    mesh.receiveShadow = true;
    stage.scene.add(mesh);
    return mesh;
  });
  await model.bake(() => 0, 0.3);

  const looks: Record<string, () => void> = {
    sun: () => stage.orbit.look(0, -3, 34, Math.PI + 0.02, 0.32), shade: () => stage.orbit.look(0, shadeAt - 3, 30, Math.PI + 0.02, 0.16), wall: () => stage.orbit.look(0, wallAt, 15, Math.PI + 0.25, 0.1, 1.8), floor: () => stage.orbit.look(-15, floorAt - 4, 17, Math.PI - 0.5, 0.35),
  };
  const panel = new Panel('Matières');
  panel.choice({ key: 'view', label: 'Voir', value: asked('view', 'sun'), options: [['sun', 'Au soleil'], ['shade', 'À l’ombre'], ['wall', 'Le mur'], ['floor', 'Les sols']], change: (next) => { stage.setMode('orbit'); looks[next](); } });
  for (const [key, label, uniform, value] of [['grime', 'Usure', 'uGrime', 0.2], ['sand', 'Sable', 'uSandy', 0.2], ['moss', 'Mousse', 'uMoss', 0.3]] as const) panel.slide({ key, label, min: 0, max: 1, step: 0.05, value: askedNumber(key, value), change: (v) => { mood.set({ [uniform]: v }); } });
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  stage.putPete(-2, wallAt - 3, Math.PI);
  if (mode === 'orbit') { stage.setMode('orbit'); looks[asked('view', 'sun')]?.(); }
  Object.assign(window, { __lab: { stage, mood, model, floors, kinds: KIND, samples: SAMPLES, pitch: PITCH, row: ROW, wallAt, shadeAt, floorAt } });
  stage.run();
}
