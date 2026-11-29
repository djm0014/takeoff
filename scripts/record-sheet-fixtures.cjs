/**
 * Runs the old Sheet goods takeoff calculator (public/legacy/takeoff-calculator)
 * in a headless browser and records (1) what its screen shows for each room in
 * `screens` and (2) its compute() result for each surface in `computes`
 * (wall sections and board sizes the takeoff uses). Run after adding a case:
 *   node scripts/record-sheet-fixtures.cjs
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const file = path.join(root, 'tests/fixtures/sheet-scenarios.json');
const tool = 'file://' + path.join(root, 'public/legacy/takeoff-calculator/index.html');

(async () => {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(tool);
  for (const sc of data.screens) {
    sc.expected = await page.evaluate((sc) => {
      const set = (id, v) => {
        const el = document.getElementById(id);
        el.value = String(v);
        el.dispatchEvent(new Event('input'));
      };
      set('lenFt', sc.lenFt); set('lenIn', sc.lenIn); set('widFt', sc.widFt); set('widIn', sc.widIn);
      set('dirSel', sc.dir); set('spSel', sc.spacing); set('shSel', sc.sheet);
      const t = (id) => document.getElementById(id).textContent;
      return {
        sheets: t('mSheets'), waste: t('mWaste'), area: t('mArea'), rows: t('mRows'), stamp: t('stamp'),
        notes: document.querySelectorAll('#notes div').length ? [...document.querySelectorAll('#notes div')].map((d) => d.textContent) : [document.getElementById('notes').textContent],
        pieces: Math.max(0, document.querySelectorAll('#diag rect').length - 1),
      };
    }, sc);
    console.log(`screen ${sc.name}: ${sc.expected.sheets} sheets`);
  }
  for (const c of data.computes) {
    c.expected = await page.evaluate((c) => compute(c.x, c.y, c.s, c.L, c.W), c);
    console.log(`compute ${c.name}: ${c.expected.sheets} sheets`);
  }
  await browser.close();
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
})();
