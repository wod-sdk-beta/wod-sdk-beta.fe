import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { type Declarations, type PublicMember, readDeclarations, readSources } from './SourceDeclarations';

/*
 * The names a consumer types are held to one spelling each, over every props interface, exported options type and
 * `const` set of the package: a duration ends in `Ms`, a boolean reads as a question, a side is logical, and a slot
 * or an enum value is camelCase. `BooleanPropNames.test.ts` reads the plain `boolean` members of the props
 * interfaces; here are the options types and the boolean forms it does not read.
 *
 * Every entry of every list below is checked to still be needed.
 */

/** Numbers that count a calendar's own unit, by member name. */
const CalendarCounts: Readonly<Record<string, string>> = {
  slotMinutes: 'the length of a calendar slot, with its unit in the name',
};

/** Booleans a native element spells without a prefix. */
const NativeBooleans = new Set(['disabled', 'open', 'readonly', 'required']);

/** Booleans spelled as the platform or library that receives them spells them. */
const ForwardedBooleans = [
  // `MutationObserverInit`.
  'attributeOldValue',
  'attributes',
  'characterData',
  'characterDataOldValue',
  'childList',
  'subtree',
  // Geolocation, `EventSource` and `XMLHttpRequest`, `Intl.NumberFormat`, Google Identity, Vue's `watch`.
  'enableHighAccuracy',
  'withCredentials',
  'useGrouping',
  'autoSelect',
  'cancelOnTapOutside',
  'immediate',
];

/** Verb options of a composable or a function: the prefix rule is for props. */
const VerbOptions = [
  'autoStart',
  'fallbackToCopy',
  'ignoreInputs',
  'invalidateOnSettle',
  'keepPreviousData',
  'keepWords',
  'pauseExpiry',
  'pauseWhenHidden',
  'pauseWhenOffline',
  'preventDefault',
  'refreshOnResume',
  'refreshesOnFocus',
  'restoreScroll',
  'sortKeys',
  'syncTabs',
  'unwrap',
  'validateOnMount',
];

/** Members whose `left` and `right` are physical by meaning, by the type that offers them. */
const PhysicalSides: Readonly<Record<string, string>> = {
  AnchorLayoutTransition: 'the way the content slides in',
  GradientTextDirection: 'the way a gradient is painted',
  MarqueeGroupDirection: 'the way a track travels',
  OverlayPosition: 'a screen corner of a toast stack, the same in right-to-left',
  Placement: "Floating UI's placements",
  ScrollRevealGroupEffect: 'the way the content slides in',
  "'left' | 'center'": "Google Identity's button option",
};

/** Sets whose values another specification spells. */
const ExternalValues: Readonly<Record<string, string>> = {
  AbsolutePositionPreset: "Floating UI's kebab spelling",
  AriaAttribute: 'ARIA attribute names',
  BffSyncKind: 'a message between tabs, which an older tab has to keep reading',
  CornerPosition: "Floating UI's kebab spelling",
  DisplayMode: 'the web app manifest',
  DomExceptionName: '`DOMException` names',
  FloatingCorner: "Floating UI's kebab spelling",
  HttpMethod: 'HTTP methods',
  Key: '`KeyboardEvent.key` values',
  NativePickerType: 'HTML input types',
  OverlayPosition: "Floating UI's kebab spelling",
  Placement: "Floating UI's placements",
  RecurrenceFreq: 'iCalendar, RFC 5545',
  RecurrenceWeekday: 'iCalendar, RFC 5545',
  ScreenOrientationLock: 'the Screen Orientation API',
  ScreenOrientationType: 'the Screen Orientation API',
  StackLayoutDirection: 'CSS `flex-direction`',
  StackLayoutWrap: 'CSS `flex-wrap`',
  SurfaceBlur: 'CSS utility names',
  SurfaceStyle: 'CSS utility names',
};

/** Exported word constants that are not a value set, so no type sits beside them. */
const Untyped: Readonly<Record<string, string>> = {
  AntiforgeryDefaults: 'three wire names, each read by its own member',
  HeaderHeightLength: 'a CSS length per size step',
};

/** Members that spell another party's literals. */
const ExternalUnions = new Set([
  'GoogleButtonOptions.logo_alignment',
  'GoogleButtonOptions.shape',
  'GoogleButtonOptions.size',
  'GoogleButtonOptions.text',
  'GoogleButtonOptions.theme',
]);

/** A last word of a name that reads as a span of time. */
const TimeWord =
  /^(?:delays?|durations?|timeout|interval|debounce|throttle|linger|dwell|cooldown|lifetime|latency|ttl|wait|period|hold|age|after|seconds?|minutes?|hours?)$/iu;
const TimeDoc = /\bms\b|\bmilliseconds?\b|\bin (?:seconds|minutes)\b|\((?:seconds|minutes)\)/iu;
const Question = /^(?:is|has|can|show|default|initial)[A-Z]|^asChild$/u;
const SideName = /^(?:left|right)(?![a-z])|Left|Right/u;
const SideValue = /(?:^|-)(?:left|right)(?:$|-)|Left|Right/u;
const CamelCase = /^[a-z0-9][a-zA-Z0-9]*$/u;
const Wrappers = new Set(['MaybeRef', 'MaybeRefOrGetter', 'Ref', 'ShallowRef', 'ComputedRef']);
const Collections = new Set(['Array', 'ReadonlyArray', 'Partial', 'Readonly', 'Record']);

/** Whether a member's type takes a number, or a boolean: bare, in a union, in a ref or from a getter. */
function takes(type: ts.TypeNode, kind: 'number' | 'boolean'): boolean {
  if (type.kind === (kind === 'number' ? ts.SyntaxKind.NumberKeyword : ts.SyntaxKind.BooleanKeyword)) return true;
  if (ts.isParenthesizedTypeNode(type)) return takes(type.type, kind);
  if (ts.isUnionTypeNode(type)) return type.types.some((part) => takes(part, kind));
  if (ts.isFunctionTypeNode(type)) return type.parameters.length === 0 && takes(type.type, kind);
  if (kind === 'number' && ts.isArrayTypeNode(type)) return takes(type.elementType, kind);
  if (!ts.isTypeReferenceNode(type)) return false;
  const name = type.typeName.getText();
  // A table of durations is named like one; a table of flags is not a flag.
  if (!Wrappers.has(name) && !(kind === 'number' && Collections.has(name))) return false;
  const argument = type.typeArguments?.at(name === 'Record' ? 1 : 0);
  return !!argument && takes(argument, kind);
}

const nameOf = (member: PublicMember) => `${member.owner}.${member.name}`;
const at = (member: PublicMember) => `${member.path}: ${nameOf(member)}`;

function durationsWithoutMs({ members }: Declarations): Array<PublicMember> {
  return members.filter((member) => {
    if (!member.type || !takes(member.type, 'number') || member.name.endsWith('Ms')) return false;
    const lastWord = member.name.split(/(?=[A-Z])/u).at(-1)!;
    return TimeWord.test(lastWord) || (TimeDoc.test(member.doc) && !/epoch/iu.test(member.doc));
  });
}

function unprefixedBooleans({ members }: Declarations): Array<PublicMember> {
  return members.filter((member) => {
    if (!member.type || Question.test(member.name) || !takes(member.type, 'boolean')) return false;
    const isReadElsewhere =
      member.isProps && !member.owner.includes('.') && member.type.kind === ts.SyntaxKind.BooleanKeyword;
    return !isReadElsewhere && !NativeBooleans.has(member.name);
  });
}

/** Every string a type offers, a part it cannot close read piece by piece; a callback's parameters are not offers. */
function offered(
  declarations: Declarations,
  type: ts.Node,
  path: string,
  seen: ReadonlySet<ts.Node> = new Set(),
): Array<string> {
  if (ts.isFunctionTypeNode(type) || seen.has(type)) return [];
  const values = ts.isTypeNode(type) ? declarations.valuesOf(type, path) : undefined;
  if (values) return [...values];
  const parts: Array<readonly [ts.Node, string]> = [];
  type.forEachChild((child) => void parts.push([child, path]));
  if (ts.isTypeReferenceNode(type)) {
    const name = type.typeName.getText();
    const alias = declarations.aliases.find((found) => found.name === name);
    if (alias) parts.push([alias.type, alias.path]);
  }
  return parts.flatMap(([part, from]) => offered(declarations, part, from, new Set([...seen, type])));
}

/** Each member that names a physical side, with the type that offers it. */
function physicalSides(declarations: Declarations): Array<readonly [PublicMember, string]> {
  return declarations.members.flatMap((member) => {
    const type = member.type?.getText() ?? '';
    const isSided =
      SideName.test(member.name) ||
      (!!member.type && offered(declarations, member.type, member.path).some((value) => SideValue.test(value)));
    return isSided ? [[member, type] as const] : [];
  });
}

function kebabSlots({ slots }: Declarations): Array<string> {
  return slots.filter((slot) => !CamelCase.test(slot.name)).map((slot) => `${slot.path}: #${slot.name}`);
}

/** Enums with a value that is not camelCase, by enum name. */
function otherSpellings({ consts }: Declarations): Array<readonly [string, string]> {
  return consts.flatMap((set) => {
    if (!set.isExported || !set.isTyped || !set.isWordSet) return [];
    const other = set.values.filter((value) => !CamelCase.test(value));
    return other.length ? [[set.name, `${set.path}: ${set.name} ${other.join(' ')}`] as const] : [];
  });
}

/** Word sets without their type, by name. */
function untypedSets({ consts }: Declarations): Array<readonly [string, string]> {
  return consts
    .filter((set) => set.isExported && set.isWordSet && !set.isTyped)
    .map((set) => [set.name, `${set.path}: ${set.name} has no type`] as const);
}

/** The literals a type writes itself as a union, two or more of them. */
function isLiteralUnion(type: ts.TypeNode): boolean {
  return (
    ts.isUnionTypeNode(type) &&
    type.types.filter((part) => ts.isLiteralTypeNode(part) && ts.isStringLiteral(part.literal)).length > 1
  );
}

/** Members and exported types that list literals instead of naming a set. */
function bareUnions({ members, aliases }: Declarations): Array<readonly [string, string]> {
  return [
    ...members
      .filter((member) => member.type && isLiteralUnion(member.type))
      .map((member) => [nameOf(member), at(member)] as const),
    ...aliases
      .filter((alias) => alias.isExported && isLiteralUnion(alias.type))
      .map((alias) => [alias.name, `${alias.path}: ${alias.name}`] as const),
  ];
}

const source = readDeclarations(readSources());

describe('the public api', () => {
  it('ends a duration in Ms', () => {
    const findings = durationsWithoutMs(source).filter((member) => !Object.hasOwn(CalendarCounts, member.name));
    expect(findings.map(at)).toEqual([]);
  });

  it('spells a boolean as a question, or as the platform does', () => {
    const reviewed = new Set([...ForwardedBooleans, ...VerbOptions]);
    const findings = unprefixedBooleans(source).filter((member) => member.isProps || !reviewed.has(member.name));
    expect(findings.map(at)).toEqual([]);
  });

  it('offers no left or right where the side follows the reading direction', () => {
    const findings = physicalSides(source).filter(([, type]) => !Object.hasOwn(PhysicalSides, type));
    expect(findings.map(([member, type]) => `${at(member)}: ${type}`)).toEqual([]);
  });

  it('names slots in camelCase', () => {
    expect(kebabSlots(source)).toEqual([]);
  });

  it('spells enum values in camelCase', () => {
    const findings = otherSpellings(source).filter(([name]) => !Object.hasOwn(ExternalValues, name));
    expect(findings.map(([, where]) => where)).toEqual([]);
  });

  it('declares a value set as a const and its type', () => {
    const findings = [
      ...untypedSets(source).filter(([name]) => !Object.hasOwn(Untyped, name)),
      ...bareUnions(source).filter(([name]) => !ExternalUnions.has(name)),
    ];
    expect(findings.map(([, where]) => where)).toEqual([]);
  });

  it('keeps every reviewed entry in use, so no list can rot', () => {
    const inUse = new Set([
      ...durationsWithoutMs(source).map((member) => member.name),
      ...unprefixedBooleans(source).map((member) => member.name),
      ...physicalSides(source).map(([, type]) => type),
      ...[...otherSpellings(source), ...untypedSets(source), ...bareUnions(source)].map(([name]) => name),
    ]);
    const reviewed = [
      ...Object.keys(CalendarCounts),
      ...ForwardedBooleans,
      ...VerbOptions,
      ...Object.keys(PhysicalSides),
      ...Object.keys(ExternalValues),
      ...Object.keys(Untyped),
      ...ExternalUnions,
    ];
    expect(reviewed.filter((entry) => !inUse.has(entry))).toEqual([]);
  });
});

describe('the public api rules', () => {
  const sample = readDeclarations([
    {
      path: 'sample/Sample.vue',
      code: `
        <script lang="ts">
        export const Edge = { Left: 'left', Start: 'start' } as const;
        export type Edge = (typeof Edge)[keyof typeof Edge];
        export const Mode = { TwoWords: 'two-words' } as const;
        export type Mode = (typeof Mode)[keyof typeof Mode];
        export const Loose = { One: 'one', Other: 'other' } as const;
        export interface SampleProps {
          readonly openDelay?: number;
          /** The pause, in ms. */
          readonly pause?: number | undefined;
          readonly timeoutMs?: number;
          readonly active?: boolean | 'auto';
          readonly edge?: Edge;
          readonly labels?: { readonly leftText?: string };
          readonly size?: 'small' | 'large';
          readonly onMove?: (side: Edge) => void;
        }
        export interface SampleOptions {
          readonly durations?: Readonly<Record<string, number>>;
          readonly enabled?: MaybeRefOrGetter<boolean>;
          readonly isReady?: () => boolean;
          readonly filter?: (value: string) => boolean;
        }
        </script>
        <template><slot name="header-actions" /></template>
      `,
    },
  ]);
  const names = (members: ReadonlyArray<PublicMember>) => members.map(nameOf);

  it('catch each break in a sample', () => {
    expect(names(durationsWithoutMs(sample))).toEqual([
      'SampleProps.openDelay',
      'SampleProps.pause',
      'SampleOptions.durations',
    ]);
    expect(names(unprefixedBooleans(sample))).toEqual(['SampleProps.active', 'SampleOptions.enabled']);
    expect(names(physicalSides(sample).map(([member]) => member))).toEqual([
      'SampleProps.edge',
      'SampleProps.labels.leftText',
    ]);
    expect(kebabSlots(sample)).toEqual(['sample/Sample.vue: #header-actions']);
    expect(otherSpellings(sample).map(([name]) => name)).toEqual(['Mode']);
    expect(untypedSets(sample).map(([name]) => name)).toEqual(['Loose']);
    expect(bareUnions(sample).map(([name]) => name)).toEqual(['SampleProps.size']);
  });
});
