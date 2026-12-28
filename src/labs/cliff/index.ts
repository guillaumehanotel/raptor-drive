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
  arrival: { label: 'L’arrivée', at: [4, 3.05, -2.8], to: [-40, 2.6, -5.2] },
  east: { label: 'La route de l’est', at: [42, 4.6, -14], to: [28, 2, -5] },
  grocer: { label: 'Le primeur', at: [-9, 1.7, -0.6], to: [-11, 2.6, 6] },
  porch: { label: 'Le Porche, côté couchant', at: [-31, 1.6, 10.4], to: [-8, 2.6, 0] },
  cafe: { label: 'Le café de l’aiguille', at: [-3.5, 2.4, -6.5], to: [-6.5, 2.2, -14] },
  morning: { label: 'La Rive du Matin', at: [-34, 3, 8], to: [-46, 0, -30] },
  cellar: { label: 'La cave aux deux adresses', at: [-34.6, -22, -8.6], to: [-40, -22, -18] },
  hanging: { label: 'Les maisons pendues', at: [2, 2, -2.6], to: [14, 1, -46] },
  glasshouse: { label: 'La serre du plateau', at: [-55.5, 27, -34.6], to: [-49, 26, -39] },
  bridge: { label: 'Le vide, du pont', at: [-94.1, 35, -9], to: [-30, -8, -6] },
  street: { label: 'La rue du pont', at: [-101, 34.8, -12], to: [-88, 35.4, -32] },
  quay: { label: 'Le quai du Fond', at: [-97, -56, -34], to: [-84, -57, -26] },
};

/** Les Balcons, whole. */
export async function open(): Promise<void> {
  const hour = askedNumber('hour', 17.6), mode = asked('mode', 'walk') as Mode, place = PLACES[asked('place', 'arrival')] ?? PLACES.arrival, s = along(1.6), heading = WAY.heading(s), [px, pz] = WAY.beside(s, -0.9), [cx, cz] = WAY.beside(along(-4.6), 0.2);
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
  stage.vehicle.deliver(cx, cz, heading, roadLevel(cx, 0.2));
  if (mode === 'walk') stage.putPete(px, pz, heading, roadLevel(px, -0.9));
  stage.focus.set(px, roadLevel(px, -0.9), pz);
  let eye: { at: THREE.Vector3; to: THREE.Vector3 } | null = null;
  const far = (at: Spot, to: Spot) => { eye = { at: new THREE.Vector3(...at), to: new THREE.Vector3(...to) }; };
  // The free eye turns around the lowest ground, sixty metres under the town: what casts a shadow is gathered around what is looked at instead. Else the shade ends on the houses, at a line.
  const { daylight } = stage, pass = daylight.update.bind(daylight), middle = new THREE.Vector3();
  daylight.update = (dt, around) => pass(dt, stage.mode !== 'orbit' ? around : eye ? middle.subVectors(eye.to, eye.at).clampLength(0, 34).add(eye.at) : middle.copy(around).setY(Math.max(around.y, 0)));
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
  // The first look is at what is really there: the screen of the start stays until whatever is close has all it has, and the truck stands on its wheels.
  let lived = 0; stage.add({ update(dt) { lived += dt; } });
  for (let k = 0; k < 240 && (lived < 1.8 || town.waiting); k++) await new Promise((next) => setTimeout(next, 50));
}
