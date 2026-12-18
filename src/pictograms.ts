import type { Landmark } from './landmarks';
import { AMBER, GRAPHITE } from './palette';

export type Sight = Landmark['kind'] | 'start' | 'goal';

// Drawn in a 16 × 16 box centered on the origin.
const SHAPES: Record<Sight, Path2D> = {
  arch: new Path2D('M-7 6V-1A7 7 0 0 1 7 -1V6H3V0A3 3 0 0 0 -3 0V6Z'),
  mushroom: new Path2D('M-7 -1Q-7 -7 0 -7Q7 -7 7 -1L2.5 0.5L3.5 6H-3.5L-2.5 0.5Z'),
  start: new Path2D('M-5 7V-7H-3L6 -3.5L-3 0V7Z'),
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
