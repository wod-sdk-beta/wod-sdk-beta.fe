<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { MetaInlineItemTone } from './MetaInlineItem.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one icon-led item of a meta line. */
export interface MetaInlineItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The fuller phrase assistive technology reads in place of the visible text, such as `posted 3 days ago`. */
  readonly label?: string;

  /** The leading glyph; the `icon` slot wins. */
  readonly icon?: IconAdapter;

  /** The colour of the item's icon and text. Default `default`. */
  readonly tone?: MetaInlineItemTone;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { AttributeValue } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { VisuallyHidden } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { MetaInlineItemIconSize, MetaInlineItemToneClass } from './MetaInlineItem.variants';

/** Renders one item of a meta line behind its icon, with an optional fuller phrase for screen readers. */
defineOptions({ name: 'MetaInlineItem', inheritAttrs: false });

defineSlots<{
  /** The leading icon; decorative, so it is hidden from assistive technology. */
  icon?(): unknown;
  /** A leading adornment other than an icon, drawn where there is none; decorative too. */
  leading?(): unknown;
  /** The visible text, hidden from assistive technology when `label` is set. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<MetaInlineItemProps>(), {
  label: undefined,
  icon: undefined,
  tone: MetaInlineItemTone.Default,
});

const { classes, rest } = useRootAttrs(() => [
  'inline-flex min-w-0 max-w-full items-center gap-1',
  MetaInlineItemToneClass[props.tone],
]);
const el = useTemplateRef<HTMLSpanElement>('el');

defineExpose({ el });
</script>

<template>
  <span ref="el" :data-tone="props.tone" v-bind="rest" :class="classes">
    <span v-if="$slots.icon || props.icon" class="inline-flex shrink-0" aria-hidden="true"
      ><slot name="icon"><Icon v-if="props.icon" :icon="props.icon" :size="MetaInlineItemIconSize" /></slot
    ></span>
    <span v-else-if="$slots.leading" class="inline-flex shrink-0" aria-hidden="true"><slot name="leading" /></span>
    <span class="min-w-0 truncate" :aria-hidden="props.label ? AttributeValue.True : undefined"><slot /></span>
    <VisuallyHidden v-if="props.label">{{ props.label }}</VisuallyHidden>
  </span>
</template>
