/**
 * The valve and head on a vanity wall (owner, Dec 21: "looks like the points need to be marked ... in elevation with MEP
 * on for plumbing, everything needs to be greyed out or dimmed except for the points themselves"): Plumbing on marks
 * them on the vanity builder's drawing as on the other wall views, and dims the rest.
 */
import { expect, test } from '@playwright/test';
import { enterBuild, newJobPlan, place } from './helpers';
test('vanity wall with the shower valve on it: the V and SH points with Plumbing on, the rest dim', async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Vanity', -0.005, 0.7);
  const link = await page.locator('.edit-sheet a[href*="/wall/"]').first().getAttribute('href');
  const wall = link!.match(/wall\/([^/]+)/)![1];
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.waitForTimeout(450);
  await place(page, 'Shower', 0.05, -0.005);
  await page.waitForTimeout(450);
  await page.locator('.edit-sheet summary:has-text("Plumbing points")').tap();
  await page.locator('.edit-sheet button:has-text("Place its plumbing points")').tap();
  await page.waitForTimeout(500);
  const chips = page.locator('.edit-sheet [role="radiogroup"][aria-label$="valve wall"] [role="radio"]');
  await chips.filter({ hasText: "Left end" }).tap();
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.locator('[aria-label="Exit build mode"]').tap();
  await page.waitForTimeout(1000);
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), ['planMep:' + base.split('/job/')[1], 'plumbing']);
  await page.goto(`${base}/wall/${wall}/vanity`);
  await page.reload();
  await expect(page.locator('.plan-svg svg.mep-on')).toBeVisible();
  const tags = await page.$$eval('.plan-svg svg text.ex-tag', (ts) => ts.map((t) => t.textContent));
  expect(tags).toEqual(expect.arrayContaining(['V', 'SH']));
  // The tile and the trim dim; the points don't.
  const op = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).opacity);
  expect(await op('.plan-svg svg .ex-wet')).toBe('0.35');
  expect(await op('.plan-svg svg .ex-pt')).toBe('1');
});
