/**
 * The top bar (owner, Dec 21): no house where Back already goes Home, so the job's name can be read on the job home.
 */
import { expect, test } from '@playwright/test';

test('job home: no house, a long name on two lines', async ({ page }) => {
  await page.goto('/');
  await page.getByText('New job', { exact: true }).first().tap();
  await page.locator('.nj-sheet input').nth(0).fill("Loretta's Basement");
  await page.locator('.nj-sheet input').nth(1).fill('96');
  await page.locator('.nj-sheet input').nth(2).fill('60');
  await page.locator('.nj-build').tap();
  await page.waitForURL(/#\/job\//);
  const job = page.url().replace(/(#\/job\/[^/]+).*/, '$1');

  await page.goto(job);
  const bar = page.locator('.topbar');
  await expect(bar.locator('h1')).toContainText('Loretta');
  await expect(bar.locator('.tb-home')).toHaveCount(0);
  const name = bar.locator('h1 > span');
  const fit = await name.evaluate((el) => ({ lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)), cut: el.scrollHeight > el.clientHeight + 1 }));
  expect(fit.lines, 'the name takes two lines').toBe(2);
  expect(fit.cut, 'the name is not cut off').toBe(false);

  await page.goto(job + '/plan');
  await expect(page.locator('.topbar .tb-home'), 'the floor plan keeps its house').toHaveCount(1);

  await page.goto('/#/settings');
  await expect(page.locator('.topbar .tb-home'), 'Settings: Back already goes Home').toHaveCount(0);
});
