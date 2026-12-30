import type { EmojiCategory } from './EmojiCategory';
import { emojiCatalogData } from './EmojiCatalogData';

/** Defines one emoji of the catalog. */
export interface EmojiCatalogEntry {
  /** The base emoji, without a skin tone. */
  readonly glyph: string;

  /** The display name. */
  readonly label: string;

  /** The lower case keywords the search matches. */
  readonly tags: ReadonlyArray<string>;

  /** The category. */
  readonly category: EmojiCategory;
}

/** The frozen catalog in display order. */
const entries: ReadonlyArray<EmojiCatalogEntry> = Object.freeze(emojiCatalogData);
for (const entry of entries) {
  Object.freeze(entry.tags);
  Object.freeze(entry);
}

/** Returns the emoji of one category, in display order. */
function byCategory(category: EmojiCategory): ReadonlyArray<EmojiCatalogEntry> {
  return entries.filter((entry) => entry.category === category);
}

/**
 * Searches labels and tags in any case; a blank keyword returns the whole catalog.
 *
 * @remarks A label prefix ranks first, then a label match, then a tag match.
 */
function search(keyword: string): ReadonlyArray<EmojiCatalogEntry> {
  const needle = keyword.trim().toLowerCase();
  if (!needle) return entries;

  const ranked: Array<{ entry: EmojiCatalogEntry; rank: number; order: number }> = [];
  for (let order = 0; order < entries.length; order++) {
    // The loop is bound by the length; the check is for `noUncheckedIndexedAccess`.
    const entry = entries[order];
    if (entry === undefined) continue;
    const label = entry.label.toLowerCase();

    let rank: number;
    if (label.startsWith(needle)) rank = 0;
    else if (label.includes(needle)) rank = 1;
    else if (entry.tags.some((tag) => tag.includes(needle))) rank = 2;
    else continue;

    ranked.push({ entry, rank, order });
  }

  ranked.sort((a, b) => a.rank - b.rank || a.order - b.order);
  return ranked.map((hit) => hit.entry);
}

/** The standard emoji set, base forms only, with its category and search lookups. */
export const EmojiCatalog = {
  /** Every catalog emoji, in display order. */
  all: entries,
  byCategory,
  search,
};
