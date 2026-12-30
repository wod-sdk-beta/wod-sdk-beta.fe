<script lang="ts">
import type { Component, SVGAttributes } from 'vue';
import { AriaAttribute } from '../../dom';

/** Defines the props an icon adapter receives. */
export interface IconAdapterProps extends SVGAttributes {
  /** The adapter's pixel size; `number` only, so lucide icons satisfy `IconAdapter`. */
  readonly size?: number;

  /** Reads `strokeWidth` as screen pixels at any `size`; `Icon` always sets it. */
  readonly absoluteStrokeWidth?: boolean;
}

/** The stroke width the markup carries before the stylesheet loads, whose `--icon-stroke` wins. */
const IconStrokeFallback = 1.5;

/** Defines an icon component the SDK can render. */
export type IconAdapter = Component<IconAdapterProps>;

/** @internal An attribute name this component derives or requires. */
type DerivedAttribute = typeof AriaAttribute.Hidden;

/** @internal An attribute name this component derives or requires. */
type NameAttribute = typeof AriaAttribute.Label;

/** @internal The one attribute no caller sets: every icon draws `--icon-stroke`. */
type StrokeAttribute = 'stroke-width';

/** Defines the accessible name of an icon standing alone, which sets `role="img"`. */
type IconNameAttributes = Readonly<Partial<Record<NameAttribute, string>>>;

type NativeIconAttributes = Omit<SVGAttributes, DerivedAttribute | NameAttribute | StrokeAttribute> &
  IconNameAttributes;

/** Defines the props of `Icon`. */
export interface IconProps extends /* @vue-ignore */ NativeIconAttributes {
  /** The icon component — pass a `lucide-vue-next` icon, custom SVG component, or any matching shape. */
  readonly icon: IconAdapter;

  /** The pixel size of the rendered SVG. Default 20. */
  readonly size?: number;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { useRootAttrs } from '../../styles/hooks/UseRootAttrs';

/**
 * Renders a caller's icon component at a fixed pixel size and one stroke width.
 * @remarks Decorative without `aria-label`; other attributes fall through and win over the wrapper's.
 */
defineOptions({ name: 'Icon', inheritAttrs: false });

withDefaults(defineProps<IconProps>(), { size: 20 });

const attrs = useAttrs();

/** `aria-label` arrives as a fallthrough attr; its presence flips the icon from decorative to semantic. */
const labelled = computed(() => attrs[AriaAttribute.Label] != null);
const { classes, rest } = useRootAttrs(() => 'shrink-0', ['stroke-width', 'strokeWidth']);
</script>

<template>
  <component
    :is="icon"
    :size="size"
    v-bind="rest"
    :class="classes"
    :aria-hidden="labelled ? undefined : true"
    :role="labelled ? 'img' : undefined"
    :strokeWidth="IconStrokeFallback"
    :absoluteStrokeWidth="true"
    data-icon
    focusable="false"
  />
</template>
