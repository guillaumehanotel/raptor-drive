import * as THREE from 'three';
import { Mood } from '../../architecture/material';
import { Harbour } from '../../harbour/harbour';
import { floorAt, harbourLand, harbourSoil, QUAY, RADIUS } from '../../harbour/plan';
import { fbm, smoothstep } from '../../noise';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { asked, askedNumber, Panel } from '../ui';

type Spot = [x: number, y: number, z: number];
/** Places to look from, heights over the floor there: where one stands, and what one looks at. */
export const VIEWS: Record<string, { name: string; at: Spot; to: Spot }> = {
  quay: { name: 'Le quai du treuil', at: [0.1, 1.9, 8], to: [1.3, 2.35, -20] },
  market: { name: 'Le marché sous la coque', at: [-2.6, 1.6, -11], to: [-11, 1.7, -24] },
  gate: { name: 'La porte du cargo', at: [22.5, 1.7, -53.5], to: [10, 3.6, -70] },
  climb: { name: 'La chaussée', at: [5, 1.7, -35], to: [30, 9, -75] },
  under: { name: 'Sous la quille', at: [-15.5, 1.7, -11], to: [2, 4, -58] },
  back: { name: 'Du pont vers le quai', at: [16.6, 1.8, -53], to: [-3, -4, 6] },
  flats: { name: 'Depuis le sel', at: [44, 1.8, -8], to: [4, 16, -60] },
  far: { name: 'De loin', at: [120, 14, 70], to: [10, 18, -60] },
};
/** Beyond the town, only here: the bed of the sea, then the mesas that were its islands. */
function height(x: number, z: number): number {
  const far = Math.hypot(x, z), out = smoothstep(RADIUS, 520, far), island = smoothstep(0.24, 0.36, fbm(x * 0.0016 + 3, z * 0.0016, 4, 77)) * smoothstep(620, 1050, far);
  return harbourLand(x, z) + out * 1.2 * fbm(x * 0.01, z * 0.01, 3, 8) + island * (70 + 60 * fbm(x * 0.004, z * 0.004, 3, 5));
}
export async function open(): Promise<void> {
  const hour = askedNumber('hour', 19.35), mode = asked('mode', 'walk') as Mode, first = VIEWS[asked('view', 'quay')] ?? VIEWS.quay;
  const tint = (x: number, z: number): [number, number, number, number] | null => { const own = harbourSoil(x, z), far = Math.hypot(x, z), y = far > 560 ? height(x, z) : 0, red = smoothstep(4, 16, y); return red > 0 ? [0.36, 0.13, 0.085, red] : own ?? [0.62, 0.5, 0.52, 0.8]; };
  const stage = await Stage.open({ land: { height, tint, surface: () => ({ salt: 0.55, gravel: 0.15 }), biome: 3, sight: 3000, haze: 380, cell: 1, levels: 5 }, hour, start: { x: 4.6, z: 1.6, heading: Math.PI - 0.16 }, mode, shade: 74 });
  const mood = new Mood().set({ uGrime: 0.26, uSandy: 0.12, uMoss: 0, uGrow: 1, uLife: 1 });
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood));
  stage.ground.decks.push((x, z, y) => { const level = floorAt(x, z); return level !== undefined && y > level - 1.2 ? level : undefined; });
  const harbour = await Harbour.open(mood, stage.world);
  stage.scene.add(harbour.group);
  await harbour.light();
  const level = (x: number, z: number) => floorAt(x, z) ?? height(x, z), panel = new Panel('Port-à-Sec');
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  const facts = panel.facts(), passer = { at: new THREE.Vector3(), velocity: new THREE.Vector3(), driving: false };
  let eye: { at: THREE.Vector3; to: THREE.Vector3 } | null = null;
  const point = ([x, y, z]: Spot) => new THREE.Vector3(x, level(x, z) + y, z), look = (at: Spot, to: Spot) => { eye = { at: point(at), to: new THREE.Vector3(to[0], QUAY + to[1], to[2]) }; }, far = (at: Spot, to: Spot) => { eye = { at: new THREE.Vector3(...at), to: new THREE.Vector3(...to) }; };
  const visit = (id: string) => { const { at, to } = VIEWS[id]; if (stage.mode === 'orbit') look(at, to); else { if (stage.mode === 'drive') stage.setMode('walk'); stage.putPete(at[0], at[2], Math.atan2(to[0] - at[0], to[2] - at[2]), level(at[0], at[2])); } };
  panel.choice({ key: 'view', label: 'Aller voir', value: asked('view', 'quay'), options: Object.entries(VIEWS).map(([id, { name }]) => [id, name]), change: visit });
  stage.vehicle.deliver(4.6, 1.6, Math.PI - 0.16, level(4.6, 1.6));
  if (mode === 'walk') stage.putPete(first === VIEWS.quay ? 1.35 : first.at[0], first === VIEWS.quay ? 3.2 : first.at[2], Math.atan2(first.to[0] - first.at[0], first.to[2] - first.at[2]), QUAY);
  if (mode === 'orbit') look(first.at, first.to);
  stage.add({ update(dt) {
    if (eye && stage.mode === 'orbit') { stage.camera.position.copy(eye.at); stage.camera.lookAt(eye.to); stage.camera.updateMatrixWorld(); }
    harbour.watch(stage.camera); harbour.live(dt);
    passer.at.copy(stage.focus); passer.driving = stage.mode === 'drive';
    harbour.crowd.update(dt, stage.camera, stage.daylight.hour, stage.mode === 'orbit' ? null : passer);
  } });
  for (const event of ['pointerdown', 'wheel', 'keydown']) addEventListener(event, () => { eye = null; }, { passive: true });
  photoMode(panel, stage, 'harbour');
  facts.textContent = `${harbour.triangles.toLocaleString('fr-FR')} triangles`;
  Object.assign(window, { __lab: { stage, mood, harbour, look, far, visit, views: VIEWS, spot: point, ready: () => !harbour.waiting } });
  stage.run();
}
