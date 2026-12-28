import { Belt, Carry, CARRY, Climb, Grapple, GRAPPLE, Quills, QUILLS, Winch, WINCH } from '../../adventure/tools';
import { Health, HEALTH } from '../../adventure/health';
import { Stage } from '../stage';
import { asked, askedNumber, Panel, type Slide } from '../ui';
import { hourSlide } from '../common';
import { CANYON_STARTS, openCanyon } from './canyon';
import { Course } from './course';
import { Range } from './range';
import { dampAt, LAND, Yard } from './yard';
import { Works } from './works';

/** Where he starts: `&at=`. */
const STARTS: Record<string, [x: number, z: number, heading: number]> = { course: [0, -4, 0], winch: [20, -5, 0.5], range: [-14, -17, Math.PI], water: [-28, -8, 0.3] };

export async function open(): Promise<void> {
  if ((CANYON_STARTS as readonly string[]).includes(asked('at', ''))) return openCanyon();
  const hour = askedNumber('hour', 16.6), stage = await Stage.open({ land: LAND, hour, start: { x: 14, z: -4, heading: 0 }, car: 'landcruiser' });
  const belt = new Belt(stage), grapple = new Grapple(belt), winch = new Winch(belt), carry = new Carry(belt), climb = new Climb(stage), yard = new Yard(stage, belt), works = await Works.build(stage, yard, winch, carry);
  const [x, z, heading] = STARTS[asked('at', 'course')] ?? STARTS.course;
  stage.putPete(x, z, heading);
  const quills = new Quills(belt), health = new Health(stage, { damp: dampAt }), range = new Range(stage, yard, quills, health), course = new Course(stage, yard.stops, health);

  const panel = new Panel('Les outils de Pete');
  /** A slider for one number of a tool. */
  const tune = <T extends object>(group: string, of: T, name: keyof T & string, slide: Omit<Slide, 'key' | 'value' | 'change'>) => {
    const key = `${group}.${name}`, value = askedNumber(key, of[name] as number), change = (n: number) => { (of as Record<string, unknown>)[name] = n; };
    change(value);
    panel.slide({ key, value, change, ...slide });
  };
  const power = (key: string, tool: { on: boolean }, label = 'Actif') => { tool.on = asked(key, '1') !== '0'; panel.toggle(key, label, tool.on, (on) => { tool.on = on; }); };

  panel.group('Grappin');
  power('grapple', grapple);
  tune('grapple', GRAPPLE, 'reach', { label: 'Portée', min: 8, max: 40, step: 1, unit: 'm' });
  tune('grapple', GRAPPLE, 'reel', { label: 'Remontée', min: 1, max: 14, step: 0.5, unit: 'm/s' });
  tune('grapple', GRAPPLE, 'pump', { label: 'Élan donné par les jambes', min: 0, max: 20, step: 0.5, unit: 'm/s²' });
  tune('grapple', GRAPPLE, 'most', { label: 'Vitesse maximale', min: 10, max: 40, step: 1, unit: 'm/s' });
  tune('grapple', GRAPPLE, 'stretch', { label: 'Élasticité', min: 0, max: 1, step: 0.05 });
  tune('grapple', GRAPPLE, 'hop', { label: 'Coup de reins au lâcher', min: 0, max: 8, step: 0.2, unit: 'm/s' });
  panel.slide({ key: 'spin', label: 'Vitesse de la grue', min: -1, max: 1, step: 0.02, value: yard.spin = askedNumber('spin', yard.spin), unit: 'rad/s', change: (spin) => { yard.spin = spin; } });
  panel.group('Treuil et lasso', false);
  power('winch', winch);
  tune('winch', WINCH, 'throw', { label: 'Portée du lasso', min: 5, max: 25, step: 1, unit: 'm' });
  tune('winch', WINCH, 'reel', { label: 'Vitesse du treuil', min: 0.4, max: 4, step: 0.1, unit: 'm/s' });
  tune('winch', WINCH, 'motor', { label: 'Force du treuil', min: 2000, max: 40000, step: 500, unit: 'N' });
  tune('winch', WINCH, 'arm', { label: 'Force de Pete', min: 300, max: 6000, step: 100, unit: 'N' });
  tune('winch', WINCH, 'firm', { label: 'Raideur de la corde', min: 0.8, max: 6, step: 0.1, unit: 'Hz' });
  tune('winch', winch, 'strength', { label: 'Solidité', min: 0.2, max: 4, step: 0.1 });
  panel.group('Porter', false);
  power('carry', carry);
  tune('carry', CARRY, 'throw', { label: 'Force du lancer', min: 3, max: 18, step: 0.5, unit: 'm/s' });
  tune('carry', CARRY, 'most', { label: 'Charge maximale', min: 5, max: 200, step: 5, unit: 'kg' });
  panel.group('Épines', false);
  power('quills', quills);
  tune('quills', QUILLS, 'speed', { label: 'Vitesse', min: 12, max: 60, step: 1, unit: 'm/s' });
  tune('quills', QUILLS, 'bounces', { label: 'Ricochets', min: 0, max: 8, step: 1 });
  tune('quills', QUILLS, 'help', { label: 'Aide à la visée', min: 0, max: 0.4, step: 0.02, unit: 'rad' });
  panel.group('Eau', false);
  power('health', health);
  tune('health', HEALTH, 'chambers', { label: 'Compartiments', min: 5, max: 8, step: 1 });
  tune('health', HEALTH, 'roots', { label: 'Racines, par seconde', min: 0.1, max: 2, step: 0.05 });
  tune('health', HEALTH, 'safe', { label: 'Répit après un coup', min: 0.2, max: 3, step: 0.1, unit: 's' });
  panel.button('Perdre un compartiment', () => { health.safe = 0; health.hurt(1); });
  panel.button('Faire le plein', () => { health.water = health.chambers; });
  health.water = health.chambers;
  panel.group('Terrain');
  power('climb', climb, 'Escalade des rebords');
  hourSlide(panel, stage, hour);
  panel.button('Tout remettre en place', () => { works.reset(); range.reset(); });
  Object.assign(window, { __lab: { stage, belt, grapple, winch, carry, climb, quills, health, yard, works, range, course, GRAPPLE, WINCH, CARRY, QUILLS, HEALTH } });
  // What is behind him now would otherwise stop the picture for seconds, the first time he turns round.
  await stage.renderer.compileAsync(stage.scene, stage.camera);
  stage.run();
}
