import { City } from '../../world';
import { listed, load, town } from '../territory/store';
import { asked, askedNumber } from '../ui';

/** The towns of the drawn world: their plan from above, or, when the address says where, the same town standing in grey to be walked and driven. */
export async function open(): Promise<void> {
  const id = asked('city', 'balcons'), list = await listed(), { spec } = await load(asked('world', list.canon)), city = new City(await town(id)), visit = new URLSearchParams(location.search).get('visit');
  if (!visit) return (await import('./plan')).open(spec, city, id);
  const [x, z, y] = visit.split(',').map(Number), { plan } = city, gate = plan.gates.find((one) => one.who === 'car') ?? { x: plan.x, z: plan.z };
  const [{ raise }, { walkAll }, visiting] = await Promise.all([import('./blockout'), import('./probe'), import('../territory/visit')]);
  const mode = asked('mode', 'walk');
  // The truck waits at a gate of the town: a street of stairs is no place for it.
  await visiting.open(spec, mode === 'drive' ? { x, z } : { x: gate.x, z: gate.z }, (bx, bz) => `?town-lab&city=${id}&x=${Math.round(bx)}&z=${Math.round(bz)}&u=0.8`, (stage, world) => {
    city.settle(world);
    const built = raise(stage, world, city);
    return (panel, tools) => {
      built.travel = (tx, tz, turn, ty) => tools.jump(tx, tz, turn, ty);
      panel.group(plan.name);
      panel.choice({ key: 'tint', label: 'Bâtiments', value: asked('tint', 'state'), options: [['state', 'État'], ['access', 'Accès']], change: (value) => built.tint(value === 'access') });
      built.tint(asked('tint', 'state') === 'access');
      panel.toggle('graph', 'Circulations', asked('graph', '0') === '1', (on) => { built.graph.visible = on; });
      built.graph.visible = asked('graph', '0') === '1';
      panel.toggle('signs', 'Noms de la ville', asked('signs', '1') !== '0', (on) => { built.names.visible = on; });
      built.names.visible = asked('signs', '1') !== '0';
      const row = document.createElement('div');
      row.className = 'row';
      for (const place of [...plan.sights, ...plan.gates]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = place.name; b.addEventListener('click', () => void tools.jump(place.x, place.z, 0, 'y' in place ? place.y : undefined)); row.append(b); }
      panel.put(row);
      panel.group('Parcours');
      const told = panel.facts();
      /** Walks every street, or only the ways whose id holds one of these words. */
      const run = async (only?: string[]) => {
        told.textContent = 'La sonde marche…';
        const walked = await walkAll(stage, city, (text) => { told.textContent = text; }, only ? (edge) => only.some((word) => (edge.way?.id ?? '').includes(word)) : undefined);
        built.mark(walked.failed);
        const lost = walked.stops.filter((stop) => !stop.ok);
        told.textContent = `${walked.walks} parcours, ${(walked.metres / 1000).toFixed(1).replace('.', ',')} km à pied en ${Math.round(walked.seconds)} s\n${walked.failed.length ? `${walked.failed.length} arrêts : ${[...new Set(walked.failed.map((walk) => walk.name))].slice(0, 8).join(', ')}` : 'Tout se parcourt, dans les deux sens.'}\n${lost.length ? `${lost.length} paliers où l’on ne tient pas : ${lost.map((stop) => `${stop.lift} (${stop.stop})`).join(', ')}` : `${walked.stops.length} paliers d’ascenseur tenus.`}`;
        return walked;
      };
      panel.button('Parcourir toutes les rues', () => void run());
      Object.assign((window as unknown as { __town: object }).__town = {}, { city, built, run });
      if (mode !== 'drive' && !Number.isNaN(x)) void tools.jump(x, z, askedNumber('heading', 0), Number.isFinite(y) ? y : undefined);
    };
  }, [city.patch], [{ x: plan.x, z: plan.z, r: plan.radius, covers: (cx, cz, side) => city.covers(cx, cz, side) }], false);
}
