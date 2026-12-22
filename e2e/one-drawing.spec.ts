/**
 * One drawing for every wall (owner, Dec 22, docs/details-plan.md step 1): a vanity wall opens on the wall itself,
 * its mirror and light drawn there; tapping the vanity or its things opens the vanity zone detail (step 2), and the
 * vanity builder from there.
 */
import { expect, test } from '@playwright/test';
import { enterBuild, newJobPlan, place } from './helpers';
test('a vanity wall opens on the one wall drawing; tap the vanity for its zone detail, locked, Edit to build', async ({ page }) => {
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
  // Tap the vanity's mirror: the vanity zone detail (step 2), the shower on the right as its stop, dimensioned.
  await page.locator('.ex-item[data-id^="vx-mirror"]').tap();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}/zone$`));
  // The zone in Build's layout, locked (owner, Dec 22): Dims, Lines, MEP; no + or Undo until Edit.
  await expect(page.locator('.build-view')).toContainText('Vanity zone');
  await expect(page.locator('svg.ex-svg text.ex-h', { hasText: 'Faucet top' })).toHaveCount(1);
  await expect(page.locator('.build-bar .bar-add, .build-bar button[aria-label^="Add"]').first()).toBeHidden();
  await expect(page.locator('svg.ex-svg .ex-lead').first()).toBeAttached();
  await page.locator('.build-bar button:has-text("Lines")').tap();
  await expect(page.locator('svg.ex-svg .ex-lead')).toHaveCount(0);
  await page.locator('.build-bar button:has-text("Lines")').tap();
  // Edit: building right here, the + shows; the mirror (set in the vanity builder for now) opens it.
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await expect(page.locator('.plan-tools button:has-text("Edit")')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.build-bar button[aria-label^="Add"]').first()).toBeVisible();
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await expect(page.locator('.build-bar button[aria-label^="Add"]').first()).toBeHidden();
  // Wall: back to the whole wall.
  await page.locator('.plan-tools a:has-text("Wall")').tap();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}/design$`));
});
