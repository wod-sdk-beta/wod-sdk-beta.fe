<script lang="ts">
import type { EmojiCatalogEntry } from '../../../domain/emoji';
import type { StorageBroker } from '../../../foundation/storage';
import type { EmojiPickerSizeInput } from './EmojiPicker.variants';
import { CategoryNavVariant, EmojiTileShape } from './EmojiPicker.variants';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the emoji picker. */
export interface EmojiPickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The current emoji, or `null` for none, always controlled. The `v-model` binding target. */
  readonly modelValue?: EmojiCatalogEntry | null;

  /** The storage of the recently used emoji: `localStorageBroker`, `memoryBroker()` or one of your own. */
  readonly storage: StorageBroker;

  /** The layout of the category switch. Default `strip`. */
  readonly categoryNavVariant?: CategoryNavVariant;

  /** One size for every element, or a size per element: `{ search, nav, tile, icon }`. Default `md`. */
  readonly size?: EmojiPickerSizeInput;

  /** The tiles' frame. Default `rounded`. */
  readonly tileShape?: EmojiTileShape;

  /** The height of the scrolling grid, in tile rows. Default `6`. */
  readonly rowCount?: number;

  /** The heading above the picker. Default `"Emoji"`, localized. */
  readonly label?: string;

  /** Whether a picker with no recent emoji opens on the first category instead. Default `false`. */
  readonly showFirstCategoryWhenRecentsEmpty?: boolean;

  /** The scrollbar thumb's CSS color. Default `var(--color-border-strong)`. */
  readonly scrollThumbColor?: string;

  /** Disables the whole picker. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the emoji but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The root's id. Default the surrounding field's. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { AriaAttribute } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { Gap, Size, Tone } from '../../../foundation/styles';
import { Button, ButtonVariant } from '../../actions';
import { StackLayout } from '../../layout';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import SearchInput from '../searchInput/SearchInput.vue';
import { useFieldControl } from '../UseFieldControl';
import { isolateFieldWiring } from '../UseFieldWiring';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import CategoryNav from './CategoryNav.vue';
import EmojiGrid from './EmojiGrid.vue';
import { DefaultPickerSize, PickerElement, RecentCategory, resolveElementSize } from './EmojiPicker.variants';
import { useEmojiPicker } from './UseEmojiPicker';

/** Renders a searchable catalog of emoji by category, with the reader's recent ones first. */
defineOptions({ name: 'EmojiPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<EmojiPickerProps>(), {
  categoryNavVariant: CategoryNavVariant.Strip,
  tileShape: EmojiTileShape.Rounded,
  rowCount: 6,
  showFirstCategoryWhenRecentsEmpty: false,
  isDisabled: undefined,
  isReadOnly: undefined,
});
const props = useLocaleDefaults(componentProps, 'EmojiPicker', { label: 'Emoji' });

const emit = defineEmits<{
  /** Fires when the reader picks an emoji or clears it. The `v-model` half. */
  'update:modelValue': [entry: EmojiCatalogEntry | null];
}>();

const locale = useLocale();
const formInput = useTemplateRef<FormElementHandle>('formInput');
const headingId = useId('emoji-heading');

/* The root is the field's control; the search, the categories and the tiles are its parts and take only its locks. */
const control = useFieldControl(props, { owned: ['form'], isHost: true, hasReadOnlyHint: true });
isolateFieldWiring(control);

const value = computed(() => props.modelValue ?? null);

const picker = useEmojiPicker({
  value,
  onChange: (entry) => {
    emit('update:modelValue', entry);
  },
  storage: props.storage,
  showFirstCategoryWhenRecentsEmpty: () => props.showFirstCategoryWhenRecentsEmpty,
});

/** @internal The emoji a form reset asks for: the one the picker started with. */
const startValue = value.value;

const formResetRevision = useNativeFormReset(formInput, () => {
  if (value.value !== startValue) emit('update:modelValue', startValue);
});

const elementSize = computed(() => ({
  search: resolveElementSize(props.size, PickerElement.Search, DefaultPickerSize),
  nav: resolveElementSize(props.size, PickerElement.Nav, DefaultPickerSize),
  tile: resolveElementSize(props.size, PickerElement.Tile, DefaultPickerSize),
  icon: typeof props.size === 'object' ? props.size.icon : undefined,
}));

/** The heading names the group while neither the caller nor a field does. */
const rootName = computed(() =>
  control.ariaLabel || control.labelledBy ? undefined : { [AriaAttribute.LabelledBy]: headingId },
);

const emptyLabel = computed(() => {
  if (picker.isLoading.value) return locale.t('EmojiPicker.loading', undefined, 'Loading emoji…');
  if (picker.showSearch.value || picker.activeCategory.value !== RecentCategory) {
    return picker.hasLoadError.value
      ? locale.t('EmojiPicker.loadError', undefined, 'The emoji did not load. Pick another category to try again.')
      : locale.t('EmojiPicker.noMatches', undefined, 'No matches.');
  }
  return locale.t('EmojiPicker.noRecents', undefined, 'Your picks show up here.');
});

function pick(entry: EmojiCatalogEntry): void {
  if (!control.isInactive) picker.selectEmoji(entry);
}

function clear(): void {
  if (!control.isInactive) picker.clearSelection();
}
</script>

<template>
  <StackLayout
    :key="formResetRevision"
    :gap="Gap.Step3"
    v-bind="{ ...control.groupAttrs, ...rootName }"
    :class="$attrs.class"
  >
    <div class="flex items-center justify-between">
      <span :id="headingId" class="text-sm font-medium">{{ props.label }}</span>
      <Button
        :variant="value === null ? undefined : ButtonVariant.Outline"
        :tone="value === null ? Tone.Primary : Tone.Neutral"
        :size="Size.Sm"
        :is-disabled="control.isInactive"
        :aria-pressed="value === null"
        @click="clear"
      >
        {{ locale.t('EmojiPicker.none', undefined, 'None') }}
      </Button>
    </div>

    <SearchInput
      v-model="picker.searchKeyword.value"
      :size="elementSize.search"
      :placeholder="locale.t('EmojiPicker.searchEmoji', undefined, 'Search emoji…')"
    />

    <StackLayout :gap="Gap.Step2">
      <CategoryNav
        v-if="!picker.showSearch.value"
        :variant="props.categoryNavVariant"
        :model-value="picker.activeCategory.value"
        :size="elementSize.nav"
        :icon-size="elementSize.icon"
        @update:model-value="picker.activeCategory.value = $event"
      />
      <EmojiGrid
        :emojis="picker.visibleEmojis.value"
        :selected-glyph="value?.glyph ?? null"
        :size="elementSize.tile"
        :shape="props.tileShape"
        :viewport-rows="props.rowCount"
        :scroll-thumb-color="props.scrollThumbColor"
        :empty-label="emptyLabel"
        :is-loading="picker.isLoading.value"
        :is-disabled="control.isDisabled"
        :is-read-only="control.isReadOnly"
        @select="pick"
      />
    </StackLayout>

    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <HiddenFormInput ref="formInput" :control="control" :value="null" />
  </StackLayout>
</template>
