<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the addons welded to an input. */
export interface InputAddonLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The text before the input, such as `https://`; the `leading` slot replaces it. */
  readonly leading?: string | number;

  /** The text after the input, such as `.com`; the `trailing` slot replaces it. */
  readonly trailing?: string | number;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { JoinedControlClass, JoinedControlWeldClass } from '../JoinedControlStyles';
import { InputAddonClass } from './InputAddonLayout.variants';

/** Renders addons welded to the border of an input: protocol prefixes, units, suffixes. */
defineOptions({ name: 'InputAddonLayout', inheritAttrs: false });

const props = defineProps<InputAddonLayoutProps>();

defineSlots<{
  /** The input, such as a `TextInput`. */
  default(): unknown;
  /** Richer content in place of the `leading` text. */
  leading?(): unknown;
  /** Richer content in place of the `trailing` text. */
  trailing?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => [
  JoinedControlClass,
  JoinedControlWeldClass[Orientation.Horizontal],
  'items-stretch',
]);
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <span v-if="props.leading || $slots.leading" :class="InputAddonClass">
      <slot name="leading">{{ props.leading }}</slot>
    </span>
    <slot />
    <span v-if="props.trailing || $slots.trailing" :class="InputAddonClass">
      <slot name="trailing">{{ props.trailing }}</slot>
    </span>
  </div>
</template>
