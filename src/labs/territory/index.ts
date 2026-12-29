import { asked } from '../ui';
import { listed, load } from './store';

/** The workshop of the world: the sheet from above, or the same sheet on foot and at the wheel when the address says where. */
export async function open(): Promise<void> {
  const visit = new URLSearchParams(location.search).get('visit');
  if (!visit) return (await import('./workshop')).open();
  const [x, z] = visit.split(',').map(Number), list = await listed(), id = asked('world', list.canon), { spec } = await load(id);
  await (await import('./visit')).open(spec, { x: x || 0, z: z || 0 }, (bx, bz) => `?territory-lab&world=${id}&x=${Math.round(bx)}&z=${Math.round(bz)}&u=6`);
}
