import { BONE, GRAPHITE } from './palette';
import { drawPictogram, type Sight } from './pictograms';
import { type Kind, SITE_NAMES } from './atlas';
import { drawSite, drawUnknown } from './site-icons';
import { SUN } from './sun';

const WIDTH = 480;
const HEIGHT = 74;
const FIELD = 130; // degrees across the strip
const ICONS = 46; // px from the top
const LABEL_GAP = 8; // px between two labels
const AIMED = 6; // degrees from straight ahead: the place says its name
const LABELS: Record<number, string> = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' };
const DEG = 180 / Math.PI;

export interface Mark {
  sight: Sight | Kind | 'unknown';
  bearing: number; // degrees
  distance: number; // m
  pinned?: boolean; // stays on the edge of the strip when it is out of the field
}

/** Clockwise from north (-Z), in degrees, of a direction on the ground. */
export const bearing = (x: number, z: number): number => (Math.atan2(x, -z) * DEG + 360) % 360;

export const formatDistance = (m: number): string =>
  m < 995 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;

/** Heading strip: the sun, the start and the places in range slide along with the points. */
export class Compass {
  private readonly context: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = WIDTH * ratio;
    canvas.height = HEIGHT * ratio;
    this.context = canvas.getContext('2d')!;
    this.context.scale(ratio, ratio);
  }

  /** `sights` from the nearest to the farthest. */
  draw(heading: number, sights: Mark[]): void {
    const c = this.context;
    const at = (angle: number) => WIDTH / 2 + ((((angle - heading + 540) % 360) - 180) / FIELD) * WIDTH;
    const fade = (x: number) => Math.min(1, Math.max(0, (WIDTH / 2 - Math.abs(x - WIDTH / 2)) / 70));
    c.clearRect(0, 0, WIDTH, HEIGHT);
    c.textAlign = 'center';
    // The strip has almost no background: the shadow keeps it readable on a pale sky.
    c.shadowColor = 'rgb(0 0 0 / 0.55)';
    c.shadowBlur = 3;
    c.fillStyle = BONE;
    for (let angle = 0; angle < 360; angle += 5) {
      const x = at(angle);
      if (x < 0 || x > WIDTH) continue;
      const point = LABELS[angle];
      const label = point ?? (angle % 30 === 0 ? String(angle) : null);
      c.globalAlpha = fade(x) * (label ? 1 : 0.7);
      c.fillRect(x - 0.75, label ? 23 : 26, 1.5, label ? 10 : 5);
      if (!label) continue;
      c.font = `${point?.length === 1 ? '700 21px' : point ? '700 17px' : '600 14px'} "Barlow Condensed", sans-serif`;
      c.fillText(label, x, 17);
    }
    if (SUN.y > -0.02) this.sun(at(bearing(SUN.x, SUN.z)), fade);
    else this.moon(at(bearing(-SUN.x, -SUN.z)), fade);

    c.font = '600 14px "Barlow Condensed", sans-serif';
    const labelled: [number, number][] = [];
    const off = ({ bearing }: Mark) => Math.abs(((bearing - heading + 540) % 360) - 180);
    const aimed = sights.filter((mark) => mark.sight in SITE_NAMES && off(mark) < AIMED).sort((a, b) => off(a) - off(b))[0]?.bearing;
    const shown = sights
      .map((mark) => ({ ...mark, x: mark.pinned ? Math.min(WIDTH - 28, Math.max(28, at(mark.bearing))) : at(mark.bearing) }))
      .filter(({ x }) => x > 0 && x < WIDTH)
      .map((mark) => ({ ...mark, named: mark.sight in SITE_NAMES && mark.bearing === aimed }))
      .sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false) || Number(b.named) - Number(a.named)); // stable: then the nearest
    for (const { x, sight, distance, pinned, named } of shown) {
      if (sight === 'start') continue; // written under the name of the region
      const text = named ? `${SITE_NAMES[sight as Kind]} · ${formatDistance(distance)}` : formatDistance(distance);
      const half = c.measureText(text).width / 2 + LABEL_GAP / 2;
      if (labelled.some(([other, width]) => Math.abs(other - x) < width + half)) continue; // the first one keeps its label
      labelled.push([x, half]);
      c.globalAlpha = pinned ? 1 : fade(x);
      c.fillStyle = BONE;
      c.fillText(text, x, ICONS + 25);
    }
    c.shadowColor = 'transparent';
    for (const { x, sight, distance, pinned } of shown.reverse()) {
      c.globalAlpha = pinned ? 1 : fade(x);
      if (sight === 'start' || sight === 'goal' || sight === 'vehicle') drawPictogram(c, sight, x, ICONS, pinned ? 19 : 15);
      else {
        const size = Math.max(16, 21 - distance / 400); // it grows as it comes closer
        if (sight === 'unknown') drawUnknown(c, x, ICONS + 1.5, size);
        else drawSite(c, sight, x, ICONS + 1.5, size);
      }
    }

    // Straight ahead.
    c.globalAlpha = 1;
    c.beginPath();
    c.moveTo(WIDTH / 2, 28);
    c.lineTo(WIDTH / 2 + 6, 37);
    c.lineTo(WIDTH / 2 - 6, 37);
    c.closePath();
    c.lineWidth = 3;
    c.strokeStyle = GRAPHITE;
    c.stroke();
    c.fillStyle = BONE;
    c.fill();
  }

  private moon(x: number, fade: (x: number) => number): void {
    const c = this.context;
    c.globalAlpha = fade(x);
    c.fillStyle = '#cfdcf5';
    c.beginPath();
    c.arc(x, ICONS, 6.5, 0.25 * Math.PI, 1.55 * Math.PI);
    c.arc(x + 3.2, ICONS - 2.2, 5.2, 1.45 * Math.PI, 0.35 * Math.PI, true);
    c.fill();
  }

  private sun(x: number, fade: (x: number) => number): void {
    const c = this.context;
    c.globalAlpha = fade(x);
    c.fillStyle = c.strokeStyle = '#ffd98a';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const [dx, dy] = [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)];
      c.moveTo(x + dx * 5.5, ICONS + dy * 5.5);
      c.lineTo(x + dx * 8, ICONS + dy * 8);
    }
    c.stroke();
    c.beginPath();
    c.arc(x, ICONS, 3.8, 0, Math.PI * 2);
    c.fill();
  }
}
