import './course.css';

const said = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;

/** Time of a course and its record, at the top of the screen. */
export class Clock {
  time = 0;
  last = 0;
  best: number;
  stopped = true;
  private readonly box = document.createElement('div');
  private readonly now = document.createElement('b');
  private readonly record = document.createElement('span');

  constructor(private readonly key: string) {
    this.best = Number(localStorage.getItem(key)) || 0;
    this.box.className = 'course-clock';
    this.box.append(this.now, this.record);
    this.box.hidden = true;
    document.body.append(this.box);
  }
  reset(): void { this.time = 0; this.stopped = true; }
  go(): void { this.stopped = false; this.time = 0; }
  tick(dt: number): void { if (!this.stopped) this.time += dt; }
  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.last = this.time;
    if (!this.best || this.time < this.best) { this.best = this.time; localStorage.setItem(this.key, String(this.time)); }
  }
  draw(shown: boolean): void {
    if (this.box.hidden === shown) this.box.hidden = !shown;
    if (!shown) return;
    const text = said(this.time), record = this.best ? `Record ${said(this.best)}` : '';
    if (this.now.textContent !== text) this.now.textContent = text;
    if (this.record.textContent !== record) this.record.textContent = record;
  }
}
