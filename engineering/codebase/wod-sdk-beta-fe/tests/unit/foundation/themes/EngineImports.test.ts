import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const source = fileURLToPath(new URL('../../../../src/foundation/themes/index.ts', import.meta.url));

/** The module specifiers a file loads at runtime — type-only statements are erased. */
function runtimeImports(file: string): Array<string> {
  const statements = readFileSync(file, 'utf8').matchAll(/^(?:import|export)\b(?!\s+type\b)[^;]*?\bfrom\s+'([^']+)'/gm);
  return Array.from(statements, (statement) => statement[1]!);
}

/** Every file and bare package the theme engine reaches from its barrel. */
function reach(entry: string): { files: Array<string>; packages: Array<string> } {
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string): void => {
    if (files.has(file)) return;
    files.add(file);
    for (const specifier of runtimeImports(file)) {
      if (!specifier.startsWith('.')) packages.add(specifier);
      else {
        const target = resolve(dirname(file), specifier);
        visit(existsSync(`${target}.ts`) ? `${target}.ts` : join(target, 'index.ts'));
      }
    }
  };
  visit(entry);
  return { files: [...files], packages: [...packages] };
}

describe('theme engine imports', () => {
  it('reaches no package, so a build script or a server loads it without Vue', () => {
    const { files, packages } = reach(source);
    expect(files.length).toBeGreaterThan(5);
    expect(packages).toEqual([]);
  });
});
