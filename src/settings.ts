import type { GameAudio } from './audio';
import type { Handling } from './handling';
import { addressOf, LABS, pictureOf } from './labs/list';
import type { RadioPlayer } from './radio/player';
import type { Resolution, ResolutionChoice } from './resolution';
import type { Session } from './session';
import { setHidden, setText } from './svg';
import { VIEW_DISTANCES } from './terrain';

const SLOW = 35; // images per second at the wheel under which another profile is worth trying
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The four settings behind a profile. Any other mix is « Personnalisé ». */
const PROFILES: Record<string, Graphics> = {
  auto: { resolution: 'auto', distance: VIEW_DISTANCES.default, landscape: 'auto', blur: CALM ? 'off' : 'on' },
  smooth: { resolution: '0.5', distance: 800, landscape: 'light', blur: 'off' },
  quality: { resolution: '1', distance: VIEW_DISTANCES.max, landscape: 'full', blur: CALM ? 'off' : 'on' },
};
interface Graphics { resolution: string; distance: number; landscape: string; blur: string }

interface Switch { enabled: boolean; set: (enabled: boolean) => void }
export interface SettingsOptions {
  audio: GameAudio;
  player: RadioPlayer | null;
  session: Session;
  resolution: Resolution;
  blur: Switch;
  statistics: Switch;
  view: { readonly inside: boolean; toggle: () => void };
  distance: { readonly value: number; set: (distance: number) => void };
  handling: { readonly value: Handling; set: (handling: Handling) => void };
}

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const all = <T extends HTMLElement>(selector: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(selector));
const radiosOf = (name: string) => all<HTMLInputElement>(`input[name="${name}"]`);
const chosen = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value;
const isRadio = (element: unknown): element is HTMLInputElement & { type: 'radio' } => element instanceof HTMLInputElement && element.type === 'radio';
const visible = (element: HTMLElement) => element.offsetParent !== null;

/**
 * The settings: categories on one side, the rows of one of them on the other. A row is made of plain radio buttons or of a
 * slider, whose owners listen to them; the switches and the arrows are only another way of drawing and pressing them.
 */
export class Settings {
  private readonly root = $('settings');
  private readonly body = $('settings-body');
  private readonly tabs = all('#settings-tabs [role="tab"]');
  private readonly panels = all('#settings-body .panel');
  private readonly range = $<HTMLInputElement>('view-distance');
  /** Settings that also change elsewhere: read again each time they are shown. */
  private readonly synced: (() => void)[] = [];
  private applying = false; // a profile is being laid down

  constructor(private readonly options: SettingsOptions) {
    const { audio, player, resolution, blur, statistics, view, handling } = options;
    this.volume('truck-volume', () => audio.volume, (volume) => audio.setVolume(volume));
    if (player) this.volume('music-volume', () => player.volume, (volume) => player.setVolume(volume));
    $('music-row').hidden = !player;
    this.sight();
    this.choice('resolution', () => resolution.choice, (value) => resolution.set(value as ResolutionChoice));
    this.choice('speed-blur', () => (blur.enabled ? 'on' : 'off'), (value) => blur.set(value === 'on'));
    this.choice('statistics', () => (statistics.enabled ? 'on' : 'off'), (value) => statistics.set(value === 'on'));
    this.choice('handling', () => handling.value, (value) => handling.set(value as Handling));
    this.choice('view', () => (view.inside ? 'inside' : 'outside'), (value) => { if ((value === 'inside') !== view.inside) view.toggle(); });
    this.profiles();
    this.labs();

    for (const row of all('.choice', this.root)) this.arrows(row);
    for (const tab of this.tabs) tab.addEventListener('click', () => this.open(tab));
    $('settings-reset').addEventListener('click', () => this.reset());
    this.root.addEventListener('click', ({ target }) => {
      // Those of the radio buttons themselves are the browser's own way of choosing.
      if (target instanceof HTMLInputElement || !(target instanceof Element)) return;
      const row = target.closest<HTMLElement>('.toggle, .choice');
      if (row) this.step(row, target.closest('.previous') ? -1 : 1);
    });
    for (const event of ['focusin', 'pointerdown', 'pointerover', 'change'] as const) this.root.addEventListener(event, (e) => {
      if (e.target instanceof Element) this.explain(e.target.closest<HTMLElement>('.row'));
    });
    this.body.addEventListener('pointerleave', () => this.explain((document.activeElement as HTMLElement | null)?.closest<HTMLElement>('.row') ?? null));
  }

  /** They appear, on the category left last time. */
  show(): void {
    for (const sync of this.synced) sync();
    this.recognize();
    this.writePace();
    this.open(this.tab);
    this.tab.focus({ preventScroll: true });
  }

  private get tab(): HTMLElement {
    return this.tabs.find((tab) => tab.ariaSelected === 'true')!;
  }

  private open(tab: HTMLElement): void {
    for (const [k, one] of this.tabs.entries()) {
      one.ariaSelected = String(one === tab);
      one.tabIndex = one === tab ? 0 : -1;
      this.panels[k].hidden = one !== tab;
    }
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    $('settings-name').textContent = tab.textContent;
    this.body.scrollTop = 0;
    $('settings-reset').hidden = !this.resettable.length;
    this.explain(null);
  }

  // --- Moving around -----------------------------------------------------------------------------------------------------

  /** What the arrows reach in the category shown. */
  private controls(): HTMLElement[] {
    const panel = this.panels.find((one) => !one.hidden)!;
    return [...all('input, a', panel).filter((e) => visible(e) && !(isRadio(e) && !e.checked)), $('settings-reset')].filter(visible);
  }

  /** The categories stand in a column, or in a line on a small screen. */
  private get column(): boolean {
    return getComputedStyle($('settings-tabs')).flexDirection === 'column';
  }

  /** Up and down, from the keyboard or the gamepad. */
  move(step: number): void {
    const now = document.activeElement as HTMLElement, controls = this.controls(), at = controls.indexOf(now), back = this.root.querySelector<HTMLElement>('.back')!;
    if (now.matches('#panel-labs a')) this.focus(this.beside(now, step) ?? (step < 0 ? this.tab : back));
    else if (at >= 0) this.focus(controls[at + step] ?? (step < 0 ? this.tab : back));
    else if (now === back) this.focus(step < 0 ? this.tab : this.column ? this.tabs[0] : controls[0]);
    else if (this.column) this.turn(step);
    else this.focus(step > 0 ? controls[0] : back);
  }

  /** Left and right: another value, or from the categories into the rows. */
  change(step: number): void {
    const now = document.activeElement;
    if (now instanceof HTMLInputElement && this.root.contains(now)) {
      if (isRadio(now)) this.step(now.closest<HTMLElement>('[role="radiogroup"]')!, step);
      else {
        if (step > 0) now.stepUp(); else now.stepDown(); // += would be rounded back on a coarse step
        now.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } else if (now instanceof HTMLAnchorElement) {
      const controls = this.controls(), next = controls[controls.indexOf(now) + step];
      if (next || step < 0) this.focus(next ?? this.tab);
    } else if (now === this.tab) {
      if (!this.column) this.turn(step);
      else if (step > 0) this.focus(this.controls()[0]);
    }
  }

  /** The nearest card of the line above or below. */
  private beside(card: HTMLElement, step: number): HTMLElement | undefined {
    const from = card.getBoundingClientRect(), far = (e: HTMLElement) => { const box = e.getBoundingClientRect(); return Math.abs(box.top - from.top) * 100 + Math.abs(box.left - from.left); };
    return this.controls().filter((e) => (e.getBoundingClientRect().top - from.top) * step > 1).sort((a, b) => far(a) - far(b))[0];
  }

  /** Another category, from wherever one is. */
  turn(step: number): void {
    const { tabs } = this, next = tabs[(tabs.indexOf(this.tab) + step + tabs.length) % tabs.length];
    this.open(next);
    this.focus(next);
  }

  /** The button of the gamepad that presses. */
  confirm(): void {
    const now = document.activeElement as HTMLElement | null;
    if (!now || !this.root.contains(now)) return;
    if (now === this.tab) this.focus(this.controls()[0]);
    else if (isRadio(now)) { const row = now.closest<HTMLElement>('.row'); if (row) this.step(row, 1); }
    else now.click();
  }

  /** The keyboard. */
  key(e: KeyboardEvent): void {
    const { code } = e, radio = isRadio(e.target), range = e.target instanceof HTMLInputElement && !radio;
    if (code === 'ArrowDown' || code === 'ArrowUp') this.move(code === 'ArrowDown' ? 1 : -1);
    else if ((code === 'ArrowLeft' || code === 'ArrowRight') && !range) this.change(code === 'ArrowRight' ? 1 : -1);
    else if ((code === 'PageDown' || code === 'PageUp') && !range) this.turn(code === 'PageDown' ? 1 : -1);
    else if ((code === 'Enter' || code === 'Space') && radio) { if (!e.repeat) this.confirm(); }
    else return;
    e.preventDefault();
  }

  private focus(element: HTMLElement | undefined): void {
    element?.focus({ focusVisible: true, preventScroll: true } as FocusOptions);
    (element?.closest('.row, .cards label') ?? element)?.scrollIntoView({ block: 'nearest' });
  }

  // --- Rows ----------------------------------------------------------------------------------------------------------------

  /** The next value, around the end. */
  private step(row: HTMLElement, step: number): void {
    const group = all<HTMLInputElement>('input', row).filter((radio) => !radio.disabled), at = group.findIndex((radio) => radio.checked);
    const other = group[at < 0 ? 0 : (at + step + group.length) % group.length];
    other.click();
    this.focus(group.find((radio) => radio.checked));
  }

  private arrows(row: HTMLElement): void {
    const make = (side: 'previous' | 'next', path: string) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = side;
      button.tabIndex = -1;
      button.ariaHidden = 'true'; // the radio buttons already say it all
      button.innerHTML = `<svg viewBox="0 0 10 16"><path d="${path}" /></svg>`;
      return button;
    };
    const values = row.querySelector('.values')!;
    values.prepend(make('previous', 'M8 2L2 8L8 14'));
    values.append(make('next', 'M2 2L8 8L2 14'));
  }

  /** The pages apart from the game: each one opens in its place. */
  private labs(): void {
    for (const name of new Set(LABS.map((lab) => lab.group))) {
      const title = document.createElement('h4'), cards = document.createElement('div');
      title.textContent = name;
      cards.className = 'cards';
      for (const lab of LABS.filter((one) => one.group === name)) {
        const link = document.createElement('a'), img = document.createElement('img'), text = document.createElement('span');
        link.href = addressOf(lab);
        Object.assign(img, { loading: 'lazy', alt: '', width: 960, height: 540, src: pictureOf(lab) }); // `loading` first: nothing is fetched while the category is closed
        text.textContent = lab.name;
        link.append(img, text);
        cards.append(link);
      }
      $('panel-labs').append(title, cards);
    }
  }

  private choice(name: string, read: () => string, write: (value: string) => void): void {
    for (const radio of radiosOf(name)) {
      radio.checked = radio.value === read();
      this.synced.push(() => { radio.checked = radio.value === read(); });
      radio.addEventListener('change', () => { if (radio.checked) write(radio.value); });
    }
  }

  private volume(id: string, read: () => number, write: (value: number) => void): void {
    const input = $<HTMLInputElement>(id);
    this.synced.push(() => { input.valueAsNumber = read() * 10; this.fill(input, `${input.valueAsNumber * 10} %`); });
    input.addEventListener('input', () => { write(input.valueAsNumber / 10); this.fill(input, `${input.valueAsNumber * 10} %`); });
  }

  private sight(): void {
    const { range, options: { distance } } = this, { min, max, step } = VIEW_DISTANCES;
    const draw = () => this.fill(range, `${range.valueAsNumber.toLocaleString('fr-FR')} m`);
    Object.assign(range, { min: String(min), max: String(max), step: String(step) });
    this.synced.push(() => { range.valueAsNumber = distance.value; draw(); });
    range.addEventListener('input', () => { distance.set(range.valueAsNumber); draw(); });
  }

  private fill(input: HTMLInputElement, text: string): void {
    const [min, max] = [Number(input.min), Number(input.max)];
    input.style.setProperty('--value', `${((input.valueAsNumber - min) / (max - min)) * 100}%`);
    input.setAttribute('aria-valuetext', text);
    setText($(`${input.id}-value`), text);
  }

  /** What the words of a row cannot say. */
  private explain(row: HTMLElement | null): void {
    setText($('settings-note'), row?.querySelector<HTMLElement>('input:checked')?.dataset.help ?? row?.dataset.help ?? (this.tab.id === 'tab-set-labs' && document.body.classList.contains('paused') ? 'Ouvrir un laboratoire quitte la partie en cours.' : ''));
  }

  // --- Graphics --------------------------------------------------------------------------------------------------------------

  private profiles(): void {
    for (const radio of radiosOf('graphics')) radio.addEventListener('change', () => { if (radio.checked) this.apply(radio.value); });
    const changed = () => {
      if (this.applying) return;
      this.recognize();
      this.options.session.forgetPace();
      this.writePace();
    };
    this.range.addEventListener('input', changed);
    for (const name of ['resolution', 'landscape', 'speed-blur']) for (const radio of radiosOf(name)) radio.addEventListener('change', changed);
  }

  private apply(name: string): void {
    const wanted = PROFILES[name];
    if (!wanted) return;
    this.applying = true;
    for (const [group, value] of [['resolution', wanted.resolution], ['landscape', wanted.landscape], ['speed-blur', wanted.blur]]) {
      const radio = radiosOf(group).find((one) => one.value === value)!;
      if (!radio.checked) radio.click();
    }
    if (this.range.valueAsNumber !== wanted.distance) {
      this.range.valueAsNumber = wanted.distance;
      this.range.dispatchEvent(new Event('input', { bubbles: true }));
    }
    this.applying = false;
    this.recognize();
    this.options.session.forgetPace();
    this.writePace();
  }

  /** Which profile the four settings make. « Personnalisé » is a statement, not a choice. */
  private recognize(): void {
    const now: Graphics = { resolution: chosen('resolution')!, distance: this.range.valueAsNumber, landscape: chosen('landscape')!, blur: chosen('speed-blur')! };
    const name = Object.keys(PROFILES).find((key) => (Object.keys(now) as (keyof Graphics)[]).every((part) => PROFILES[key][part] === now[part])) ?? 'custom';
    for (const radio of radiosOf('graphics')) {
      radio.checked = radio.value === name;
      if (radio.value === 'custom') radio.disabled = name !== 'custom';
    }
  }

  private writePace(): void {
    const { pace } = this.options.session, line = $('pace');
    setHidden(line, pace === null);
    if (pace !== null) setText(line, `${pace} images par seconde en conduite.${pace < SLOW && chosen('graphics') !== 'smooth' ? ' Le profil Fluidité est conseillé sur cet appareil.' : ''}`);
  }

  // --- As at first ------------------------------------------------------------------------------------------------------------

  private get resettable(): HTMLElement[] {
    return all('[data-default]', this.panels.find((one) => !one.hidden)!).filter(visible);
  }

  private reset(): void {
    for (const row of this.resettable) {
      const value = row.dataset.default!, range = row.querySelector<HTMLInputElement>('input[type="range"]');
      if (range) {
        range.value = value;
        range.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        const radio = all<HTMLInputElement>('input', row).find((one) => one.value === value)!;
        if (!radio.checked) radio.click();
      }
    }
  }
}
