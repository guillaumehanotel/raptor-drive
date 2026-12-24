// Prototype, to be thrown away once the architecture is chosen: what it costs a graphics card to compute the heights of
// the ground, and how long the processor waits to read them. One point asks for as much noise as World.place does (36
// Perlin noises on average, same hash), squares of 65 × 65 points. Run with node tools/gpu-heights.mjs.
import { release } from 'node:os';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { launchOnCard } from './gpu.mjs';

/** Runs in the page. */
async function measure() {
  const SIDE = 65, NOISES = 36, gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' });
  const float = gl.getExtension('EXT_color_buffer_float'), clock = gl.getExtension('EXT_disjoint_timer_query_webgl2'), debug = gl.getExtension('WEBGL_debug_renderer_info');
  const vertex = '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }';
  const fragment = `#version 300 es
precision highp float; precision highp int;
uniform vec2 corner; out float height;
uint scramble(uint h) { h = (h ^ (h >> 13)) * 1103515245u; h = (h ^ (h >> 15)) * 1597334677u; return h ^ (h >> 16); }
vec2 gradient(uint h) { float a = float(scramble(h) & 63u) * 0.09817477; return vec2(cos(a), sin(a)); }
float perlin(vec2 p, int seed) {
  vec2 c = floor(p), f = p - c; ivec2 i = ivec2(c);
  uint x0 = uint(i.x) * 374761393u, x1 = uint(i.x + 1) * 374761393u, k = uint(seed) * 1274126177u, y0 = (uint(i.y) * 668265263u) ^ k, y1 = (uint(i.y + 1) * 668265263u) ^ k;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(gradient(x0 ^ y0), f), b = dot(gradient(x1 ^ y0), f - vec2(1, 0)), d = dot(gradient(x0 ^ y1), f - vec2(0, 1)), e = dot(gradient(x1 ^ y1), f - 1.0);
  return mix(mix(a, b, u.x), mix(d, e, u.x), u.y) * 1.5;
}
void main() {
  vec2 p = corner + (gl_FragCoord.xy - 0.5) * 2.0; float sum = 0.0, size = 900.0, strong = 40.0;
  for (int n = 0; n < ${NOISES}; n++) { sum += strong * perlin(p / size, 177000 + n * 101); size = n % 6 == 5 ? 900.0 : size * 0.49; strong = n % 6 == 5 ? 40.0 : strong * 0.5; }
  height = sum;
}`;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!float || !gl.getProgramParameter(program, gl.LINK_STATUS)) return { failed: gl.getProgramInfoLog(program) || 'no float target' };
  gl.useProgram(program);
  const target = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, target);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, SIDE, SIDE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
  gl.viewport(0, 0, SIDE, SIDE);
  const corner = gl.getUniformLocation(program, 'corner'), frame = () => new Promise(requestAnimationFrame);
  const draw = (n) => { gl.uniform2f(corner, (n % 20) * 128, Math.floor(n / 20) * 128); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  for (let n = 0; n < 20; n++) { draw(n); await frame(); }
  const times = [];
  for (let turn = 0; clock && turn < 12; turn++) {
    const query = gl.createQuery();
    gl.beginQuery(clock.TIME_ELAPSED_EXT, query);
    for (let n = 0; n < 50; n++) draw(turn * 50 + n);
    gl.endQuery(clock.TIME_ELAPSED_EXT);
    gl.flush();
    for (let n = 0; n < 200 && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE); n++) await frame();
    if (!gl.getParameter(clock.GPU_DISJOINT_EXT)) times.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6 / 50);
  }
  // Read back without stopping the card: into a buffer, then into the page once the fence is passed.
  const delays = [], costs = [], out = new Float32Array(SIDE * SIDE), buffer = gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, out.byteLength, gl.STREAM_READ);
  for (let turn = 0; turn < 40; turn++) {
    const start = performance.now();
    draw(turn);
    gl.readPixels(0, 0, SIDE, SIDE, gl.RED, gl.FLOAT, 0);
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    let spent = performance.now() - start;
    do await frame(); while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED);
    const read = performance.now();
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, out);
    spent += performance.now() - read;
    delays.push(performance.now() - start);
    costs.push(spent);
  }
  const middle = (v) => Number([...v].sort((a, b) => a - b)[v.length >> 1]?.toFixed(3) ?? NaN), worst = (v) => Number(Math.max(...v).toFixed(2));
  return { gpu: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER), square: { median: middle(times), worst: worst(times) }, delay: { median: middle(delays), worst: worst(delays) }, processor: { median: middle(costs), worst: worst(costs) }, height: out[0] };
}

export async function probe(browser) {
  const page = await browser.newPage();
  try {
    await page.goto('about:blank');
    return await page.evaluate(measure);
  } finally {
    await page.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const browser = /microsoft/i.test(release()) && !process.env.SOFTWARE ? await launchOnCard({ integrated: Boolean(process.env.INTEGRATED) }) : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  console.log(await probe(browser));
  await browser.close();
}
