// Pictures of the kit with the materials of the game: node tools/shoot-kit.mjs out.jpg [--level near] [name…]
import sharp from 'sharp';
import { createServer } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2), at = args.indexOf('--level'), level = at < 0 ? 'near' : args.splice(at, 2)[1], [out, ...names] = args;
const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } });
await server.listen();
const browser = await launchOnCard();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('ERR', e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 600)); });
  await page.route('**/kit-sheet', (route) => route.fulfill({ contentType: 'text/html', body: '<ul id="loading-steps"></ul><script type="module">import "/@vite/client"</script>' }));
  await page.goto(`${server.resolvedUrls.local[0]}kit-sheet`);
  const url = await page.evaluate(async ([names, level]) => {
    const THREE = await import('/src/kit-sheet.ts');
    return THREE.sheet(names, level);
  }, [names, level]);
  await sharp(Buffer.from(url.split(',')[1], 'base64')).toFile(out);
} finally {
  await browser.close();
  await server.close();
}
