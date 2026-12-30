import { tv } from '../../../foundation/styles';
import type { JsonValueType } from './JsonEditorExtensions';

/** Contains the colour of a leaf per kind of value. */
const LeafColorClass: Record<Exclude<JsonValueType, 'array' | 'object'>, string> = {
  string: 'text-info-soft-foreground',
  number: 'text-warning-soft-foreground',
  boolean: 'text-success-soft-foreground',
  null: 'text-muted-foreground italic',
};

/** Builds the button that shows a leaf's value and opens its editor. */
export const jsonLeafVariants = tv({
  base: 'cursor-text rounded-sm px-1 text-start transition-colors',
  variants: {
    type: { ...LeafColorClass, array: '', object: '' },
    isInactive: { true: 'cursor-default', false: 'hover:bg-muted active:bg-muted' },
  },
});

/** Contains the small icon buttons of a tree row. */
export const JsonRowButtonClass =
  'inline-flex h-5 w-5 items-center justify-center text-muted-foreground hover:text-foreground active:text-foreground';
