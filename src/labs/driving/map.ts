import type { Part } from '../contract';
import type { Stage } from '../stage';
import { brineAt, height, LAND, ROADS, TRACKS, type Sample } from './land';
import { lineOf, type Course } from './rounds';

const WIDE = 528, TALL = 320, STEP = 12.2, X = 2960, Z = 2150; // points, m between two of them, left edge and top edge of the picture
const BONE = '#f2efe6', AMBER = '#e9a34b', GRAPHITE = '#181c20';
const at = (x: number, z: number): [number, number] => [(X - x) / STEP, (Z - z) / STEP];

/** The country, drawn once; over it the way to follow, the shortcuts, and who drives. */
export class Chart implements Part {
  private readonly root = document.createElement('div');
  private readonly ground = document.createElement('canvas');
  private readonly over = document.createElement('canvas');
  private readonly ink: CanvasRenderingContext2D;
  private wait = 0;
  private leg: Course['legs'][number] | undefined;
  private safe: Sample[] = [];
  private risky: Sample[] = [];

  constructor(private readonly stage: Stage, private readonly course: () => { course: Course; next: number }) {
    this.root.id = 'chart';
    for (const one of [this.ground, this.over]) { one.width = WIDE; one.height = TALL; this.root.append(one); }
    this.ink = this.over.getContext('2d')!;
    const c = this.ground.getContext('2d')!, image = c.createImageData(WIDE, TALL);
    for (let j = 0; j < TALL; j++) for (let i = 0; i < WIDE; i++) {
      const x = X - (i + 0.5) * STEP, z = Z - (j + 0.5) * STEP, h = height(x, z), light = Math.max(0.55, Math.min(1.35, 1 + (height(x + 9, z) - h + (h - height(x, z + 9))) * 0.035)), { salt = 0 } = LAND.surface!(x, z), wet = salt > 0 ? brineAt(x, z) : 0;
      const tone = [176 + h * 0.18 + salt * 52, 116 + h * 0.24 + salt * 92, 76 + h * 0.26 + salt * 118];
      for (let k = 0; k < 3; k++) image.data[(j * WIDE + i) * 4 + k] = (tone[k] + ([92, 142, 134][k] - tone[k]) * wet) * light;
      image.data[(j * WIDE + i) * 4 + 3] = 255;
    }
    c.putImageData(image, 0, 0);
    c.setLineDash([5, 5]);
    for (const line of Object.values(TRACKS)) this.trace(c, line, 'rgb(70 38 22 / 0.8)', 2.5);
    c.setLineDash([]);
    for (const line of Object.values(ROADS)) this.trace(c, line, GRAPHITE, 3.5);
    document.body.append(this.root);
  }

  private trace(c: CanvasRenderingContext2D, line: Sample[], color: string, width: number): void {
    c.beginPath();
    for (const p of line) c.lineTo(...at(p.x, p.z));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = c.lineJoin = 'round';
    c.stroke();
  }

  update(dt: number): void {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.1;
    const { ink: c, stage: { focus, hero, vehicle } } = this, { course, next } = this.course(), leg = course.legs[next];
    c.clearRect(0, 0, WIDE, TALL);
    if (leg !== this.leg) { this.leg = leg; this.safe = leg ? lineOf(leg.safe) : []; this.risky = leg?.risky ? lineOf(leg.risky) : []; }
    this.trace(c, this.safe, AMBER, 6);
    c.setLineDash([9, 9]);
    this.trace(c, this.risky, '#ff7a5c', 5);
    c.setLineDash([]);
    c.font = '700 21px "Barlow Condensed", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const last = new Map(course.stops.map((stop, i) => [stop.name, i]));
    course.stops.forEach((stop, i) => {
      if (last.get(stop.name) !== i && i < next) return;
      const [x, y] = at(stop.x, stop.z), now = i === next;
      c.beginPath();
      c.arc(x, y, now ? 15 : 12, 0, Math.PI * 2);
      c.fillStyle = i < next ? 'rgb(24 28 32 / 0.55)' : now ? AMBER : BONE;
      c.fill();
      c.fillStyle = i < next ? BONE : GRAPHITE;
      c.fillText(String(i + 1), x, y + 1);
    });
    const [x, y] = at(focus.x, focus.z);
    c.save();
    c.translate(x, y);
    c.rotate(-(hero.out ? hero.heading : vehicle.drawnHeading));
    c.beginPath();
    c.moveTo(0, -16); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath();
    c.fillStyle = BONE;
    c.strokeStyle = GRAPHITE;
    c.lineWidth = 4;
    c.stroke();
    c.fill();
    c.restore();
  }
  dispose(): void { this.root.remove(); }
}
