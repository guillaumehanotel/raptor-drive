import { chromium } from 'playwright';

/** Chromium on the real graphics card, from WSL. */
export const launchOnCard = (gpu = 'NVIDIA') => chromium.launch({
  args: ['--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu'],
  env: { ...process.env, GALLIUM_DRIVER: 'd3d12', MESA_D3D12_DEFAULT_ADAPTER_NAME: gpu, LD_LIBRARY_PATH: '/usr/lib/wsl/lib' },
});
