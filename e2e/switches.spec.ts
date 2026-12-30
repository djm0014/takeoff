/**
 * MEP and Dims as switches (owner, Dec 24, from the phone's headphone controls): the button widens into a row of
 * switches that stays open while you tap; a tap outside closes it and does nothing else. MEP: Mechanical, Electrical,
 * Plumbing, each on or off, the letters lit on the button. Dims on a wall: Dims, Level lines, Plumb lines.
 */
import { expect, test } from '@playwright/test';
import { jobWithVanity } from './helpers';

test('MEP trades switch on and off together; a tap outside only closes; Dims has level and plumb lines', async ({ page }) => {
  const { base, wall } = await jobWithVanity(page);
  await page.goto(`${base}/wall/${wall}/design`);
  await expect(page.locator('svg.ex-svg')).toBeVisible();
  const mep = page.locator('.plan-tools .pts-btn');
  await expect(mep).toHaveAttribute('aria-pressed', 'false');

  await mep.tap();
  const pill = page.locator('.sw-pill');
  // On a wall, Tags too (owner, Dec 30: the things' names beside their dimensions, on or off).
  await expect(pill.locator('button')).toHaveText(['Mechanical', 'Electrical', 'Plumbing', 'Tags']);
  await expect(pill.locator('button:has-text("Tags")')).toHaveAttribute('aria-pressed', 'false');
  await pill.locator('button:has-text("Tags")').tap();
  await expect(pill.locator('button:has-text("Tags")')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('mepTags'))).toBe('on');
  await pill.locator('button:has-text("Tags")').tap();
  await pill.locator('button:has-text("Plumbing")').tap();
  // Stays open; the drawing shows plumbing.
  await expect(pill).toBeVisible();
  await expect(page.locator('svg.ex-svg.mep-on.mep-plumbing')).toBeAttached();
  await pill.locator('button:has-text("Electrical")').tap();
  await expect(page.locator('svg.ex-svg.mep-plumbing.mep-electrical')).toBeAttached();
  await expect(mep.locator('b.on')).toHaveText(['E', 'P']);

  // A tap on the drawing closes it and does nothing else.
  const url = page.url();
  const box = (await page.locator('svg.ex-svg').boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.7);
  await expect(pill).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(page.url()).toBe(url);
  await expect(page.locator('.edit-sheet:visible')).toHaveCount(0);

  // Opened again: what's on shows on; Plumbing off leaves Electrical.
  await mep.tap();
  await expect(pill.locator('button[aria-pressed="true"]')).toHaveText(['Electrical', 'Plumbing']); // Tags off
  await pill.locator('button:has-text("Plumbing")').tap();
  await expect(mep.locator('b.on')).toHaveText(['E']);
  await pill.locator('button:has-text("Electrical")').tap();
  await expect(mep).toHaveAttribute('aria-pressed', 'false');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.7);
  await expect(pill).toHaveCount(0);

  // Dims: Plumb lines turns Dims on with it.
  await page.locator('.plan-tools button:has-text("Dims")').tap();
  await expect(pill.locator('button')).toHaveText(['Dims', 'Level lines', 'Plumb lines']);
  await expect(page.locator('svg.ex-svg .ex-plumb')).toHaveCount(0);
  await pill.locator('button:has-text("Plumb lines")').tap();
  await expect(pill.locator('button:has-text("Dims")')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('svg.ex-svg .ex-plumb').first()).toBeAttached();
  await expect(page.locator('svg.ex-svg .ex-lead:not(.ex-plumb)').first()).toBeAttached();
  await pill.locator('button:has-text("Level lines")').tap();
  await expect(page.locator('svg.ex-svg .ex-lead:not(.ex-plumb)')).toHaveCount(0);
  await expect(page.locator('svg.ex-svg .ex-plumb').first()).toBeAttached();
});
