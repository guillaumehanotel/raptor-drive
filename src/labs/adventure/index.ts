import { Belt, Carry, CARRY, Climb, Grapple, GRAPPLE, Winch, WINCH } from '../../adventure/tools';
import { Stage } from '../stage';
import { asked, askedNumber, Panel, type Slide } from '../ui';
import { hourSlide } from '../common';
import { LAND, Yard } from './yard';
import { Works } from './works';

export async function open(): Promise<void> {
  const hour = askedNumber('hour', 16.6), stage = await Stage.open({ land: LAND, hour, start: { x: 14, z: -4, heading: 0 }, car: 'landcruiser' });
  const belt = new Belt(stage), grapple = new Grapple(belt), winch = new Winch(belt), carry = new Carry(belt), climb = new Climb(stage), yard = new Yard(stage, belt), works = await Works.build(stage, yard, winch, carry);
  stage.putPete(0, -4, 0);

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
  panel.group('Terrain');
  power('climb', climb, 'Escalade des rebords');
  hourSlide(panel, stage, hour);
  panel.button('Tout remettre en place', () => works.reset());
  Object.assign(window, { __lab: { stage, belt, grapple, winch, carry, climb, yard, works, GRAPPLE, WINCH, CARRY } });
  stage.run();
}
