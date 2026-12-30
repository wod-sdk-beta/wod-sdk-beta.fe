<script lang="ts">
import type { ControlSize, Shape, Tone } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `Tag`. */
export interface TagProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The tone of the fill. Default `neutral`. */
  readonly variant?: Tone;

  /** The size step: `sm`, the compact tag, `md` or `lg`. Default `sm`. */
  readonly size?: ControlSize;

  /** The silhouette: `default`, or `pill` for fully rounded ends. Default `default`. */
  readonly shape?: Extract<Shape, typeof Shape.Default | typeof Shape.Pill>;

  /** The accessible label of the close button. Default `Remove`. */
  readonly closeLabel?: string;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { X } from 'lucide-vue-next';
import { useHasListener } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useRootAttrs } from '../../../foundation/styles';
import { TagCloseClass, tagVariants } from './Tag.variants';

/** Renders a pill with a close button that shows only when the consumer binds `@close`. */
defineOptions({ name: 'Tag', inheritAttrs: false });

defineSlots<{
  /** The tag's copy. */
  default?(): unknown;
}>();

const componentProps = defineProps<TagProps>();
const props = useLocaleDefaults(componentProps, 'Tag', { closeLabel: 'Remove' });

const emit = defineEmits<{
  /** Fires when the close button is clicked. */
  close: [];
}>();

const hasClose = useHasListener('close');
const { classes, rest } = useRootAttrs(() =>
  tagVariants({ variant: props.variant, size: props.size, shape: props.shape }),
);
const el = useTemplateRef<HTMLSpanElement>('el');

defineExpose({ el });
</script>

<template>
  <span ref="el" v-bind="rest" :class="classes">
    <slot />
    <button v-if="hasClose" type="button" :aria-label="props.closeLabel" :class="TagCloseClass" @click="emit('close')">
      <Icon :icon="X" :size="12" />
    </button>
  </span>
</template>
