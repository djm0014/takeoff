import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SECTIONS, calc, filled, flags, report, stats, type SurveyD } from '../src/survey/survey';

interface Recorded {
  stats: [string, string][];
  flags: [string, string][];
  report: string;
  counts: string[];
}
const fixtures = JSON.parse(readFileSync('tests/fixtures/survey-scenarios.json', 'utf8')) as {
  scenarios: { name: string; D: SurveyD; expected: Recorded }[];
};

describe('site survey matches the old Bathroom Site Survey', () => {
  for (const sc of fixtures.scenarios) {
    it(sc.name, () => {
      const r = calc(sc.D);
      const fl = flags(sc.D, r);
      expect(stats(r, fl)).toEqual(sc.expected.stats);
      expect(fl).toEqual(sc.expected.flags);
      expect(report(sc.D, r, fl)).toBe(sc.expected.report);
      expect(SECTIONS.map((s) => `${filled(sc.D, s)}/${s.fields.length}`)).toEqual(sc.expected.counts);
    });
  }
});
