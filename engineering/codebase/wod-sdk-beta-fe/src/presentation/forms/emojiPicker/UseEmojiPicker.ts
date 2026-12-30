import {
  computed,
  onMounted,
  ref,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
/* Types only: the catalog's 220 KB load apart from the picker's own code. */
import type { EmojiCatalog, EmojiCatalogEntry } from '../../../domain/emoji';
import { EmojiCategory } from '../../../domain/emoji/EmojiCategory';
import { useRecentItems, type StorageBroker } from '../../../foundation/storage';
import { type CategoryKey, EmojiRecentsKey, RecentCategory } from './EmojiPicker.variants';

/** The catalog once it has loaded, so the next picker shows it with its first paint. */
let loadedCatalog: typeof EmojiCatalog | null = null;

/** Defines the inputs of the picker's state. */
export interface UseEmojiPickerOptions {
  /** The current emoji, or `null` for none; a getter keeps it reactive. */
  readonly value: MaybeRefOrGetter<EmojiCatalogEntry | null>;

  /** Takes the next emoji, or `null` to clear it. */
  readonly onChange: (entry: EmojiCatalogEntry | null) => void;

  /** The storage of the recently used emoji. */
  readonly storage: StorageBroker;

  /** Whether a picker with no recent emoji opens on the first category instead. Default `false`. */
  readonly showFirstCategoryWhenRecentsEmpty?: MaybeRefOrGetter<boolean>;
}

/** Defines the state of an emoji picker, whatever its layout. */
export interface EmojiPickerModel {
  /** The search keyword. Writable. */
  readonly searchKeyword: Ref<string>;

  /** The active category, or the recents. Writable. */
  readonly activeCategory: Ref<CategoryKey>;

  /** Whether a keyword drives the visible list, past the categories. */
  readonly showSearch: ComputedRef<boolean>;

  /** The emoji to render: search results, recents or the active category. Empty while the catalog loads. */
  readonly visibleEmojis: ComputedRef<ReadonlyArray<EmojiCatalogEntry>>;

  /** Whether the visible list waits for the catalog, which loads when the picker mounts. */
  readonly isLoading: ComputedRef<boolean>;

  /** Whether the catalog did not load; the next category or keyword tries again. */
  readonly hasLoadError: Readonly<Ref<boolean>>;

  /** The recently used emoji, the latest first. */
  readonly recents: ComputedRef<ReadonlyArray<EmojiCatalogEntry>>;

  /** The current emoji, or `null` for none. */
  readonly selected: ComputedRef<EmojiCatalogEntry | null>;

  /** Picks an emoji and records it as recent. */
  readonly selectEmoji: (entry: EmojiCatalogEntry) => void;

  /** Clears the current emoji. */
  readonly clearSelection: () => void;
}

/** Runs an emoji picker without a layout: its keyword, category, visible list and recents. */
export function useEmojiPicker({
  value,
  onChange,
  storage,
  showFirstCategoryWhenRecentsEmpty = false,
}: UseEmojiPickerOptions): EmojiPickerModel {
  const { recents, push } = useRecentItems<EmojiCatalogEntry>(EmojiRecentsKey, {
    identify: (entry) => entry.glyph,
    broker: storage,
  });

  const searchKeyword = ref('');
  /* Recents hydrate on mount, so the first category is provisional; settled once, a later recent never moves it. */
  const wantsFirstCategory = toValue(showFirstCategoryWhenRecentsEmpty);
  const activeCategory = ref<CategoryKey>(wantsFirstCategory ? EmojiCategory.SmileysPeople : RecentCategory);
  if (wantsFirstCategory) {
    onMounted(() => {
      if (recents.value.length > 0 && activeCategory.value === EmojiCategory.SmileysPeople) {
        activeCategory.value = RecentCategory;
      }
    });
  }

  const catalog = shallowRef<typeof EmojiCatalog | null>(null);
  const hasLoadError = ref(false);

  const trimmedKeyword = computed(() => searchKeyword.value.trim());
  const showSearch = computed(() => trimmedKeyword.value.length > 0);
  const showRecents = computed(() => !showSearch.value && activeCategory.value === RecentCategory);

  const visibleEmojis = computed<ReadonlyArray<EmojiCatalogEntry>>(() => {
    const category = activeCategory.value;
    if (showSearch.value) return catalog.value?.search(trimmedKeyword.value) ?? [];
    if (category === RecentCategory) return recents.value;
    return catalog.value?.byCategory(category) ?? [];
  });
  const isLoading = computed(() => !showRecents.value && catalog.value === null && !hasLoadError.value);
  const selected = computed<EmojiCatalogEntry | null>(() => toValue(value));

  watch([trimmedKeyword, activeCategory], () => {
    if (hasLoadError.value) void load();
  });
  onMounted(load);

  async function load(): Promise<void> {
    hasLoadError.value = false;
    try {
      loadedCatalog ??= (await import('../../../domain/emoji/EmojiCatalog')).EmojiCatalog;
      catalog.value = loadedCatalog;
    } catch {
      // Offline, or a release replaced the file: the picker says so.
      hasLoadError.value = true;
    }
  }

  function selectEmoji(entry: EmojiCatalogEntry): void {
    onChange(entry);
    push(entry);
  }

  function clearSelection(): void {
    onChange(null);
  }

  return {
    searchKeyword,
    activeCategory,
    showSearch,
    visibleEmojis,
    isLoading,
    hasLoadError,
    recents,
    selected,
    selectEmoji,
    clearSelection,
  };
}
