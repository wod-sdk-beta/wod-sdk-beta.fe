import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as {
  exports: Record<string, string | { import?: string }>;
};
const exportKeys = Object.keys(manifest.exports);

describe('the exports map', () => {
  it('removed capability subpaths are gone from the exports map', () => {
    const removed = [
      './analytics',
      ...['speech', 'idb', 'crypto', 'workers', 'media', 'notifications'].map((name) => `./foundation/${name}`),
    ];
    expect(exportKeys.filter((key) => removed.includes(key))).toEqual([]);
  });

  it('every foundation folder with an index has an export, and every export has its folder', () => {
    const folders = readdirSync(new URL('src/foundation/', root), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(new URL(`src/foundation/${entry.name}/index.ts`, root)))
      .map((entry) => entry.name);
    const withoutExport = folders.filter((folder) => !exportKeys.includes(`./foundation/${folder}`));
    expect(withoutExport).toEqual([]);

    const withoutSource = exportKeys.filter((key) => {
      const target = manifest.exports[key];
      const entry = typeof target === 'object' ? target.import : undefined;
      if (!entry?.endsWith('.js')) return false;
      return !existsSync(new URL(entry.replace(/^\.\/dist\//, 'src/').replace(/\.js$/, '.ts'), root));
    });
    expect(withoutSource).toEqual([]);
  });
});
