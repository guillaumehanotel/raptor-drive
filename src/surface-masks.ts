/** Bytes at a vertex: signed curvature here, on the next coarser sheet, then the spread of the weed. */
export const MASK_STRIDE = 3;
export const LEVEL_BEND = 128;
export const BEND_SCALE = 127;

/**
 * Change of slope over one and two cells, after the sand slides. The second ring is still inside the trustworthy
 * margin of every sheet (pad - steps >= 2). A tilted plane gives zero, a lip is positive, a hollow negative.
 * The two distances are divided by their own radius so an angular crest keeps its strength at every resolution.
 */
export function bendAt(h: Float32Array, k: number, row: number, cell: number): number {
  const centre = 4 * h[k];
  const near = centre - h[k - 1] - h[k + 1] - h[k - row] - h[k + row];
  const broad = centre - h[k - 2] - h[k + 2] - h[k - row * 2] - h[k + row * 2];
  const bend = (0.4 * near + 0.3 * broad) / cell;
  return LEVEL_BEND + Math.round(BEND_SCALE * Math.min(1, Math.max(-1, bend * 1.5)));
}

/** Windward slopes and crests catch the wind. `lee` is the horizontal normal projected onto the prevailing wind. */
export function exposure(lee: number, bend: number): number {
  return Math.max(0, Math.min(1, 0.5 - 0.95 * lee + 0.4 * bend));
}
