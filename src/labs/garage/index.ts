import { Mood } from '../../architecture/material';
import { buildGarage } from '../../garage';
import { createRealm, defaultConfig, loadRealm, type Realm } from '../../realm';
import { hourSlide, modeButtons, shadeGround } from '../common';
import { Stage, type Mode } from '../stage';
import { asked, askedNumber, Panel } from '../ui';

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
  const realm = findRealm();
  const garage = buildGarage(stage, { at: { x: 0, z: 0 }, heading: HEADING, ground: rise, mood, realm, open: asked('gate', '0') === '1' });
  if (asked('at', '') === 'bay') garage.park();

  const panel = new Panel('Le garage de Pete');
  panel.group('Vue');
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  panel.group('Aller à');
  const go = (label: string, spot: keyof typeof garage.spots) => panel.button(label, () => { const { at, heading } = garage.spots[spot]; stage.setMode('walk'); stage.putPete(at.x, at.z, heading, at.y + 0.02); });
  go('L’atelier', 'bench'); go('La carte', 'map'); go('Le bureau', 'desk'); go('Le hamac', 'bed'); go('Les souvenirs', 'souvenirs');
  panel.button('Le véhicule dans le garage', () => garage.park());
  panel.group('Matières');
  panel.slide({ key: 'wear', label: 'Usure', min: 0, max: 1, step: 0.05, value: askedNumber('wear', 0.3), change: (v) => mood.set({ uGrime: v }) });
  await garage.ready;
  Object.assign(window, { __lab: { stage, garage, realm } });
  stage.run();
}
