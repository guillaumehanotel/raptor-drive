import * as THREE from 'three';
import { Mood } from '../../architecture/material';
import { CLIMB, climbWall, floorLevel, soil, townLand, WAY } from '../../quarter/plan';
import { Quarter } from '../../quarter/quarter';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { Panel, askedNumber, asked } from '../ui';

/** The street of the Clock, whole. */
export async function openStreet(): Promise<void> {
  const hour = askedNumber('hour', 15.75), mode = asked('mode', 'walk') as Mode, [px, pz] = WAY.beside(27, 2.2), [cx, cz] = WAY.beside(46, 1.2);
  const stage = await Stage.open({ land: { height: townLand, tint: soil, surface: () => ({ gravel: 0.5, heat: 0.3 }), biome: 5, sight: 2600, haze: 420 }, hour, start: { x: cx, z: cz, heading: WAY.heading(46) + Math.PI }, mode, shade: 62 });
  const mood = new Mood().set({ uGrime: 0.2, uSandy: 0.12, uMoss: 0.3, uGrow: 1, uLife: 1 });
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood));
  const paved = (x: number, z: number) => { const near = WAY.locate(x, z, 40); if (!near || near.s < -3 || near.s > CLIMB.end) return undefined; const { s, off } = near; return off > 13 || off < -32 || (s > CLIMB.s0 && s < CLIMB.s1 && Math.abs(off) > climbWall(off) - 0.5) || (off > -6.7 && off < -3.4) ? undefined : floorLevel(s, off); };
  stage.ground.decks.push((x, z, y) => { const level = paved(x, z); return level !== undefined && y > level - 1.2 ? level : undefined; });
  const quarter = await Quarter.open(mood, stage.world);
  stage.scene.add(quarter.group);
  await quarter.light();
  const panel = new Panel('La rue de l’Horloge'), level = (x: number, z: number) => paved(x, z) ?? townLand(x, z);
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  const facts = panel.facts(), passer = { at: new THREE.Vector3(), velocity: new THREE.Vector3(), driving: false };
  stage.vehicle.deliver(cx, cz, WAY.heading(46) + Math.PI, level(cx, cz));
  if (mode === 'walk') stage.putPete(px, pz, WAY.heading(27), level(px, pz));
  let eye: { at: THREE.Vector3; to: THREE.Vector3 } | null = null;
  stage.add({ update() { if (eye && stage.mode === 'orbit') { stage.camera.position.copy(eye.at); stage.camera.lookAt(eye.to); stage.camera.updateMatrixWorld(); } } });
  stage.add({ update(dt) { quarter.watch(stage.camera); passer.at.copy(stage.focus); passer.driving = stage.mode === 'drive'; quarter.crowd.update(dt, stage.camera, stage.daylight.hour, stage.mode === 'orbit' ? null : passer); } });
  /** `at` and `to`: m along the street, m to its left, m above its floor. */
  const spot = ([s, off, up]: [number, number, number]) => { const [x, z] = WAY.beside(s, off); return new THREE.Vector3(x, floorLevel(s, off) + up, z); };
  const look = (at: [number, number, number], to: [number, number, number]) => { eye = { at: spot(at), to: spot(to) }; };
  const far = (at: [number, number, number], to: [number, number, number]) => { eye = { at: new THREE.Vector3(...at), to: new THREE.Vector3(...to) }; };
  for (const event of ['pointerdown', 'wheel', 'keydown']) addEventListener(event, () => { eye = null; }, { passive: true });
  photoMode(panel, stage, 'street');
  facts.textContent = `${quarter.triangles.toLocaleString('fr-FR')} triangles`;
  Object.assign(window, { __lab: { stage, mood, quarter, look, far, spot, ready: () => !quarter.waiting } });
  stage.run();
}
