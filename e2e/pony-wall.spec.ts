import { test, expect } from '@playwright/test';
import { newJobPlan, enterBuild, place } from './helpers';

// Owner, Dec 24: "we need a way to specify the height of the pony wall. right now, a partition wall goes all the way
// up and cuts off the full wall elevation."
test('a partition gets a height; its back wall shows the whole wall with the pony at its height', async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Partition', -0.005, 0.5);
  const height = page.locator('.partition-box input[aria-label="Height (pony wall)"]');
  await expect(height).toBeVisible();
  await height.fill('42');
  await height.dispatchEvent('input');
  await page.locator('.partition-box button:has-text("Update")').tap();
  await expect(page.locator('.toast, [role="status"]').filter({ hasText: 'Partition changed' }).first()).toBeVisible();
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  // The back wall: its own screen shows the pony, end on, with its size.
  await page.waitForTimeout(500);
  await page.goto(base);
  await expect(page.locator('a[href*="/wall/"]').first()).toBeAttached();
  const links = await page.locator('a[href*="/wall/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  let seen = false;
  for (const href of [...new Set(links)]) {
    await page.goto(href.startsWith('#') ? base.split('#')[0] + href : href);
    await expect(page.locator('.plan-svg svg').first()).toBeVisible();
    if (await page.locator('.plan-svg svg .ex-ponyf').count()) {
      seen = true;
      await expect(page.locator('.plan-svg svg text', { hasText: /Pony 4 1\/2″ × 42″/ })).toHaveCount(1);
      break;
    }
  }
  expect(seen).toBe(true);
});
