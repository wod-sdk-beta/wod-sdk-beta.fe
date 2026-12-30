<script lang="ts">
import { Orientation, type SizeValue } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `SpacerLayout`. */
export interface SpacerLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** A fixed size, a CSS length or a pixel number; omitted, the spacer takes the free space of its flex parent. */
  readonly size?: SizeValue;

  /** The axis `size` applies to. Default `horizontal`. */
  readonly axis?: Orientation;
}
</script>

<script setup lang="ts">
import { computed, normalizeStyle, useAttrs, useTemplateRef, type CSSProperties } from 'vue';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';

/** Renders an empty box that pushes its flex siblings apart, or holds a fixed space between them. */
defineOptions({ name: 'SpacerLayout', inheritAttrs: false });

const props = withDefaults(defineProps<SpacerLayoutProps>(), { axis: Orientation.Horizontal });

const attrs = useAttrs();
const { classes, rest } = useRootAttrs(() => props.size === undefined && 'flex-1', ['style']);
const el = useTemplateRef<HTMLDivElement>('el');

const fixed = computed<CSSProperties | undefined>(() => {
  if (props.size === undefined) return undefined;
  const length = CssExtensions.toCss(props.size);
  return props.axis === Orientation.Horizontal ? { width: length, flexShrink: 0 } : { height: length, flexShrink: 0 };
});

/** The fixed size, then the caller's `style`, which wins. */
const styles = computed(() => normalizeStyle([fixed.value, attrs.style]));

defineExpose({ el });
</script>

<template>
  <div ref="el" aria-hidden="true" v-bind="rest" :class="classes" :style="styles" />
</template>
