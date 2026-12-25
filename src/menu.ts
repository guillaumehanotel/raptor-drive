import type { GameAudio } from './audio';
import type { Carousel } from './carousel';
import type { XboxPad } from './gamepad';
import { clock } from './hud';
import type { RadioPlayer } from './radio/player';
import { VIEW_DISTANCES } from './terrain';
import type { Resolution, ResolutionChoice } from './resolution';
import type { Regions } from './regions';
import type { Handling } from './handling';

const SOFT = 0.45; // share of the radio volume while nothing happens
const DEPARTURE = { time: 3, arrival: 2.1 }; // s: the camera travels, the HUD and the pedals come a little earlier
const RETURN_TIME = 1.6; // s, the same trip backward
const PLACE_REFRESH = 0.5; // s

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
type Panel = 'entries' | 'settings' | 'credits';

/** The title screen, laid over the running game. */
export class Menu {
  /** 0 = parked behind the menu, 1 = the normal view. */
  progress = 0;
  /** The player drives. */
  started = false;
  private waiting = false; // for the chosen vehicle
  private deaf = 0; // ms, until when Escape is the one already heard
  private eager = false; // "Mode Libre" was pressed meanwhile
  private opened = false;
  private leaving = -1; // s since "Mode Libre", -1 = still in the menu
  private played = false;
  private panel: Panel = 'entries';
  private wait = 0;

  constructor(
    private readonly pad: XboxPad,
    private readonly carousel: Carousel,
    private readonly regions: Regions,
    private readonly player: RadioPlayer | null,
    audio: GameAudio,
    view: { inside: boolean; toggle: () => void },
    distance: { value: number; set: (distance: number) => void },
    resolution: Resolution,
    blur: { enabled: boolean; set: (enabled: boolean) => void },
    statistics: { enabled: boolean; set: (enabled: boolean) => void },
    handling: { value: Handling; set: (handling: Handling) => void },
    private readonly onLeave: () => void,
    private readonly onArrive: () => void,
    private readonly onReturn: () => void,
  ) {
    $('play').addEventListener('click', () => this.play());
    $('home-button').addEventListener('click', () => this.pause());
    $('open-settings').addEventListener('click', () => this.show('settings'));
    $('open-credits').addEventListener('click', () => this.show('credits'));
    for (const back of Array.from(document.querySelectorAll('#menu .back'))) back.addEventListener('click', () => this.show('entries'));

    const slider = (id: string, value: number, change: (value: number) => void) => {
      const input = $<HTMLInputElement>(id);
      input.valueAsNumber = value * 10;
      const draw = () => input.style.setProperty('--value', `${input.valueAsNumber * 10}%`);
      draw();
      input.addEventListener('input', () => { change(input.valueAsNumber / 10); draw(); });
    };
    slider('truck-volume', audio.volume, (volume) => audio.setVolume(volume));
    if (player) slider('music-volume', player.volume, (volume) => player.setVolume(volume));
    $('music-row').hidden = !player;
    const range = $<HTMLInputElement>('view-distance');
    const { min, max, step } = VIEW_DISTANCES;
    Object.assign(range, { min: String(min), max: String(max), step: String(step) });
    range.valueAsNumber = distance.value;
    const drawRange = () => {
      range.style.setProperty('--value', `${((range.valueAsNumber - min) / (max - min)) * 100}%`);
      $('view-distance-value').textContent = `${range.valueAsNumber.toLocaleString('fr-FR')} m`;
    };
    drawRange();
    range.addEventListener('input', () => { distance.set(range.valueAsNumber); drawRange(); });
    for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>('input[name="resolution"]'))) {
      radio.checked = radio.value === resolution.choice;
      radio.addEventListener('change', () => { if (radio.checked) resolution.set(radio.value as ResolutionChoice); });
    }
    for (const [name, choice] of [['speed-blur', blur], ['statistics', statistics]] as const) for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`))) {
      radio.checked = (radio.value === 'on') === choice.enabled;
      radio.addEventListener('change', () => { if (radio.checked) choice.set(radio.value === 'on'); });
    }
    for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>('input[name="handling"]'))) {
      radio.checked = radio.value === handling.value;
      radio.addEventListener('change', () => { if (radio.checked) handling.set(radio.value as Handling); });
    }
    for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>('input[name="view"]'))) {
      radio.checked = (radio.value === 'inside') === view.inside;
      radio.addEventListener('change', () => { if ((radio.value === 'inside') !== view.inside) view.toggle(); });
    }

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (!e.repeat && performance.now() > this.deaf) this.pause();
        return;
      }
      if (this.leaving >= 0) return;
      if ((e.code === 'ArrowDown' || e.code === 'ArrowUp') && !(e.target as HTMLElement).matches?.('input[type="radio"]')) {
        e.preventDefault(); // a slider moves with left and right only
        this.move(e.code === 'ArrowDown' ? 1 : -1);
      } else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && this.canChoose) {
        e.preventDefault();
        this.carousel.step(e.code === 'ArrowRight' ? 1 : -1);
      }
    });
  }

  /** The desert is loaded. */
  open(): void {
    this.opened = true;
    this.player?.setSoftness(SOFT);
    this.show('entries');
  }

  /** From « Mode Libre » to the end of the camera move. */
  get departing(): boolean {
    return this.leaving >= 0 && this.progress < 1;
  }

  get canPreload() {
    return this.opened && !this.started && !this.waiting && this.leaving < 0;
  }

  get canChoose(): boolean {
    return this.opened && !this.started && this.leaving < 0 && this.panel === 'entries';
  }

  /** A chosen vehicle is still loading. */
  get switching(): boolean {
    return this.waiting;
  }

  /** The player asked to leave: the vehicle should be in place at once. */
  get hurried(): boolean {
    return this.eager;
  }

  await(): void {
    this.waiting = true;
    this.hurry(false); // another choice: the player is still browsing
  }

  /** The chosen vehicle is there, or could not be loaded. */
  settle(ready: boolean): void {
    const leave = this.eager && ready;
    this.waiting = false;
    this.hurry(false);
    if (leave) this.play();
  }

  private hurry(eager: boolean): void {
    this.eager = eager;
    $('play').ariaBusy = String(eager);
  }

  play(): void {
    if (this.leaving >= 0) return;
    if (this.waiting) return this.hurry(true);
    this.leaving = this.progress * DEPARTURE.time; // the camera may still be on its way back
    $('menu').hidden = true;
    (document.activeElement as HTMLElement | null)?.blur();
    this.onLeave();
  }

  /** Escape, or the menu button of a gamepad: to the title screen, back to its entries, then back to the road. */
  private pause(): void {
    if (this.started) this.comeBack();
    else if (this.leaving >= 0) return;
    else if (this.panel === 'entries' && this.played) this.play();
    else this.show('entries');
  }

  /** The Escape key, told by the browser in another way. It may also send the key itself. */
  interrupt(): void {
    if (!this.started) return;
    this.deaf = performance.now() + 300;
    this.comeBack();
  }

  /** From the road to the title screen: the truck stops where it is. */
  private comeBack(): void {
    this.started = false;
    this.leaving = -1;
    this.wait = 0;
    this.player?.setSoftness(SOFT);
    document.body.classList.remove('arriving');
    document.body.classList.add('menu');
    $('menu').hidden = false;
    this.show('entries');
    this.onReturn();
  }

  /** Once per drawn frame. */
  update(x: number, z: number, hour: number, dt: number): void {
    // The wheel of radio stations closes first.
    if (this.pad.menu.pause && !this.pad.radio) return this.pause();
    if (this.progress >= 1 && this.started) return;
    if (this.leaving >= 0) {
      this.leaving += dt;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.progress = still ? 1 : Math.min(1, this.leaving / DEPARTURE.time);
      if (!this.started && (still || this.leaving >= DEPARTURE.arrival)) this.arrive();
      return;
    }
    if (this.progress > 0) this.progress = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(0, this.progress - dt / RETURN_TIME);
    const { menu } = this.pad;
    if (menu.move) this.move(menu.move);
    const sideways = menu.change || menu.page;
    if (sideways && this.canChoose) this.carousel.step(sideways);
    else if (menu.change) this.change(menu.change);
    if (menu.confirm) this.focused()?.click();
    if (menu.back) this.show('entries');
    if ((this.wait -= dt) > 0) return;
    this.wait = PLACE_REFRESH;
    $('menu-region').textContent = this.regions.at(x, z);
    $('menu-hour').textContent = clock(hour);
  }

  private arrive(): void {
    this.started = this.played = true;
    this.player?.setSoftness(1);
    document.body.classList.remove('menu');
    document.body.classList.add('arriving');
    setTimeout(() => document.body.classList.remove('arriving'), 1000);
    this.onArrive();
  }

  private show(panel: Panel): void {
    const from = this.panel;
    this.panel = panel;
    for (const id of ['entries', 'settings', 'credits']) $(id).hidden = id !== panel;
    $('garage').hidden = panel !== 'entries';
    // Back on the entry that was opened.
    const target = panel === 'entries' && from !== 'entries' ? $(`open-${from}`) : this.choices()[0];
    target?.focus({ preventScroll: true });
  }

  private choices(): HTMLElement[] {
    return Array.from($(this.panel).querySelectorAll<HTMLElement>('button, a, input'))
      .filter((e) => e.offsetParent && !e.matches(':disabled') && !(e instanceof HTMLInputElement && e.type === 'radio' && !e.checked));
  }

  private focused(): HTMLElement | undefined {
    return this.choices().find((e) => e === document.activeElement);
  }

  private move(step: number): void {
    const choices = this.choices();
    const now = choices.indexOf(document.activeElement as HTMLElement);
    choices[now < 0 ? 0 : (now + step + choices.length) % choices.length]?.focus({ focusVisible: true } as FocusOptions);
  }

  /** Left and right on a gamepad. */
  private change(step: number): void {
    const input = this.focused();
    if (!(input instanceof HTMLInputElement)) return;
    if (input.type === 'range') {
      if (step > 0) input.stepUp(); else input.stepDown(); // += would be rounded back on a coarse step
      input.dispatchEvent(new Event('input'));
    } else {
      const group = Array.from(document.querySelectorAll<HTMLInputElement>(`input[name="${input.name}"]`));
      const other = group[(group.indexOf(input) + step + group.length) % group.length];
      other.click();
      other.focus({ focusVisible: true } as FocusOptions);
    }
  }
}
