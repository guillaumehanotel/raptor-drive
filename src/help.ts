import type { XboxPad } from './gamepad';
import { type Action, type Cap, LESSONS } from './help-actions';
import { drawCar, drawKeyboard, drawMouse, drawPad, drawTablet, type Drawn, engrave } from './help-drawings';

const WHEEL_TIME = 250; // ms, a notch of the wheel has no release

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;

function make<K extends keyof HTMLElementTagNameMap>(tag: K, name = '', ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (name) element.className = name;
  element.append(...children);
  return element;
}

/** The devices none of these can be done with, for the style sheet. */
const missing = (actions: Action[]) => (['pad', 'touch'] as const).filter((device) => !actions.some((action) => action[device])).map((device) => `no-${device}`).join(' ');

interface Row { action: Action; element: HTMLElement; caps: { element: HTMLElement; cap: Cap }[] }
interface Page { tab: HTMLButtonElement; panel: HTMLElement; rows: Row[]; drawn: Drawn[]; car: SVGElement | null }

/** How to play, over the whole screen. The game waits behind it, and the keys only light up the drawings. */
export class Help {
  isOpen = false;
  private readonly dialog = $<HTMLDialogElement>('help');
  private readonly pages: Page[] = [];
  private page = 0;
  /** Keys and mouse buttons held, and since when. */
  private readonly down = new Map<string, number>();
  private hovered: Action | null = null;
  private wheelTimer = 0;

  /** `onToggle` also gets the keys still held: the game must not take them for its own. */
  constructor(private readonly onToggle: (open: boolean, held: string[]) => void) {
    const { dialog } = this;
    dialog.addEventListener('close', () => this.close());
    for (const id of ['resume', 'pause-view', 'pause-reset', 'home-button', 'new-world', 'radio-button']) $(id).addEventListener('click', () => this.close());

    // Before the game and its menu, which must not hear these keys.
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen || /^F\d+$/.test(e.key) || e.ctrlKey || e.metaKey) return;
      e.stopImmediatePropagation();
      if (e.code === 'Escape' || e.code === 'KeyH') {
        e.preventDefault();
        if (!e.repeat) this.close();
        return;
      }
      if (['Tab', 'Enter', 'PageUp', 'PageDown'].includes(e.code)) return; // to move around the page
      e.preventDefault(); // the space bar would press the button in focus
      if (!this.down.has(e.code)) this.down.set(e.code, performance.now());
    }, true);
    window.addEventListener('keyup', (e) => {
      if (this.isOpen && ['Space', 'AltLeft'].includes(e.code)) e.preventDefault();
      this.down.delete(e.code);
    }, true);
    window.addEventListener('blur', () => this.down.clear());
    dialog.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); }); // no automatic scrolling
    dialog.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button < 2) this.down.set(e.button ? 'MiddleClick' : 'LeftClick', performance.now()); });
    for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, () => { this.down.delete('MiddleClick'); this.down.delete('LeftClick'); }, true);
    dialog.addEventListener('wheel', () => {
      this.down.set('Wheel', performance.now());
      clearTimeout(this.wheelTimer);
      this.wheelTimer = window.setTimeout(() => this.down.delete('Wheel'), WHEEL_TIME);
    }, { passive: true });
  }

  /** `playing`: from the road, otherwise from the title screen. */
  open(playing: boolean, afoot = false): void {
    if (this.isOpen) return;
    if (!this.pages.length) this.build();
    this.isOpen = true;
    this.down.clear();
    this.hovered = null;
    this.dialog.dataset.from = playing ? 'road' : 'home';
    this.dialog.classList.toggle('afoot', afoot);
    $('pause-reset').textContent = afoot ? 'Replacer Pete' : 'Replacer le véhicule';
    this.show(afoot ? LESSONS.findIndex(({ id }) => id === 'foot') : 0);
    this.dialog.showModal();
    $('resume').focus({ preventScroll: true });
    this.onToggle(true, []);
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.dialog.close();
    // The browser gives the focus back to the button on the road, which the space bar (the handbrake) would press again.
    if (this.dialog.dataset.from === 'road') (document.activeElement as HTMLElement | null)?.blur();
    this.onToggle(false, [...this.down.keys()]);
    this.down.clear();
  }

  /** Once per image while it is open. */
  update(pad: XboxPad): void {
    if (pad.menu.back || pad.menu.pause || pad.pressed.has('Left')) return this.close();
    const turn = Number(pad.pressed.has('RB')) - Number(pad.pressed.has('LB'));
    if (turn) this.show((this.page + turn + this.pages.length) % this.pages.length);

    const { rows, drawn, car } = this.pages[this.page];
    const now = performance.now();
    const isDown = (cap: Cap, after = 0) => cap.codes.some((code) => pad.held.has(code) || now - (this.down.get(code) ?? Infinity) >= after);
    const lit = new Set([...this.down.keys(), ...pad.held]);
    const motions = new Set<string>();
    for (const { action, element, caps } of rows) {
      const pressed = [action.keys, action.pad ?? []].some((side) => side.length > 0 && (action.together ? side.every((cap) => isDown(cap)) : side.some((cap) => isDown(cap, action.after))));
      const on = pressed || action === this.hovered;
      element.classList.toggle('lit', on);
      for (const { element: key, cap } of caps) key.classList.toggle('lit', action === this.hovered || isDown(cap));
      if (action === this.hovered) for (const cap of [...action.keys, ...(action.pad ?? []), ...(action.touch ?? [])]) for (const code of cap.codes) lit.add(code);
      if (on && action.motion) motions.add(action.motion);
    }
    for (const { element, codes } of drawn) element.classList.toggle('lit', codes.some((code) => lit.has(code)));
    if (car) for (const { motion } of LESSONS[0].actions) if (motion) car.classList.toggle(motion, motions.has(motion));
  }

  private show(index: number): void {
    this.page = index;
    this.hovered = null;
    this.pages.forEach(({ tab, panel }, i) => {
      tab.ariaSelected = String(i === index);
      panel.hidden = i !== index;
    });
  }

  private build(): void {
    for (const key of Array.from(this.dialog.querySelectorAll('kbd'))) engrave(key);
    LESSONS.forEach(({ id, actions, advanced }, index) => {
      const panel = $(`help-${id}`);
      const tab = $<HTMLButtonElement>(`tab-${id}`);
      tab.addEventListener('click', () => this.show(index));
      const all = [...actions, ...(advanced ?? [])];
      const page: Page = { tab, panel, rows: [], drawn: [], car: null };

      // Only the first way to do it stands out. The advanced ones stay discreet, like their rows.
      const used = new Map<string, string>();
      for (const action of all) {
        for (const { codes, second } of [...action.keys, ...(action.pad ?? []), ...(action.touch ?? [])]) {
          if (!used.has(codes[0])) used.set(codes[0], second || advanced?.includes(action) ? 'second' : 'used');
        }
      }
      const add = (name: string, { root, keys }: { root: SVGElement; keys: Drawn[] }) => {
        for (const { element, codes } of keys) {
          const look = codes.map((code) => used.get(code)).find(Boolean);
          if (look) element.classList.add(look);
        }
        page.drawn.push(...keys);
        return make('div', name, root);
      };
      const drawings = panel.querySelector('.drawings')!;
      const boards = make('div', 'boards keys', add('board', drawKeyboard()));
      const pads = make('div', 'boards buttons', add('board', drawPad()));
      const tablet = make('div', 'boards touches', add('board', drawTablet(id === 'foot')));
      const under = panel.querySelector<HTMLElement>('.under')!;
      if (id === 'drive') {
        page.car = drawCar();
        under.prepend(page.car);
      } else if (id === 'camera' || id === 'foot') under.append(add('keys', drawMouse()));
      drawings.prepend(boards, pads, tablet);

      const rows = panel.querySelector('.rows')!;
      rows.append(this.list(actions, page));
      if (advanced) rows.append(make('details', missing(advanced), make('summary', '', 'Commandes avancées'), this.list(advanced, page)));
      this.pages.push(page);
    });
  }

  private list(actions: Action[], page: Page): HTMLElement {
    const list = make('ul');
    for (const action of actions) {
      const caps: Row['caps'] = [];
      const side = (name: string, all: Cap[]) => make('span', `caps ${name}`, ...all.map((cap) => {
        const element = make('kbd', cap.second ? 'second' : cap.text.length > 9 ? 'long' : '');
        if (cap.icon) element.innerHTML = cap.icon;
        else engrave(element, cap.text);
        caps.push({ element, cap });
        return element;
      }));
      const element = make('li', '', side('keys', action.keys), side('buttons', action.pad ?? []), side('touches', action.touch ?? []), make('span', 'action', action.label), make('span', 'gesture', make('span', 'keys', action.gesture), make('span', 'buttons', action.padGesture ?? action.gesture), make('span', 'touches', action.touchGesture ?? action.gesture)));
      element.className = missing([action]);
      if (action.radio) element.classList.add('radio');
      element.addEventListener('pointerenter', () => { this.hovered = action; });
      element.addEventListener('pointerleave', () => { if (this.hovered === action) this.hovered = null; });
      list.append(element);
      page.rows.push({ action, element, caps });
    }
    return list;
  }
}
