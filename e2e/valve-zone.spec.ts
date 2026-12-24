/**
 * The shower valve wall detail (owner, Dec 24: "let's finish up with the shower valve/head zone detail"; details-plan
 * step 6): tap the valve or head on its wall → the valve wall, locked, its rough-in under it; Edit, + places the valve set.
 */
import { expect, test } from '@playwright/test';
import { enterBuild, newJobPlan, place } from './helpers';

test('tap the valve trim on the shower wall: the valve wall detail; Edit and + place the valve and head', async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Shower', 0.5, 0.02);
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.locator('[aria-label="Exit build mode"]').tap();
  await expect(page.locator('html')).not.toHaveClass(/build-mode/);
  await page.waitForTimeout(1000);
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  await page.goto(base);
  const walls = await page.$$eval('a[href*="/wall/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')!.split('/wall/')[1]!.split('/')[0]!))]);
  // The wall with the valve trim on its Design view (viewing, not Build: no history steps between screens).
  let wall = '';
  for (const w of walls) {
    await page.goto(`${base}/wall/${w}/design`);
    await expect(page.locator('svg.ex-svg')).toBeVisible();
    await page.waitForTimeout(200);
    if ((await page.locator('svg.ex-svg [data-valve]').count()) > 0) {
      wall = w;
      break;
    }
  }
  expect(wall, 'a wall with the shower valve').not.toBe('');

  // From the wall's Design view: tap the valve trim (where it goes; none placed yet).
  // The valve (the biggest trim), once the drawing has settled: tapped where it sits.
  const trim = page.locator('svg.ex-svg [data-valve]');
  await expect(trim.first()).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/sheet-open/);
  const sizes = await Promise.all((await trim.all()).map(async (t) => { const b = await t.boundingBox(); return b ? b.width * b.height : 0; }));
  // Playwright's own tap waits until the valve holds still and nothing covers it.
  await trim.nth(sizes.indexOf(Math.max(...sizes))).tap();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}/valve$`));

  // Locked: the rough-in, the usual spots; no + until Edit.
  await expect(page.locator('.build-view')).toContainText('Valve wall');
  await expect(page.locator('h2:has-text("Shower valve rough-in")')).toBeAttached();
  await expect(page.locator('table.schedule td:has-text("Valve")')).toBeAttached();
  await expect(page.locator('svg.ex-svg text.ex-h', { hasText: 'Shower head' })).toHaveCount(1);
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await page.locator('.build-bar button[aria-label^="Add"]').first().tap();
  await page.waitForTimeout(450);
  await expect(page.locator('.add-tile:visible')).toHaveText([/Valve/, /Shower head/, /Handheld/]);
  await page.locator('.add-tile:visible', { hasText: 'Valve' }).tap();
  await page.waitForTimeout(450);
  // Placed: the valve's card opens; the rough-in no longer says usual spots.
  await expect(page.locator('.edit-sheet')).toBeVisible();
  // Centered on its shower (owner, Dec 24: "we need a way to center the valve between the curb and wall").
  await expect(page.locator('.edit-sheet button:has-text("Center on the shower")')).toBeVisible();
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.waitForTimeout(450);
  await expect(page.locator('text=Not placed yet')).toHaveCount(0);
});
