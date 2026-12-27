import { Belt, Climb, Grapple, GRAPPLE } from '../../adventure/tools';
import { Stage } from '../stage';
import { askedNumber, asked, Panel } from '../ui';
import { LAND, Yard } from './yard';

export async function open(): Promise<void> {
  const stage = await Stage.open({ land: LAND, hour: askedNumber('hour', 16.6), start: { x: 14, z: -4, heading: 0 }, car: 'landcruiser' });
  const belt = new Belt(stage), grapple = new Grapple(belt), yard = new Yard(stage, belt), climb = new Climb(stage);
  stage.putPete(0, -4, 0);
  const panel = new Panel('Les outils de Pete');
  Object.assign(window, { __lab: { stage, belt, grapple, climb, yard, GRAPPLE } });
  stage.run();
  void asked; void panel;
}
