/** The panel of a lab. What it shows is kept in the address, so that a link brings the same thing back. */
const read = () => new URLSearchParams(location.search);
export const asked = (key: string, fallback: string): string => read().get(key) ?? fallback;
export const askedNumber = (key: string, fallback: number): number => { const n = Number.parseFloat(read().get(key) ?? ''); return Number.isFinite(n) ? n : fallback; };
/** Without a key, a control leaves the address alone. */
export function keep(key: string, value: string | number | null): void {
  if (!key) return;
  const query = read();
  if (value === null) query.delete(key); else query.set(key, String(value));
  history.replaceState(null, '', `?${query.toString().replace(/=(?=&|$)/g, '')}`);
}

export interface Slide { key: string; label: string; min: number; max: number; step: number; value: number; unit?: string; change(value: number): void }
export interface Choice { key: string; label: string; options: [value: string, label: string][]; value: string; change(value: string): void }

export class Panel {
  readonly root = document.getElementById('panel')!;
  readonly body = document.createElement('div');
  private into: HTMLElement = this.body;

  constructor(title: string) {
    const head = document.createElement('header'), name = document.createElement('h1'), back = document.createElement('a'), fold = document.createElement('button');
    back.href = 'labs.html';
    back.textContent = 'Laboratoires';
    name.textContent = title;
    fold.type = 'button';
    fold.ariaLabel = 'Replier le panneau';
    fold.id = 'panel-fold';
    fold.addEventListener('click', () => this.root.classList.toggle('folded'));
    head.append(back, name, fold);
    this.body.id = 'panel-body';
    this.root.replaceChildren(head, this.body);
    this.root.hidden = false;
    if (innerWidth < 1000 || matchMedia('(pointer: coarse)').matches || read().has('bare')) this.root.classList.add('folded');
    document.body.classList.toggle('bare', read().has('bare'));
    // The keys drive the vehicle: a control must not keep them once it has been used.
    this.root.addEventListener('change', () => (document.activeElement as HTMLElement | null)?.blur());
    this.root.addEventListener('click', (e) => { if (!(e.target instanceof HTMLInputElement)) (document.activeElement as HTMLElement | null)?.blur(); });
  }

  /** What is added next goes in a group which folds. */
  group(title: string, open = true): this {
    const group = document.createElement('details'), name = document.createElement('summary'), body = document.createElement('div');
    group.open = open;
    name.textContent = title;
    group.append(name, body);
    this.body.append(group);
    this.into = body;
    return this;
  }

  slide({ key, label, min, max, step, value, unit = '', change }: Slide): { set(value: number): void } {
    const row = document.createElement('label'), input = document.createElement('input'), output = document.createElement('output');
    row.className = 'slide';
    Object.assign(input, { type: 'range', min, max, step });
    input.value = String(value);
    const digits = Math.max(0, -Math.floor(Math.log10(step))), show = () => { output.textContent = `${Number(input.value).toFixed(digits).replace('.', ',')}${unit && ` ${unit}`}`; };
    input.addEventListener('input', () => { show(); keep(key, input.value); change(Number(input.value)); });
    row.append(label, output, input);
    this.into.append(row);
    show();
    return { set(next) { input.value = String(next); show(); keep(key, input.value); } };
  }

  choice({ key, label, options, value, change }: Choice): { set(value: string): void } {
    const row = document.createElement('fieldset'), name = document.createElement('legend');
    row.className = 'choice';
    name.textContent = label;
    row.append(name);
    for (const [id, text] of options) {
      const one = document.createElement('label'), input = document.createElement('input'), span = document.createElement('span');
      Object.assign(input, { type: 'radio', name: `lab-${key}`, value: id, checked: id === value });
      span.textContent = text;
      input.addEventListener('change', () => { keep(key, id); change(id); });
      one.append(input, span);
      row.append(one);
    }
    this.into.append(row);
    return { set(next) { for (const input of Array.from(row.querySelectorAll('input'))) input.checked = input.value === next; keep(key, next); } };
  }

  toggle(key: string, label: string, value: boolean, change: (on: boolean) => void): void {
    const row = document.createElement('label'), input = document.createElement('input');
    row.className = 'toggle';
    Object.assign(input, { type: 'checkbox', checked: value });
    input.addEventListener('change', () => { keep(key, input.checked ? 1 : 0); change(input.checked); });
    row.append(input, label);
    this.into.append(row);
  }

  button(label: string, run: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', run);
    this.into.append(button);
    return button;
  }

  /** Keys of the lab: only what the drawings on the buttons do not say. */
  keys(rows: [keys: string, what: string][]): void {
    const list = document.createElement('dl');
    for (const [keys, what] of rows) {
      const name = document.createElement('dt'), text = document.createElement('dd');
      for (const key of keys.split(' ')) { const cap = document.createElement('kbd'); cap.textContent = key; name.append(cap); }
      text.textContent = what;
      list.append(name, text);
    }
    this.into.append(list);
  }

  /** A line of facts to rewrite. */
  facts(): HTMLElement {
    const facts = document.createElement('output');
    facts.className = 'facts';
    this.into.append(facts);
    return facts;
  }
  put(element: HTMLElement): void { this.into.append(element); }
}
