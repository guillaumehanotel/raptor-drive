import { City, inside, suit } from '../../world';
import { listed, load, town } from '../territory/store';
import { asked, askedNumber, keep } from '../ui';
import { PLANS, dropView, keepView, keptViews, visitLink } from './plans';

/**
 * LA COROLLE, THE DESIGN OF A CAPITAL. Its plan with everything one may want to read of it (relief, ages, water, who
 * goes where, blocks, times, sections), the three plans that were weighed against it and the one it replaces; and the
 * same town standing in grey, each building by the outline of its use, to be walked and driven with the real Pete and
 * the real truck.
 */
export async function open(): Promise<void> {
  const id = asked('plan', PLANS[0][0]), list = await listed(), base = await load(asked('world', list.canon)), plan = await town(id), tall = askedNumber('collector', 0);
  // The Collector at another height, to judge it from the streets: 64, 120 or 160 m.
  if (tall) for (const b of plan.buildings) if (b.kind === 'collector') { b.h = tall; b.span = tall; }
  const spec = suit(base.spec, plan), city = new City(plan), visit = new URLSearchParams(location.search).get('visit');
  if (!visit) return (await import('./plan')).open(spec, city, id);
  const [x, z, y] = visit.split(',').map(Number), gate = plan.gates.find((one) => one.who === 'car') ?? { x: plan.x, z: plan.z };
  const [{ raise }, { shaped, furnish }, { walkAll }, visiting] = await Promise.all([import('../town/blockout'), import('./blockout'), import('../town/probe'), import('../territory/visit')]);
  const mode = asked('mode', 'walk');
  await visiting.open(spec, mode === 'walk' ? { x: gate.x, z: gate.z } : { x, z }, (bx, bz) => `?corolle-lab&plan=${id}&x=${Math.round(bx)}&z=${Math.round(bz)}&u=0.8`, (stage, world) => {
    city.settle(world);
    const built = raise(stage, world, city, plan.site ? shaped(stage, city) : undefined);
    if (plan.site) furnish(stage, world, city, built.group);
    return (panel, tools) => {
      built.travel = (tx, tz, turn, ty) => tools.jump(tx, tz, turn, ty);
      panel.group(plan.name);
      panel.choice({ key: 'plan', label: 'Plan', value: id, options: PLANS, change: (value) => { location.href = `?corolle-lab&plan=${value}&visit=${visit}&mode=${stage.mode}`; } });
      panel.choice({ key: 'tint', label: 'Bâtiments', value: asked('tint', 'state'), options: [['state', 'État'], ['access', 'Accès']], change: (value) => built.tint(value === 'access') });
      built.tint(asked('tint', 'state') === 'access');
      panel.toggle('graph', 'Circulations', asked('graph', '0') === '1', (on) => { built.graph.visible = on; });
      built.graph.visible = asked('graph', '0') === '1';
      panel.toggle('signs', 'Noms de la ville', asked('signs', '1') !== '0', (on) => { built.names.visible = on; });
      built.names.visible = asked('signs', '1') !== '0';
      if (plan.buildings.some((b) => b.kind === 'collector')) panel.choice({ key: 'collector', label: 'Collecteur', value: String(tall || 0), options: [['0', 'Comme au plan'], ['64', '64 m'], ['120', '120 m'], ['160', '160 m']], change: (value) => { keep('collector', value === '0' ? null : value); location.reload(); } });
      const where = panel.facts();

      panel.group('Aller voir');
      const row = document.createElement('div');
      row.className = 'row';
      for (const place of [...plan.sights, ...plan.gates]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = place.name; b.title = 'about' in place ? place.about ?? '' : ''; b.addEventListener('click', () => void tools.jump(place.x, place.z, 0, 'y' in place ? place.y : undefined)); row.append(b); }
      panel.put(row);

      panel.group('Points de vue gardés');
      const views = document.createElement('div');
      views.className = 'row';
      const list = () => {
        views.replaceChildren(...keptViews(id).map((view, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = view.name; b.title = 'Clic droit : oublier'; b.addEventListener('click', () => { location.href = visitLink(id, view.x, view.z, view.mode, view.y, view.heading); }); b.addEventListener('contextmenu', (event) => { event.preventDefault(); dropView(id, k); list(); }); return b; }));
      };
      panel.button('Garder ce point de vue', () => {
        const p = tools.here(), d = plan.districts.filter((one) => one.id !== 'les-confins' && inside(one.points, p.x, p.z))[0];
        keepView(id, { name: `${d?.name ?? plan.name} · ${keptViews(id).length + 1}`, x: p.x, z: p.z, y: p.y, heading: stage.mode === 'drive' ? stage.vehicle.body.rotation.y : stage.hero.heading ?? 0, mode: stage.mode });
        list();
      });
      panel.put(views);
      list();

      panel.group('Parcours', false);
      const told = panel.facts();
      const run = async (only?: string[]) => {
        told.textContent = 'La sonde marche…';
        const walked = await walkAll(stage, city, (text) => { told.textContent = text; }, only ? (edge) => only.some((word) => (edge.way?.id ?? '').includes(word)) : undefined);
        built.mark(walked.failed);
        told.textContent = `${walked.walks} parcours, ${(walked.metres / 1000).toFixed(1).replace('.', ',')} km à pied en ${Math.round(walked.seconds)} s\n${walked.failed.length ? `${walked.failed.length} arrêts` : 'Aucun arrêt : toutes les rues se marchent.'}`;
        return walked;
      };
      panel.button('Parcourir toutes les rues', () => void run());
      Object.assign((window as unknown as { __town: object }).__town = {}, { city, built, run, stage, tools, world });

      // Where one is: the quarter, the street. What a sign would say, without a sign.
      let tick = 0;
      stage.add({ update() {
        if (tick++ % 30) return;
        const p = tools.here(), d = plan.districts.filter((one) => one.id !== 'les-confins' && inside(one.points, p.x, p.z))[0];
        let street = '', least = 18;
        for (const edge of city.edges) { if (!edge.way?.name) continue; for (const q of edge.line) { const gap = Math.hypot(q[0] - p.x, q[1] - p.z); if (gap < least && Math.abs(q[2] - p.y) < 6) { least = gap; street = edge.way.name; } } }
        where.textContent = `${d?.name ?? 'Les Confins'}${street ? ` · ${street}` : ''}\n${Math.round(p.x - plan.x)} E, ${Math.round(p.z - plan.z)} S · ${Math.round(p.y)} m`;
      } });
      if (mode === 'walk' && !Number.isNaN(x)) void tools.jump(x, z, askedNumber('heading', 0), Number.isFinite(y) ? y : undefined);
    };
  }, [city.patch], [{ x: plan.x, z: plan.z, r: plan.radius, covers: (cx, cz, side) => city.covers(cx, cz, side) }], false);
}
