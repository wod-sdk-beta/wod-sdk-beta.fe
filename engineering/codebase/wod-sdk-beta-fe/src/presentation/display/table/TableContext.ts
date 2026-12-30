import { inject, type InjectionKey } from 'vue';
import { Density } from '../../../foundation/styles';
import { Breakpoint } from '../../../foundation/device';

/** Defines how a `Table` lays out below its `stackBreakpoint`. */
export const TablePhoneLayout = {
  /** Refers to one card per row, each cell beside its column label. */
  Stack: 'stack',
  /** Refers to the full table, scrolling sideways inside its wrapper. */
  Scroll: 'scroll',
} as const;

export type TablePhoneLayout = (typeof TablePhoneLayout)[keyof typeof TablePhoneLayout];

/** Defines the density and striping state a `Table` root shares with its sections and cells. */
export interface TableContextValue {
  readonly isStriped: boolean;
  readonly isHoverable: boolean;
  readonly density: Density;
  /** Whether `TableHead` pins itself to the top of the scroll container. */
  readonly hasStickyHeader: boolean;
  /** The layout below `stackBreakpoint`. */
  readonly phoneLayout: TablePhoneLayout;
  /** Rows stack into cards below this breakpoint when `phoneLayout` is `stack`. */
  readonly stackBreakpoint: Breakpoint;
}

export const TableKey: InjectionKey<TableContextValue> = Symbol('wod.table');

/** Defines the table section a row or cell renders in. */
export const TableSection = {
  /** Refers to `thead`. */
  Head: 'head',
  /** Refers to `tbody`. */
  Body: 'body',
  /** Refers to `tfoot`. */
  Foot: 'foot',
} as const;

export type TableSection = (typeof TableSection)[keyof typeof TableSection];

export const TableSectionKey: InjectionKey<TableSection> = Symbol('wod.tableSection');

/** Reads the section a row or cell renders in; body when no section provides one. */
export function useTableSection(): TableSection {
  return inject(TableSectionKey, TableSection.Body);
}

/** The state a part reads outside a `Table` root, so a stray cell still picks the default padding. */
export const DefaultTableContext: TableContextValue = {
  isStriped: false,
  isHoverable: false,
  density: Density.Comfortable,
  hasStickyHeader: false,
  phoneLayout: TablePhoneLayout.Scroll,
  stackBreakpoint: Breakpoint.Md,
};

/** Reads the enclosing `Table` state, falling back to the defaults. */
export function useTableContext(): TableContextValue {
  return inject(TableKey, DefaultTableContext);
}

/** Defines the ARIA role a part of a stacking table restates. */
export const TableRole = {
  /** Refers to the table itself. */
  Table: 'table',
  /** Refers to a `thead`, `tbody` or `tfoot`. */
  RowGroup: 'rowgroup',
  /** Refers to a row. */
  Row: 'row',
  /** Refers to a column header. */
  ColumnHeader: 'columnheader',
  /** Refers to a row header. */
  RowHeader: 'rowheader',
  /** Refers to a data cell. */
  Cell: 'cell',
} as const;

export type TableRole = (typeof TableRole)[keyof typeof TableRole];

/** The `data-stack` breakpoint every part carries while its table stacks, else `undefined`. */
export function stackAttribute(table: TableContextValue): Breakpoint | undefined {
  return table.phoneLayout === TablePhoneLayout.Stack ? table.stackBreakpoint : undefined;
}

/** The ARIA role a stacking part restates: CSS that unbuilds the table drops the native role in some engines. */
export function stackRole(table: TableContextValue, role: TableRole): TableRole | undefined {
  return table.phoneLayout === TablePhoneLayout.Stack ? role : undefined;
}
