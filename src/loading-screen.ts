import { tell } from './loading-lines';

const element = (id: string) => document.getElementById(id);

/**
 * Share of the bar each kind of work takes, from its measured duration: on a first visit, and once the
 * browser keeps the models. The rest comes with the first images.
 */
const SHARES = {
  download: { first: 0.5, next: 0.2 },
  terrain: { first: 0.18, next: 0.42 },
  materials: { first: 0.1, next: 0.05 },
  display: { first: 0.2, next: 0.31 },
};
type Work = keyof typeof SHARES;

const steps: Step[] = [];
// Names and figures of the steps, for whoever measures the game.
const details = new URLSearchParams(location.search).has('perf') ? element('loading-details') : null;

/** Something the player waits for. All of them move the same bar. */
export class Step {
  private readonly row = document.createElement('li');
  private amount = 0;
  private total = 0;
  private over = false;
  private kept = 0;

  constructor(readonly work: Work, private readonly label: string, private readonly format: (amount: number, total: number) => string) {
    steps.push(this);
    details?.append(this.row);
    this.show();
  }

  expect(total: number): void {
    this.total += total;
    this.show();
  }

  /** `kept`: the browser had it, the network was not needed. */
  add(amount: number, kept = false): void {
    if (kept) this.kept += amount;
    this.set(this.amount + amount);
  }

  set(amount: number, total = this.total): void {
    [this.amount, this.total] = [Math.min(amount, total), total];
    this.show();
    bar.aim(progress());
  }

  done(): void {
    this.over = true;
    this.set(this.total);
  }

  /** The game does without it. */
  fail(): void {
    console.warn('Not loaded:', this.label);
    this.done();
    this.row.textContent = `${this.label} · indisponible`;
  }

  /** 0..1 over the steps of one kind. */
  static share(work: Work): number {
    const same = steps.filter((step) => step.work === work);
    if (same.every((step) => step.over)) return 1;
    const total = same.reduce((sum, step) => sum + step.total, 0);
    return total ? same.reduce((sum, step) => sum + step.amount, 0) / total : 0;
  }

  /** 0..1 of the bytes received so far that did not come from the network. */
  static get known(): number {
    const received = steps.filter((step) => step.work === 'download');
    return received.reduce((sum, step) => sum + step.kept, 0) / (received.reduce((sum, step) => sum + step.amount, 0) || 1);
  }

  private show(): void {
    if (details) this.row.textContent = `${this.label}${this.total ? ` · ${this.format(this.amount, this.total)}` : ''}`;
  }
}

function progress(): number {
  const { known } = Step;
  return (Object.keys(SHARES) as Work[]).reduce((sum, work) => {
    const { first, next } = SHARES[work];
    return sum + (first + (next - first) * known) * Step.share(work);
  }, 0);
}

/** The line at the bottom of the screen and its figure. Never goes back. */
class Bar {
  private target = 0;
  private shown = 0;
  private drawing = false;
  private readonly line = element('loading-bar');
  private readonly figure = element('loading-percent');

  aim(value: number): void {
    if (value <= this.target) return;
    this.target = value;
    // A transition of the browser: it goes on while the game keeps the processor busy.
    this.line?.style.setProperty('--done', String(value));
    if (!this.drawing) this.draw();
  }

  /** Everything is there: no figure may lag behind. */
  finish(): void {
    this.aim(1);
    this.shown = 1;
    this.write();
  }

  private readonly draw = () => {
    this.shown += (this.target - this.shown) * 0.2;
    if (this.target - this.shown < 0.004) this.shown = this.target;
    this.write();
    this.drawing = this.shown < this.target;
    if (this.drawing) requestAnimationFrame(this.draw);
  };

  private write(): void {
    const percent = Math.floor(this.shown * 100 + 1e-6);
    if (this.figure) this.figure.textContent = `${percent} %`;
    if (this.line) this.line.ariaValueNow = String(percent);
  }
}
const bar = new Bar();

const text = element('loading-text');
const hush = text ? tell(text) : () => {};

/** The first images are ready: fade to the desert, while the title glides to its place in the menu that `open` shows. */
export function reveal(open: () => void): void {
  const titles = ['logo', 'motto'].map((id) => element(id)!);
  const before = titles.map((title) => title.getBoundingClientRect().top);
  bar.finish();
  hush();
  element('loading')!.classList.add('hidden');
  open();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  titles.forEach((title, i) => title.animate(
    { translate: [`0 ${before[i] - title.getBoundingClientRect().top}px`, '0 0'] },
    { duration: 500, easing: 'cubic-bezier(0.3, 0, 0.1, 1)' },
  ));
  for (const id of ['entries', 'garage']) element(id)!.animate({ opacity: [0, 0, 1] }, { duration: 500 });
}

export function failLoading(message: string): void {
  hush();
  element('loading')!.classList.add('failed');
  text!.textContent = `Erreur : ${message}`;
}

const decimal = (n: number) => (n / 1e6).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const megabytes = (amount: number, total: number) => `${decimal(amount)} / ${decimal(total)} Mo`;
export const count = (unit: string) => (amount: number, total: number) =>
  `${Math.floor(amount).toLocaleString('fr-FR')} / ${total.toLocaleString('fr-FR')} ${unit}`;
