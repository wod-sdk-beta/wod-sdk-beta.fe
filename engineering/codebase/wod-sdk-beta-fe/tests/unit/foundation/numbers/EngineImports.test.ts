import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { reach } from '../../../support/ImportReach';

const source = (path: string) => fileURLToPath(new URL(`../../../../src/${path}`, import.meta.url));

describe('decimal engine imports', () => {
  it.each([
    'foundation/validators/index.ts',
    'foundation/collections/index.ts',
    'foundation/selection/index.ts',
    'foundation/i18n/index.ts',
    'formsEngine/index.ts',
    'formsEngine/adapters/house/index.ts',
    'formsEngine/adapters/tanstack/index.ts',
  ])('loads no engine through %s, which only asks whether a value is exact', (entry) => {
    expect(reach(source(entry)).packages).not.toContain('bignumber.js');
  });

  it('loads the engine with the factory that does arithmetic', () => {
    expect(reach(source('foundation/numbers/index.ts')).packages).toContain('bignumber.js');
  });
});
