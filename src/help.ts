import type { XboxPad } from './gamepad';

type State = 'compact' | 'full' | 'hidden';
const NEXT: Record<State, State> = { compact: 'full', full: 'hidden', hidden: 'compact' };
const STORAGE_KEY = 'raptor-drive:help';
const WHEEL_TIME = 250; // ms, a notch of the wheel has no release

/** The controls: the essential ones, all of them, or nothing. The keys light up as they are pressed. */
export class Help {
  private state: State;
  private readonly root = document.querySelector<HTMLElement>('#help')!;
  /** Codes of the keys and mouse buttons held, as written in `data-key`. */
  private readonly down = new Set<string>();
  private readonly keys = Array.from(this.root.querySelectorAll<HTMLElement>('[data-key]'), (element) => ({
    element, codes: element.dataset.key!.split(' '), lit: false,
  }));
  private wheelTimer = 0;

  constructor() {
    const stored = localStorage.getItem(STORAGE_KEY);
    this.state = stored && stored in NEXT ? (stored as State) : 'compact';
    this.show();
    for (const button of Array.from(this.root.querySelectorAll('button'))) {
      // A focused button would be pressed again by the space bar, which is the handbrake.
      button.addEventListener('click', () => { this.toggle(); button.blur(); });
    }
    // Capture: the game stops some of these events before they bubble up.
    window.addEventListener('keydown', (e) => this.down.add(e.code), true);
    window.addEventListener('keyup', (e) => this.down.delete(e.code), true);
    window.addEventListener('pointerdown', (e) => { if (e.button === 1) this.down.add('MiddleClick'); }, true);
    for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, () => this.down.delete('MiddleClick'), true);
    window.addEventListener('wheel', () => {
      this.down.add('Wheel');
      clearTimeout(this.wheelTimer);
      this.wheelTimer = window.setTimeout(() => this.down.delete('Wheel'), WHEEL_TIME);
    }, { capture: true, passive: true });
    window.addEventListener('blur', () => this.down.clear());
  }

  get full(): boolean {
    return this.state === 'full';
  }

  toggle(): void {
    this.state = NEXT[this.state];
    localStorage.setItem(STORAGE_KEY, this.state);
    this.show();
  }

  /** Once per drawn frame. */
  update(pad: XboxPad): void {
    if (this.state === 'hidden') return;
    for (const key of this.keys) {
      const lit = key.codes.some((code) => this.down.has(code) || pad.held.has(code));
      if (lit === key.lit) continue;
      key.lit = lit;
      key.element.classList.toggle('lit', lit);
    }
  }

  private show(): void {
    this.root.dataset.state = this.state;
    for (const panel of Array.from(this.root.querySelectorAll<HTMLElement>('[data-panel]'))) panel.hidden = panel.dataset.panel !== this.state;
  }
}
