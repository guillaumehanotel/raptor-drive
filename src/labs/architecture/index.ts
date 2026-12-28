import { HUES, type Plan } from '../../architecture/buildings';
import { DEFAULT, ENTRIES, type Entry, type EntryId } from '../../architecture/catalogue';
import { Mood } from '../../architecture/material';
import { Builder } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { PAINT } from '../../architecture/parts';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { photoMode } from '../photo';
import { Stage, type Mode } from '../stage';
import { Panel, asked, askedNumber, keep } from '../ui';

const ACCENTS = [['red', 'Rouge'], ['turquoise', 'Turquoise'], ['blue', 'Bleu'], ['gold', 'Ocre jaune'], ['sage', 'Sauge']] as const;
const HUE_NAMES = ['Crème', 'Craie', 'Ocre', 'Rose', 'Sable', 'Adobe'];
const KNOBS: { key: keyof Plan; label: string; min: number; max: number; step: number; unit?: string }[] = [
  { key: 'w', label: 'Largeur', min: 6, max: 20, step: 0.5, unit: 'm' }, { key: 'd', label: 'Profondeur', min: 6, max: 16, step: 0.5, unit: 'm' },
  { key: 'floors', label: 'Niveaux', min: 1, max: 6, step: 1 }, { key: 'high', label: 'Hauteur d’un étage', min: 2.6, max: 4, step: 0.1, unit: 'm' },
  { key: 'open', label: 'Ouvertures', min: 0, max: 1, step: 0.05 }, { key: 'step', label: 'Retrait des terrasses', min: 0, max: 3, step: 0.1, unit: 'm' },
];

export async function open(): Promise<void> {
  const wanted = asked('piece', 'bakery'), mode = asked('mode', 'orbit') as Mode;
  const stage = await Stage.open({ land: { height: () => 0, surface: () => ({ gravel: 0.35, heat: 0.35 }), biome: 1, sight: 900 }, hour: askedNumber('hour', 16.5), start: { x: 11, z: -7, heading: 2.2 }, mode, shade: 45 });
  const mood = new Mood().set({ uGrime: askedNumber('wear', 0.35), uSandy: askedNumber('sand', 0.3), uGrow: askedNumber('green', 1) });
  shadeGround(stage.ground, mood);
  stage.add(liveMood(stage, mood));

  const panel = new Panel('Bâtiments');
  let id: EntryId | 'all' = wanted === 'all' || wanted in ENTRIES ? (wanted as EntryId) : 'bakery', plan: Plan = { ...DEFAULT }, model: Model | null = null, turn = 0;
  const entry = (): Entry | null => (id === 'all' ? null : ENTRIES[id]);
  const facts = document.createElement('output');
  facts.className = 'facts';
  const read = () => {
    plan = { ...DEFAULT, ...entry()?.plan };
    for (const { key } of KNOBS) plan[key] = askedNumber(key, plan[key]);
    plan.seed = askedNumber('seed', plan.seed);
    plan.hue = HUES[Math.max(0, HUE_NAMES.indexOf(asked('hue', 'Crème')))];
    plan.accent = PAINT[asked('accent', 'red') as keyof typeof PAINT] ?? PAINT.red;
  };
  const build = async () => {
    const own = ++turn, builder = new Builder(asked('far', '0') === '1', 0.12), start = performance.now(), one = entry();
    // The front toward the afternoon sun.
    if (one) builder.at([0, 0, 0], Math.PI, () => one.draw(builder, plan)); else {
      // All of them, side by side on two streets which face each other.
      const list = Object.values(ENTRIES) as Entry[], rows = [-1, 1].map(() => 0);
      list.forEach((each, k) => {
        if (each === ENTRIES.corolla) { builder.at([0, 0, 75], 0, () => each.draw(builder.reseed(k), DEFAULT)); return; }
        const own = { ...DEFAULT, ...each.plan, hue: HUES[k % HUES.length], accent: [PAINT.red, PAINT.turquoise, PAINT.blue][k % 3], seed: k + 2 }, wide = each === ENTRIES.station ? 19 : each === ENTRIES.street ? 21 : Math.max(own.w, 8) + 2.5, row = rows[0] <= rows[1] ? 0 : 1;
        builder.at([-48 + rows[row] + wide / 2, 0, row ? 9 : -9], row ? Math.PI : 0, () => each.draw(builder.reseed(k), own));
        rows[row] += wide;
      });
    }
    const drawn = performance.now() - start, next = new Model(builder, mood);
    model?.dispose(stage.world);
    model = next;
    stage.scene.add(next.group);
    next.solidify(stage.world);
    await next.bake(() => 0, 0.3);
    if (own === turn) facts.textContent = `${Math.round(next.triangles / 1000)} 000 triangles, ${next.group.children.length} dessins, ${Math.round(drawn)} ms à construire`;
  };
  const frame = () => {
    if (id === 'all') stage.orbit.look(0, 0, 62, Math.PI + 0.35, 0.42);
    else { const box = model!.group.children[0] as unknown as { geometry: { boundingSphere: { radius: number; center: { x: number; y: number; z: number } } } }, { radius, center } = box.geometry.boundingSphere; stage.orbit.look(center.x, center.z, radius * 1.9, Math.PI + 0.45, 0.16, center.y - 1.5); }
  };

  panel.group('Pièce');
  panel.choice({ key: 'piece', label: 'Pièce', value: id, options: [['all', 'Toute la gamme'], ...Object.entries(ENTRIES).map(([key, { name }]) => [key, name] as [string, string])], change: (next) => {
    id = next as EntryId;
    for (const { key } of KNOBS) keep(key, null);
    read();
    void build().then(() => { knobs(); frame(); });
  } });
  panel.group('Forme');
  const forms = document.createElement('div');
  panel.put(forms);
  const knobs = () => {
    forms.replaceChildren();
    const inner = Object.create(panel) as Panel;
    (inner as unknown as { into: HTMLElement }).into = forms;
    for (const { key, ...one } of KNOBS) if (entry()?.knobs?.includes(key)) inner.slide({ ...one, key, value: plan[key], change: (value) => { plan[key] = value; void build(); } });
  };
  panel.choice({ key: 'hue', label: 'Crépi', value: asked('hue', 'Crème'), options: HUE_NAMES.map((name) => [name, name]), change: () => { read(); void build(); } });
  panel.choice({ key: 'accent', label: 'Peinture', value: asked('accent', 'red'), options: ACCENTS.map(([a, b]) => [a, b]), change: () => { read(); void build(); } });
  panel.button('Autre variante', () => { plan.seed = Math.floor(Math.random() * 1000); keep('seed', plan.seed); void build(); });
  panel.group('État');
  for (const [key, label, uniform, value] of [['wear', 'Usure', 'uGrime', 0.35], ['sand', 'Sable accumulé', 'uSandy', 0.3], ['green', 'Végétation', 'uGrow', 1]] as const) panel.slide({ key, label, min: 0, max: 1, step: 0.05, value: askedNumber(key, value), change: (v) => { mood.set({ [uniform]: v }); if (key === 'green') mood.set({ uLife: Math.min(1, v * 2) }); } });
  panel.toggle('far', 'Modèle lointain', asked('far', '0') === '1', () => void build());
  panel.group('Vue');
  modeButtons(panel, stage, mode);
  hourSlide(panel, stage, askedNumber('hour', 16.5));
  panel.button('Recadrer', () => { stage.setMode('orbit'); frame(); });
  panel.put(facts);
  photoMode(panel, stage);

  read();
  knobs();
  await build();
  if (mode === 'orbit') frame();
  stage.putPete(-2.4, -2.8, Math.PI);
  if (mode === 'orbit') stage.setMode('orbit'), frame();
  Object.assign(window, { __lab: { stage, mood, get model() { return model; } } });
  stage.run();

}
