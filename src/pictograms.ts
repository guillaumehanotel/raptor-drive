import { AMBER, BONE, GRAPHITE } from './palette';

export type Sight = 'start' | 'goal' | 'vehicle';

// Drawn in a 16 × 16 box centered on the origin.
const SHAPES: Record<Sight, Path2D> = {
  start: new Path2D('M-5 7V-7H-3L6 -3.5L-3 0V7Z'),
  vehicle: new Path2D('M-8 3.5V-0.5L-5.5 -1.2L-3.6 -5H1.6V-1.2H8V3.5H6.6A2.3 2.3 0 0 0 2 3.5H-2.2A2.3 2.3 0 0 0 -6.8 3.5ZM4.3 2.3A1.6 1.6 0 1 0 4.3 5.5A1.6 1.6 0 1 0 4.3 2.3ZM-4.5 2.3A1.6 1.6 0 1 0 -4.5 5.5A1.6 1.6 0 1 0 -4.5 2.3Z'),
  goal: new Path2D('M0 8C-4.5 2.5 -6 0.5 -6 -2A6 6 0 0 1 6 -2C6 0.5 4.5 2.5 0 8ZM0 -4.2A2.2 2.2 0 1 0 0 0.2A2.2 2.2 0 1 0 0 -4.2Z'),
};

export function drawPictogram(c: CanvasRenderingContext2D, sight: Sight, x: number, y: number, size: number): void {
  c.save();
  c.translate(x, y);
  c.scale(size / 16, size / 16);
  c.lineJoin = 'round';
  c.lineWidth = 3.5;
  c.strokeStyle = GRAPHITE;
  c.stroke(SHAPES[sight]);
  c.fillStyle = AMBER;
  c.fill(SHAPES[sight], 'evenodd');
  c.restore();
}

/** Pete seen from above: a hat, and where he goes. Upward, turned by the caller. */
const HAT = new Path2D('M0 -8L4 -3.6A5.4 5.4 0 1 1 -4 -3.6Z'), CROWN = new Path2D('M0 -2.2A2.4 2.4 0 1 0 0 2.6A2.4 2.4 0 1 0 0 -2.2Z');
export function drawPete(c: CanvasRenderingContext2D, size: number): void {
  c.save();
  c.scale(size / 16, size / 16);
  c.lineJoin = 'round';
  c.lineWidth = 3;
  c.strokeStyle = GRAPHITE;
  c.stroke(HAT);
  c.fillStyle = BONE;
  c.fill(HAT);
  c.fillStyle = GRAPHITE;
  c.fill(CROWN);
  c.restore();
}
