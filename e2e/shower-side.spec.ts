/**
 * A shower on the next wall over (owner, Dec 21: "in elevation the shower wall with the shower head and valve and glass
 * panel and curb + pan do not show up. in section, they all show up"): the vanity wall (the one wall drawing since Dec 22) shows the shower
 * from the side, its glass and its trim.
 */
import { expect, test } from '@playwright/test';
import { enterBuild, newJobPlan, place } from './helpers';

test('vanity wall: the shower beside it, from the side, with its glass and valve', async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Vanity', -0.005, 0.5);
  const link = await page.locator('.edit-sheet a[href*="/wall/"]').first().getAttribute('href');
  const wall = link!.match(/wall\/([^/]+)/)![1];
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.waitForTimeout(450);
  // The shower in the top wall's left corner, running into the vanity wall.
  await place(page, 'Shower', 0.05, -0.005);
  await page.waitForTimeout(450);
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.locator('[aria-label="Exit build mode"]').tap();
  await expect(page.locator('html')).not.toHaveClass(/build-mode/);
  await page.waitForTimeout(1000);
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  await page.goto(`${base}/wall/${wall}/design`);
  await expect(page.locator('.plan-svg svg')).toBeVisible();
  await page.waitForTimeout(600);
  // The glass's edge, 72″ tall, seen from the side.
  await expect(page.locator('.plan-svg svg g[transform^="matrix(-1"] rect[height="72"], .plan-svg svg g[transform^="matrix(1 0 0 1 0 "] rect[height="72"]')).toHaveCount(1);
  await page.locator('.plan-svg').screenshot({ path: '/tmp/claude-0/-home-user-takeoff/a1a14e42-c21f-59ed-af6c-b7cfbf7af4ca/scratchpad/side-vanity.png' });
  await page.goto(`${base}/wall/${wall}/existing`);
  await page.reload();
  await page.waitForTimeout(800);
  await page.locator('.plan-svg').screenshot({ path: '/tmp/claude-0/-home-user-takeoff/a1a14e42-c21f-59ed-af6c-b7cfbf7af4ca/scratchpad/side-existing.png' });
});
