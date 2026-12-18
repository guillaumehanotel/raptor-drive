import { defineConfig } from 'vite';

// The radio page alone, for the Pi (see README, Radio). While developing, the tracks come from the Pi.
const files = { target: 'https://radio.guiguihub.ovh', changeOrigin: true };
const proxy = { '/stations.json': files, '/source/': files };

export default defineConfig({
  mode: 'radio', // .env.radio
  publicDir: false, // the models of the game
  build: { outDir: 'dist-radio', rolldownOptions: { input: 'radio.html' } },
  server: { proxy },
  preview: { proxy },
});
