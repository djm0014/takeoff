import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, makeRectangle } from '../src/plan/room';
import { jobSheets } from '../src/drawings/sheets';
import { fitOf, pageSvg } from '../src/drawings/page';
import { addLine, cleanTitleBlock, defaultTitleBlock, moveLine, removeLine, tbTexts, type TbStyle, type TitleBlock } from '../src/settings/titleBlock';

const job = { name: 'Smith Bath', client: 'Pat Smith', address: '12 Oak St', contractor: '', roomLine: '5\'-0" × 8\'-0"' };
const withText = (tb: TitleBlock, key: string, text: string): TitleBlock => ({ ...tb, lines: tb.lines.map((l) => (l.key === key ? { ...l, text } : l)) });

describe('title block settings (owner, Dec 11)', () => {
  it('starts on Simple with the company, job and status lines on', () => {
    const tb = defaultTitleBlock();
    expect(tb.style).toBe('simple');
    expect(tbTexts(tb, job).map((t) => t.text)).toEqual(['Smith Bath', '12 Oak St · Pat Smith', job.roomLine, 'STATUS: For pricing']);
  });

  it('shows stand-ins for what isn’t typed only when asked (the setup preview)', () => {
    const t = tbTexts(defaultTitleBlock(), job, true);
    expect(t[0]).toEqual({ key: 'company', text: '[Your company]', stand: true });
    expect(t.find((x) => x.key === 'license')?.text).toBe('Lic. [License #]');
  });

  it('uses the job’s contractor when no company name is typed', () => {
    expect(tbTexts(defaultTitleBlock(), { ...job, contractor: 'DM Remodel' })[0]!.text).toBe('DM Remodel');
    const tb = withText(defaultTitleBlock(), 'company', 'Moore Carpentry');
    expect(tbTexts(tb, { ...job, contractor: 'DM Remodel' })[0]!.text).toBe('Moore Carpentry');
  });

  it('moves a line within its group only, adds and removes lines of your own', () => {
    let tb = defaultTitleBlock();
    tb = moveLine(tb, 'phone', -1);
    expect(tb.lines.slice(0, 3).map((l) => l.key)).toEqual(['logo', 'phone', 'company']);
    const same = moveLine(tb, 'job', -1); // first of the job group: stays
    expect(same.lines.map((l) => l.key)).toEqual(tb.lines.map((l) => l.key));
    tb = addLine(tb, 'Measured on site');
    const mine = tb.lines[tb.lines.length - 1]!;
    expect(mine.key.startsWith('custom:')).toBe(true);
    expect(tbTexts(tb, job).pop()!.text).toBe('Measured on site');
    expect(removeLine(tb, mine.key).lines.some((l) => l.key === mine.key)).toBe(false);
  });

  it('reads back saved settings, filling in lines added later and dropping junk', () => {
    const tb = cleanTitleBlock({ style: 'band', lines: [{ key: 'job', on: false }, { key: 'nope', on: true }], logo: 'javascript:x' });
    expect(tb.style).toBe('band');
    expect(tb.lines.find((l) => l.key === 'job')?.on).toBe(false);
    expect(tb.lines.some((l) => l.key === 'nope')).toBe(false);
    expect(tb.lines.length).toBe(defaultTitleBlock().lines.length);
    expect(tb.logo).toBeUndefined();
    expect(cleanTitleBlock('junk').style).toBe('simple');
  });
});

describe('the four styles on the page', () => {
  const doc = createJob({ name: 'Smith Bath' });
  makeRectangle(doc, ensureRoom(doc).id, 60, 96);
  const sheets = jobSheets(doc);
  const page = (style: TbStyle) => {
    const tb = { ...withText(defaultTitleBlock(), 'company', 'Moore Carpentry'), style };
    return pageSvg(doc, sheets[0]!, 0, sheets.length, '', new Date(2026, 11, 11), [], () => '', { tb });
  };

  it('None: just the sheet number and the scale', () => {
    const p = page('none');
    expect(p).toContain('P-1 · sheet 1 of');
    expect(p).not.toContain('Smith Bath');
    expect(p).not.toContain('GENERAL');
    expect(p).toContain('print at Actual size');
  });

  it('Simple: one line along the bottom', () => {
    const p = page('simple');
    expect(p).toContain('Moore Carpentry · Smith Bath');
    expect(p).toContain('Dec 11, 2026');
    expect(p).not.toContain('GENERAL');
  });

  it('Strip and Band: the job in capitals and the general notes', () => {
    for (const st of ['strip', 'band'] as const) {
      const p = page(st);
      expect(p).toContain('MOORE CARPENTRY');
      expect(p).toContain('SMITH BATH');
      expect(p).toContain('GENERAL');
      expect(p).toContain('STATUS: For pricing');
    }
  });

  it('a smaller title block leaves more room for the drawing', () => {
    const big = { w: 400, h: 260 } as const;
    const s = { ...sheets[0]!, svg: `<svg viewBox="0 0 ${big.w} ${big.h}"></svg>` };
    const per = (style: TbStyle) => fitOf(s, { ...defaultTitleBlock(), style }).perFoot;
    expect(per('none')).toBeGreaterThanOrEqual(per('strip'));
    expect(per('simple')).toBeGreaterThanOrEqual(per('band'));
  });

  it('draws the logo when there is one', () => {
    const tb = { ...defaultTitleBlock(), style: 'strip' as const, logo: 'data:image/png;base64,AAAA' };
    expect(pageSvg(doc, sheets[0]!, 0, 3, '', new Date(), [], () => '', { tb })).toContain('<image href="data:image/png;base64,AAAA"');
  });
});
