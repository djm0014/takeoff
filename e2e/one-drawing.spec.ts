/**
 * One drawing for every wall (owner, Dec 22, docs/details-plan.md step 1): a vanity wall opens on the wall itself,
 * its mirror and light drawn there; tapping the vanity or its things opens the vanity builder.
 */
import { expect, test } from '@playwright/test';
import { enterBuild, newJobPlan, place } from './helpers';
test('a vanity wall opens on the one wall drawing; tap the vanity for the builder', async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Vanity', -0.005, 0.7);
  const link = await page.locator('.edit-sheet a[href*="/wall/"]').first().getAttribute('href');
  const wall = link!.match(/wall\/([^/]+)/)![1];
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.waitForTimeout(450);
  await place(page, 'Shower', 0.05, -0.005);
  await page.waitForTimeout(450);
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.locator('[aria-label="Exit build mode"]').tap();
  await page.waitForTimeout(1000);
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  await page.goto(`${base}/wall/${wall}`);
  await page.reload();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}$`));
  await expect(page.locator('.ex-item[data-id^="vx-mirror"]')).toHaveCount(1);
  await expect(page.locator('.ex-item[data-id^="vx-vanity-light"]')).toHaveCount(1);
  await page.locator('.ex-item[data-id^="vx-mirror"]').tap();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}/vanity$`));
  // Design along the bottom goes back to the wall.
  await page.locator('.plan-nav a:has-text("Design")').tap();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}/design$`));
});
