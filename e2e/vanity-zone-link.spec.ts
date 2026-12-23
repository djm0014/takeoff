/**
 * Owner, Dec 22 (screen recording): the vanity's "Open the vanity layout" on the plan went to the old vanity
 * builder, where the vanity didn't open the zone; only after going to the next wall and back did it. The plan's
 * vanity links open the vanity zone; a vanity not set up yet opens with its questions there.
 */
import { expect, test } from '@playwright/test';
import { enterBuild, newJobPlan, place, tapFloor } from './helpers';
test("the plan's vanity sheet opens the vanity zone; its setup questions open there", async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Vanity', -0.005, 0.7);
  const link = await page.locator('.edit-sheet a[href*="/wall/"]').first().getAttribute('href');
  const wall = link!.match(/wall\/([^/]+)/)![1];
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.locator('[aria-label="Exit build mode"]').tap();
  await page.waitForTimeout(1000);
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  // Questions not done: the zone opens with them (the old vanity builder retired, Dec 22).
  await page.goto(`${base}/wall/${wall}/zone`);
  await page.reload();
  await expect(page.locator('.edit-sheet .sheet-head h2')).toHaveText('Vanity setup');
  await expect(page.locator('.edit-sheet')).not.toHaveClass(/viewing/);
  await page.locator('button:has-text("Skip the rest")').tap();
  await expect(page.locator('.edit-sheet')).toBeHidden();
  await page.waitForTimeout(1000);
  await page.waitForTimeout(1000);
  await page.goto(`${base}/plan/design`);
  await page.reload();
  await page.waitForTimeout(500);
  // Tap the vanity on the plan (viewing): its sheet's link opens the zone.
  await expect(page.locator('.plan-svg .floor')).toBeVisible();
  await tapFloor(page, 0.08, 0.7);
  const go = page.locator('a.vanity-go');
  await expect(go).toHaveText('Open the vanity zone');
  await go.tap();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}/zone$`));
  await expect(page.locator('.build-view')).toContainText('Vanity zone');
});
