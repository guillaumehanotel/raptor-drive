import { asked, keep } from '../ui';
import './gallery.css';

/** Written by tools/shoot-gallery.mjs from the pictures that exist. */
interface Row {
  id: string; title: string; place: string; lab: string;
  /** The camera of the game, the one of the lab, or one placed by hand. */
  eye: 'player' | 'lab' | 'free';
  /** An illustration of docs/villes-vegetales: what one aims at, never a capture. */
  art?: string;
  note?: string;
  in: string[];
  /** Versions for which the camera had to be placed again. */
  moved?: string[];
}
interface Gallery { places: Record<string, string>; versions: Record<string, { commit?: string; date?: string }>; shots: Row[] }
interface Side { label: string; src: string; art?: boolean }

const ART = 'art', EYES: Record<Row['eye'], string> = { player: 'Caméra du joueur', lab: 'Vue du laboratoire', free: 'Caméra posée' };
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] => { const one = Object.assign(document.createElement(tag), props); one.append(...children); return one; };

/** Two pictures of the same place and an edge to slide between them, or the only one there is. */
function compare(title: string, sides: Side[], first: boolean): HTMLElement {
  const box = make('div', { className: 'compare' });
  sides.forEach(({ label, src, art }, k) => {
    const image = make('img', { alt: `${title}, ${label}`, width: 1440, height: 810 });
    if (first) image.fetchPriority = 'high'; else image.loading = 'lazy';
    image.src = src;
    box.append(image, make('span', { className: `side${k ? ' after' : ''}${art ? ' art' : ''}` }, label));
  });
  if (sides.length < 2) return box;
  const slider = make('input', { type: 'range', min: '0', max: '100', step: '0.5', value: '50', ariaLabel: `${title} : ${sides[0].label} à gauche, ${sides[1].label} à droite` });
  const slide = () => { box.style.setProperty('--at', `${slider.value}%`); slider.setAttribute('aria-valuetext', `${Math.round(slider.valueAsNumber)} % ${sides[0].label}`); };
  slider.addEventListener('input', slide);
  slide();
  box.append(make('i', { ariaHidden: 'true' }), slider);
  return box;
}

function choices(label: string, key: string, options: [string, string][], value: string, change: (value: string) => void): HTMLElement {
  const row = make('fieldset', { className: 'filter' }, make('legend', {}, label));
  for (const [id, text] of options) {
    const input = make('input', { type: 'radio', name: key, value: id, checked: id === value });
    input.addEventListener('change', () => { keep(key, id); change(id); });
    row.append(make('label', {}, input, make('span', {}, text)));
  }
  return row;
}

export async function open(): Promise<void> {
  const answer = await fetch('gallery/gallery.json');
  if (!answer.ok) throw new Error(`gallery.json: ${answer.status}`);
  const { places, versions, shots } = (await answer.json()) as Gallery, names = Object.keys(versions).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })), old = names[0], now = names[names.length - 1];
  const page = document.getElementById('lab-page')!, back = make('a', { href: 'labs.html' }, 'Laboratoires'), list = make('ul', { id: 'gallery-list' }), called = (version: string) => (version === ART ? 'Illustration' : version.toUpperCase());

  const pairs = (now === old ? [[old, ART]] : [[old, now], [now, ART], [old, ART]]).map((pair) => [pair.join('-'), pair.map(called).join(' / ')] as [string, string]);
  if (now === old) pairs.unshift([old, called(old)]);
  const known = (options: [string, string][], value: string) => (options.some(([id]) => id === value) ? value : options[0][0]);
  const where: [string, string][] = [['all', 'Tous'], ...Object.entries(places).filter(([id]) => shots.some(({ place }) => place === id))];
  let pair = known(pairs, asked('pair', '')), place = known(where, asked('place', ''));

  const side = (row: Row, version: string): Side => (version === ART ? { label: 'Illustration de référence', src: `gallery/art/${row.art}.webp`, art: true } : { label: called(version), src: `gallery/${version}/${row.id}.webp` });
  const has = (row: Row, version: string) => (version === ART ? !!row.art : row.in.includes(version));
  const large = make('dialog', { id: 'gallery-large' }), close = make('button', { type: 'button', className: 'close' }, 'Fermer');
  close.addEventListener('click', () => large.close());

  const draw = () => {
    const wanted = pair.split('-'), aims = wanted.includes(ART), rows = shots.filter((row) => (place === 'all' || row.place === place) && (!aims || row.art));
    list.replaceChildren(...rows.map((row, k) => {
      // A version without this picture shows the other one alone. An illustration never stands without a capture beside it.
      let shown = wanted.filter((version) => has(row, version));
      if (shown.length === 1 && shown[0] === ART) shown = [row.in[row.in.length - 1], ART];
      if (!shown.length) shown = [row.in[row.in.length - 1]];
      const sides = shown.map((version) => side(row, version)), moved = row.moved?.filter((version) => shown.includes(version)).map(called);
      const bigger = make('button', { type: 'button' }, 'Agrandir');
      bigger.ariaLabel = `Agrandir « ${row.title} »`;
      bigger.addEventListener('click', () => { large.replaceChildren(make('h2', {}, row.title), compare(row.title, sides, true), close); large.showModal(); });
      const facts = [places[row.place], EYES[row.eye], ...(moved?.length ? [`Recadré pour ${moved.join(' et ')}`] : []), ...(shown.length < 2 && !aims && names.length > 1 ? [`Pas de capture ${called(wanted.find((version) => !has(row, version))!)}`] : [])].join(' · ');
      return make('li', {}, compare(row.title, sides, k < 1), make('h2', {}, row.title), make('p', {}, facts), ...(row.note ? [make('p', { className: 'note' }, row.note)] : []), make('nav', {}, bigger, make('a', { href: `labs.html?${row.lab}` }, 'Voir sur place')));
    }));
    if (!rows.length) list.append(make('li', { className: 'none' }, 'Aucune image ici.'));
  };

  const facts = names.map((name) => [called(name), versions[name].date?.split('-').reverse().join('/'), versions[name].commit].filter(Boolean).join(' · '));
  page.replaceChildren(
    make('header', {}, make('h1', {}, 'Galerie'), back),
    make('div', { id: 'gallery-filters' }, choices('Comparer', 'pair', pairs, pair, (value) => { pair = value; draw(); }), choices('Lieu', 'place', where, place, (value) => { place = value; draw(); })),
    list, make('footer', {}, ...facts.map((fact) => make('p', {}, fact))), large,
  );
  draw();
  page.hidden = false;
  document.title = 'Galerie · JPL';
}
