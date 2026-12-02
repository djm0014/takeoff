import { describe, expect, it } from 'vitest';
import { href, parseRoute } from '../src/router';

describe('router', () => {
  it('parses routes', () => {
    expect(parseRoute('')).toEqual({ name: 'jobs' });
    expect(parseRoute('#/')).toEqual({ name: 'jobs' });
    expect(parseRoute('#/job/abc-123')).toEqual({ name: 'job', jobId: 'abc-123' });
    expect(parseRoute('#/job/abc/plan')).toEqual({ name: 'plan', jobId: 'abc' });
    expect(parseRoute('#/job/abc/plan/demo')).toEqual({ name: 'plan', jobId: 'abc', view: 'demo' });
    expect(href({ name: 'plan', jobId: 'abc', view: 'design' })).toBe('#/job/abc/plan/design');
    expect(parseRoute('#/job/abc/survey')).toEqual({ name: 'survey', jobId: 'abc' });
    expect(parseRoute('#/job/abc/takeoff')).toEqual({ name: 'takeoff', jobId: 'abc' });
    expect(parseRoute('#/job/abc/wall/w1')).toEqual({ name: 'wall', jobId: 'abc', wallId: 'w1' });
    expect(parseRoute('#/job/abc/wall/w1/tile')).toEqual({ name: 'wall', jobId: 'abc', wallId: 'w1', tab: 'tile' });
    expect(parseRoute('#/job/abc/wall/w1/existing')).toEqual({ name: 'wall', jobId: 'abc', wallId: 'w1', tab: 'existing' });
    expect(parseRoute('#/job/abc/wall/w1/nope')).toEqual({ name: 'notFound' });
    expect(parseRoute('#/job/abc/nope')).toEqual({ name: 'notFound' });
    expect(parseRoute('#/nope')).toEqual({ name: 'notFound' });
  });
  it('round-trips wall links', () => {
    const route = { name: 'wall', jobId: 'a b', wallId: 'c/d' } as const;
    expect(parseRoute(href(route))).toEqual(route);
    const tile = { name: 'wall', jobId: 'a', wallId: 'b', tab: 'tile' } as const;
    expect(parseRoute(href(tile))).toEqual(tile);
  });
  it('round-trips job links', () => {
    for (const name of ['job', 'plan'] as const) {
      const route = { name, jobId: 'a b/c' };
      expect(parseRoute(href(route))).toEqual(route);
    }
  });
});

describe('drawings routes', () => {
  it('opens the list and a sheet', () => {
    expect(parseRoute('#/job/abc/drawings')).toEqual({ name: 'drawings', jobId: 'abc' });
    expect(parseRoute('#/job/abc/drawings/P-1')).toEqual({ name: 'drawings', jobId: 'abc', sheet: 'P-1' });
    expect(href({ name: 'drawings', jobId: 'a b', sheet: 'E-2' })).toBe('#/job/a%20b/drawings/E-2');
  });
});
