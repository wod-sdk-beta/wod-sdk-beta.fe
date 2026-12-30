import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const source = new URL('../../src/testing/', import.meta.url);

describe('the testing entry', () => {
  it('imports no test runner', () => {
    const files = readdirSync(fileURLToPath(source)).filter((file) => file.endsWith('.ts'));
    const imports = files.flatMap((file) => [
      ...readFileSync(new URL(file, source), 'utf8').matchAll(/from '([^']+)'/g),
    ]);

    expect(files.length).toBeGreaterThan(3);
    expect(imports.map(([, specifier]) => specifier).filter((specifier) => !/^(\.\/|vue$)/.test(specifier!))).toEqual(
      [],
    );
  });
});
