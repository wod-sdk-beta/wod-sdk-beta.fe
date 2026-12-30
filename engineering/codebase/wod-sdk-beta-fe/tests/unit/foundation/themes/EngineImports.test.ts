import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { reach } from '../../../support/ImportReach';

const source = fileURLToPath(new URL('../../../../src/foundation/themes/index.ts', import.meta.url));

describe('theme engine imports', () => {
  it('reaches no package, so a build script or a server loads it without Vue', () => {
    const { files, packages } = reach(source);
    expect(files.length).toBeGreaterThan(5);
    expect(packages).toEqual([]);
  });
});
