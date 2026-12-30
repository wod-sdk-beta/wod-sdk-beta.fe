import { describe, expect, it } from 'vitest';
import { type Declarations, readDeclarations, readSources } from './SourceDeclarations';

/*
 * One set of values has one name. A second `const`, or a type that admits exactly the same values, gives call sites
 * two spellings of one thing and lets the two drift apart. A second name is a `const` beside a `const`, or a type
 * beside a `const`; two types beside each other are not compared.
 */

/** Pairs that hold the same words and mean different things, both names in alphabetical order. */
const Distinct: Readonly<Record<string, string>> = {
  'AppFrameVariant = ToastSurface': 'the Navbar variants a frame takes, and the material of a toast card',
  'AppShellGutter = InputRing': 'a gutter width and a focus-ring weight, which share the size words',
  'MarqueeGroupDirection = SwipeDirection': 'where a marquee travels, and where a pointer moved',
  'NavItemVariant = PillSelectSurface': 'the form a NavItem takes, and what a hint card belongs to',
};

interface NamedSet {
  readonly name: string;
  readonly path: string;
  readonly isConst: boolean;
  readonly values: ReadonlyArray<string>;
}

/** Every exported set of two or more words: the `const` objects, then the types that are not a const's own. */
function namedSets({ consts, aliases, valuesOf }: Declarations): Array<NamedSet> {
  const constNames = new Set(consts.map((set) => set.name));
  const objects = consts
    .filter((set) => set.isExported && set.isWordSet)
    .map(({ name, path, values }) => ({ name, path, values, isConst: true }));
  const types = aliases
    .filter((alias) => alias.isExported && !constNames.has(alias.name))
    .flatMap(({ name, path, type }) => {
      const values = valuesOf(type, path);
      return values ? [{ name, path, values, isConst: false }] : [];
    });
  return [...objects, ...types].filter((set) => new Set(set.values).size > 1);
}

/** Each pair of names over one set, as `[names, where]`. */
function secondNames(declarations: Declarations): Array<readonly [string, string]> {
  const bySet = new Map<string, Array<NamedSet>>();
  for (const set of namedSets(declarations)) {
    const key = [...new Set(set.values)].sort().join('|');
    bySet.set(key, [...(bySet.get(key) ?? []), set]);
  }
  return [...bySet.values()].flatMap((same) =>
    same.flatMap((first, index) =>
      same
        .slice(index + 1)
        .filter((second) => first.isConst || second.isConst)
        .map((second) => {
          const [a, b] = [first, second].sort((x, y) => x.name.localeCompare(y.name));
          return [`${a!.name} = ${b!.name}`, `${a!.path}, ${b!.path}`] as const;
        }),
    ),
  );
}

describe('value sets', () => {
  const found = secondNames(readDeclarations(readSources()));

  it('gives each set of values one name', () => {
    const findings = found.filter(([pair]) => !Object.hasOwn(Distinct, pair)).map((entry) => entry.join(': '));
    expect(findings.sort()).toEqual([]);
  });

  it('keeps every reviewed pair present, so the list cannot rot', () => {
    const pairs = new Set(found.map(([pair]) => pair));
    expect(Object.keys(Distinct).filter((pair) => !pairs.has(pair))).toEqual([]);
  });

  it('catches a second const, an alias and a subset that spells a whole set', () => {
    const sample = readDeclarations([
      {
        path: 'sample/Sets.ts',
        code: `
          export const Step = { Undo: 'undo', Redo: 'redo' } as const;
          export type Step = (typeof Step)[keyof typeof Step];
          export const Way = { Back: 'redo', On: 'undo' } as const;
          export const Weight = { Sm: 'sm', Md: 'md', Lg: 'lg' } as const;
          export type Weight = (typeof Weight)[keyof typeof Weight];
          export type Narrow = Exclude<Weight, typeof Weight.Lg>;
          export type Same = Extract<Weight, typeof Weight.Sm | typeof Weight.Md | typeof Weight.Lg>;
          export const Again = Narrow;
          export type Spelt = 'undo' | 'redo';
        `,
      },
    ]);
    expect(secondNames(sample).map(([pair]) => pair)).toEqual([
      'Step = Way',
      'Spelt = Step',
      'Spelt = Way',
      'Same = Weight',
    ]);
  });
});
