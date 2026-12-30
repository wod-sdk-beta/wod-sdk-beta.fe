import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/* A stylesheet ships as written and names built files; a rename in the source leaves its path matching nothing. */

const Root = resolve(fileURLToPath(new URL('../../src', import.meta.url)));

const paths = readdirSync(Root, { recursive: true, withFileTypes: true }).map((entry) =>
  join(entry.parentPath, entry.name),
);

/** What the build emits for the tree: a module as `.js`, a component as `.vue.js`, the rest and each folder as is. */
const built = [Root, ...paths.map((path) => path.replace(/\.ts$/u, '.js').replace(/\.vue$/u, '.vue.js'))];

/** The relative paths the stylesheets name; a package name and `source(inline(…))` are not paths. */
const named = paths
  .filter((path) => path.endsWith('.css'))
  .flatMap((sheet) => {
    const css = readFileSync(sheet, 'utf8').replace(/\/\*[\s\S]*?\*\//gu, '');
    return [...css.matchAll(/@(?:source|import|reference)\s+(?:not\s+)?['"](\.[^'"]*)['"]/gu)].map((match) => ({
      sheet,
      path: match[1]!,
    }));
  });

/** Whether a path, its `*` standing for part of one name, matches something the build emits. */
function isBuilt(sheet: string, path: string): boolean {
  const target = resolve(dirname(sheet), path);
  const pattern = new RegExp(`^${target.replace(/[.+?^${}()|[\]\\]/gu, '\\$&').replace(/\*/gu, '[^/]*')}$`, 'u');
  return built.some((file) => pattern.test(file));
}

describe('stylesheet paths', () => {
  it('name files the source tree builds', () => {
    expect(named.length).toBeGreaterThan(0);
    const missing = named.filter(({ sheet, path }) => !isBuilt(sheet, path));
    expect(missing.map(({ sheet, path }) => `${relative(Root, sheet)}: ${path}`)).toEqual([]);
  });
});
