import { test, expect } from '@playwright/test';
import { newJobPlan, enterBuild, place } from './helpers';

// Owner, Dec 25: "the pony wall creates the shower entrance ... the curb then becomes the width of the opening like a
// threshold. so the curb needs to be ... adjustable in width when attached to the shower pan".
test('the shower card has the curb: where it starts, how long, fit to the opening, full width', async ({ page }) => {
  await newJobPlan(page);
  await enterBuild(page);
  await place(page, 'Shower', -0.005, 0.3);
  const card = page.locator('.edit-sheet .curb-box').first();
  await expect(card).toBeVisible();
  const len = card.locator('input[aria-label="Curb length"]');
  await expect(len).not.toHaveValue('');
  // No pony wall across its front yet: it says so.
  await card.locator('button:has-text("Fit curb to the opening")').tap();
  await expect(page.getByText('No pony wall across the front of this shower.').first()).toBeVisible();
  // Typed: the curb shortens; Full width puts it back.
  const full = await len.inputValue();
  await len.fill('24');
  await len.dispatchEvent('input');
  await card.locator('button:has-text("Curb full width")').tap();
  await expect(len).toHaveValue(full);
});
