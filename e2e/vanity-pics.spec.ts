/**
 * The vanity picked from pictures (owner, Dec 30: "vanity options showing up like the shower glass options"): in the
 * floor plan's vanity card, what it is and the sink, each a picture; a floating vanity is set by its top AFF and shows
 * the space under it; the vanity zone's card shows the same pictures and asks the floating vanity's cabinet height.
 */
import { expect, test } from '@playwright/test';
import { enterBuild, newJobPlan, place, rowButton } from './helpers';

test('vanity card: pick Floating from the pictures, type the top, the zone asks its cabinet', async ({ page }) => {
  await newJobPlan(page);
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  await page.goto(base + '/plan/design');
  await expect(page.locator('.plan-svg .floor')).toBeVisible();
  await enterBuild(page);
  await place(page, 'Vanity', -0.005, 0.5);
  const sheet = page.locator('.edit-sheet');
  // Four kinds and three sinks, a vanity on the floor with an undermount to start.
  await expect(sheet.locator('[data-kind]')).toHaveCount(4);
  await expect(sheet.locator('[data-kind="floor"]')).toHaveAttribute('aria-checked', 'true');
  await expect(sheet.locator('[data-sink="under"]')).toHaveAttribute('aria-checked', 'true');
  await sheet.locator('[data-kind="float"]').tap();
  await page.waitForTimeout(400);
  await expect(sheet.locator('[data-kind="float"]')).toHaveAttribute('aria-checked', 'true');
  await expect(sheet.locator('[data-kind="floor"]')).toHaveAttribute('aria-checked', 'false');
  await expect(sheet).toContainText('Follow the manufacturer’s mounting instructions');
  // Set by the top: 34″ less the 1½″ top and the 23″ cabinet leaves 9½″ under it.
  const top = sheet.locator('.num-box', { hasText: 'Top AFF' }).locator('input');
  await top.fill('34');
  await expect(sheet.locator('[data-note="funder"] .readonly')).toHaveText('9 1/2″');
  await sheet.locator('[data-sink="vessel"]').tap();
  await page.waitForTimeout(400);
  await expect(sheet.locator('[data-sink="vessel"]')).toHaveAttribute('aria-checked', 'true');
  // A wall sink or pedestal has no sink row: the basin is the sink.
  await sheet.locator('[data-kind="ped"]').tap();
  await page.waitForTimeout(400);
  await expect(sheet.locator('[data-sink]')).toHaveCount(0);
  await sheet.locator('[data-kind="float"]').tap();
  await page.waitForTimeout(400);
  await expect(sheet.locator('[data-sink="vessel"]')).toHaveAttribute('aria-checked', 'true'); // the sink it had
  const link = await sheet.locator('a[href*="/wall/"]').first().getAttribute('href');
  const wall = (link ?? '').match(/wall\/([^/]+)/)![1]!;
  await rowButton(page, 'Done');
  await page.locator('[aria-label="Exit build mode"]').tap();
  await page.waitForTimeout(400);

  // The vanity zone: the same pictures in the vanity's card, and the cabinet's height.
  await page.goto(`${base}/wall/${wall}/zone`);
  await expect(page.locator('.plan-svg svg .face')).toBeVisible();
  const skip = page.locator('button:has-text("Skip the rest")');
  if (await skip.isVisible()) await skip.tap();
  await page.waitForTimeout(450);
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await page.waitForTimeout(500);
  const face = (await page.locator('.plan-svg svg .face').boundingBox())!;
  await page.mouse.click(face.x + face.width * 0.5, face.y + face.height * 0.72);
  await page.waitForTimeout(500);
  await expect(sheet.locator('[data-kind="float"]')).toHaveAttribute('aria-checked', 'true');
  await expect(sheet.locator('.field', { hasText: 'Cabinet height' })).toBeVisible();
  await expect(sheet.locator('[data-note="funder"] .readonly')).toHaveText('9 1/2″');
  // The schedule under the zone: the top and bottom, and the blocking as the minimum.
  await expect(page.locator('table.schedule')).toContainText('34″ top, 9 1/2″ bottom');
  await expect(page.locator('table.schedule')).toContainText('follow the manufacturer’s mounting instructions');
});
