/**
 * Shower and tub trim on the walls (owner, Dec 21: "I'm not seeing elevation views of shower head, valve or handheld
 * in either MEP mode or MEP off ... I think they should be visible in both plumbing MEP and with MEP off"): the valve
 * trim shows with MEP off and with Plumbing on, before and after the tub's plumbing points are placed.
 */
import { expect, test, type Page } from '@playwright/test';
import { enterBuild, newJobPlan, place } from './helpers';

/** A tub on the plan, its points placed or not; back on the job home, out of Build. */
async function tubJob(page: Page, placePoints: boolean) {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Tub', 0.5, 0.02);
  await page.waitForTimeout(500);
  if (placePoints) {
    await page.locator('.edit-sheet summary:has-text("Plumbing points")').tap();
    await page.locator('.edit-sheet button:has-text("Place its plumbing points")').tap();
    await expect(page.locator('.edit-sheet summary:has-text("Plumbing points (")')).toBeVisible();
  }
  await page.locator('button:has-text("Done"):visible').first().tap();
  await page.locator('[aria-label="Exit build mode"]').tap();
  await expect(page.locator('html')).not.toHaveClass(/build-mode/);
  await page.waitForTimeout(1000); // the save lands before the page reloads
  const base = page.url().replace(/(#\/job\/[^/]+).*/, '$1');
  await page.goto(base);
  const walls = await page.$$eval('a[href*="/wall/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')!.split('/wall/')[1].split('/')[0]))]);
  return { base, walls };
}

/** How many valve plates (7″ round) and V points a wall shows with MEP set to `mep`. */
async function onWall(page: Page, base: string, wall: string, mep: string) {
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), ['planMep:' + base.split('/job/')[1], mep]);
  await page.goto(`${base}/wall/${wall}/existing`);
  await page.reload(); // the same link again doesn't redraw
  await expect(page.locator('.plan-svg svg .face')).toBeVisible();
  return page.evaluate(() => ({
    plates: [...document.querySelectorAll('.plan-svg svg circle')].filter((c) => c.getAttribute('r') === '3.5').length,
    points: [...document.querySelectorAll('.plan-svg svg text')].filter((t) => t.textContent === 'V').length,
  }));
}

for (const placed of [false, true]) {
  test(`tub, points ${placed ? 'placed' : 'not placed yet'}: the valve trim with MEP off and Plumbing on`, async ({ page }) => {
    const { base, walls } = await tubJob(page, placed);
    let wall = '';
    for (const w of walls) if ((await onWall(page, base, w, 'none')).plates === 1) wall = w;
    expect(wall, 'a wall shows the valve trim with MEP off').not.toBe('');
    expect(await onWall(page, base, wall, 'none')).toEqual({ plates: 1, points: 0 });
    await page.locator('.plan-svg').screenshot({ path: '/tmp/claude-0/-home-user-takeoff/a1a14e42-c21f-59ed-af6c-b7cfbf7af4ca/scratchpad/trim-' + placed + '-off.png' });
    expect(await onWall(page, base, wall, 'plumbing'), 'Plumbing on: the trim, and the point once placed').toEqual({ plates: 1, points: placed ? 1 : 0 });
    await page.locator('.plan-svg').screenshot({ path: '/tmp/claude-0/-home-user-takeoff/a1a14e42-c21f-59ed-af6c-b7cfbf7af4ca/scratchpad/trim-' + placed + '-pl.png' });
  });
}
