import { describe, expect, it } from 'vitest';
import { formatTimecode } from '@src/foundation/formatters';

describe('formatTimecode', () => {
  it('writes minutes and seconds, and hours from an hour on', () => {
    expect(formatTimecode(0)).toBe('0:00');
    expect(formatTimecode(9.9)).toBe('0:09');
    expect(formatTimecode(754)).toBe('12:34');
    expect(formatTimecode(3600)).toBe('1:00:00');
    expect(formatTimecode(3723)).toBe('1:02:03');
  });

  it('writes 0:00 for a position it cannot read', () => {
    for (const seconds of [-3, Number.NaN, Number.POSITIVE_INFINITY]) expect(formatTimecode(seconds)).toBe('0:00');
  });
});
