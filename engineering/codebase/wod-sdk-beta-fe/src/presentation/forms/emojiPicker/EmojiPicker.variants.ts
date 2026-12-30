import { Bike, Car, Clock, Flag, Hash, Lightbulb, PawPrint, Smile, Utensils } from 'lucide-vue-next';

/* The category's own file: the folder's index would bring the catalog in with it. */
import { EmojiCategory } from '../../../domain/emoji/EmojiCategory';
import type { IconAdapter } from '../../../foundation/icons';
import { FocusRing, Size, tv, type ControlSize } from '../../../foundation/styles';

/** The size of every picker element with none of its own. */
export const DefaultPickerSize: ControlSize = Size.Md;

/** Defines the picker elements that can carry a size of their own. */
export const PickerElement = {
  /** Refers to the search input. */
  Search: 'search',
  /** Refers to the category nav. */
  Nav: 'nav',
  /** Refers to the emoji tiles. */
  Tile: 'tile',
} as const;

export type PickerElement = (typeof PickerElement)[keyof typeof PickerElement];

/** Defines one size for the whole picker, or a size per element with the strip's `icon` in pixels. */
export type EmojiPickerSizeInput =
  ControlSize | (Readonly<Partial<Record<PickerElement, ControlSize>>> & { readonly icon?: number });

/** Returns the size of one picker element: the picker's, the element's own, or the fallback. */
export function resolveElementSize(
  size: EmojiPickerSizeInput | undefined,
  element: PickerElement,
  fallback: ControlSize,
): ControlSize {
  return typeof size === 'string' ? size : (size?.[element] ?? fallback);
}

/** Defines the layouts of the category switch. */
export const CategoryNavVariant = {
  /** Refers to a segmented strip of icons. */
  Strip: 'strip',
  /** Refers to pills with words, wrapping onto more rows. */
  Pills: 'pills',
} as const;

export type CategoryNavVariant = (typeof CategoryNavVariant)[keyof typeof CategoryNavVariant];

/** Defines the frames of an emoji tile. */
export const EmojiTileShape = {
  /** Refers to a rounded rectangle as wide as its column. */
  Rounded: 'rounded',
  /** Refers to a circular frame. */
  Circle: 'circle',
} as const;

export type EmojiTileShape = (typeof EmojiTileShape)[keyof typeof EmojiTileShape];

/** The storage key of the recently used emoji. */
export const EmojiRecentsKey = 'wod-beta.emoji.recents';

/** Defines the pixel geometry of one picker size. */
export interface EmojiPickerSizeTokens {
  /** The tile's height and least width, in pixels; the grid fits as many columns as hold it. */
  readonly tile: number;

  /** The emoji's font size, in pixels. */
  readonly glyph: number;

  /** The category strip's height, in pixels. */
  readonly nav: number;

  /** The gap between tiles, in pixels. */
  readonly gap: number;
}

/** Contains the pixel geometry of each picker size. */
export const EmojiPickerSizes: Readonly<Record<ControlSize, EmojiPickerSizeTokens>> = {
  [Size.Sm]: { tile: 32, glyph: 18, nav: 26, gap: 4 },
  [Size.Md]: { tile: 40, glyph: 22, nav: 30, gap: 6 },
  [Size.Lg]: { tile: 48, glyph: 26, nav: 34, gap: 8 },
};

/** The key of the recently used emoji, the first of the categories though the catalog has none such. */
export const RecentCategory = 'recent';

/** Defines what the category switch can show: the recents or a category of the catalog. */
export type CategoryKey = typeof RecentCategory | EmojiCategory;

/** Defines how the category switch shows one category. */
interface CategoryDisplay {
  /** The English name, which a `CategoryNav.{key}` message replaces. */
  readonly label: string;
  readonly Icon: IconAdapter;
}

/** Contains the categories in display order. */
export const CategoryOrder: ReadonlyArray<CategoryKey> = [
  RecentCategory,
  EmojiCategory.SmileysPeople,
  EmojiCategory.AnimalsNature,
  EmojiCategory.FoodDrink,
  EmojiCategory.Activity,
  EmojiCategory.TravelPlaces,
  EmojiCategory.Objects,
  EmojiCategory.Symbols,
  EmojiCategory.Flags,
];

/** Contains the name and the icon of each category. */
export const CategoryDisplays: Readonly<Record<CategoryKey, CategoryDisplay>> = {
  [RecentCategory]: { label: 'Recent', Icon: Clock },
  [EmojiCategory.SmileysPeople]: { label: 'Smileys & people', Icon: Smile },
  [EmojiCategory.AnimalsNature]: { label: 'Animals & nature', Icon: PawPrint },
  [EmojiCategory.FoodDrink]: { label: 'Food & drink', Icon: Utensils },
  [EmojiCategory.Activity]: { label: 'Activity', Icon: Bike },
  [EmojiCategory.TravelPlaces]: { label: 'Travel & places', Icon: Car },
  [EmojiCategory.Objects]: { label: 'Objects', Icon: Lightbulb },
  [EmojiCategory.Symbols]: { label: 'Symbols', Icon: Hash },
  [EmojiCategory.Flags]: { label: 'Flags', Icon: Flag },
};

/** Contains the classes of an emoji tile. The ring sits inside: the grid's box clips one outside its edge tiles. */
export const emojiTileVariants = tv({
  base: `flex items-center justify-center border leading-none transition-colors ${FocusRing.Flush} focus-visible:-outline-offset-2`,
  variants: {
    shape: {
      [EmojiTileShape.Rounded]: 'rounded-md',
      [EmojiTileShape.Circle]: 'place-self-center rounded-full',
    },
    isSelected: {
      true: 'border-primary bg-primary/10',
      false: 'border-transparent',
    },
    isLocked: {
      true: 'cursor-default',
      false: '',
    },
  },
  compoundVariants: [{ isSelected: false, isLocked: false, class: 'hover:bg-muted active:bg-muted' }],
});
