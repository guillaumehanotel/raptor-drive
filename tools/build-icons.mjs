// The icons of the installed game, from public/favicon.svg: node tools/build-icons.mjs
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const PUBLIC = new URL('../public/', import.meta.url).pathname;
const tile = readFileSync(`${PUBLIC}favicon.svg`, 'utf8');
// Phones cut their own shape out of it: no rounded corners, and the drawing away from the edges.
const bleed = tile.replace('viewBox="0 0 64 64"', 'viewBox="-10 -8 84 84"').replace(' clip-path="url(#tile)"', '')
  .replace('M0 0h64v64H0z', 'M-10 -8h84v84H-10z').replace('M0 54Q20 46 38 50T64 47V64H0Z', 'M-10 56L0 54Q20 46 38 50T64 47L74 45V76H-10Z');
const draw = (svg, size, name) => sharp(Buffer.from(svg), { density: 72 * (size / 64) }).resize(size, size).png({ palette: true }).toFile(`${PUBLIC}icons/${name}.png`);
await Promise.all([draw(tile, 192, 'icon-192'), draw(tile, 512, 'icon-512'), draw(bleed, 512, 'maskable-512'), draw(bleed, 180, 'apple-180')]);
