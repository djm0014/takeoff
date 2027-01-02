/**
 * Sharing a file in the iPhone app (owner, Jan 2): written to the app's cache, then iPhone's own share sheet.
 * The app's file and share tools are stood in by fakes here; the real share sheet is only on the phone.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const writeFile = vi.fn(async (o: { path: string }) => ({ uri: `file:///cache/${o.path}` }));
const share = vi.fn(async (_o: { title: string; files: string[] }) => ({}));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/filesystem', () => ({ Filesystem: { writeFile }, Directory: { Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' } }));
vi.mock('@capacitor/share', () => ({ Share: { share } }));

import { canShareFile, inApp, shareFile } from '../src/lib/shareFile';

describe('shareFile in the app', () => {
  beforeEach(() => {
    writeFile.mockClear();
    share.mockClear();
  });

  it('writes a backup to the cache as text and opens the share sheet on it', async () => {
    expect(inApp()).toBe(true);
    const how = await shareFile('DraftThat backup.json', '{"jobs":[]}', 'application/json');
    expect(how).toBe('shared');
    expect(writeFile).toHaveBeenCalledWith(expect.objectContaining({ path: 'share/DraftThat backup.json', data: '{"jobs":[]}', directory: 'CACHE', encoding: 'utf8' }));
    expect(share).toHaveBeenCalledWith({ title: 'DraftThat backup.json', files: ['file:///cache/share/DraftThat backup.json'] });
  });

  it('writes a PDF as base64 (no text encoding)', async () => {
    await shareFile('Bath.pdf', new Blob(['%PDF-1.4'], { type: 'application/pdf' }), 'application/pdf');
    const arg = writeFile.mock.calls[0]![0] as unknown as { data: string; encoding?: string };
    expect(arg.encoding).toBeUndefined();
    expect(atob(arg.data)).toBe('%PDF-1.4');
  });

  it('closing the share sheet is "cancelled", not an error; a real failure throws', async () => {
    share.mockRejectedValueOnce(new Error('Share canceled'));
    expect(await shareFile('a.json', '{}', 'application/json')).toBe('cancelled');
    share.mockRejectedValueOnce(new Error('No activity'));
    await expect(shareFile('a.json', '{}', 'application/json')).rejects.toThrow('No activity');
  });

  it('the app always has a share sheet', () => {
    expect(canShareFile(new File(['x'], 'x.pdf'))).toBe(true);
  });
});
