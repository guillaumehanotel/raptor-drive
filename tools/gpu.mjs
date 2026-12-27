import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import { createServer } from 'node:net';
import { chromium } from 'playwright';

/**
 * Chrome on the real graphics card, driven from WSL.
 * It runs on the Windows side: a browser that reaches the card through WSL brought the whole Linux machine down, three times.
 * The orders go through the standard input and output of a small Windows program, so no port is open to the network.
 */
const HOST = `
const { execFileSync } = require('node:child_process');
const { connect } = require('node:net');
const { chromium } = require('./playwright-core');
const cores = Number(process.argv[3]);
// Chrome and all its processes inherit it. The last processors: Windows itself prefers the first ones.
if (cores) execFileSync('powershell.exe', ['-NoProfile', '-Command', '(Get-Process -Id ' + process.pid + ').ProcessorAffinity = ' + (2 ** cores - 1) * 2 ** (require('node:os').cpus().length - cores)]);
(async () => {
  const server = await chromium.launchServer({ channel: 'chrome', headless: true, host: '127.0.0.1', args: JSON.parse(process.argv[2]) });
  const { port, pathname } = new URL(server.wsEndpoint());
  const end = async () => { await server.close().catch(() => {}); process.exit(0); };
  const socket = connect(Number(port), '127.0.0.1', () => { process.stderr.write('ready ' + pathname + '\\n'); process.stdin.pipe(socket); socket.pipe(process.stdout); });
  process.stdin.on('end', end).on('error', end);
  socket.on('close', end).on('error', end);
})().catch((e) => { process.stderr.write('failed ' + e.message.split('\\n')[0] + '\\n'); process.exit(1); });
`;

/** The same Playwright, copied where Windows reads it quickly. */
async function install() {
  const { version } = JSON.parse(await readFile('node_modules/playwright-core/package.json', 'utf8'));
  const local = await new Promise((done, fail) => {
    let out = '';
    spawn('cmd.exe', ['/c', 'echo %LOCALAPPDATA%'], { cwd: '/mnt/c', stdio: ['ignore', 'pipe', 'ignore'] }).on('error', fail).on('close', () => done(out.trim())).stdout.on('data', (d) => (out += d));
  });
  const dir = `${local.replace(/^(\w):/, (_, disk) => `/mnt/${disk.toLowerCase()}`).replaceAll('\\', '/')}/raptor-drive-tools/${version}`;
  if (!(await readFile(`${dir}/done`, 'utf8').catch(() => ''))) {
    await mkdir(dir, { recursive: true });
    await cp('node_modules/playwright-core', `${dir}/playwright-core`, { recursive: true });
    await writeFile(`${dir}/done`, version);
  }
  await writeFile(`${dir}/host.cjs`, HOST);
  return dir;
}

/**
 * To come closer to an ordinary machine: `cores`, only that many logical processors; `integrated`, the small graphics chip
 * that comes with the processor, when there is one, instead of the card.
 */
export async function launchOnCard({ cores = 0, integrated = false } = {}) {
  if (!existsSync('/mnt/c/Windows')) {
    // A plain Linux machine, such as the reference laptop: its own browser reaches the card, without opening a window.
    const options = { headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] };
    return chromium.launch({ ...options, channel: 'chrome' }).catch(() => chromium.launch({ ...options, channel: 'chromium' }));
  }
  const dir = await install();
  const args = [integrated ? '--force_low_power_gpu' : '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
  const host = spawn('/mnt/c/Program Files/nodejs/node.exe', ['host.cjs', JSON.stringify(args), String(cores)], { cwd: dir, stdio: ['pipe', 'pipe', 'pipe'] });
  const path = await new Promise((done, fail) => {
    let said = '';
    const late = setTimeout(() => { host.stdin.end(); fail(new Error('Chrome did not start on Windows')); }, 40000);
    host.stderr.on('data', (d) => {
      said += d;
      const ready = /^ready (\S+)/m.exec(said), failed = /^failed (.*)/m.exec(said);
      if (ready || failed) clearTimeout(late);
      if (ready) done(ready[1]);
      if (failed) fail(new Error(failed[1]));
    });
    host.on('error', fail);
  });
  // One connection, which is all Playwright needs.
  const door = createServer((socket) => {
    door.close();
    socket.pipe(host.stdin);
    host.stdout.pipe(socket);
    socket.on('error', () => host.stdin.end());
  });
  await new Promise((done) => door.listen(0, '127.0.0.1', done));
  const browser = await chromium.connect(`ws://127.0.0.1:${door.address().port}${path}`);
  // Windows notices a new Linux server after about a second. This one comes last: once it answers, the game does too.
  const probe = createHttpServer((_, answer) => answer.end('ok'));
  await new Promise((done) => probe.listen(0, '127.0.0.1', done));
  const page = await browser.newPage();
  try {
    for (let tries = 0; !(await page.goto(`http://127.0.0.1:${probe.address().port}/`).then(() => true, () => false)); tries++) {
      if (tries > 100) throw new Error('Windows does not see the Linux servers');
      await page.waitForTimeout(100);
    }
  } finally {
    await page.close();
    probe.close();
    probe.closeAllConnections();
  }
  return browser;
}
