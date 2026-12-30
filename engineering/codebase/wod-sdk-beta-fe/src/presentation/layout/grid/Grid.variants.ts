import { Breakpoint } from '../../../foundation/device';
import { Gap, GapClass } from '../../../foundation/styles';

/** Defines the count of equal columns a `Grid` lays out. */
export const GridColumns = {
  /** Refers to one column. */
  One: '1',
  /** Refers to two columns, the default. */
  Two: '2',
  /** Refers to three columns. */
  Three: '3',
  /** Refers to four columns. */
  Four: '4',
  /** Refers to five columns. */
  Five: '5',
  /** Refers to six columns. */
  Six: '6',
  /** Refers to eight columns. */
  Eight: '8',
  /** Refers to twelve columns. */
  Twelve: '12',
} as const;

export type GridColumns = (typeof GridColumns)[keyof typeof GridColumns];

/** Defines the responsive breakpoints `Grid` understands (`base` = unprefixed). */
export const GridBreakpoint = {
  /** Refers to the unprefixed (mobile-first) breakpoint. */
  Base: 'base',
  /** Refers to the `sm:` breakpoint. */
  Sm: Breakpoint.Sm,
  /** Refers to the `md:` breakpoint. */
  Md: Breakpoint.Md,
  /** Refers to the `lg:` breakpoint. */
  Lg: Breakpoint.Lg,
  /** Refers to the `xl:` breakpoint. */
  Xl: Breakpoint.Xl,
} as const;

export type GridBreakpoint = (typeof GridBreakpoint)[keyof typeof GridBreakpoint];

/** Represents a value of `columns` or `gap` per breakpoint. */
export type GridResponsive<T extends string> = Partial<Record<GridBreakpoint, T>>;

/* Tailwind reads class names from the source text, so every breakpoint and step is written out. */
const ColumnClasses: Record<GridBreakpoint, Record<GridColumns, string>> = {
  base: {
    '1': 'grid-cols-1',
    '2': 'grid-cols-2',
    '3': 'grid-cols-3',
    '4': 'grid-cols-4',
    '5': 'grid-cols-5',
    '6': 'grid-cols-6',
    '8': 'grid-cols-8',
    '12': 'grid-cols-12',
  },
  sm: {
    '1': 'sm:grid-cols-1',
    '2': 'sm:grid-cols-2',
    '3': 'sm:grid-cols-3',
    '4': 'sm:grid-cols-4',
    '5': 'sm:grid-cols-5',
    '6': 'sm:grid-cols-6',
    '8': 'sm:grid-cols-8',
    '12': 'sm:grid-cols-12',
  },
  md: {
    '1': 'md:grid-cols-1',
    '2': 'md:grid-cols-2',
    '3': 'md:grid-cols-3',
    '4': 'md:grid-cols-4',
    '5': 'md:grid-cols-5',
    '6': 'md:grid-cols-6',
    '8': 'md:grid-cols-8',
    '12': 'md:grid-cols-12',
  },
  lg: {
    '1': 'lg:grid-cols-1',
    '2': 'lg:grid-cols-2',
    '3': 'lg:grid-cols-3',
    '4': 'lg:grid-cols-4',
    '5': 'lg:grid-cols-5',
    '6': 'lg:grid-cols-6',
    '8': 'lg:grid-cols-8',
    '12': 'lg:grid-cols-12',
  },
  xl: {
    '1': 'xl:grid-cols-1',
    '2': 'xl:grid-cols-2',
    '3': 'xl:grid-cols-3',
    '4': 'xl:grid-cols-4',
    '5': 'xl:grid-cols-5',
    '6': 'xl:grid-cols-6',
    '8': 'xl:grid-cols-8',
    '12': 'xl:grid-cols-12',
  },
};

const GapClasses: Record<GridBreakpoint, Record<Gap, string>> = {
  base: GapClass,
  sm: {
    '0': 'sm:gap-0',
    '1': 'sm:gap-1',
    '2': 'sm:gap-2',
    '3': 'sm:gap-3',
    '4': 'sm:gap-4',
    '5': 'sm:gap-5',
    '6': 'sm:gap-6',
    '8': 'sm:gap-8',
    '10': 'sm:gap-10',
    '12': 'sm:gap-12',
  },
  md: {
    '0': 'md:gap-0',
    '1': 'md:gap-1',
    '2': 'md:gap-2',
    '3': 'md:gap-3',
    '4': 'md:gap-4',
    '5': 'md:gap-5',
    '6': 'md:gap-6',
    '8': 'md:gap-8',
    '10': 'md:gap-10',
    '12': 'md:gap-12',
  },
  lg: {
    '0': 'lg:gap-0',
    '1': 'lg:gap-1',
    '2': 'lg:gap-2',
    '3': 'lg:gap-3',
    '4': 'lg:gap-4',
    '5': 'lg:gap-5',
    '6': 'lg:gap-6',
    '8': 'lg:gap-8',
    '10': 'lg:gap-10',
    '12': 'lg:gap-12',
  },
  xl: {
    '0': 'xl:gap-0',
    '1': 'xl:gap-1',
    '2': 'xl:gap-2',
    '3': 'xl:gap-3',
    '4': 'xl:gap-4',
    '5': 'xl:gap-5',
    '6': 'xl:gap-6',
    '8': 'xl:gap-8',
    '10': 'xl:gap-10',
    '12': 'xl:gap-12',
  },
};

/** Defines the custom property `Grid` reads its `minColumnWidth` from. */
export const GridMinColumnVariable = '--grid-min-column';

/** Defines the auto-fill track list of `minColumnWidth`: as many equal columns as fit, one when none does. */
export const GridAutoFillColumns = 'grid-cols-[repeat(auto-fill,minmax(min(100%,var(--grid-min-column)),1fr))]';

/** Resolves a scalar or responsive `columns` value to its class string. */
export function resolveGridColumns(value: GridColumns | GridResponsive<GridColumns> | undefined): string | undefined {
  return resolveClasses(ColumnClasses, value);
}

/** Resolves a scalar or responsive `gap` value to its class string. */
export function resolveGridGap(value: Gap | GridResponsive<Gap> | undefined): string | undefined {
  return resolveClasses(GapClasses, value);
}

/** @internal Returns the classes of a scalar value, or of each breakpoint a responsive map names, narrowest first. */
function resolveClasses<T extends string>(
  table: Record<GridBreakpoint, Record<T, string>>,
  value: T | GridResponsive<T> | undefined,
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return table[GridBreakpoint.Base][value];
  return Object.values(GridBreakpoint)
    .flatMap((breakpoint) => {
      const step = value[breakpoint];
      return step === undefined ? [] : [table[breakpoint][step]];
    })
    .join(' ');
}
