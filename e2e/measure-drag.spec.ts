/**
 * Measure with the crosshair, and live dimensions while dragging a fixture (owner, Dec 20: "tightening up the measuring
 * tool and showing dimensions while dragging like in the bulkhead tool").
 */
import { expect, test, type Page } from '@playwright/test';
import { enterBuild, layout, newJobPlan, onFloor, place, rowButton } from './helpers';

test.beforeEach(async ({ page }) => {
  await newJobPlan(page); // 8′ × 5′: 96″ one way, 60″ the other
});

/** A finger down at a spot on the floor (fractions), optionally sliding, then up. */
async function touch(page: Page, fx: number, fy: number, slide?: { dx: number; dy: number }) {
  const svg = await page.locator('.plan-svg svg').boundingBox();
  const p = await onFloor(page, fx, fy);
  const x = svg!.x + p.x;
  const y = svg!.y + p.y;
  await page.mouse.move(x, y);
  await page.mouse.down();
  if (slide) await page.mouse.move(x + slide.dx, y + slide.dy, { steps: 6 });
  return async () => {
    await page.mouse.up();
    await page.waitForTimeout(450);
  };
}

test('Measure: its words and Done in the top row; corner to corner reads the wall', async ({ page }) => {
  await page.locator('.plan-tools button:has-text("Measure")').tap();
  await page.waitForTimeout(300);
  expect((await layout(page)).tip).toBe('Measure: touch the first spot | Done');
  // Top-left corner, then top-right corner: across the 60″ wall.
  await (await touch(page, 0, 0))();
  expect((await layout(page)).tip).toContain('Now the second spot');
  const up = await touch(page, 1, 0);
  // While the finger is down: the crosshair and the live length.
  await expect(page.locator('.plan-svg .measure-aim')).toHaveCount(1);
  expect((await layout(page)).tip).toMatch(/^60″/);
  await up();
  await expect(page.locator('.plan-svg .measure-aim')).toHaveCount(0);
  expect((await layout(page)).tip).toMatch(/^60″ \(5['′]-0″\) \| Done$/);
  await rowButton(page, 'Done');
  expect((await layout(page)).tip).toBeNull();
});

test('Measure: once the finger slides, the crosshair rides above it', async ({ page }) => {
  await page.locator('.plan-tools button:has-text("Measure")').tap();
  await page.waitForTimeout(300);
  const up = await touch(page, 0.5, 0.8, { dx: 0, dy: -20 });
  const ring = await page.locator('.plan-svg .measure-aim .aim-ring').boundingBox();
  const svg = await page.locator('.plan-svg svg').boundingBox();
  const finger = await onFloor(page, 0.5, 0.8);
  // About 64px above where the finger is now (finger at its start − 20).
  expect(svg!.y + finger.y - 20 - (ring!.y + ring!.height / 2)).toBeGreaterThan(40);
  await up();
});

test('dragging a fixture shows its distance to each corner, live, in the top row', async ({ page }) => {
  await enterBuild(page);
  await place(page, 'Toilet', -0.01, 0.5);
  await rowButton(page, 'Done');
  // Grab the toilet and slide it along its wall.
  const box = await page.locator('.plan-svg [data-id]').filter({ has: page.locator('ellipse') }).first().boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2 + 40, { steps: 8 });
  await expect(page.locator('.plan-svg .drag-dims text')).toHaveCount(2);
  const tip = (await layout(page)).tip!;
  expect(tip).toMatch(/^Toilet: ℄ [\d ⁄/]+″ from left · [\d ⁄/]+″ from right$/);
  await page.mouse.up();
  await page.waitForTimeout(450);
  await expect(page.locator('.plan-svg .drag-dims')).toHaveCount(0);
  expect((await layout(page)).tip).toBeNull();
});

test('Measure: the drawing goes black and white while measuring, color after', async ({ page }) => {
  await page.locator('.plan-tools button:has-text("Measure")').tap();
  await page.waitForTimeout(300);
  await expect(page.locator('.plan-svg svg > g.mono[filter]')).toHaveCount(1);
  await rowButton(page, 'Done');
  await expect(page.locator('.plan-svg svg g.mono')).toHaveCount(0);
});

test('Measure: from a wall face it holds square, and Free lets it go', async ({ page }) => {
  await page.locator('.plan-tools button:has-text("Measure")').tap();
  await page.waitForTimeout(300);
  // Middle of the left wall's face: a wall face, so the second spot squares off it.
  await (await touch(page, 0, 0.5))();
  let l = await layout(page);
  expect(l.tip).toBe('Free | Second spot: square off the wall | Done');
  await rowButton(page, 'Free');
  l = await layout(page);
  expect(l.tip).toBe('Square | Now the second spot | Done');
  // Free: to a spot up and across reads more than straight across (60″).
  await (await touch(page, 1, 0.1))();
  const tip = (await layout(page)).tip!;
  const inches = Number(tip.split('″')[0]!.split(' ')[0]);
  expect(inches).toBeGreaterThan(60);
});

test('Build: a card has Undo opposite Done; undoing a drag keeps the card open', async ({ page }) => {
  await enterBuild(page);
  await place(page, 'Toilet', -0.01, 0.5);
  expect((await layout(page)).tip).toBe('Undo | Toilet · Existing▾ | Done');
  const field = page.locator('.edit-sheet input[data-field]').first();
  const before = await field.inputValue();
  await page.waitForTimeout(1000); // a separate step from placing it
  const box = await page.locator('.plan-svg [data-id]').filter({ has: page.locator('ellipse') }).first().boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2 + 50, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect(await field.inputValue()).not.toBe(before);
  await rowButton(page, 'Undo');
  expect((await layout(page)).sheet).not.toBeNull();
  // "Undone" shows in the row for a moment, then the card's name again.
  await expect.poll(async () => (await layout(page)).tip, { timeout: 5000 }).toBe('Undo | Toilet · Existing▾ | Done');
  expect(await page.locator('.edit-sheet input[data-field]').first().inputValue()).toBe(before);
});

test('a ceiling point (exhaust fan) drags anywhere, with the crosshair and its distances off two walls', async ({ page }) => {
  await enterBuild(page);
  await page.locator('.build-bar .bar-add').tap();
  await page.waitForTimeout(450);
  await page.locator('.add-tile:visible').filter({ hasText: /Exhaust fan\s*$/ }).first().tap();
  await page.waitForTimeout(600);
  const out = page.locator('.edit-sheet input[data-field="out"]');
  const before = await out.inputValue();
  await rowButton(page, 'Done');
  const fanId = await page.locator('.plan-svg svg [data-id]').last().getAttribute('data-id');
  const fan = page.locator(`.plan-svg svg [data-id="${fanId}"]`).first();
  const box = await fan.boundingBox();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y + 90, { steps: 10 });
  await expect(page.locator('.plan-svg .drag-dims .aim-ring')).toHaveCount(1);
  expect((await layout(page)).tip).toMatch(/^Exhaust fan: .+ off wall \d+ · .+ off wall \d+$/);
  await page.mouse.up();
  await page.waitForTimeout(500);
  await expect(page.locator('.plan-svg .drag-dims')).toHaveCount(0);
  // It moved out from its wall (both numbers live in its card).
  const nb = await fan.boundingBox();
  await page.mouse.click(nb!.x + nb!.width / 2, nb!.y + nb!.height / 2);
  await page.waitForTimeout(500);
  expect(await page.locator('.edit-sheet input[data-field="out"]').inputValue()).not.toBe(before);
});
