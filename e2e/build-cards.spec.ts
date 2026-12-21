/**
 * Build on the floor plan, phone upright: the tool row, the cards, the plan above the card. Each test is a tap
 * sequence the owner found a bug with on Dec 19 (docs/backlog.md, "The top row in Build").
 */
import { expect, test } from '@playwright/test';
import { addTile, enterBuild, layout, newJobPlan, openAdd, place, rowButton, tapFloor } from './helpers';

test.beforeEach(async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
});

/** The plan and its orange outline end above the open card. */
async function expectPlanAboveCard(page: import('@playwright/test').Page) {
  const l = await layout(page);
  expect(l.sheet, 'a card is open').not.toBeNull();
  expect(l.card.bottom, 'the plan card ends above the card').toBeLessThanOrEqual(l.sheet!.top);
  return l;
}

test('Build starts near the top, and the tool row is the same height as Design and Exit', async ({ page }) => {
  const before = await layout(page);
  expect(before.card.top).toBeLessThanOrEqual(8);
  expect(before.head!.height).toBe(40);
  expect(before.exitShown).toBe(true);
  await openAdd(page);
  await addTile(page, 'Toilet').tap();
  await page.waitForTimeout(450);
  const placing = await layout(page);
  expect(placing.tip).toBe('Toilet: tap the wall it’s on | Cancel');
  expect(placing.head!.height).toBe(40);
  expect(placing.svg.height, 'the plan keeps its size while placing').toBe(before.svg.height);
  await rowButton(page, 'Cancel');
  expect((await layout(page)).tip).toBeNull();
});

test('the add card: name and Done in the tool row, Exit hidden, Done closes it', async ({ page }) => {
  await openAdd(page);
  const l = await expectPlanAboveCard(page);
  expect(l.tip).toMatch(/^Undo \| Add .* \| Done$/);
  expect(l.exitShown).toBe(false);
  await rowButton(page, 'Done');
  const after = await layout(page);
  expect(after.sheet).toBeNull();
  expect(after.exitShown).toBe(true);
  expect(after.build).toBe(true);
});

test('every card is the same size, with its icon, and the plan above it', async ({ page }) => {
  await openAdd(page);
  const add = await layout(page);
  await rowButton(page, 'Done');

  await place(page, 'Shower', 0.5, -0.01);
  const shower = await expectPlanAboveCard(page);
  expect(shower.tip).toBe('Undo | Shower · Existing▾ | Done');
  expect(shower.icon).toBe(true);
  await rowButton(page, 'Done');

  await place(page, 'Toilet', 0.01, 0.8);
  const toilet = await expectPlanAboveCard(page);
  expect(toilet.tip).toBe('Undo | Toilet · Existing▾ | Done');
  expect(toilet.icon).toBe(true);

  expect(shower.sheet!.top).toBe(add.sheet!.top);
  expect(toilet.sheet!.height).toBe(shower.sheet!.height);
});

test('with a card open, tapping another thing or the same one keeps the plan above the card', async ({ page }) => {
  await place(page, 'Shower', 0.5, -0.01);
  await rowButton(page, 'Done');
  await place(page, 'Toilet', 0.01, 0.8);
  await expectPlanAboveCard(page);

  await tapFloor(page, 0.5, 0.15); // the shower, with the toilet's card open
  expect((await expectPlanAboveCard(page)).tip).toBe('Undo | Shower · Existing▾ | Done');
  await tapFloor(page, 0.5, 0.15); // the shower again
  expect((await expectPlanAboveCard(page)).tip).toBe('Undo | Shower · Existing▾ | Done');
});

test('Done puts the plan back to full size', async ({ page }) => {
  const full = await layout(page);
  await place(page, 'Shower', 0.5, -0.01);
  expect((await layout(page)).svg.height).toBeLessThan(full.svg.height);
  await rowButton(page, 'Done');
  expect((await layout(page)).svg.height).toBe(full.svg.height);
});

for (const which of ['add', 'edit'] as const) {
  test(`the phone's swipe back leaves Build and closes the ${which} card`, async ({ page }) => {
    if (which === 'add') await openAdd(page);
    else await place(page, 'Shower', 0.5, -0.01);
    expect((await layout(page)).sheet).not.toBeNull();
    await page.goBack();
    await page.waitForTimeout(500);
    const l = await layout(page);
    expect(l.build).toBe(false);
    expect(l.sheet).toBeNull();
    expect(l.tip).toBeNull();
  });
}

test('sideways: the card keeps its own heading (no tool row there)', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(500);
  await page.locator('[aria-label^="Add"] >> visible=true').first().tap();
  await page.waitForTimeout(450);
  const head = page.locator('.edit-sheet .sheet-head');
  await expect(head).toBeVisible();
  await expect(page.locator('.edit-sheet')).not.toHaveClass(/in-row/);
});

test('a card\'s status and wall: tap its name in the top row', async ({ page }) => {
  await place(page, 'Toilet', 0.01, 0.8);
  expect((await layout(page)).tip).toBe('Undo | Toilet · Existing▾ | Done');
  // The card opens on its numbers: no row of pickers on top.
  await expect(page.locator('.edit-sheet .sheet-head')).toBeHidden();
  await page.locator('.head-tip .tip-text').tap();
  await page.waitForTimeout(300);
  const menu = page.locator('.pop-menu');
  await expect(menu).toBeVisible();
  await expect(menu.locator('button:has-text("Wall 1")')).toBeVisible();
  await menu.locator('button', { hasText: /^New$/ }).tap();
  await page.waitForTimeout(500);
  expect((await layout(page)).tip).toBe('Undo | Toilet · New▾ | Done');
});

test('the vanity\'s card works like the others: status and wall up top, the layout link inside the card', async ({ page }) => {
  // Leave Build before going to Design (Build adds a step to the phone's back history), then build there.
  await page.locator('[aria-label="Exit build mode"]').tap();
  await expect(page.locator('html')).not.toHaveClass(/build-mode/);
  await page.waitForTimeout(400);
  await page.goto(page.url().replace(/(#\/job\/[^/]+).*/, '$1/plan/design'));
  await page.waitForURL(/\/plan\/design$/);
  await expect(page.locator('.plan-svg .floor')).toBeVisible();
  await page.waitForTimeout(400);
  await enterBuild(page);
  await expect(page).toHaveURL(/\/plan\/design$/);
  await place(page, 'Vanity', -0.005, 0.5);
  expect((await layout(page)).tip).toBe('Undo | Vanity · New▾ | Done');
  await expect(page.locator('.edit-sheet .sheet-head')).toBeHidden();
  // No card inside the card: its own row of pickers is gone; the link to the layout is first.
  await expect(page.locator('.edit-sheet .sheet-body .card-head .mini-select')).toHaveCount(0);
  await expect(page.locator('.edit-sheet .sheet-body a.vanity-go')).toBeVisible();
});
