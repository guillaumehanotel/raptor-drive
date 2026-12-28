import * as THREE from 'three';
import { Mood } from '../../architecture/material';
import { along, cliffLand, cliffSoil, EDGE, roadLevel, roadZ, WAY } from '../../cliff/plan';
import { Balconies } from '../../cliff/town';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { asked, askedNumber, Panel } from '../ui';

type Spot = [x: number, y: number, z: number];
/** Places to look from, in the frame of the town: the eye, then what it looks at. */
const PLACES: Record<string, { label: string; at: Spot; to: Spot }> = {
  arrival: { label: 'L’arrivée', at: [3, 3.5, -2.5], to: [-40, 1.9, -6.5] },
};

/** Les Balcons, whole. */
export async function open(): Promise<void> {
  const hour = askedNumber('hour', 17.6), mode = asked('mode', 'walk') as Mode, place = PLACES[asked('place', 'arrival')] ?? PLACES.arrival, s = along(-3), heading = WAY.heading(s), [px, pz] = WAY.beside(s, -1.4), [cx, cz] = WAY.beside(along(-4.4), 0.7);
  const stage = await Stage.open({ land: { height: cliffLand, tint: cliffSoil, surface: () => ({ gravel: 0.6, heat: 0.2 }), biome: 5, sight: 2400, haze: 150, levels: 5, fine: 1.2 }, hour, start: { x: cx, z: cz, heading }, mode, shade: 62 });
  const mood = new Mood().set({ uGrime: 0.22, uSandy: 0.2, uMoss: 0.2, uGrow: 1, uLife: 1 });
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood));
  stage.ground.decks.push((x, z, y) => { const off = z - roadZ(x); if (off < -EDGE || off > 6 || Math.abs(x) > 326) return undefined; const level = roadLevel(x, off); return y > level - 1.2 ? level : undefined; });
  const town = await Balconies.open(mood, stage.world);
  town.echo.wear(stage.ground.material);
  stage.scene.add(town.group);
  await town.light();
  const panel = new Panel('Les Balcons');
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  const facts = panel.facts(), passer = { at: new THREE.Vector3(), velocity: new THREE.Vector3(), driving: false };
  stage.vehicle.deliver(cx, cz, heading, roadLevel(cx, 0.7));
  if (mode === 'walk') stage.putPete(px, pz, heading, roadLevel(px, -1.4));
  stage.focus.set(px, roadLevel(px, -1.4), pz);
  let eye: { at: THREE.Vector3; to: THREE.Vector3 } | null = null;
  const far = (at: Spot, to: Spot) => { eye = { at: new THREE.Vector3(...at), to: new THREE.Vector3(...to) }; };
  /** `at` and `to`: m along the road, m to its left, m above it. */
  const spot = ([at, off, up]: Spot) => { const [x, z] = WAY.beside(at, off); return new THREE.Vector3(x, roadLevel(x, off) + up, z); }, look = (at: Spot, to: Spot) => { eye = { at: spot(at), to: spot(to) }; };
  stage.add({ update() { if (eye) { stage.camera.position.copy(eye.at); stage.camera.lookAt(eye.to); stage.camera.updateMatrixWorld(); } } });
  stage.add({ update(dt) { town.watch(stage.camera); passer.at.copy(stage.focus); passer.driving = stage.mode === 'drive'; town.crowd.update(dt, stage.camera, stage.daylight.hour, stage.mode === 'orbit' ? null : passer); } });
  panel.choice({ key: 'place', label: 'Voir depuis', value: '', options: Object.entries(PLACES).map(([key, { label }]) => [key, label] as [string, string]), change: (key) => { const to = PLACES[key]; if (!to) return; stage.setMode('orbit'); far(to.at, to.to); } });
  if (mode === 'orbit') far(place.at, place.to);
  for (const event of ['pointerdown', 'wheel', 'keydown']) addEventListener(event, () => { if (!asked('shots', '') && !new URLSearchParams(location.search).has('shots')) eye = null; }, { passive: true });
  photoMode(panel, stage, 'cliff');
  facts.textContent = `${town.triangles.toLocaleString('fr-FR')} triangles`;
  Object.assign(window, { __lab: { stage, mood, town, look, far, spot, places: PLACES, ready: () => !town.waiting } });
  stage.run();
}
