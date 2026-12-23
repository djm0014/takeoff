/**
 * The wall screens' Build works the same as the floor plan's (design rule 13, owner Dec 20: "the build tool should be
 * universal and share all characteristics across the app"). The same checks as `build-cards.spec.ts`, on the walls.
 */
import { expect, test, type Page } from '@playwright/test';
import { jobWithVanity, layout, rowButton, wallBuild } from './helpers';

/** The drawing and its orange outline end above the open card. */
async function expectAboveCard(page: Page) {
  const l = await layout(page);
  expect(l.sheet, 'a card is open').not.toBeNull();
  expect(l.card.bottom, 'the drawing card ends above the card').toBeLessThanOrEqual(l.sheet!.top);
  return l;
}

let job: { base: string; wall: string };
test.beforeEach(async ({ page }) => {
  job = await jobWithVanity(page);
});

for (const view of ['existing', 'zone'] as const) {
  test(`${view}: Build's top row holds the view's name and Exit, 40px, near the top`, async ({ page }) => {
    await wallBuild(page, job.base, job.wall, view);
    const l = await layout(page);
    expect(l.head!.height).toBe(40);
    expect(l.card.top).toBeLessThanOrEqual(8);
    expect(l.exitShown).toBe(true);
    expect(l.tip).toBeNull();
  });

  test(`${view}: the add card puts its name, Undo and Done in the top row; Done closes it`, async ({ page }) => {
    await wallBuild(page, job.base, job.wall, view);
    await page.locator('.build-bar .bar-add').tap();
    await page.waitForTimeout(500);
    const l = await expectAboveCard(page);
    expect(l.tip).toMatch(/^Undo \| Add .* \| Done$/);
    expect(l.exitShown).toBe(false);
    await rowButton(page, 'Done');
    const after = await layout(page);
    expect(after.sheet).toBeNull();
    expect(after.exitShown).toBe(true);
  });

  test(`${view}: the phone's swipe back leaves Build and closes the card`, async ({ page }) => {
    await wallBuild(page, job.base, job.wall, view);
    await page.locator('.build-bar .bar-add').tap();
    await page.waitForTimeout(500);
    expect((await layout(page)).sheet).not.toBeNull();
    await page.goBack();
    await page.waitForTimeout(500);
    const l = await layout(page);
    // A detail keeps Build's layout, locked (design rule 14).
    if (view === 'zone') expect(l.locked).toBe(true);
    else expect(l.build).toBe(false);
    expect(l.sheet).toBeNull();
    expect(l.tip).toBeNull();
  });
}

test('vanity zone: a thing tapped opens its card in the top row, the same size as the add card', async ({ page }) => {
  // The vanity zone (the old vanity builder retired, Dec 22): its setup questions first, then Edit.
  await page.goto(`${job.base}/wall/${job.wall}/zone`);
  await page.reload();
  await page.locator('button:has-text("Skip the rest")').tap();
  await page.waitForTimeout(450);
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await expect(page.locator('html')).toHaveClass(/build-mode/);
  await page.waitForTimeout(500);
  await page.locator('.build-bar .bar-add').tap();
  await page.waitForTimeout(500);
  const add = await layout(page);
  await rowButton(page, 'Done');
  // The vanity, low in the middle of the wall.
  const face = await page.locator('.plan-svg svg .face').boundingBox();
  await page.mouse.click(face!.x + face!.width * 0.5, face!.y + face!.height * 0.85);
  await page.waitForTimeout(600);
  const l = await expectAboveCard(page);
  expect(l.tip).toBe('Undo | Vanity | Done');
  expect(l.icon).toBe(true);
  expect(l.sheet!.top).toBe(add.sheet!.top);
});

test('existing: dragging an outlet shows its numbers in the top row, gone after', async ({ page }) => {
  await wallBuild(page, job.base, job.wall, 'existing');
  await page.locator('.build-bar .bar-add').tap();
  await page.waitForTimeout(500);
  await page.locator('.add-tile:visible').filter({ hasText: /^\s*Outlet\s*$/ }).first().tap();
  await page.waitForTimeout(600);
  if ((await layout(page)).sheet) await rowButton(page, 'Done');
  const box = await page.locator('.plan-svg svg [data-id]').last().boundingBox();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y, { steps: 8 });
  const tip = (await layout(page)).tip;
  expect(tip).toMatch(/″/);
  await page.mouse.up();
  await page.waitForTimeout(450);
  expect((await layout(page)).tip).toBeNull();
});

for (const view of ['existing', 'design'] as const) {
  test(`${view}: Measure on the wall: top row, square off the floor, black and white, Done`, async ({ page }) => {
    await page.goto(`${job.base}/wall/${job.wall}/${view}`);
    await expect(page.locator('.plan-svg svg .face')).toBeVisible();
    await page.locator('.plan-tools button:has-text("Measure")').tap();
    await page.waitForTimeout(300);
    expect((await layout(page)).tip).toBe('Measure: touch the first spot | Done');
    await expect(page.locator('.plan-svg svg > g.mono[filter]')).toHaveCount(1);
    const face = await page.locator('.plan-svg svg .face').boundingBox();
    // On the floor line, near the left: a face, so the second spot holds square (straight up).
    await page.mouse.click(face!.x + face!.width * 0.1, face!.y + face!.height - 1);
    await page.waitForTimeout(450);
    expect((await layout(page)).tip).toBe('Free | Second spot: square off the wall | Done');
    // Straight up to the ceiling line: the wall's height.
    await page.mouse.click(face!.x + face!.width * 0.1, face!.y + 1);
    await page.waitForTimeout(450);
    expect((await layout(page)).tip).toMatch(/^\d+[\d /]*″ \(.*\) \| Done$/);
    await rowButton(page, 'Done');
    expect((await layout(page)).tip).toBeNull();
    await expect(page.locator('.plan-svg svg g.mono')).toHaveCount(0);
  });
}
