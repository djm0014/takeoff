/**
 * A shower's entry and glass (owner, Dec 21: "establish curb vs curbless and shower door type. there are 2 really.
 * sliding double doors and a hinged glass door with an accompanying fixed glass panel"): chosen in its card, drawn on
 * the plan (the door's swing) and on its wall.
 */
import { expect, test } from '@playwright/test';
import { enterBuild, newJobPlan, place } from './helpers';

test('shower: curb or curbless, hinged door + panel or sliding doors', async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Shower', 0.5, 0.02);
  await page.waitForTimeout(500);
  const card = page.locator('.edit-sheet');
  await card.locator('summary:has-text("More")').tap();
  // A new shower: curb, hinged door + panel, door on the right; the swing on the plan.
  await expect(card.getByRole('radio', { name: 'Curb', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(card.getByRole('radio', { name: 'Hinged door + panel' })).toHaveAttribute('aria-checked', 'true');
  await expect(card.getByText('Door on the')).toBeVisible();
  await expect(page.locator('.plan-svg svg path[d*="A24 24"]')).toHaveCount(1);
  await page.screenshot({ path: '/tmp/claude-0/-home-user-takeoff/a1a14e42-c21f-59ed-af6c-b7cfbf7af4ca/scratchpad/sg-hinged.png' });

  // Sliding: no swing, no door side.
  await card.getByRole('radio', { name: 'Sliding doors' }).tap();
  await page.waitForTimeout(400);
  await expect(page.locator('.plan-svg svg path[d*="A24 24"]')).toHaveCount(0);
  await expect(card.getByText('Door on the')).toHaveCount(0);

  // Back to hinged, curbless, door on the left; then the shower's wall.
  await card.getByRole('radio', { name: 'Hinged door + panel' }).tap();
  await page.waitForTimeout(400);
  await card.getByRole('radio', { name: 'Curbless' }).tap();
  await page.waitForTimeout(400);
  await card.getByRole('radio', { name: 'Left', exact: true }).tap();
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/tmp/claude-0/-home-user-takeoff/a1a14e42-c21f-59ed-af6c-b7cfbf7af4ca/scratchpad/sg-plan.png' });
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.locator('[aria-label="Exit build mode"]').tap();
  await expect(page.locator('html')).not.toHaveClass(/build-mode/);
  await page.waitForTimeout(1000);
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  await page.goto(base);
  const walls = await page.$$eval('a[href*="/wall/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')!.split('/wall/')[1].split('/')[0]))]);
  // The shower's wall: the door and the panel, 72″ tall from the floor.
  let glass = 0;
  for (const w of walls) {
    await page.goto(`${base}/wall/${w}/existing`);
    await page.reload();
    await expect(page.locator('.plan-svg svg .face')).toBeVisible();
    glass = await page.locator('.plan-svg svg rect[height="72"]').count();
    if (glass === 2) break; // an end wall shows just the glass's edge, from the side
  }
  expect(glass, 'the door and the panel on the shower\'s wall').toBe(2);
  await page.locator('.plan-svg').screenshot({ path: '/tmp/claude-0/-home-user-takeoff/a1a14e42-c21f-59ed-af6c-b7cfbf7af4ca/scratchpad/sg-wall.png' });
});
