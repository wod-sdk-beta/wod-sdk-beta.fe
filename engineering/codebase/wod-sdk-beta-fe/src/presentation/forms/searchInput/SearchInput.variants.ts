import { CoarseHitArea, Shape, tv } from '../../../foundation/styles';

/** Defines the silhouette of a search field: its own corner radius, or fully rounded ends. */
export type SearchInputShape = Extract<Shape, typeof Shape.Default | typeof Shape.Pill>;

/** Styles the clear button inside the end of the field; its corner follows the field's silhouette. */
export const searchInputClearVariants = tv({
  base: 'absolute end-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-subtle-foreground hover:bg-muted active:bg-muted hover:text-muted-foreground active:text-muted-foreground',
  variants: {
    shape: { [Shape.Default]: 'rounded', [Shape.Pill]: 'rounded-full' },
    /* A 44px hit area around the button under a coarse pointer; the dense `xs` field keeps its own height. */
    hasHitArea: { true: CoarseHitArea.After },
  },
  defaultVariants: { shape: Shape.Default },
});
