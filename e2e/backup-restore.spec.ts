/**
 * Back up and restore (owner, Dec 28: "when I press "restore from a file" and select the backup, nothing loads").
 * The file field now sits on the page while the phone's picker is open.
 */
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('a backup made on Home restores its jobs on a phone with none', async ({ page, context }) => {
  await page.goto('/');
  await page.getByText('New job', { exact: true }).first().tap();
  await page.locator('.nj-sheet input').nth(0).fill('Restore Test Bath');
  await page.locator('.nj-sheet input').nth(1).fill('96');
  await page.locator('.nj-sheet input').nth(2).fill('60');
  await page.locator('.nj-build').tap();
  await page.waitForURL(/#\/job\//);

  await page.goto('/');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Back up all jobs' }).tap(),
  ]);
  const text = readFileSync((await download.path())!, 'utf8');
  expect(text).toContain('Restore Test Bath');

  // A phone with no jobs: a fresh page with its storage cleared.
  const fresh = await context.newPage();
  await page.close();
  await fresh.goto('/');
  await fresh.evaluate(
    () =>
      new Promise<void>((done) => {
        localStorage.clear();
        indexedDB.databases().then((dbs) => {
          let left = dbs.length;
          if (!left) done();
          for (const d of dbs) {
            const r = indexedDB.deleteDatabase(d.name!);
            r.onsuccess = r.onerror = r.onblocked = () => --left || done();
          }
        });
      }),
  );
  await fresh.reload();
  await expect(fresh.getByText('Restore Test Bath')).toHaveCount(0);

  const [chooser] = await Promise.all([
    fresh.waitForEvent('filechooser'),
    fresh.getByRole('button', { name: 'Restore from a file' }).tap(),
  ]);
  // The field is on the page while the picker is open (iPhone drops a loose one).
  await expect(fresh.locator('body > input[type=file]')).toHaveCount(1);
  await chooser.setFiles({ name: 'plumb-backup.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(fresh.getByText(/1 job added/)).toBeVisible();
  await expect(fresh.getByText('Restore Test Bath').first()).toBeVisible();
  await expect(fresh.locator('body > input[type=file]')).toHaveCount(0);
});
