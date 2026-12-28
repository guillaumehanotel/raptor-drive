import * as THREE from 'three';
import { Mood, plantMaterial, wallMaterial } from '../../architecture/material';
import type { Car } from '../../vehicle';
import { Fleet, type Spot } from '../../wagons/fleet';
import { WAGONS, type WagonId } from '../../wagons/plan';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { photoMode } from '../photo';
import { Stage } from '../stage';
import { asked, askedNumber, Panel } from '../ui';

/** They stand in line, seen from the side and a little from the front: that is how one knows them. */
const GAP = 2.6, YAW = 1.16, LINE: Spot[] = [];
{
  const total = WAGONS.reduce((sum, { long }) => sum + long + GAP, -GAP);
  let x = -total / 2;
  for (const { id, long } of WAGONS) { LINE.push({ id, x: x + long / 2, z: 0, yaw: YAW }); x += long + GAP; }
}
const END = LINE[LINE.length - 1].x + 9;

export async function open(): Promise<void> {
  const hour = askedNumber('hour', 16.5), stage = await Stage.open({ land: { height: () => 0, tint: () => [0.62, 0.45, 0.28, 1], biome: 5, sight: 900, haze: 300 }, hour, car: asked('car', 'oldtimer') as Car, start: { x: END, z: 0, heading: YAW }, mode: 'walk', shade: 34 });
  const mood = new Mood().set({ uGrime: 0.3, uSandy: 0.3 }), paints = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood));
  const fleet = new Fleet(stage.world, mood, paints, LINE, () => 0, true);
  stage.scene.add(fleet.group);
  fleet.update(stage.camera.position, stage.focus);
  while (!fleet.settled) await new Promise((next) => setTimeout(next, 30));
  // Pete in front of the line, for the size.
  stage.putPete(LINE[3].x - 4.6, 3.2, 0.2);

  // In outline: whoever is only a shape against the sky must still be somebody.
  const black = new THREE.MeshBasicMaterial({ color: 0x0b0908, fog: false }), painted = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  let outline = false;
  const blacken = (root: THREE.Object3D) => root.traverse((o) => { if (o.name === 'shade') o.visible = !outline; else if (o instanceof THREE.Mesh && o.material !== black) { painted.set(o, o.material); o.material = black; } });
  const outlined = (on: boolean): void => {
    outline = on;
    // From the ground, or half of them would stand against the sand.
    if (on && stage.mode === 'orbit') { stage.orbit.pitch = 0.001; stage.orbit.lift = 0.75; }
    if (on) { blacken(fleet.group); blacken(stage.vehicle.body); blacken(stage.hero.figure.root); } else { for (const [mesh, paint] of painted) mesh.material = paint; painted.clear(); fleet.group.traverse((o) => { if (o.name === 'shade') o.visible = true; }); }
  };
  stage.add({ update() { fleet.update(stage.camera.position, stage.focus); if (outline && !fleet.sharp) blacken(fleet.group); } });

  const views: Record<string, () => void> = {
    line: () => { stage.orbit.lift = 1.9; stage.orbit.look(4, 0, 31, 0, 0.1); },
    // From one end, one behind another: the picture of the portal.
    corner: () => { stage.orbit.lift = 2.4; stage.orbit.look(LINE[2].x + 0.6, 1, 10.5, 0.5, 0.05); },
    away: () => { stage.orbit.lift = 2.2; stage.orbit.look(4, 0, 100, 0, 0.03); },
    ...Object.fromEntries(LINE.map(({ id, x }) => [id, () => { const { high, long } = WAGONS.find((one) => one.id === id)!; stage.orbit.lift = high * 0.46; stage.orbit.look(x, 0, Math.max(6.4, long * 0.85 + high * 0.75), 0.12, 0.16); }])),
  };
  const mode = asked('mode', 'orbit'), panel = new Panel('Véhicules des habitants');
  const see = (id: string): void => { buttons.set('orbit'); stage.setMode('orbit'); views[id]?.(); };
  panel.choice({ key: 'see', label: 'Cadrer', value: asked('see', 'line'), options: [['line', 'La rangée'], ['away', 'À 100 m'], ...WAGONS.map(({ id, name }) => [id, name] as [WagonId, string])], change: see });
  panel.toggle('outline', 'En ombre chinoise', asked('outline', '0') === '1', outlined);
  panel.toggle('light', 'Modèles lointains', asked('light', '0') === '1', (on) => { fleet.sharp = !on; });
  const buttons = modeButtons(panel, stage, mode as 'orbit');
  hourSlide(panel, stage, hour);
  photoMode(panel, stage);
  stage.setMode(mode as 'orbit');
  if (mode === 'orbit') views[asked('see', 'line')]?.();
  fleet.sharp = asked('light', '0') !== '1';
  if (asked('outline', '0') === '1') outlined(true);
  Object.assign(window, { __lab: { stage, fleet, see, outlined } });
  stage.run();
}
