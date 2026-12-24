import { setText } from './svg';

const KEY = 'raptor-drive:frame-rate';
const REFRESH = 500; // ms
const RECENT = 4; // refreshes during which the longest image stays written: a freeze has to be readable

/** Images per second and the longest recent one, shown or hidden by a key. */
export class FrameRate {
  private readonly element = document.createElement('div');
  private count = 0;
  private spent = 0;
  private longest = 0;
  private readonly recent: number[] = [];

  constructor() {
    this.element.id = 'frame-rate';
    this.element.hidden = localStorage.getItem(KEY) !== 'on';
    document.body.append(this.element);
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyF' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      this.element.hidden = !this.element.hidden;
      localStorage.setItem(KEY, this.element.hidden ? 'off' : 'on');
    });
  }

  frame(ms: number): void {
    this.count++;
    this.spent += ms;
    this.longest = Math.max(this.longest, ms);
    if (this.spent < REFRESH) return;
    this.recent.push(this.longest);
    if (this.recent.length > RECENT) this.recent.shift();
    if (!this.element.hidden) setText(this.element, `${Math.round((this.count * 1000) / this.spent)} images/s · pire ${Math.round(Math.max(...this.recent))} ms`);
    this.count = this.spent = this.longest = 0;
  }
}
