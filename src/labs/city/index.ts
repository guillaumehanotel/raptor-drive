import { Mood } from '../../architecture/material';
import type { City, State, View } from '../../cities/city';
import { Standing } from '../../cities/city';
import { hourSlide, liveMood, modeButtons, shadeGround } from '../common';
import { Stage } from '../stage';
import { Panel, asked, askedNumber, keep } from '../ui';

const CITIES: Record<string, { name: string; hour: number; load(seed: number): Promise<City> }> = {
  corolla: { name: 'La Corolle', hour: 16.25, load: async (seed) => (await import('../../cities/corolla')).corolla(seed) },
};
const MOODS: Record<State, { uGrime: number; uSandy: number; uGrow: number; uLife: number }> = {
  ruin: { uGrime: 0.72, uSandy: 0.75, uGrow: 0.62, uLife: 0 },
  alive: { uGrime: 0.22, uSandy: 0.12, uGrow: 1, uLife: 1 },
};

export async function open(): Promise<void> {
  const id = asked('city', 'corolla') in CITIES ? asked('city', 'corolla') : 'corolla', { name, hour, load } = CITIES[id], city = await load(askedNumber('seed', 1));
  let state: State = asked('state', 'alive') === 'ruin' ? 'ruin' : 'alive', seen = asked('view', 'street') in city.views ? asked('view', 'street') : Object.keys(city.views)[0];
  const first = city.views[seen], from = Object.values(city.views).find((one): one is Exclude<View, { mode: 'orbit' }> => one.mode === 'walk')!;
  const parked = from.car ?? from.at, wheel = first.mode === 'drive' ? first.at : parked;
  const stage = await Stage.open({ land: city.land, hour: askedNumber('hour', hour), car: 'ranger', start: { x: wheel[0], z: wheel[1], heading: wheel[2] }, mode: first.mode, shade: 62 });
  if (city.deck) stage.ground.decks.push(city.deck);
  const mood = new Mood().set(MOODS[state]);
  shadeGround(stage.ground, mood);
  let power = state === 'alive' ? 1 : 0;
  stage.add(liveMood(stage, mood, () => power));

  const start = performance.now(), standing = new Standing(city, mood, stage.world, (x, z) => city.land.height(x, z)), built = performance.now() - start;
  stage.scene.add(standing.group);
  standing.show(state);
  stage.world.step();
  // From far away the depth has not enough steps for what lies flat.
  stage.add({ update() { standing.watch(stage.camera.position, stage.camera.position.y - city.land.height(stage.camera.position.x, stage.camera.position.z)); const near = stage.mode === 'orbit' ? Math.max(0.2, stage.orbit.distance * 0.02) : 0.2; if (Math.abs(near - stage.camera.near) > 0.05 * near) { stage.camera.near = near; stage.camera.far = stage.mode === 'orbit' ? 9000 : 4500; stage.camera.updateProjectionMatrix(); } } });
  const level = (x: number, z: number) => city.deck?.(x, z, 1e4) ?? city.land.height(x, z);
  const view = (key: string) => {
    const one = city.views[key];
    seen = key;
    if (one.mode === 'orbit') { stage.setMode('orbit'); stage.orbit.look(...one.look); return; }
    if (one.mode === 'walk') { stage.place(parked[0], parked[1], parked[2]); stage.setMode('walk'); stage.putPete(one.at[0], one.at[1], one.at[2], one.at[3] ?? level(one.at[0], one.at[1])); stage.hero.recenter(); } else { stage.setMode('drive'); stage.place(one.at[0], one.at[1], one.at[2]); stage.follow.recenter(); }
  };

  const panel = new Panel(name);
  panel.group('Ville');
  panel.choice({ key: 'city', label: 'Ville', value: id, options: Object.entries(CITIES).map(([key, one]) => [key, one.name]), change: () => { for (const key of ['view', 'seed', 'hour', 'mode']) keep(key, null); location.reload(); } });
  const states = async (next: State) => { state = next; power = next === 'alive' ? 1 : 0; mood.set(MOODS[next]); standing.show(next); await standing.bake(next); };
  panel.choice({ key: 'state', label: 'État', value: state, options: [['ruin', 'Abandonnée'], ['alive', 'Réhabilitée']], change: (next) => void states(next as State) });
  panel.group('Vue');
  panel.choice({ key: 'view', label: 'Lieu', value: seen, options: Object.entries(city.views).map(([key, one]) => [key, one.name]), change: view });
  modeButtons(panel, stage, first.mode);
  hourSlide(panel, stage, askedNumber('hour', hour));
  panel.button('Autre variante', () => { keep('seed', Math.floor(Math.random() * 1000)); location.reload(); });
  const facts = panel.facts();
  facts.textContent = `${Math.round(standing.triangles / 1000)} 000 triangles, ${Math.round(built)} ms à construire`;

  view(seen);
  await standing.bake(state);
  Object.assign(window, { __lab: { stage, mood, standing, city, view, states } });
  stage.run();
}
