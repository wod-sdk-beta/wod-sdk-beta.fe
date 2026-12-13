import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * The one derivation of the public JavaScript entries from `package.json#exports`: the aliases below, the build entries
 * in `vite.config.ts` and the tsconfig paths written by `scripts/sync-tsconfig-paths.mjs` all read it. A subpath maps
 * to the source its `import` target was built from (`./dist/formsEngine/index.js` -> `src/formsEngine/index.ts`), so
 * kebab subpaths reach their camelCase folders. Stylesheet and data exports are not entries.
 * @param {string} libRoot absolute package root
 * @returns {{key: string, specifier: string, source: string}[]} `source` is relative to `libRoot`, with `/`
 */
export function packageEntries(libRoot) {
  const manifest = JSON.parse(readFileSync(path.join(libRoot, 'package.json'), 'utf8'));
  return Object.entries(manifest.exports).flatMap(([key, target]) => {
    if (typeof target !== 'object' || !target.import?.endsWith('.js')) return [];
    const source = target.import.replace(/^\.\/dist\//, 'src/').replace(/\.js$/, '.ts');
    if (!existsSync(path.resolve(libRoot, source))) throw new Error(`Public export has no source: ${key} -> ${source}`);
    return [{ key, specifier: manifest.name + (key === '.' ? '' : key.slice(1)), source }];
  });
}

/**
 * Resolves declared JavaScript entries to live source; caller overrides own stylesheet aliases.
 * @param {string} libRoot absolute package root
 * @param {{find: string|RegExp, replacement: string}[]} [extra]
 */
export function libSourceAliases(libRoot, extra = []) {
  const aliases = packageEntries(libRoot).map(({ specifier, source }) => {
    const escaped = specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return { find: new RegExp(`^${escaped}$`), replacement: path.resolve(libRoot, source) };
  });
  return [...extra, ...aliases];
}
