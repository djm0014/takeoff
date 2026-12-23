import { expect, type Page } from '@playwright/test';

/** A new 8′ × 5′ job, on its floor plan. */
export async function newJobPlan(page: Page) {
  await page.goto('/');
  await page.getByText('New job', { exact: true }).first().tap();
  await page.locator('.nj-sheet input').nth(1).fill('96');
  await page.locator('.nj-sheet input').nth(2).fill('60');
  await page.locator('.nj-build').tap();
  await page.waitForURL(/#\/job\//);
  await page.goto(page.url().replace(/(#\/job\/[^/]+).*/, '$1/plan'));
  await expect(page.locator('.plan-svg .floor')).toBeVisible();
}

export async function enterBuild(page: Page) {
  await page.locator('[aria-label^="Build mode"]').tap();
  await expect(page.locator('html')).toHaveClass(/build-mode/);
  await page.waitForTimeout(500); // the layout settles a frame later
}

/** The drawing's point at a fraction of the room's floor (0,0 top left; 1,1 bottom right), in the svg's own box. */
export async function onFloor(page: Page, fx: number, fy: number) {
  return page.evaluate(
    ([fx, fy]) => {
      const r = document.querySelector('.plan-svg .floor')!.getBoundingClientRect();
      const s = document.querySelector('.plan-svg svg')!.getBoundingClientRect();
      return { x: r.left + r.width * fx - s.left, y: r.top + r.height * fy - s.top };
    },
    [fx, fy] as const,
  );
}

/** Tap the drawing at a fraction of the floor, then wait out the app's stray-tap guard. */
export async function tapFloor(page: Page, fx: number, fy: number) {
  await page.locator('.plan-svg svg').tap({ position: await onFloor(page, fx, fy) });
  await page.waitForTimeout(450);
}

/** + → a fixture → tap the wall at a fraction of the floor (just outside it, on the wall). */
export async function place(page: Page, name: string, fx: number, fy: number) {
  await openAdd(page);
  await addTile(page, name).tap();
  await expect(page.locator('.head-tip')).toContainText(`${name}: tap`);
  await page.waitForTimeout(450);
  await tapFloor(page, fx, fy);
}

/** + in the Build bar. */
export async function openAdd(page: Page) {
  await page.locator('.build-bar .bar-add').tap();
  await page.waitForTimeout(450);
}

/** A tile in the add card, by its exact name. */
export function addTile(page: Page, name: string) {
  return page.locator('.add-tile:visible').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) });
}

/** The tool row's Done (or Cancel). */
export async function rowButton(page: Page, label: string) {
  await page.locator(`.head-tip button:has-text("${label}")`).tap();
  await page.waitForTimeout(450);
}

/** Where things sit on the screen, in CSS pixels. */
export async function layout(page: Page) {
  return page.evaluate(() => {
    const box = (s: string) => {
      const e = document.querySelector<HTMLElement>(s);
      if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null;
      const r = e.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) };
    };
    const sheet = document.querySelector<HTMLElement>('.edit-sheet')!;
    const tip = document.querySelector<HTMLElement>('.head-tip')!;
    return {
      card: box('.plan-card')!,
      head: box('.plan-card .plan-head'),
      svg: box('.plan-svg')!,
      sheet: sheet.hidden ? null : box('.edit-sheet'),
      tip: tip.hidden ? null : tip.innerText.replace(/\s*\n\s*/g, ' | ').trim(),
      // The way out of Build: Exit, or a detail's Edit (the vanity zone, design rule 14).
      exitShown: !!document.querySelector<HTMLElement>('[aria-label="Exit build mode"]')?.offsetParent || !!document.querySelector<HTMLElement>('.plan-tools button.zone-keep[aria-pressed]')?.offsetParent,
      build: document.documentElement.classList.contains('build-mode'),
      // A detail with Edit off: Build's layout, locked.
      locked: document.documentElement.classList.contains('detail-locked'),
      // The card's icon: in the top row (Dec 20), else in the card's own head.
      icon: !!document.querySelector('.head-tip:not([hidden]) .tip-icon svg') || !!sheet.querySelector<HTMLElement>('.sheet-head .sheet-icon')?.offsetParent,
    };
  });
}

/** A new 8′ × 5′ job with a new vanity on wall 1; returns the job's base hash and the vanity wall's id. */
export async function jobWithVanity(page: Page): Promise<{ base: string; wall: string }> {
  await newJobPlan(page);
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  await page.goto(base + '/plan/design');
  await expect(page.locator('.plan-svg .floor')).toBeVisible();
  await enterBuild(page);
  await place(page, 'Vanity', -0.005, 0.5);
  const link = await page.locator('.edit-sheet a[href*="/wall/"]').first().getAttribute('href');
  const wall = (link ?? '').match(/wall\/([^/]+)/)![1]!;
  await rowButton(page, 'Done');
  // Leave Build before going on (Build adds a step to the phone's back history).
  await page.locator('[aria-label="Exit build mode"]').tap();
  await expect(page.locator('html')).not.toHaveClass(/build-mode/);
  await page.waitForTimeout(400);
  return { base, wall };
}

/** A wall screen (existing, demo, framing, design) in Build, or the vanity zone with Edit on (its setup skipped). */
export async function wallBuild(page: Page, base: string, wall: string, view: string) {
  await page.goto(`${base}/wall/${wall}/${view}`);
  await expect(page.locator('.plan-svg svg .face')).toBeVisible();
  if (view === 'zone') {
    const skip = page.locator('button:has-text("Skip the rest")');
    if (await skip.isVisible()) await skip.tap();
    await page.waitForTimeout(450);
    await page.locator('.plan-tools button:has-text("Edit")').tap();
    await expect(page.locator('.plan-tools button:has-text("Edit")')).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(500);
    return;
  }
  await page.locator('.plan-tools button:has-text("Build")').tap();
  await expect(page.locator('html')).toHaveClass(/build-mode/);
  await page.waitForTimeout(500);
}
