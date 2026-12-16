import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, makeRectangle } from '../src/plan/room';
import { fitSheet, jobSheets } from '../src/drawings/sheets';
import { fitOf, pageSvg, previewSvg } from '../src/drawings/page';
import { jpegsToPdf } from '../src/drawings/pdf';
import { cleanPaper, defaultPaper, type PaperSettings } from '../src/settings/paper';
import { defaultTitleBlock } from '../src/settings/titleBlock';

const doc = createJob({ name: 'Smith Bath' });
makeRectangle(doc, ensureRoom(doc).id, 60, 96);
const sheets = jobSheets(doc);
const tb = defaultTitleBlock();
const page = (paper: PaperSettings) => pageSvg(doc, sheets[0]!, 0, sheets.length, '', new Date(2026, 11, 11), [], () => '', { tb, paper });

describe('paper size and scale (owner, Dec 11)', () => {
  it('starts on 8½×11 at a standard scale; reads back only known choices', () => {
    expect(defaultPaper()).toEqual({ paper: 'letter', mode: 'scale' });
    expect(cleanPaper({ paper: 'archD', mode: 'fit' })).toEqual({ paper: 'archD', mode: 'fit' });
    expect(cleanPaper({ paper: 'A4', mode: 'huge' })).toEqual(defaultPaper());
  });

  it('makes the page the paper’s size, turned on a landscape sheet', () => {
    expect(page({ paper: 'letter', mode: 'scale' })).toContain('width="816" height="1056"');
    expect(page({ paper: 'tabloid', mode: 'scale' })).toContain('width="1056" height="1632"');
    const big = page({ paper: 'archD', mode: 'scale' });
    expect(big).toContain('width="2304" height="3456"');
    expect(big).toContain('on 24×36 · print at Actual size');
    const pv = previewSvg(doc, sheets[0]!, 0, 3, '', [], undefined, { tb, paper: { paper: 'archD', mode: 'scale' } });
    expect(pv.landscape).toBe(true);
    expect(pv.svg).toContain('width="3456" height="2304"');
  });

  it('bigger paper gives a bigger scale; the title block keeps its size', () => {
    const at = (paper: PaperSettings['paper']) => fitOf(sheets[0]!, tb, false, { paper, mode: 'scale' }).perFoot;
    // Wall numbers on the dimension line (Dec 16) leave the plan room for 3/4″ = 1′-0″ on letter.
    expect(at('letter')).toBe(0.75);
    expect(at('tabloid')).toBeGreaterThan(at('letter'));
    expect(at('archD')).toBeGreaterThanOrEqual(at('archC'));
    // Simple's footer line is the same height on any paper.
    const foot = (svg: string) => /<path d="M[\d.]+ ([\d.]+)H/.exec(svg)![1];
    const lH = 816 - 38.4 - Number(foot(page({ paper: 'letter', mode: 'scale' })));
    const dH = 2304 - 38.4 - Number(foot(page({ paper: 'archD', mode: 'scale' })));
    expect(Math.abs(lH - dH)).toBeLessThan(0.5);
  });

  it('To fit fills the page, says it’s not to scale, and has no scale bar', () => {
    const fit = fitSheet(110, 80, { landscape: { w: 7.6, h: 6.9 }, portrait: { w: 7.3, h: 7.9 } }, 'fit');
    expect(fit.label).toBe('Not to scale');
    expect(Math.max(fit.w / 7.6, fit.h / 6.9)).toBeCloseTo(1, 5);
    expect(fit.perFoot).toBeGreaterThan(fitSheet(110, 80).perFoot);
    const p = page({ paper: 'letter', mode: 'fit' });
    expect(p).toContain('Not to scale: written dimensions govern');
    expect(p).not.toContain('print at Actual size');
  });

  it('writes each PDF page at its paper size', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const text = new TextDecoder('latin1').decode(jpegsToPdf([{ jpeg, w: 10, h: 10, pt: { w: 24 * 72, h: 36 * 72 } }, { jpeg, w: 10, h: 10 }]));
    expect(text).toContain('/MediaBox [0 0 1728 2592]');
    expect(text).toContain('/MediaBox [0 0 612 792]');
  });
});
