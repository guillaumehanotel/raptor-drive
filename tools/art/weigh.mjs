// What an image of the street costs, by who asks for it: triangles and calls, in the picture and in the shadows. VIEW: [[s, off, up], [s, off, up]].
export default async ({ open, page }) => {
  await open(`quarter-lab&house=street&mode=orbit&hour=${process.env.HOUR ?? 15.75}`, 1200);
  await page.evaluate((one) => __lab.look(...one), JSON.parse(process.env.VIEW ?? '[[28.6,2.7,2.15],[50,0.2,3.0]]'));
  await page.waitForFunction(() => __lab.ready(), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(500);
  const rows = await page.evaluate(async () => {
    const { stage, quarter } = __lab, sums = new Map(), name = new Map();
    for (const part of quarter.parts) for (const slice of part.slices.values()) for (const side of ['near', 'far']) for (const mesh of slice[side]) name.set(mesh, `${part.name} ${side}`);
    const label = (o) => { if (name.has(o)) return name.get(o); let p = o, last = o; while (p) { if (p === quarter.throng.group) return 'throng ' + quarter.throng.kinds.findIndex(({ levels }) => levels.some((l) => l.includes(o))); if (p === quarter.crowd.group) return 'crowd'; if (p === quarter.group) return 'quarter ' + quarter.group.children.indexOf(last); if (p === stage.scene) return 'stage ' + (last.name || last.type) + stage.scene.children.indexOf(last); last = p; p = p.parent; } return '?'; };
    const add = (o, kind) => { const g = o.geometry, count = Math.min(g.drawRange.count, (g.index ?? g.attributes.position).count) / 3 * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1), key = label(o), row = sums.get(key) ?? { eye: 0, shade: 0, calls: 0 }; row[kind] += count; if (count) row.calls++; sums.set(key, row); };
    const back = [];
    stage.scene.traverse((o) => { if (!o.isMesh) return; const { onBeforeRender: a, onBeforeShadow: b } = o; back.push(() => { o.onBeforeRender = a; o.onBeforeShadow = b; }); o.onBeforeRender = function (...x) { a.apply(this, x); add(o, 'eye'); }; o.onBeforeShadow = function (...x) { b.apply(this, x); add(o, 'shade'); }; });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const list = [...sums].map(([k, v]) => [k, v]); back.forEach((f) => f());
    return list;
  });
  const total = rows.reduce((t, [, v]) => ({ eye: t.eye + v.eye, shade: t.shade + v.shade, calls: t.calls + v.calls }), { eye: 0, shade: 0, calls: 0 });
  for (const [k, v] of [...rows.sort((a, b) => b[1].eye + b[1].shade - a[1].eye - a[1].shade).slice(0, 26), ['TOTAL (peut compter 2 images)', total]]) console.log(k.padEnd(32), String(Math.round(v.eye / 1000)).padStart(6), 'k vus', String(Math.round(v.shade / 1000)).padStart(6), 'k ombre', String(v.calls).padStart(4), 'appels');
};
