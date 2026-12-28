import { Canton, CantonGround, openCountry } from '../../canton';
import { LOOKOUTS, PLACES } from '../../canton/plan';
import { modeButtons, hourSlide } from '../common';
import { Stage, type Mode } from '../stage';
import { Panel } from '../ui';

const query = new URLSearchParams(location.search);
export async function open(): Promise<void> {
  const country = await openCountry(), { land, crew, sheets } = country, home = PLACES.find(({ id }) => id === 'garage')!;
  const number = (key: string, value: number) => (query.has(key) ? Number(query.get(key)) : value);
  const start = { x: number('x', home.x - 34), z: number('z', home.z + 16), heading: number('heading', home.heading) }, hour = number('hour', 16.4), mode = (query.get('mode') ?? 'drive') as Mode;
  const stage = await Stage.open({ land: { height: (x, z) => land.height(x, z) }, ground: (scene, world) => new CantonGround(scene, world, land, crew, sheets), lens: [0.3, 14000], hour, start, mode });
  const canton = new Canton(stage, country);
  const panel = new Panel('Le premier canton');
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, hour);
  Object.assign(window as object, { __lab: { stage, canton, land, PLACES, LOOKOUTS } });
  stage.run();
  await canton.settle();
}
