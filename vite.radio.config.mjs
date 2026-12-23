import { defineConfig } from 'vite';

// The radio page alone, for the Pi (see README, Radio). While developing, everything comes from the Pi: setting a station aside is for real.
const files = { target: 'https://radio.home.guiguihub.ovh', changeOrigin: true };
const proxy = { '/all-stations.json': files, '/views.json': files, '/set-aside/': files, '/source/': files };

export default defineConfig({
  mode: 'radio', // .env.radio
  publicDir: false, // the models of the game
  build: { outDir: 'dist-radio', rolldownOptions: { input: 'radio.html' } },
  server: { proxy },
  preview: { proxy },
});
