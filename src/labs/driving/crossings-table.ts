import { NAMES } from '../../cars';
import type { Car } from '../../vehicle';
import { DENSITIES, DETOUR, gapOf, PACES, SIZES, type Ground } from './crossings';

const WAYS = [['', 'Moteur seul'], ['Tank', 'Réserve sobre'], ['Endless', 'Boost sans limite']] as const;
const detour = `${Math.round((DETOUR - 1) * 100)} %`;
const lasting = (km: number, pace: number): string => { const s = Math.round((km * 1000) / pace); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`; };
const chosen = { car: 'landcruiser' as Car, where: 'road' as Ground };

/** How long it takes to cross a world, and to reach the next place, at the speeds measured on this land. */
export function showCrossings(car: Car): void {
  document.getElementById('crossings')?.remove();
  const dialog = document.createElement('dialog'), head = document.createElement('header'), title = document.createElement('h2'), close = document.createElement('button'), body = document.createElement('div');
  dialog.id = 'crossings';
  title.textContent = 'Durées de trajet';
  close.textContent = 'Fermer';
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove());
  head.append(title, close);
  if (PACES[car]) chosen.car = car;
  const pick = <T extends string>(name: string, options: [T, string][], value: T, change: (value: T) => void) => {
    const set = document.createElement('fieldset'), legend = document.createElement('legend');
    legend.textContent = name;
    set.append(legend);
    for (const [id, text] of options) {
      const label = document.createElement('label'), input = document.createElement('input'), span = document.createElement('span');
      Object.assign(input, { type: 'radio', name, value: id, checked: id === value });
      input.addEventListener('change', () => { change(id); draw(); });
      span.textContent = text;
      label.append(input, span);
      set.append(label);
    }
    return set;
  };
  const draw = () => {
    const pace = PACES[chosen.car]!, keys = WAYS.map(([key, label]) => [`${chosen.where}${key}`, label] as const), further = chosen.where === 'sand' ? 1 : DETOUR;
    const table = (caption: string, columns: string[], rows: string[][]) => {
      const one = document.createElement('table'), top = one.createTHead().insertRow(), lines = one.createTBody();
      one.createCaption().textContent = caption;
      for (const text of columns) { const cell = document.createElement('th'); cell.textContent = text; top.append(cell); }
      for (const row of rows) { const line = lines.insertRow(); for (const text of row) line.insertCell().textContent = text; }
      return one;
    };
    const speeds = keys.map(([key, label]) => `${label} · ${Math.round(pace[key] * 3.6)} km/h`);
    body.replaceChildren(
      table('D’un bord à l’autre', ['Monde', ...speeds], SIZES.map((side) => [`${side} × ${side} km`, ...keys.map(([key]) => lasting(side * further, pace[key]))])),
      table('D’un lieu au suivant, réserve sobre', ['Monde', ...DENSITIES.map(([, label]) => label)], SIZES.map((side) => [`${side} × ${side} km`, ...DENSITIES.map(([, , places]) => { const km = gapOf(side, places); return `${km.toFixed(1).replace('.', ',')} km · ${lasting(km * further, pace[keys[1][0]])}`; })])),
    );
  };
  dialog.append(head, pick('Véhicule', (Object.keys(PACES) as Car[]).map((one) => [one, NAMES[one].short]), chosen.car, (value) => { chosen.car = value; }), pick('Trajet', [['road', `Grande route, ${detour} de détour`], ['bends', `Route sinueuse, ${detour} de détour`], ['sand', 'Tout droit, hors piste']], chosen.where, (value) => { chosen.where = value; }), body);
  draw();
  document.body.append(dialog);
  dialog.showModal();
}
