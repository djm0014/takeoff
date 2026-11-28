/**
 * Runs each scenario in tests/fixtures/survey-scenarios.json through the old
 * Bathroom Site Survey (public/legacy/site-survey) in a headless browser and
 * records its summary numbers, flags (with level) and copyable report. Run
 * after adding a scenario:
 *   node scripts/record-survey-fixtures.cjs
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const file = path.join(root, 'tests/fixtures/survey-scenarios.json');
const tool = 'file://' + path.join(root, 'public/legacy/site-survey/index.html');

(async () => {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const browser = await chromium.launch();
  for (const sc of data.scenarios) {
    const page = await browser.newPage();
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.addInitScript((s) => localStorage.setItem('survey1', s), JSON.stringify(sc.D));
    await page.goto(tool);
    sc.expected = await page.evaluate(() => ({
      stats: [...document.querySelectorAll('#stats .stat')].map((s) => [s.querySelector('small').textContent, s.querySelector('b').textContent]),
      flags: [...document.querySelectorAll('#flags li')].map((li) => [li.querySelector('i').className, li.querySelector('span').textContent]).filter(([c]) => c !== 'good'),
      report: document.getElementById('report').textContent,
      counts: [...document.querySelectorAll('[data-count]')].map((c) => c.textContent),
    }));
    await page.close();
    console.log(`${sc.name}: ${sc.expected.flags.length} flags`);
  }
  await browser.close();
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
})();
