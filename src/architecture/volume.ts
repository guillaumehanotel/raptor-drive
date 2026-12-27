/**
 * The light that the sun does not bring, worked out once for a whole street: how open each place is to the sky, how
 * close the walls are, and what the lamps reach. A box of small cells, read by the shader at every point: nothing to
 * unfold, no lamp to add, and the cost of an image does not depend on how many lamps there are.
 */
export interface VolumeOrder { min: [number, number, number]; size: [number, number, number]; cell: number; position: Float32Array; index: Uint32Array; ground: Float32Array | null; lamps: Float32Array }

export function bakeVolume({ min, size: [nx, ny, nz], cell, position, index, ground, lamps }: VolumeOrder): Uint8Array {
  const count = nx * ny * nz, full = new Uint8Array(count), row = nx, layer = nx * nz;
  const at = (i: number, j: number, k: number) => j * layer + k * row + i;
  // Triangles, by points close enough to leave no hole.
  for (let f = 0; f < index.length; f += 3) {
    const a = index[f] * 3, b = index[f + 1] * 3, c = index[f + 2] * 3;
    const ax = (position[a] - min[0]) / cell, ay = (position[a + 1] - min[1]) / cell, az = (position[a + 2] - min[2]) / cell;
    const ux = (position[b] - position[a]) / cell, uy = (position[b + 1] - position[a + 1]) / cell, uz = (position[b + 2] - position[a + 2]) / cell;
    const vx = (position[c] - position[a]) / cell, vy = (position[c + 1] - position[a + 1]) / cell, vz = (position[c + 2] - position[a + 2]) / cell;
    const steps = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) * 1.4));
    for (let p = 0; p <= steps; p++) for (let q = 0; q <= steps - p; q++) {
      const s = p / steps, t = q / steps, i = Math.floor(ax + ux * s + vx * t), j = Math.floor(ay + uy * s + vy * t), k = Math.floor(az + uz * s + vz * t);
      if (i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz) full[at(i, j, k)] = 1;
    }
  }
  if (ground) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const top = Math.min(ny, Math.ceil((ground[k * nx + i] - min[1]) / cell - 0.5));
    for (let j = 0; j < top; j++) full[at(i, j, k)] = 1;
  }
  // The sky, layer after layer from the top: straight up and leaning eight ways.
  const sky = new Float32Array(count), WAYS = [[0, 0, 0.24], [1, 0, 0.11], [-1, 0, 0.11], [0, 1, 0.11], [0, -1, 0.11], [2, 2, 0.08], [-2, 2, 0.08], [2, -2, 0.08], [-2, -2, 0.08]];
  let above = new Float32Array(layer), here = new Float32Array(layer);
  for (const [dx, dz, share] of WAYS) {
    above.fill(1);
    for (let j = ny - 1; j >= 0; j--) {
      const base = j * layer;
      for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
        const a = i + dx, b = k + dz, open = a < 0 || b < 0 || a >= nx || b >= nz ? 1 : above[b * row + a], n = k * row + i;
        const value = full[base + n] ? 0 : open;
        here[n] = value;
        sky[base + n] += share * open;
      }
      [above, here] = [here, above];
    }
  }
  const near = blur(full, nx, ny, nz, 1), wide = blur(near, nx, ny, nz, Math.max(2, Math.round(1.1 / cell)));
  const soft = blur(sky, nx, ny, nz, 1);
  const glow = new Float32Array(count);
  for (let l = 0; l < lamps.length; l += 5) {
    const x = (lamps[l] - min[0]) / cell, y = (lamps[l + 1] - min[1]) / cell, z = (lamps[l + 2] - min[2]) / cell, reach = lamps[l + 3] / cell, level = lamps[l + 4];
    for (let j = Math.max(0, Math.floor(y - reach)); j <= Math.min(ny - 1, y + reach); j++) for (let k = Math.max(0, Math.floor(z - reach)); k <= Math.min(nz - 1, z + reach); k++) for (let i = Math.max(0, Math.floor(x - reach)); i <= Math.min(nx - 1, x + reach); i++) {
      const dx = i + 0.5 - x, dy = j + 0.5 - y, dz = k + 0.5 - z, away = Math.hypot(dx, dy, dz);
      if (away >= reach) continue;
      let seen = 1;
      const steps = Math.floor(away);
      for (let s = 2; s < steps && seen > 0.02; s++) { const t = s / away; if (full[at(Math.floor(x + dx * t), Math.floor(y + dy * t), Math.floor(z + dz * t))]) seen *= 0.45; }
      const fall = 1 - away / reach, metres = away * cell;
      glow[at(i, j, k)] += (level * seen * fall * fall) / (0.35 + 0.11 * metres * metres);
    }
  }
  const lit = lamps.length ? blur(glow, nx, ny, nz, 1) : glow;
  const out = new Uint8Array(count * 4);
  for (let n = 0; n < count; n++) {
    out[n * 4] = 255 * Math.min(1, near[n]);
    out[n * 4 + 1] = 255 * Math.min(1, wide[n]);
    out[n * 4 + 2] = 255 * Math.min(1, soft[n]);
    out[n * 4 + 3] = 255 * Math.sqrt(Math.min(1, lit[n] / 2.5));
  }
  return out;
}

/** Mean over a small cube, one direction after another. */
function blur(source: ArrayLike<number>, nx: number, ny: number, nz: number, r: number): Float32Array {
  let from = Float32Array.from(source), to = new Float32Array(from.length);
  const pass = (n: number, stride: number, others: number[][]) => {
    const [[na, sa], [nb, sb]] = others, wide = 2 * r + 1;
    for (let a = 0; a < na; a++) for (let b = 0; b < nb; b++) {
      const base = a * sa + b * sb;
      let sum = from[base] * (r + 1);
      for (let i = 1; i <= r; i++) sum += from[base + Math.min(n - 1, i) * stride];
      for (let i = 0; i < n; i++) {
        to[base + i * stride] = sum / wide;
        sum += from[base + Math.min(n - 1, i + r + 1) * stride] - from[base + Math.max(0, i - r) * stride];
      }
    }
    [from, to] = [to, from];
  };
  pass(nx, 1, [[ny, nx * nz], [nz, nx]]);
  pass(nz, nx, [[ny, nx * nz], [nx, 1]]);
  pass(ny, nx * nz, [[nz, nx], [nx, 1]]);
  return from;
}
