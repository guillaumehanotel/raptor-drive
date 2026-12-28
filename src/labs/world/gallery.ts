import { CRITERIA, type Criterion } from '../../realm';

/** What tools/search-realms.mjs writes beside the maps. */
export interface Kept {
  id: string; name: string; seed: number; width: number; height: number; layout: string; total: number;
  marks: Record<Criterion, number>; about: Partial<Record<Criterion, string>>;
  rank?: number; pros?: string[]; cons?: string[];
}

let box: HTMLElement | null = null;

export async function openGallery(): Promise<void> {
  if (!box) {
    box = document.createElement('section');
    box.id = 'realm-gallery';
    box.setAttribute('aria-label', 'Cartes retenues');
    document.body.append(box);
    const list = document.createElement('ol'), head = document.createElement('header'), title = document.createElement('h1'), close = document.createElement('button');
    title.textContent = 'Cartes retenues';
    close.type = 'button';
    close.textContent = 'Revenir à la carte';
    close.addEventListener('click', () => { box!.hidden = true; });
    head.append(title, close);
    box.append(head, list);
    try {
      const all = await (await fetch(`${import.meta.env.BASE_URL}realms/index.json`)).json() as Kept[];
      list.append(...all.map(item));
    } catch { list.textContent = 'Les cartes n’ont pas pu être lues.'; }
  }
  box.hidden = false;
}

function item(one: Kept): HTMLElement {
  const li = document.createElement('li'), link = document.createElement('a'), image = document.createElement('img'), title = document.createElement('h2'), marks = document.createElement('dl'), why = document.createElement('ul'), open = document.createElement('a');
  const to = `labs.html?world-lab&map=${one.id}`;
  Object.assign(image, { src: `${import.meta.env.BASE_URL}realms/${one.id}.webp`, alt: `Carte ${one.name}`, loading: 'lazy', width: 800, height: 620 });
  link.href = to;
  link.append(image);
  const name = document.createElement('span'), total = document.createElement('b');
  name.textContent = one.name;
  total.textContent = one.total.toFixed(0);
  title.append(name);
  if (one.rank) { const mark = document.createElement('mark'); mark.textContent = `Recommandée n° ${one.rank}`; title.append(mark); }
  title.append(total);
  for (const c of Object.keys(CRITERIA) as Criterion[]) {
    const dt = document.createElement('dt'), bar = document.createElement('i'), dd = document.createElement('dd');
    dt.textContent = CRITERIA[c];
    dt.title = one.about[c] ?? '';
    bar.style.setProperty('--share', String(one.marks[c]));
    dd.textContent = String(Math.round(100 * one.marks[c]));
    marks.append(dt, bar, dd);
  }
  for (const [texts, kind] of [[one.pros, ''], [one.cons, 'con']] as const) for (const text of texts ?? []) { const line = document.createElement('li'), span = document.createElement('span'); line.className = kind; span.textContent = text; line.append(span); why.append(line); }
  open.href = to;
  open.className = 'open';
  open.textContent = 'Ouvrir cette carte';
  li.append(link, title, marks, why, open);
  return li;
}
