import { Equality, type EqualityComparer } from '../../foundation/collections';
import type { PickerOption, PickerOptionNode } from './PickerOption';

/** Extends `PickerOption` for the lists that render it. */
export const PickerOptionExtensions = {
  /** Returns the row's `key`: the value when it can be one, else the position. */
  keyOf(option: PickerOption, index: number): string | number {
    return typeof option.value === 'string' || typeof option.value === 'number' ? option.value : `#${index}`;
  },

  /** Returns the comparer of a picker's values, where `null` equals only itself and never reaches the caller's. */
  comparerOf<T>(isEqual: EqualityComparer<T> | undefined): EqualityComparer<unknown> {
    if (!isEqual) return Equality.strictEquals;
    return (left, right) => (left === null || right === null ? left === right : isEqual(left as T, right as T));
  },

  /** Reports whether an option opens another level instead of being picked. */
  isBranch<T>(option: PickerOptionNode<T>): boolean {
    return (option.children?.length ?? 0) > 0;
  },
} as const;
