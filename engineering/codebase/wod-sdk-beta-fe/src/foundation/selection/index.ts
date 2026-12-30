// The pure selection, sort and filter model of every list surface, with thin Vue wrappers.

// Field access — the accessor vocabulary shared by sort and filter
export {
  isNullish,
  readField,
  toText,
  type FieldAccessor,
  type FieldAccessors,
  type LocaleOptions,
} from './models/Field';

// Selection — immutable key-set model with modes, anchor tracking, and the header tri-state
export {
  clear,
  createSelection,
  deselect,
  extendSelection,
  invert,
  isSelected,
  select,
  selectAll,
  selectRange,
  selectedKeys,
  selectionCount,
  selectionStatus,
  toggle,
  toggleAll,
  SelectionMode,
  SelectionStatus,
  type SelectionKey,
  type SelectionState,
  type SelectRangeOptions,
} from './models/Selection';

// Sort — descriptor list, the `asc → desc → none` cycle, and the nullish-last comparator
export {
  applySort,
  compareValues,
  sortComparator,
  sortDirectionFor,
  sortIndexFor,
  toggleSort,
  SortDirection,
  type SortDescriptor,
  type ToggleSortOptions,
} from './models/Sort';

// Filter — the closed operator set and its AND-ed predicate
export {
  applyFilters,
  filterPredicate,
  matchesFilter,
  FilterOperator,
  type BetweenFilter,
  type FilterDescriptor,
  type InFilter,
  type ValueFilter,
} from './models/Filter';

// Vue — thin controlled/uncontrolled wrappers over the pure models
export { useSelection, type SelectionControls, type UseSelectionOptions } from './hooks/UseSelection';
export { useSort, type SortControls, type UseSortOptions } from './hooks/UseSort';
export { useFilters, type FilterControls, type UseFiltersOptions } from './hooks/UseFilters';

export * from './hooks/UseTypeahead';
