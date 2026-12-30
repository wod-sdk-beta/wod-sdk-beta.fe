import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { deepEqual, omitKeys } from '@src/foundation/collections';
import { createCommandRegistry } from '@src/foundation/commands';
import { Guid } from '@src/foundation/identifiers';
import { createLogger, memoryLogSink } from '@src/foundation/logger';
import { EmojiCatalog } from '@src/domain/emoji';
import { ExactNumber } from '@src/foundation/numbers';
import { LosslessJson } from '@src/foundation/json';

it('omits numeric own keys using JavaScript property-key normalization', () => {
  expect(omitKeys({ 1: 'one', two: 'two' }, [1])).toEqual({ two: 'two' });
});

it('compares opaque objects by identity without confusing hidden state', () => {
  expect(deepEqual(new URL('https://one.test'), new URL('https://two.test'))).toBe(false);
  expect(deepEqual(new Map([['a', 1]]), new Map([['a', 1]]))).toBe(true);
  expect(deepEqual(new Set([{ a: 1 }]), new Set([{ a: 1 }]))).toBe(true);
  expect(deepEqual(new WeakMap(), new WeakMap())).toBe(false);
  const first: { parent?: unknown; value: number } = { value: 1 };
  const second: { parent?: unknown; value: number } = { value: 1 };
  first.parent = first;
  second.parent = second;
  expect(deepEqual(first, second)).toBe(true);
  second.value = 2;
  expect(deepEqual(first, second)).toBe(false);
});

it('keeps newer registrations even when the exact same command object is reused', () => {
  const registry = createCommandRegistry();
  const command = { id: 'save', title: 'Save', run: () => undefined };
  const old = registry.register(command);
  const latest = registry.register(command);
  old();
  expect(registry.get('save')).toBe(command);
  latest();
  expect(registry.get('save')).toBeUndefined();
  const batch = registry.registerAll([command]);
  const single = registry.register(command);
  batch();
  expect(registry.get('save')).toBe(command);
  single();
  expect(registry.get('save')).toBeUndefined();
});

it('rejects UUIDv7 timestamps that cannot fit their specified wire field', () => {
  for (const timestamp of [-1, 1.5, NaN, Infinity, 2 ** 48]) expect(() => Guid.createV7(timestamp)).toThrow(RangeError);
  expect(Guid.createV7(2 ** 48 - 1).startsWith('ffffffff-ffff-7')).toBe(true);
});

it('owns configured redaction keys', () => {
  const keys = ['private'];
  const sink = memoryLogSink();
  const logger = createLogger({ sinks: [sink], redactKeys: keys });
  keys.length = 0;
  logger.info('message', { private: 'secret' });
  expect(sink.records[0]?.context.private).toBe('[redacted]');
});

it('prevents one consumer from rewriting the shared emoji catalog', () => {
  expect(Object.isFrozen(EmojiCatalog.all)).toBe(true);
  expect(Object.isFrozen(EmojiCatalog.all[0])).toBe(true);
  expect(Object.isFrozen(EmojiCatalog.all[0]?.tags)).toBe(true);
});

it('pretty prints exact JSON without altering numeric tokens or reserved keys', () => {
  const parsed = ExactNumber.parse('9007199254740993.125');
  if (!parsed.ok) throw new Error('fixture');
  const result = LosslessJson.stringify({ ['__proto__']: parsed.value, nested: [true] }, { space: 2 });
  expect(result).toEqual({
    ok: true,
    value: '{\n  "__proto__": 9007199254740993.125,\n  "nested": [\n    true\n  ]\n}',
  });
  if (result.ok) expect(LosslessJson.parse(result.value).ok).toBe(true);
});

const SourceRoot = fileURLToPath(new URL('../../../src/', import.meta.url));
const RelativeImport = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]*)['"]/gu;

/** Every source file reachable from `entry` through relative imports, type-only ones included. */
function reachableFrom(entry: string): Set<string> {
  const seen = new Set<string>();
  const queue = [entry];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(RelativeImport)) {
      const base = resolve(dirname(file), specifier!);
      const target = [`${base}.ts`, resolve(base, 'index.ts'), base].find(
        (path) => path.endsWith('.ts') && existsSync(path),
      );
      if (target) queue.push(target);
    }
  }
  return seen;
}

it('the http error path does not reach numbers', () => {
  const reached = [...reachableFrom(resolve(SourceRoot, 'foundation/http/FieldErrors.ts'))];
  expect(reached.length).toBeGreaterThan(1);
  expect(reached.filter((file) => file.includes(`${sep}foundation${sep}numbers${sep}`))).toEqual([]);
});

it('selection imports temporal-polyfill only as types', () => {
  const sources = readdirSync(resolve(SourceRoot, 'foundation/selection'), { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.ts'))
    .map((name) => resolve(SourceRoot, 'foundation/selection', name));
  expect(sources.length).toBeGreaterThan(1);
  const valueImports = sources.flatMap((file) =>
    readFileSync(file, 'utf8')
      .split('\n')
      .filter((line) => /from\s+['"]temporal-polyfill['"]/u.test(line) && !/^import\s+type\s/u.test(line))
      .map((line) => `${file.slice(SourceRoot.length)}: ${line.trim()}`),
  );
  expect(valueImports).toEqual([]);
});

it.each(['formatters', 'http'])('the %s entry loads neither vue nor bignumber.js', (capability) => {
  const reached = [...reachableFrom(resolve(SourceRoot, `foundation/${capability}/index.ts`))];
  expect(reached.length).toBeGreaterThan(1);
  const heavy = reached.filter((file) =>
    /^(?:import|export)\s+(?!type\b)[^;]*?\sfrom\s+['"](?:vue|bignumber\.js)['"]/mu.test(readFileSync(file, 'utf8')),
  );
  expect(heavy.map((file) => file.slice(SourceRoot.length))).toEqual([]);
});
