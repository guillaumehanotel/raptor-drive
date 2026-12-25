import { type ControlHints, type HintId, type HintMode, MOST, type Row } from './control-hints';
import type { Cap } from './help-actions';
import { engrave } from './help-drawings';
import { setHidden, setText } from './svg';

const STEPS = 24; // of the filling of a key: fewer than there are images
/** The left button is the one to press. */
const MOUSE = '<svg viewBox="0 0 18 24" role="img" aria-label="Clic gauche"><path class="shell" d="M9 .5A8 8 0 0 1 17 8.500V15.500a8 8 0 0 1-16 0V8.500A8 8 0 0 1 9 .5Z"/><path class="button" d="M8.200 1.600V10H2V8.500A7 7 0 0 1 8.200 1.600Z"/></svg>';

/** em, of a key: the names start at the same place whatever is written on them. */
const widthOf = ({ text, short = text, codes }: Cap): number => (codes[0] === 'LeftClick' || short.length < 2 ? 1.47 : short.length < 5 ? 2.1 : 3.45);

/** One way of writing a line. Each place of the list has two: what comes fades in over what leaves. */
interface Face { root: HTMLElement; key: HTMLElement; text: HTMLElement; label: HTMLElement; hold: HTMLElement; id: HintId | null; cap: Cap | null; written: string; wide: number; fill: number }

/** The commands of the moment, over « Toutes les commandes ». Written only when something changes. */
export class HintList {
  private readonly root = document.getElementById('hints')!;
  private lines = -1;
  /** From bottom to top. */
  private readonly places: { faces: [Face, Face]; front: 0 | 1; shown: boolean }[] = [];

  constructor(private readonly hints: ControlHints) {
    for (let i = 0; i < MOST; i++) {
      const place = document.createElement('div');
      place.className = 'hint-place';
      const faces: [Face, Face] = [face(), face()];
      place.append(faces[0].root, faces[1].root);
      this.root.prepend(place);
      this.places.push({ faces, front: 0, shown: false });
    }
    for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>('input[name="hints"]'))) {
      radio.checked = radio.value === hints.mode;
      radio.addEventListener('change', () => { if (radio.checked) hints.set(radio.value as HintMode); });
    }
  }

  draw(): void {
    const { rows, count, calm } = this.hints;
    this.root.classList.toggle('calm', calm);
    let wide = 0; // em, of the column of the keys
    for (let i = 0; i < count; i++) wide = Math.max(wide, widthOf(rows[i].cap));
    if (count !== this.lines) { this.lines = count; this.root.style.setProperty('--rows', String(count)); }
    for (let i = 0; i < MOST; i++) {
      const place = this.places[i];
      if (i >= count) {
        if (place.shown) { place.shown = false; this.leave(place.faces[place.front]); }
        continue;
      }
      const row = rows[count - 1 - i];
      let front = place.faces[place.front];
      if (!place.shown || front.cap !== row.cap || front.written !== row.label) {
        if (place.shown) this.leave(front);
        // The same line, still fading out, comes back as it was.
        if (place.shown || front.cap !== row.cap || front.written !== row.label) { place.front = place.front ? 0 : 1; front = place.faces[place.front]; this.write(front, row); }
        front.root.classList.add('on');
        place.shown = true;
      }
      // Line by line: those that leave stay where they were.
      if (wide !== front.wide) { front.wide = wide; front.root.style.setProperty('--column', `${wide}em`); }
      this.dress(front, row);
    }
  }

  /** It goes as the press left it: lit, when it is the press that made it go. */
  private leave({ root, id }: Face): void {
    if (id && this.hints.glows(id)) root.classList.add('lit');
    root.classList.remove('on');
  }

  private write(one: Face, { cap, label }: Row): void {
    if (one.cap !== cap) {
      const mouse = cap.codes[0] === 'LeftClick';
      one.key.classList.toggle('mouse', mouse);
      if (mouse) one.text.innerHTML = MOUSE; else engrave(one.text, cap.short ?? cap.text);
    }
    one.cap = cap;
    one.written = label;
    setText(one.label, label);
  }

  private dress(one: Face, row: Row): void {
    const { classList } = one.root;
    one.id = row.id;
    setHidden(one.hold, row.gesture !== 'charge' && row.gesture !== 'repeat');
    classList.toggle('lit', row.lit || row.fill >= 1);
    classList.toggle('sunk', row.fill > 0);
    classList.toggle('urgent', row.urgent);
    classList.toggle('novel', row.novel);
    classList.toggle('calm', row.calm);
    const fill = Math.ceil(row.fill * STEPS) / STEPS;
    if (fill !== one.fill) { one.fill = fill; one.key.style.setProperty('--fill', String(fill)); }
  }
}

function face(): Face {
  const root = document.createElement('div'), column = document.createElement('span'), key = document.createElement('kbd'), text = document.createElement('span'), label = document.createElement('span'), hold = document.createElement('small');
  root.className = 'hint-line'; // « hint » is a key of the help
  label.className = 'hint-label';
  hold.textContent = 'maintenir';
  hold.hidden = true;
  key.append(text);
  column.className = 'hint-key';
  column.append(key);
  root.append(column, label, hold);
  return { root, key, text, label, hold, id: null, cap: null, written: '', wide: 0, fill: 0 };
}
