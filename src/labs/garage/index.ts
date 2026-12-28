import * as THREE from 'three';
import { Mood } from '../../architecture/material';
import { buildGarage, underLamps } from '../../garage';
import { createRealm, defaultConfig, loadRealm, type Realm } from '../../realm';
import { hourSlide, modeButtons, shadeGround } from '../common';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { asked, askedNumber, Panel } from '../ui';

const COATS: Record<string, number> = { red: 0xb5402c, turquoise: 0x49a696, gold: 0xe0a03a, sage: 0x93a873 };
const HEADING = Math.PI + 0.35; // its face to the afternoon sun
/** The recommended realm if it is there. Otherwise the fallback, unless the address asks for one made here (`realm=7`). */
async function findRealm(): Promise<Realm | null> {
  const seed = askedNumber('realm', 0);
  if (seed) return createRealm(defaultConfig(seed));
  return loadRealm().catch(() => null);
}

export async function open(): Promise<void> {
  const mode = asked('mode', 'drive') as Mode, hour = askedNumber('hour', 16.75);
  const rise = (x: number, z: number) => { const away = Math.max(0, Math.hypot(x, z) - 45); return Math.min(1, away / 90) ** 2 * (3 + 4 * Math.sin(x * 0.019 + 1) + 3.5 * Math.sin(z * 0.023)); };
  const road = (x: number, z: number) => { const lane = -x * Math.sin(HEADING) - z * Math.cos(HEADING), side = x * Math.cos(HEADING) - z * Math.sin(HEADING); return lane < 0.4 ? Math.abs(side + 1.2 * Math.sin(lane * 0.045)) : Infinity; };
  const stage = await Stage.open({
    land: { height: rise, surface: (x, z) => { const track = Math.max(0, 1 - Math.max(0, road(x, z) - 2) / 1.4); return { gravel: 0.35 + 0.3 * track, heat: 0.4, dirt: track * 0.9 }; }, biome: 1, sight: 1100, cell: 1 },
    hour, start: { x: Math.sin(HEADING) * 19, z: Math.cos(HEADING) * 19, heading: HEADING + Math.PI }, mode, shade: 40, clock: asked('clock', '1') === '1', car: asked('car', 'landcruiser') as 'landcruiser',
  });
  const mood = new Mood().set({ uGrime: askedNumber('wear', 0.3), uSandy: 0.25 });
  shadeGround(stage.ground, mood);
  underLamps(mood, stage.vehicle.body, stage.hero.figure.root);
  const realm = findRealm();
  const garage = buildGarage(stage, { at: { x: 0, z: 0 }, heading: HEADING, ground: rise, mood, realm, open: asked('gate', '0') === '1' });
  if (asked('at', '') || asked('lift', '')) garage.park();
  const spot = garage.spots[asked('at', '') as keyof typeof garage.spots];
  if (spot && mode === 'walk') stage.putPete(spot.at.x + (asked('at', '') === 'bay' ? 2 : 0), spot.at.z, spot.heading, spot.at.y + 0.02);
  if (asked('lift', '')) { stage.setMode('walk'); if (mode === 'orbit') stage.setMode('orbit'); stage.advance(1); garage.raise(); stage.advance(7); }
  if (mode === 'orbit') { const inside = !!asked('lift', ''), p = garage.frame.out(inside ? 0 : -1.8, 0, inside ? -7 : -4); stage.orbit.look(p.x, p.z, inside ? 5.4 : 22, HEADING + (inside ? 0.75 : 0.24), inside ? 0.05 : 0.1); }

  const panel = new Panel('Le garage de Pete');
  panel.group('Vue');
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  panel.group('Aller à');
  const go = (label: string, spot: keyof typeof garage.spots) => panel.button(label, () => { const { at, heading } = garage.spots[spot]; stage.setMode('walk'); stage.putPete(at.x, at.z, heading, at.y + 0.02); });
  go('L’atelier', 'bench'); go('La carte', 'map'); go('Le bureau', 'desk'); go('Le hamac', 'bed'); go('Les souvenirs', 'souvenirs');
  panel.button('Le véhicule dans le garage', () => garage.park());
  // A reversible try, for docs/aventure/personnalisation.md: one named material, one colour. Nothing is kept.
  const coat: THREE.MeshStandardMaterial[] = [];
  stage.vehicle.body.traverse((o) => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) if (m.name === 'Carrosserie_blanche' && !coat.includes(m)) coat.push(m); });
  if (coat.length) {
    const plain = coat[0].color.clone(), paint = (name: string) => { for (const m of coat) if (name in COATS) m.color.set(COATS[name]); else m.color.copy(plain); };
    panel.group('Essais sur le véhicule');
    panel.choice({ key: 'coat', label: 'Peinture', value: asked('coat', 'plain'), options: [['plain', 'D’origine'], ['red', 'Rouge'], ['turquoise', 'Turquoise'], ['gold', 'Ocre jaune'], ['sage', 'Sauge']], change: paint });
    paint(asked('coat', 'plain'));
    panel.button('Écouter les échappements', () => { location.href = 'audio-lab.html'; });
  }
  panel.group('Matières');
  panel.slide({ key: 'wear', label: 'Usure', min: 0, max: 1, step: 0.05, value: askedNumber('wear', 0.3), change: (v) => mood.set({ uGrime: v }) });
  photoMode(panel, stage);
  await garage.ready;
  Object.assign(window, { __lab: { stage, garage, realm } });
  stage.run();
}
