import { describe, expect, it } from 'vitest';
import { formatBytes } from '@src/foundation/formatters';

/* FE1-21: `formatBytes` moves up a unit when rounding reaches the base. `unit` project (node), pure. */

describe('formatBytes rounding rolls up a unit', () => {
  it('999_960 rolls up to 1 MB', () => {
    expect(formatBytes(999_960)).toBe('1 MB');
  });

  it('1_048_575 binary rolls up to 1 MiB', () => {
    expect(formatBytes(1_048_575, { isBinary: true })).toBe('1 MiB');
  });

  it('999_949 stays 999.9 KB', () => {
    expect(formatBytes(999_949)).toBe('999.9 KB');
  });

  it('keeps the sign, the decimals option and the space option across the roll-up', () => {
    expect(formatBytes(-999_960)).toBe('-1 MB');
    expect(formatBytes(999_960, { hasSpace: false })).toBe('1MB');
    expect(formatBytes(999_500, { decimals: 0 })).toBe('1 MB');
  });

  it('never rolls past the largest unit', () => {
    expect(formatBytes(1e27)).toBe('1000 YB');
  });
});
