import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as channels from '@src/foundation/channels';
import * as clipboard from '@src/foundation/clipboard';
import * as dom from '@src/foundation/dom';
import * as gestures from '@src/foundation/gestures';
import * as hooks from '@src/foundation/hooks';
import * as observers from '@src/foundation/observers';
import * as state from '@src/foundation/state';
import * as storage from '@src/foundation/storage';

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

  it('the kept capability subpaths outside foundation are still exported', () => {
    // The design keeps these on purpose (F5 D5: flags, the query and router hooks, the tanstack forms adapter). The
    // foundation folders are covered by the next case; the component groups under domain/ and presentation/ are not
    // listed, so adding or renaming one needs no edit here.
    const kept = [
      '.',
      './auth',
      './feedback',
      './flags',
      './forms-engine',
      './forms-engine/house',
      './forms-engine/tanstack',
      './query',
      './query/testing',
      './reporting',
      './router',
    ];
    expect(kept.filter((key) => !exportKeys.includes(key))).toEqual([]);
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

  it('the foundation barrels export none of the removed names', () => {
    const removed = [
      'useFocusTrap',
      'useClipboardCopy',
      'usePasteHandler',
      'createVersionedStore',
      'useDisclosure',
      'useBroadcastState',
      'useInView',
      'useVisibility',
      'useSwipe',
      'usePinch',
    ];
    const barrels = { dom, clipboard, storage, state, channels, observers, gestures };
    const leftovers = Object.entries(barrels).flatMap(([barrel, exports]) =>
      Object.keys(exports)
        .filter((name) => removed.includes(name))
        .map((name) => `${barrel}.${name}`),
    );
    expect(leftovers).toEqual([]);
  });

  it('the zustand subpath is gone', () => {
    expect(exportKeys).not.toContain('./foundation/storage/zustand');
    expect(existsSync(new URL('src/foundation/storage/adapters', root))).toBe(false);
  });

  it('useVisitInvitation is still exported from foundation/hooks', () => {
    expect(typeof hooks.useVisitInvitation).toBe('function');
  });
});
