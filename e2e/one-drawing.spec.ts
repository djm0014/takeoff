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
  // A new vanity: its setup questions open over the zone first (Dec 22, the old vanity builder retired).
  await page.locator('button:has-text("Skip the rest")').tap();
  await page.waitForTimeout(450);
  // The zone in Build's layout, locked (owner, Dec 22): Dims, Lines, MEP; no + or Undo until Edit.
  await expect(page.locator('.build-view')).toContainText('Vanity zone');
  await expect(page.locator('svg.ex-svg text.ex-h', { hasText: 'Faucet top' })).toHaveCount(1);
  await expect(page.locator('.build-bar .bar-add, .build-bar button[aria-label^="Add"]').first()).toBeHidden();
  await expect(page.locator('svg.ex-svg .ex-lead').first()).toBeAttached();
  // Lines are a switch in Dims (owner, Dec 24).
  await page.locator('.build-bar button:has-text("Dims")').tap();
  await page.locator('.sw-pill button:has-text("Level lines")').tap();
  await expect(page.locator('svg.ex-svg .ex-lead')).toHaveCount(0);
  await page.locator('.sw-pill button:has-text("Level lines")').tap();
  await page.locator('.build-view').tap();
  await expect(page.locator('.sw-pill')).toHaveCount(0);
  // Edit: building right here, the + shows; the mirror (set in the vanity builder for now) opens it.
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await expect(page.locator('.plan-tools button:has-text("Edit")')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.build-bar button[aria-label^="Add"]').first()).toBeVisible();
  // Edit on: the mirror's own sheet right here (owner, Dec 22: "when I unlock edit and tap the medicine cabinet, it
  // sends me back to the full wall view"), its fields to type in; the drawing follows.
  await page.locator('.ex-item[data-id^="vx-mirror"]').tap();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}/zone$`));
  await expect(page.locator('.edit-sheet .sheet-head h2')).toHaveText(/Mirror|Medicine cabinet/);
  await expect(page.locator('.edit-sheet')).not.toHaveClass(/viewing/);
  await expect(page.locator('.edit-sheet .sheet-body input').first()).toBeVisible();
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.waitForTimeout(450);
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await expect(page.locator('.build-bar button[aria-label^="Add"]').first()).toBeHidden();
  // Locked: the vanity's sheet, read only, says Edit (not Build); its Edit unlocks.
  await page.locator('.ex-item[data-id^="vx-vanity-light"]').tap();
  await expect(page.locator('.edit-sheet')).toHaveClass(/viewing/);
  await expect(page.locator('.edit-sheet .view-note')).toContainText('Tap Edit');
  await page.locator('.edit-sheet .view-note button:has-text("Edit")').tap();
  await expect(page.locator('.edit-sheet')).not.toHaveClass(/viewing/);
  await expect(page.locator('.plan-tools button:has-text("Edit")')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.waitForTimeout(450);
  // Wall: back to the whole wall.
  await page.locator('.plan-tools a:has-text("Wall")').tap();
  await expect(page).toHaveURL(new RegExp(`/wall/${wall}/design$`));
});
