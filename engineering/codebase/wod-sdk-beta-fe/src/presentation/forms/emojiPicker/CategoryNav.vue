<script lang="ts">
import type { ControlSize } from '../../../foundation/styles';
import type { CategoryKey, CategoryNavVariant } from './EmojiPicker.variants';

/** Defines props for the switch between the emoji categories. */
export interface CategoryNavProps {
  /** The layout: a segmented strip of icons, or pills with words. */
  readonly variant: CategoryNavVariant;

  /** The shown category, always controlled. The `v-model` binding target. */
  readonly modelValue: CategoryKey;

  /** The size of the strip or the pills. */
  readonly size: ControlSize;

  /** The strip's icon size, in pixels. Default 55% of the strip's height, as a glyph in its tile. */
  readonly iconSize?: number;
}

/** Contains the share of the strip's height its icons take. */
const IconShare = 0.55;
</script>

<script setup lang="ts">
import { computed, type CSSProperties } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { ButtonVariant } from '../../actions/button';
import ToggleGroup from '../toggleGroup/ToggleGroup.vue';
import { ToggleGroupVariant } from '../toggleGroup/ToggleGroup.variants';
import ToggleInput from '../toggleInput/ToggleInput.vue';
import {
  CategoryDisplays,
  CategoryNavVariant as NavVariant,
  CategoryOrder,
  EmojiPickerSizes,
} from './EmojiPicker.variants';

/** Renders the emoji categories as a group of toggle buttons, one of them always pressed. */
defineOptions({ name: 'CategoryNav' });

const props = defineProps<CategoryNavProps>();

const emit = defineEmits<{
  /** Fires when the reader picks another category. */
  'update:modelValue': [category: CategoryKey];
}>();

const locale = useLocale();

const isPills = computed(() => props.variant === NavVariant.Pills);
const stripHeight = computed(() => EmojiPickerSizes[props.size].nav);
const stripIconSize = computed(() => props.iconSize ?? Math.round(stripHeight.value * IconShare));
const stripItemStyle = computed<CSSProperties>(() => ({ height: `${stripHeight.value}px` }));

const categories = computed(() =>
  CategoryOrder.map((key) => ({
    key,
    icon: CategoryDisplays[key].Icon,
    label: locale.t(`CategoryNav.${key}`, undefined, CategoryDisplays[key].label),
  })),
);

/** Reports a pick; a second press on the active category empties the group, which means nothing here. */
function selectCategory(key: string | null): void {
  if (key !== null) emit('update:modelValue', key as CategoryKey);
}
</script>

<template>
  <ToggleGroup
    :is-attached="isPills ? false : undefined"
    :variant="isPills ? undefined : ToggleGroupVariant.Segmented"
    :model-value="props.modelValue"
    :aria-label="locale.t('CategoryNav.emojiCategories', undefined, 'Emoji categories')"
    :class="isPills ? 'flex-wrap' : 'w-full'"
    @update:model-value="selectCategory"
  >
    <template v-for="category in categories" :key="category.key">
      <ToggleInput v-if="isPills" :value="category.key" :variant="ButtonVariant.Outline" :size="props.size">
        {{ category.label }}
      </ToggleInput>
      <ToggleInput
        v-else
        :value="category.key"
        :title="category.label"
        :aria-label="category.label"
        class="flex-1"
        :style="stripItemStyle"
      >
        <component :is="category.icon" :size="stripIconSize" class="shrink-0" aria-hidden="true" />
      </ToggleInput>
    </template>
  </ToggleGroup>
</template>
