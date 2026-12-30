/**
 * The iPhone app runs the page under the status bar (owner, Dec 30: "in build mode the problem is still the same with
 * buttons behind the clock and battery"; the phone reports 59 for it). Build hides the top bar, so its own top row has
 * to leave that room. Here the status bar's room is put on the page the way the app has it.
 */
import { expect, test, type Page } from '@playwright/test';
import { enterBuild, jobWithVanity } from './helpers';

const CLOCK = 59;

async function underClock(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { top: CLOCK, bottom: 34, left: 0, right: 0 } } as never);
}

/** The top of the first thing showing at the top of the screen, and whether anything sits above the clock line. */
async function topOfScreen(page: Page) {
  return page.evaluate(() => {
    const card = document.querySelector('.pinned .plan-card') as HTMLElement | null;
    const tb = document.querySelector('.topbar') as HTMLElement | null;
    const tbBox = tb?.getBoundingClientRect();
    const tbButtons = tb ? [...tb.querySelectorAll('button, a')].map((b) => b.getBoundingClientRect()).filter((r) => r.height > 0) : [];
    return { card: card?.getBoundingClientRect().top ?? -1, topbarH: tbBox?.height ?? 0, topbarButtons: Math.min(...tbButtons.map((r) => r.top), 999) };
  });
}

test('Build on the plan and a wall: nothing under the clock', async ({ page }) => {
  await underClock(page);
  const { base, wall } = await jobWithVanity(page);

  // Viewing: the top bar leaves the room.
  await page.goto(`${base}/plan`);
  await expect(page.locator('.plan-svg .floor')).toBeVisible();
  expect((await topOfScreen(page)).topbarButtons).toBeGreaterThanOrEqual(CLOCK);

  // Build on the plan: the top bar is hidden; the drawing's card starts below the clock.
  await enterBuild(page);
  const plan = await topOfScreen(page);
  expect(plan.topbarH).toBe(0);
  expect(plan.card).toBeGreaterThanOrEqual(CLOCK);

  // Build on a wall.
  await page.goto(`${base}/wall/${wall}/existing`);
  await expect(page.locator('.plan-svg svg .face')).toBeVisible();
  expect((await topOfScreen(page)).topbarButtons).toBeGreaterThanOrEqual(CLOCK);
  await page.locator('.plan-tools button:has-text("Build")').tap();
  await expect(page.locator('html')).toHaveClass(/build-mode/);
  await page.waitForTimeout(400);
  expect((await topOfScreen(page)).card).toBeGreaterThanOrEqual(CLOCK);
});
