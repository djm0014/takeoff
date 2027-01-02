/**
 * Send a file from the phone (owner, Jan 2: PDFs and backups in the iPhone app). In the app, the web's ways (a
 * download link, the browser's file share) don't work reliably: the file is written to the app's cache and handed
 * to iPhone's own share sheet (Save to Files, AirDrop, Mail, Print for a PDF). On the web, the browser's share
 * sheet where it takes files, else a download. Call it from the tap itself (Safari opens the share sheet only then).
 */
import { Capacitor } from '@capacitor/core';

/** True inside the iPhone app. */
export const inApp = (): boolean => __NATIVE__ || Capacitor.isNativePlatform();

export type Shared = 'shared' | 'cancelled' | 'downloaded';

/** The app's share sheet: the file written to the cache, then shared. Rejects only on a real failure. */
async function shareInApp(name: string, data: Blob | string, title: string): Promise<Shared> {
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const path = `share/${name}`;
  const written =
    typeof data === 'string'
      ? await Filesystem.writeFile({ path, data, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true })
      : await Filesystem.writeFile({ path, data: await toBase64(data), directory: Directory.Cache, recursive: true });
  try {
    await Share.share({ title, files: [written.uri] });
    return 'shared';
  } catch (err) {
    // Closing the share sheet without picking anything rejects with "Share canceled".
    if (/cancel/i.test(String((err as Error)?.message ?? err))) return 'cancelled';
    throw err;
  }
}

async function toBase64(b: Blob): Promise<string> {
  const bytes = new Uint8Array(await b.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function download(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Whether this browser's share sheet takes this file (the app always has one). */
export function canShareFile(file: File): boolean {
  return inApp() || (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] }));
}

/** Share a file: the app's share sheet, the browser's, or a download. */
export async function shareFile(name: string, data: Blob | string, type: string, title = name): Promise<Shared> {
  if (inApp()) return shareInApp(name, data, title);
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
  const file = new File([blob], name, { type });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return 'cancelled';
      throw err;
    }
  }
  download(name, blob);
  return 'downloaded';
}
