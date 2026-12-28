import { limitBoost, settingsOf, STYLES, type BoostSettings, type Style } from '../../adventure/boost';
import { bestOf, clock, Round } from '../../adventure/rounds/round';
import { NAMES } from '../../cars';
import { CARS, type Car } from '../../vehicle';
import { Stage } from '../stage';
import { asked, askedNumber, keep, Panel } from '../ui';
import { LAND, ROADS, STOPS } from './land';
import { Chart } from './map';
import { COURSES, wayOf } from './rounds';
import { Scatter } from './scatter';
import { Scenery } from './scenery';
import './driving.css';

const FLEET: Car[] = (['landcruiser', 'ranger', 'citroen', 'gti', 'sv650', 'vw', 'sandshark', 'impala'] as Car[]).filter((car) => CARS.includes(car));
const STYLE_NAMES: [Style | 'free', string][] = [['sober', 'Sobre'], ['generous', 'Généreux'], ['earned', 'Au mérite'], ['free', 'Sans limite']];

export async function open(): Promise<void> {
  const car = asked('car', 'landcruiser') as Car, course = COURSES.find(({ id }) => id === asked('round', '')) ?? COURSES[0];
  const stage = await Stage.open({ land: LAND, start: course.start, mode: 'drive', car: FLEET.includes(car) ? car : 'landcruiser', hour: askedNumber('hour', 17.2), shade: 60 });
  const scenery = await Scenery.build(stage), scatter = new Scatter(stage);
  scatter.settle(0, 0);

  let style = asked('boost', 'sober') as Style | 'free';
  if (style !== 'free' && !(style in STYLES)) style = 'sober';
  const settings: BoostSettings = settingsOf(style === 'free' ? 'sober' : style);
  let deeds = askedNumber('deeds', 1);
  settings.tank = askedNumber('tank', settings.tank);
  settings.trickle = askedNumber('trickle', settings.trickle);
  settings.engine = askedNumber('engine', 100) / 100;
  settings.turbo = askedNumber('turbo', 100) / 100;
  const scale = () => { const own = STYLES[style === 'free' ? 'sober' : style].gains; for (const deed of Object.keys(own) as (keyof typeof own)[]) settings.gains[deed] = own[deed] * deeds; };
  scale();
  const { boost } = limitBoost(stage, settings);
  boost.endless = style === 'free';
  boost.fit();
  scenery.onHoop = () => boost.gain('arch');

  // Times are compared with those of the same vehicle, tank and speeds.
  const category = () => {
    const own = STYLES[style === 'free' ? 'sober' : style], tuned = !boost.endless && (settings.tank !== own.tank || settings.trickle !== own.trickle || deeds !== 1 || settings.engine !== 1 || settings.turbo !== 1);
    return `${stage.vehicle.car}:${style}${tuned ? `:${[settings.tank, settings.trickle, deeds, settings.engine, settings.turbo].join('-')}` : ''}`;
  };
  let round: Round;
  const start = (index: number) => {
    const next = COURSES[index];
    if (round) stage.remove(round);
    round = new Round(stage, next, category());
    round.onNext = () => { const after = (index + 1) % COURSES.length; choice.set(COURSES[after].id); start(after); };
    round.onDone = showBest;
    round.onAgain = again;
    stage.add(round);
    again();
  };
  const again = () => { round.restart(category()); boost.fill(); scenery.relight(); stage.focus.copy(stage.vehicle.body.position); stage.follow.resume(); scatter.settle(stage.focus.x, stage.focus.z); showBest(); };
  const showBest = () => { const best = bestOf(round.plan.id, category()); record.textContent = `Record ${best ? clock(best.time) : '–'}\nÀ battre ${clock(round.plan.par)}`; };
  const change = () => { boost.fit(); again(); };

  const panel = new Panel('Conduite du mode Histoire');
  panel.group('Tournée');
  const choice = panel.choice({ key: 'round', label: '', options: COURSES.map(({ id, name }) => [id, name]), value: course.id, change: (id) => start(COURSES.findIndex((one) => one.id === id)) });
  const record = panel.facts();
  panel.button('Recommencer', () => again());
  panel.group('Boost');
  panel.choice({ key: 'boost', label: '', options: STYLE_NAMES, value: style, change: (value) => {
    style = value as Style | 'free';
    const own = STYLES[style === 'free' ? 'sober' : style];
    boost.endless = style === 'free';
    tank.set(own.tank); trickle.set(own.trickle); all.set(1);
    settings.tank = own.tank; settings.trickle = own.trickle; settings.rest = own.rest; deeds = 1;
    for (const key of ['tank', 'trickle', 'deeds']) keep(key, null);
    scale();
    change();
  } });
  const tank = panel.slide({ key: 'tank', label: 'Réserve', min: 3, max: 12, step: 0.5, value: settings.tank, unit: 's', change: (value) => { settings.tank = value; change(); } });
  const trickle = panel.slide({ key: 'trickle', label: 'Recharge par seconde', min: 0, max: 0.6, step: 0.01, value: settings.trickle, unit: 's', change: (value) => { settings.trickle = value; showBest(); } });
  const all = panel.slide({ key: 'deeds', label: 'Gain des actions', min: 0, max: 3, step: 0.1, value: deeds, unit: '×', change: (value) => { deeds = value; scale(); showBest(); } });
  panel.group('Véhicule', false);
  panel.choice({ key: 'car', label: '', options: FLEET.map((one) => [one, NAMES[one].short]), value: stage.vehicle.car, change: () => location.reload() });
  panel.slide({ key: 'engine', label: 'Vitesse max au moteur', min: 50, max: 130, step: 5, value: settings.engine * 100, unit: '%', change: (value) => { settings.engine = value / 100; boost.fit(); showBest(); } });
  panel.slide({ key: 'turbo', label: 'Vitesse max au boost', min: 50, max: 130, step: 5, value: settings.turbo * 100, unit: '%', change: (value) => { settings.turbo = value / 100; boost.fit(); showBest(); } });
  panel.group('Taille du monde', false);
  const table = panel.button('Durées de trajet', () => void import('./crossings-table').then(({ showCrossings }) => showCrossings(stage.vehicle.car)));
  table.id = 'crossings-open';

  start(COURSES.indexOf(course));
  const chart = new Chart(stage, () => ({ course: round.plan as (typeof COURSES)[number], next: round.next }));
  for (const part of [scenery, scatter, chart]) stage.add(part);
  addEventListener('keydown', (e) => { if (e.code === 'Backspace' && !e.repeat) again(); });
  stage.run();
  Object.assign(window, { __lab: { stage, boost, scenery, scatter, get round() { return round; }, start, again, COURSES, wayOf, STOPS, ROADS } });
}
