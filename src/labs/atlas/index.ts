import { Atlas, Guide, JOBS, Save, Scout, SHEET, SPOTS, spotOf, type GuideKind } from '../../atlas/index';
import { REGIONS, COLLECTIONS, hearOf, RECORDS } from '../../atlas/data';
import { isMapKey } from '../../world-map';
import { Panel } from '../ui';

const query = new URLSearchParams(location.search);
/** A save of its own: the one of the game is not touched. */
const shelf = { getItem: (key: string) => localStorage.getItem(`${key}-lab`), setItem: (key: string, value: string) => localStorage.setItem(`${key}-lab`, value), removeItem: (key: string) => localStorage.removeItem(`${key}-lab`) };

/** Steps of a game, to judge what the sheet looks like at each of them. */
const MOMENTS: Record<string, [name: string, play: (save: Save) => void]> = {
  first: ['Premier matin', (save) => { save.explore('garage'); save.explore('view.seuil'); save.spot('pneu-creve'); save.setJob('first-delivery', 'offered'); }],
  day: ['Fin du premier jour', (save) => {
    MOMENTS.first[1](save); save.unfold(SHEET.id, 1, 3);
    for (const id of ['pneu-creve', 'trois-gouttes', 'lake.miroir', 'view.miroir', 'jump.saut-du-sel']) save.discover(id);
    save.explore('pneu-creve'); save.restore('trois-gouttes'); save.spot('soeurs'); save.spot('pont-du-gue'); save.setJob('first-delivery', 'done'); save.setJob('flat-tyre', 'offered'); save.setJob('salt-line', 'offered');
    save.tread('raccourci-du-sel', 0.45); save.tread('raccourci-du-sel', 1); save.collect('postcards', 'seuil'); save.collect('postcards', 'miroir'); save.collect('menus', 'trois-gouttes'); save.record('saut-du-sel', 23.5); save.follow('pneu-creve');
  }],
  half: ['À mi-chemin', (save) => {
    MOMENTS.day[1](save); save.unfold(SHEET.id, 2, 4);
    for (const id of ['corolle', 'barrage', 'pont-des-midis', 'tunnel-de-la-crete', 'view.pont', 'view.balcon', 'arrose-toi', 'moulin', 'pont-du-gue', 'soeurs']) save.discover(id);
    save.accomplish('pneu-creve'); save.explore('corolle'); save.accomplish('barrage'); save.explore('moulin'); save.spot('train'); save.spot('bistrot'); save.setJob('flat-tyre', 'done'); save.setJob('last-train', 'taken'); hearOf(save, 'raccourci-du-sel'); hearOf(save, 'fond-du-canyon'); save.setJob('upside-down-mill', 'offered'); save.setJob('dune-round', 'offered');
    save.tread('piste-des-postiers', 0); save.tread('piste-des-postiers', 0.62); save.tread('chemin-du-moulin', 0.1); save.tread('chemin-du-moulin', 0.7); save.collect('songs', 'route'); save.collect('songs', 'midi'); save.collect('plates', 'garage'); save.record('garage-corolle', 604, true); save.record('salt-speed', 187); save.follow('train'); save.mark(3900, 1200, 'skull'); save.mark(1500, -5000, 'star');
  }],
  late: ['Presque tout', (save) => {
    MOMENTS.half[1](save); save.unfold(SHEET.id, 3, 4);
    for (const { id, kind } of SPOTS) if (!['jump.saut-de-la-crete', 'soeurs', 'poste-engloutie', 'lake.lac-blanc'].includes(id)) save[kind === 'place' ? 'explore' : 'discover'](id);
    for (const id of ['pneu-creve', 'trois-gouttes', 'arrose-toi', 'corolle', 'barrage']) save.restore(id); save.accomplish('train'); save.accomplish('ombre-payante'); for (const id of ['last-train', 'dam-root', 'upside-down-mill', 'roots-bistro']) save.setJob(id, 'done');
    for (const id of ['piste-des-postiers', 'chemin-de-ronde', 'fond-du-canyon', 'chemin-du-moulin', 'raccourci-du-sel']) { save.tread(id, 0); save.tread(id, 1); }
    for (const [id] of COLLECTIONS[0].items) save.collect('postcards', id); save.collect('menus', 'pneu-creve'); save.collect('menus', 'bistrot'); save.record('saut-du-gue', 41.5); save.record('saut-des-dunes', 38); save.follow(null);
  }],
};

export async function open(): Promise<void> {
  const mine = new Save(shelf), at = { x: 5480, z: -3420, heading: 0.35 }, table = query.has('table');
  if (MOMENTS[query.get('moment') ?? '']) { mine.forget(); MOMENTS[query.get('moment')!][1](mine); }
  if (query.has('x')) at.x = Number(query.get('x'));
  if (query.has('z')) at.z = Number(query.get('z'));
  if (query.has('heading')) at.heading = Number(query.get('heading'));
  const real = table ? null : await country(mine, at).catch((error) => { console.warn('Le canton n’a pas pu s’ouvrir', error); return null; });
  const atlas = new Atlas({ pose: real ? real.pose : () => at, onToggle: (open) => { if (real) real.stage.paused = open; }, sound: real?.stage.sound }, mine);
  void atlas.prepare();
  // M, or the View button of a gamepad: the game will choose its own.
  addEventListener('keydown', (e) => { if (isMapKey(e) && !e.repeat && !atlas.isOpen && !(e.target instanceof HTMLTextAreaElement)) void atlas.open(); });
  let viewed = false;
  setInterval(() => { const down = !!navigator.getGamepads?.().some((pad) => pad?.buttons[8]?.pressed); if (down && !viewed && !atlas.isOpen) void atlas.open(); viewed = down; }, 60);

  const panel = new Panel('L’atlas');
  panel.group('La carte');
  panel.button('Déplier', () => void atlas.open());
  panel.group('Où en est Pete');
  for (const [id, [name, play]] of Object.entries(MOMENTS)) panel.button(name, () => { mine.forget(); play(mine); void id; });
  panel.button('Tout oublier', () => mine.forget());
  panel.group('Un lieu', false);
  let place = 'moulin';
  const list = document.createElement('select');
  list.ariaLabel = 'Lieu';
  list.style.cssText = 'display:block;width:100%;height:36px;margin:4px 0 8px;font:600 14px Barlow,sans-serif';
  for (const { id, name } of REGIONS) { const group = document.createElement('optgroup'); group.label = name; for (const spot of SPOTS) if (spot.region === id) group.append(new Option(spot.name, spot.id, false, spot.id === place)); list.append(group); }
  list.addEventListener('change', () => { place = list.value; });
  panel.put(list);
  const reach = () => { const spot = spotOf(place)!; mine.unfold(SHEET.id, Math.ceil((SHEET.x1 - spot.x) / 4200), Math.ceil((spot.z - SHEET.z0) / 3250)); };
  for (const [label, run] of [['Vu de loin', 'spot'], ['Découvert', 'discover'], ['Exploré', 'explore'], ['Accompli', 'accomplish'], ['Réhabilité', 'restore']] as const) panel.button(label, () => { reach(); mine[run](place); });
  panel.button('Suivre', () => mine.follow(mine.followed === place ? null : place));
  panel.group('Le reste', false);
  const some = <T>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)];
  panel.button('Proposer une mission', () => { const job = JOBS.find(({ id }) => !mine.job(id)); if (job) { mine.discover(job.at); mine.setJob(job.id, 'offered'); } });
  panel.button('Finir une mission', () => { const job = JOBS.find(({ id }) => mine.job(id) && mine.job(id) !== 'done'); if (job) { mine.setJob(job.id, 'done'); mine.accomplish(job.at); } });
  panel.button('Ramasser un objet', () => { const left = COLLECTIONS.flatMap(({ kind, items }) => items.filter(([id]) => !mine.collected(kind).includes(id)).map(([id]) => [kind, id] as const)); if (left.length) mine.collect(...some(left)); });
  panel.button('Battre un record', () => { const { id, unit, low } = some(RECORDS), before = mine.best(id); mine.record(id, before === null ? (unit === 's' ? 700 : unit === 'm' ? 18 : 140) : low ? before * 0.94 : before * 1.07, low); });
  panel.group('Montrer le chemin', false);
  const kind = (query.get('guide') ?? 'auto') as GuideKind;
  if (real) real.guide.kind = kind;
  panel.choice({ key: 'guide', label: 'Vers la destination', value: kind, options: [['auto', 'Au choix du jeu'], ['spine', 'Épine'], ['stroke', 'Trait'], ['none', 'Rien']], change: (value) => { if (real) real.guide.kind = value as GuideKind; } });
  panel.group('La sauvegarde', false);
  const text = document.createElement('textarea'), told = panel.facts();
  text.rows = 4;
  text.ariaLabel = 'Texte de la sauvegarde';
  text.spellcheck = false;
  text.style.cssText = 'display:block;box-sizing:border-box;width:100%;margin:4px 0 8px;font:500 12px/1.3 monospace;user-select:text;touch-action:auto';
  panel.put(text);
  panel.button('Copier', () => { text.value = mine.export(); text.select(); void navigator.clipboard?.writeText(text.value).catch(() => { /* it is selected */ }); told.textContent = `${text.value.length} caractères`; });
  panel.button('Reprendre', () => { const done = mine.import(text.value); told.textContent = done.ok ? 'Partie reprise' : { empty: 'Rien à lire', cut: 'Il manque un morceau du texte', unreadable: 'Ce texte n’est pas une sauvegarde' }[done.why]; });

  if (table) { const canvas = document.getElementById('scene')!; canvas.style.background = 'linear-gradient(#caa27a, #8a5a3e)'; for (const id of ['touch', 'prompt']) document.getElementById(id)!.hidden = true; }
  Object.assign(window as object, { __lab: { stage: real?.stage, atlas, save: mine, guide: real?.guide, at, moments: MOMENTS, play: (id: string) => { mine.forget(); MOMENTS[id][1](mine); } } });
  real?.stage.run();
  if (query.has('open')) await atlas.open();
}

/** The real country, to try the map on a real road. */
async function country(save: Save, at: { x: number; z: number; heading: number }) {
  const [{ Canton, CantonGround, openCountry }, { Stage }, { PLACES }] = await Promise.all([import('../../canton'), import('../stage'), import('../../canton/plan')]);
  const land = await openCountry(), road = land.land.roads.nearest(at.x, at.z);
  const stage = await Stage.open({ land: { height: (x, z) => land.land.height(x, z) }, ground: (scene, world) => new CantonGround(scene, world, land.land, land.crew, land.sheets), lens: [0.3, 14000], hour: Number(query.get('hour') ?? 16.4), start: { x: road.x, z: road.z, heading: at.heading }, mode: query.get('mode') === 'walk' ? 'walk' : 'drive' });
  const canton = new Canton(stage, land), guide = new Guide(stage, save), { focus } = stage;
  new Scout(stage, (x, z) => land.land.relief(x, z), save, PLACES);
  await canton.settle();
  return { stage, guide, pose: () => ({ x: focus.x, z: focus.z, heading: stage.hero.out ? stage.hero.heading : stage.vehicle.drawnHeading }) };
}
