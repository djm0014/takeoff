import { test, expect } from '@playwright/test';
import { jobWithVanity } from './helpers';

// Owner, Dec 24 (screenshot of the vanity zone with Plumbing on): "we wanted those views to be specific with their
// dimensions ... it seems a bit messy". With a trade on, only its heights and its runs from the tape points.
test('the vanity zone with Plumbing on dimensions only the plumbing', async ({ page }) => {
  const { base, wall } = await jobWithVanity(page);
  const job = base.split('/job/')[1]!;
  await page.evaluate((k) => localStorage.setItem(k, 'plumbing'), 'planMep:' + job);
  await page.goto(`${base}/wall/${wall}/zone`);
  const skip = page.locator('button:has-text("Skip the rest")');
  await expect(page.locator('.plan-svg svg .face')).toBeVisible();
  if (await skip.isVisible()) await skip.tap();
  const svg = page.locator('.plan-svg svg').first();
  await expect(svg.locator('text', { hasText: /^℄ sink/ })).toHaveCount(1);
  await expect(svg.locator('text', { hasText: /^Ceiling$/ })).toHaveCount(0);
  await expect(svg.locator('text', { hasText: /^Vanity top/ })).toHaveCount(0);
  // MEP off: the zone's own heights come back.
  await page.evaluate((k) => localStorage.setItem(k, 'none'), 'planMep:' + job);
  await page.reload();
  await expect(page.locator('.plan-svg svg').first().locator('text', { hasText: /^Ceiling$/ })).toHaveCount(1);
});
