import { describe, expect, it } from 'vitest';
import { setHandoff, takeHandoff } from '../src/screens/handoff';

describe('job home → floor plan hand-off', () => {
  it('is taken once, by the same job only', () => {
    setHandoff({ jobId: 'a', add: 'tub' });
    expect(takeHandoff('b')).toBeNull();
    expect(takeHandoff('a')).toEqual({ jobId: 'a', add: 'tub' });
    expect(takeHandoff('a')).toBeNull();
  });
});
