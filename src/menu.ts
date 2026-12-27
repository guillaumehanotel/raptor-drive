import { showReleases } from './changelog';
import { checkUpdate, watchUpdates } from './update';
import type { Carousel } from './carousel';
import type { XboxPad } from './gamepad';
import { clock } from './hud';
import type { RadioPlayer } from './radio/player';
import type { Regions } from './regions';
import type { Settings } from './settings';

const SOFT = 0.45; // share of the radio volume while nothing happens
const DEPARTURE = { time: 3, arrival: 2.1 }; // s: the camera travels, the HUD and the pedals come a little earlier
const RETURN_TIME = 1.6; // s, the same trip backward
const PLACE_REFRESH = 0.5; // s

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const PANELS = ['entries', 'settings', 'credits', 'versions', 'pause'] as const;
type Panel = (typeof PANELS)[number];
/** The same keys as on the road, written beside the entries of the pause. The sound has its own, heard everywhere. */
const SHORTCUTS: Record<string, string> = { KeyP: 'pause-photo', KeyR: 'pause-reset', KeyH: 'pause-help', KeyV: 'pause-view' };

/** The title screen, laid over the running game. */
export class Menu {
  /** 0 = parked behind the menu, 1 = the normal view. */
  progress = 0;
  /** The player drives. */
  started = false;
  /** On the road, and everything stands still behind this menu. */
  paused = false;
  private waiting = false; // for the chosen vehicle
  private deaf = 0; // ms, until when Escape is the one already heard
  private eager = false; // "Mode Libre" was pressed meanwhile
  private opened = false;
  private leaving = -1; // s since "Mode Libre", -1 = still in the menu
  private played = false;
  private panel: Panel = 'entries';
  private refresh = 0; // s before the place is written again

  constructor(
    private readonly pad: XboxPad,
    private readonly carousel: Carousel,
    private readonly regions: Regions,
    private readonly player: RadioPlayer | null,
    private readonly settings: Settings,
    private readonly onLeave: () => void,
    private readonly onArrive: () => void,
    private readonly onReturn: () => void,
    private readonly onPause: (paused: boolean) => void,
  ) {
    $('play').addEventListener('click', () => this.play());
    for (const id of ['home-button', 'pause-home']) $(id).addEventListener('click', () => this.quit());
    $('continue').addEventListener('click', () => this.resume());
    $('pause-settings').addEventListener('click', () => this.show('settings'));
    $('open-settings').addEventListener('click', () => this.show('settings'));
    $('open-credits').addEventListener('click', () => this.show('credits'));
    $('open-versions').addEventListener('click', () => this.show('versions'));
    showReleases();
    watchUpdates();
    for (const back of Array.from(document.querySelectorAll('#menu .back'))) back.addEventListener('click', () => this.show(this.home));

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (!e.repeat && performance.now() > this.deaf) this.pause();
        return;
      }
      if (this.leaving >= 0 && !this.paused) return;
      if (this.panel === 'settings') return this.settings.key(e);
      if (this.paused && SHORTCUTS[e.code] && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (this.panel === 'pause') $(SHORTCUTS[e.code]).click();
      } else if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
        e.preventDefault();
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

  /** The panel the others go back to. */
  private get home(): Panel {
    return this.paused ? 'pause' : 'entries';
  }

  /** Escape, or the menu button of a gamepad: stops everything on the road; elsewhere, back to the first entries, then to the road. */
  private pause(): void {
    if (this.paused) {
      if (this.panel === 'pause') this.resume();
      else this.show('pause');
    } else if (this.started) this.hold();
    else if (this.leaving >= 0) return;
    else if (this.panel === 'entries' && this.played) this.play();
    else this.show('entries');
  }

  /** The Escape key, told by the browser in another way. It may also send the key itself. */
  interrupt(): void {
    if (!this.started || this.paused) return;
    this.deaf = performance.now() + 300;
    this.hold();
  }

  /** The game waits where it is. */
  hold(): void {
    if (!this.started || this.paused) return;
    this.paused = true;
    document.body.classList.add('paused');
    $('menu').hidden = false;
    this.show('pause');
    this.onPause(true);
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    document.body.classList.remove('paused');
    $('menu').hidden = true;
    (document.activeElement as HTMLElement | null)?.blur(); // the space bar is the handbrake
    this.onPause(false);
  }

  private quit(): void {
    this.resume();
    if (this.started) this.comeBack();
  }

  /** Once per image while the game waits, for the gamepad. */
  wait(): void {
    const { menu } = this.pad;
    if (menu.pause || (menu.back && this.panel === 'pause')) return this.pause();
    this.browse();
  }

  private browse(): void {
    const { menu } = this.pad;
    if (this.panel === 'settings') {
      if (menu.move) this.settings.move(menu.move);
      if (menu.change) this.settings.change(menu.change);
      else if (menu.page) this.settings.turn(menu.page);
      if (menu.confirm) (document.activeElement?.matches('#settings .back') ? this.show(this.home) : this.settings.confirm());
      else if (menu.back) this.show(this.home);
      return;
    }
    if (menu.move) this.move(menu.move);
    const sideways = menu.change || menu.page;
    if (sideways && this.canChoose) this.carousel.step(sideways);
    if (menu.confirm) this.focused()?.click();
    if (menu.back) this.show(this.home);
  }

  /** From the road to the title screen: the truck stops where it is. */
  private comeBack(): void {
    this.started = false;
    this.leaving = -1;
    this.refresh = 0;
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
    this.browse();
    if ((this.refresh -= dt) > 0) return;
    this.refresh = PLACE_REFRESH;
    this.locate(x, z, hour);
  }

  /** Writes where and when. */
  locate(x: number, z: number, hour: number): void {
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
    if (panel === 'entries') void checkUpdate();
    const from = this.panel;
    this.panel = panel;
    for (const id of PANELS) $(id).hidden = id !== panel;
    $('garage').hidden = panel !== 'entries';
    if (panel === 'settings') return this.settings.show();
    // Back on the entry that was opened.
    const opened = panel === 'entries' ? `open-${from}` : panel === 'pause' ? `pause-${from}` : '';
    const target = (opened && document.getElementById(opened)) || this.choices()[0];
    target?.focus({ preventScroll: true });
  }

  private choices(): HTMLElement[] {
    return Array.from($(this.panel).querySelectorAll<HTMLElement>('button, a, article')).filter((e) => e.offsetParent && !e.matches(':disabled'));
  }

  private focused(): HTMLElement | undefined {
    return this.choices().find((e) => e === document.activeElement);
  }

  private move(step: number): void {
    const choices = this.choices();
    const now = choices.indexOf(document.activeElement as HTMLElement);
    choices[now < 0 ? 0 : (now + step + choices.length) % choices.length]?.focus({ focusVisible: true } as FocusOptions);
  }
}
