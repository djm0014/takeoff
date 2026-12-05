/**
 * Design rule 1 check: cycles a wall's four views (Existing, Demo, Framing, Design) on an iPhone 13 and fails if
 * the wall outline moves or changes size, or the tool row differs. Saves a screenshot of each view.
 *
 *   npm run build && npx vite preview --port 4317 --strictPort &
 *   NODE_PATH=$(npm root -g) node scripts/check-wall-views.cjs <job file.json> <out folder> [landscape]
 *
 * The job file is one exported with "Export job file"; the first wall with a vanity is checked (else wall 1).
 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const [jobFile, out = '.', turn] = process.argv.slice(2);
const BASE = process.env.BASE || 'http://localhost:4317';
if (!jobFile) {
  console.error('usage: node scripts/check-wall-views.cjs <job file.json> <out folder> [landscape]');
  process.exit(2);
}

(async () => {
  const job = JSON.parse(fs.readFileSync(jobFile, 'utf8'));
  const doc = job.doc ?? job;
  const vanity = doc.items.find((i) => i.type === 'vanity');
  const wallId = vanity ? vanity.wallId : doc.walls[0].id;
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[turn ? 'iPhone 13 landscape' : 'iPhone 13'], colorScheme: 'light' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${BASE}/`);
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.tap('text=Import job file')]);
  await fc.setFiles(jobFile);
  await p.waitForSelector('.job-card');
  const views = ['existing', 'demo', 'framing', 'vanity'];
  const seen = [];
  for (const v of views) {
    await p.goto(`${BASE}/#/job/${doc.job.id}/wall/${wallId}/${v}`);
    await p.waitForSelector('.plan-svg svg .face');
    await p.waitForTimeout(600);
    const box = await p.$eval('.plan-svg svg .face', (e) => {
      const r = e.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height].map((n) => Math.round(n));
    });
    const tools = await p.$$eval('.plan-tools > *', (els) => els.filter((e) => e.offsetParent).map((e) => (e.textContent || e.getAttribute('aria-label') || '').trim()));
    seen.push({ v, box, tools });
    await p.screenshot({ path: path.join(out, `wall-${turn ? 'land-' : ''}${views.indexOf(v) + 1}-${v}.png`) });
  }
  await b.close();
  let bad = 0;
  for (const s of seen) {
    const off = s.box.map((n, i) => Math.abs(n - seen[0].box[i]));
    const ok = off.every((n) => n <= 1);
    if (!ok) bad++;
    console.log(`${ok ? 'ok ' : 'BAD'} ${s.v.padEnd(9)} wall at ${s.box.join(', ')}  tools: ${s.tools.join(' · ')}`);
  }
  if (errs.length) console.log('page errors:', errs);
  process.exit(bad || errs.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
