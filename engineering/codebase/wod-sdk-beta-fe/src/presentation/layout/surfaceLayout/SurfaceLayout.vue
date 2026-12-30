<script lang="ts">
import { HtmlElement, type ElementType } from '../../../foundation/dom';
import type { SurfaceElevation, SurfacePadding, SurfaceRadius, Tone, SurfaceVariant } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `SurfaceLayout`, spelled out because the SFC compiler cannot read the `tv` variant types. */
export interface SurfaceLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The element or component to render. Default `div`. */
  readonly as?: ElementType;
  /** Whether the styles merge onto the single child instead of a wrapper. Default `false`. */
  readonly asChild?: boolean;
  /** The visual recipe. Default `surface`. */
  readonly variant?: SurfaceVariant;
  /** The color tone the recipe is tinted with. Default `neutral`. */
  readonly tone?: Tone;
  /** The corner rounding. Default `md`. */
  readonly radius?: SurfaceRadius;
  /** The inner spacing step. Default `none`. */
  readonly padding?: SurfacePadding;
  /** The shadow depth; omitted, the recipe decides. */
  readonly elevation?: SurfaceElevation;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { Primitive } from '../../../foundation/primitives';
import { surfaceVariants, useRootAttrs } from '../../../foundation/styles';

/** Renders a block with one of the `surfaceVariants` visual treatments. */
defineOptions({ name: 'SurfaceLayout', inheritAttrs: false });

const props = withDefaults(defineProps<SurfaceLayoutProps>(), { as: HtmlElement.Div, asChild: false });

defineSlots<{
  /** The content rendered on the surface. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() =>
  surfaceVariants({
    variant: props.variant,
    tone: props.tone,
    radius: props.radius,
    padding: props.padding,
    elevation: props.elevation,
  }),
);
const inner = useTemplateRef<ComponentPublicInstance>('inner');

/** The element `Primitive` renders, which is this component's root. */
const el = computed(() => resolveElement(inner.value));

defineExpose({ el });
</script>

<template>
  <Primitive ref="inner" :as="props.as" :as-child="props.asChild" v-bind="rest" :class="classes">
    <slot />
  </Primitive>
</template>
