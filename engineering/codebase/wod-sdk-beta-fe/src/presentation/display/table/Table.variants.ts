/* The class tables and long class strings of the `Table` family. */

import { cn, type Density, type Radius } from '../../../foundation/styles';
import type { TableSection } from './TableContext';

/** Defines the typography treatment of a table's header row. */
export const TableHeadVariant = {
  /** Refers to the uppercase, tracked default. */
  Uppercase: 'uppercase',

  /** Refers to normal-case `text-sm` heads. */
  Plain: 'plain',
} as const;

export type TableHeadVariant = (typeof TableHeadVariant)[keyof typeof TableHeadVariant];

export const HeadVariantClass: Record<TableHeadVariant, string> = {
  uppercase: 'text-xs font-semibold uppercase tracking-wide text-muted-foreground',
  plain: 'text-sm font-semibold text-foreground',
};

export const DensityCell: Record<Density, string> = {
  compact: 'px-2 py-1.5 text-sm',
  comfortable: 'px-3 py-2 text-sm',
  spacious: 'px-4 py-3 text-sm',
};

export const WrapperRadius: Record<Exclude<Radius, typeof Radius.Full>, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
};

export const TableRootClass = 'w-full caption-bottom border-collapse text-start table-stacked:block';

export const WrapperClass = 'relative w-full overflow-x-auto border border-border';

/** Drops the wrapper's frame where rows stack into cards of their own. */
export const StackedWrapperClass = 'table-stacked:rounded-none table-stacked:border-0';

export const CaptionClass = 'mt-2 text-sm text-muted-foreground';

export const BodyClass = 'table-stacked:flex table-stacked:flex-col table-stacked:gap-2';

export const StripedBodyClass = '[&>tr:nth-child(even)]:bg-muted/30';

export const HoverableBodyClass = '[&>tr:hover]:bg-muted';

export const FooterClass = [
  'border-t border-border bg-muted/50 font-medium',
  'table-stacked:mt-2 table-stacked:flex table-stacked:flex-col table-stacked:gap-2',
  'table-stacked:border-t-0 table-stacked:bg-transparent',
].join(' ');

export const HeadClass = 'border-b border-border bg-muted/50';

/** Pins the head on an opaque fill; its rule is an inset shadow, since a collapsed border scrolls away. */
export const StickyHeadClass = 'sticky top-0 z-raised bg-muted shadow-[inset_0_-1px_0_var(--color-border)]';

/** Turns a stacked head into a bar of its controls above the cards. */
export const StackedHeadClass = 'table-stacked:mb-2 table-stacked:block table-stacked:rounded-lg table-stacked:border';

export const RowClass = 'border-b border-border last:border-0 transition-colors data-[selected]:bg-primary-soft';

const StackedCardClass =
  'table-stacked:block table-stacked:rounded-lg table-stacked:border table-stacked:py-1 table-stacked:last:border';

/** A stacked body or footer row is a card; the head row is the bar its controls sit in. */
export const StackedRowClass: Record<TableSection, string> = {
  head: 'table-stacked:flex table-stacked:flex-wrap table-stacked:items-center table-stacked:gap-1 table-stacked:p-1',
  body: StackedCardClass,
  foot: StackedCardClass,
};

/** A stacked body or footer cell: a line of label, then value; a generated label stays out of `textContent`. */
export const StackedCellClass = [
  'table-stacked:flex table-stacked:items-baseline table-stacked:gap-3 table-stacked:py-1',
  'table-stacked:[overflow-wrap:anywhere]',
  'table-stacked:data-label:before:content-[attr(data-label)]',
  'table-stacked:data-label:before:w-2/5 table-stacked:data-label:before:shrink-0',
  'table-stacked:data-label:before:text-start table-stacked:data-label:before:text-xs',
  'table-stacked:data-label:before:font-medium table-stacked:data-label:before:text-muted-foreground',
].join(' ');

/** Hides a header part that holds no control below the stack breakpoint; assistive technology still reads it. */
export const StackedPassiveHeaderClass =
  'table-stacked:[&:not(:has(button,input,select,textarea,a[href],[tabindex]))]:sr-only';

/** Takes the table's own side, since a browser centres a `th` whose table starts at `start`. */
export const HeaderCellClass = '[text-align:inherit] font-semibold text-foreground';

/** A stacked column header is an item of the head's bar, at its own width. */
export const StackedColumnHeaderClass = cn(
  'table-stacked:block table-stacked:w-auto! table-stacked:px-2 table-stacked:py-1',
  StackedPassiveHeaderClass,
);
