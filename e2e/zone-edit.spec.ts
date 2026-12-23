/**
 * Editing the vanity wall on its vanity zone (owner, Dec 22: "let's proceed with opening up edits in elevation for the
 * vanity", and move the rest of the old vanity builder over so it can go): with Edit on, the vanity slides side to
 * side with no unlocking and its card types its spot; the mirror unlinks in its card and drags; the vanity's checks
 * and rough-in schedule sit under the zone; the old vanity builder's link opens the zone.
 */
import { expect, test, type Page } from '@playwright/test';
import { jobWithVanity, rowButton } from './helpers';

async function drag(page: Page, sel: string, dx: number, dy: number) {
  const b = (await page.locator(sel).first().boundingBox())!;
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(x + (dx * i) / 6, y + (dy * i) / 6);
  await page.mouse.up();
  await page.waitForTimeout(500);
}

test('vanity zone: the vanity slides and types its spot, the mirror unlinks and drags, checks and schedule under it', async ({ page }) => {
  const { base, wall } = await jobWithVanity(page);
  // The old vanity builder's link: the zone.
  await page.goto(`${base}/wall/${wall}/vanity`);
  await page.reload();
  await expect(page.locator('.build-view')).toContainText('Vanity zone');
  await page.locator('button:has-text("Skip the rest")').tap();
  await page.waitForTimeout(450);
  // Under the zone: the vanity's checks and its rough-in schedule.
  await expect(page.locator('.zone-checks li').first()).toBeAttached();
  expect(await page.locator('table.schedule tbody tr').count()).toBeGreaterThan(0);
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await expect(page.locator('html')).toHaveClass(/build-mode/);
  await page.waitForTimeout(400);

  // The vanity's card: its spot typed here.
  const face = (await page.locator('.plan-svg svg .face').boundingBox())!;
  await page.mouse.click(face.x + face.width * 0.5, face.y + face.height * 0.85);
  await page.waitForTimeout(500);
  const fromLeft = page.locator('.edit-sheet .num-box', { hasText: 'From left' }).locator('input');
  const before = parseFloat(await fromLeft.inputValue());
  await rowButton(page, 'Done');
  await page.waitForTimeout(450);
  // Slide it right: no Unlock first.
  const vid = await page.locator('.plan-svg svg .ex-item:not([data-id^="vx-"])').evaluateAll((els) =>
    els.map((e) => e.getAttribute('data-id')).find((id) => !!id && document.querySelector(`.ex-item[data-id="${id}"] .ex-vanity, .ex-item[data-id="${id}"] [class*="vanity"]`)),
  );
  await drag(page, vid ? `.ex-item[data-id="${vid}"]` : '.plan-svg svg .ex-item:not([data-id^="vx-"])', 30, 0);
  await page.mouse.click(face.x + face.width * 0.5, face.y + face.height * 0.85);
  await page.waitForTimeout(500);
  const after = parseFloat(await fromLeft.inputValue());
  expect(after).not.toBe(before);
  await rowButton(page, 'Done');
  await page.waitForTimeout(450);

  // The mirror: linked to start, Unlink in its card, then it drags up.
  await page.locator('.ex-item[data-id^="vx-mirror"]').tap();
  await page.waitForTimeout(400);
  await expect(page.locator('.edit-sheet .lock-box')).toContainText('Linked to');
  await page.locator('.edit-sheet button:has-text("Unlink")').tap();
  await page.waitForTimeout(400);
  await rowButton(page, 'Done');
  await page.waitForTimeout(450);
  const m0 = (await page.locator('.ex-item[data-id^="vx-mirror"]').boundingBox())!;
  await drag(page, '.ex-item[data-id^="vx-mirror"]', 0, -40);
  const m1 = (await page.locator('.ex-item[data-id^="vx-mirror"]').boundingBox())!;
  expect(m1.y).toBeLessThan(m0.y - 5);
});

test("vanity zone: + adds the vanity's own pieces only; the thing tapped is outlined", async ({ page }) => {
  const { base, wall } = await jobWithVanity(page);
  await page.goto(`${base}/wall/${wall}/zone`);
  await page.reload();
  await page.locator('button:has-text("Skip the rest")').tap();
  await page.waitForTimeout(450);
  await page.locator('.plan-tools button:has-text("Edit")').tap();
  await page.waitForTimeout(400);
  // The mirror tapped: outlined (owner, Dec 22: "just the selected object's outline").
  await page.locator('.ex-item[data-id^="vx-mirror"]').tap();
  await page.waitForTimeout(400);
  await expect(page.locator('.plan-svg svg .ex-sel')).toHaveCount(1);
  await rowButton(page, 'Done');
  await page.waitForTimeout(450);
  await expect(page.locator('.plan-svg svg .ex-sel')).toHaveCount(0);
  // + : the vanity's pieces, no doors, no bidet outlet or storage cabinet (owner: "vanity related items only").
  await page.locator('.build-bar .bar-add').tap();
  await page.waitForTimeout(400);
  const tiles = await page.locator('.edit-sheet .add-tile').allInnerTexts();
  expect(tiles.map((t) => t.trim())).toEqual(['Mirror', 'Medicine cabinet', 'Light bar', 'Sconces', 'Vanity outlet', 'Wall outlet']);
  // Sconces: the pair drawn, both outlined, their card open.
  await page.locator('.edit-sheet .add-tile', { hasText: 'Sconces' }).tap();
  await page.waitForTimeout(500);
  await expect(page.locator('.edit-sheet .sheet-head h2, .head-tip')).toContainText(['Sconces']);
  await expect(page.locator('.ex-item[data-id^="vx-sconce"]')).toHaveCount(2);
  await expect(page.locator('.plan-svg svg .ex-sel')).toHaveCount(2);
  await rowButton(page, 'Done');
  await page.waitForTimeout(450);
  // The wall outlet: drawn on the zone, outlined, its card open.
  await page.locator('.build-bar .bar-add').tap();
  await page.waitForTimeout(400);
  await page.locator('.edit-sheet .add-tile', { hasText: 'Wall outlet' }).tap();
  await page.waitForTimeout(500);
  await expect(page.locator(`.ex-item[data-id="vanity-outlet:${wall}:wo"]`)).toHaveCount(1);
  await expect(page.locator('.plan-svg svg .ex-sel')).toHaveCount(1);
});
