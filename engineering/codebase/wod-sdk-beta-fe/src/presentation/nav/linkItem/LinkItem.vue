<script lang="ts">
import type { AnchorHTMLAttributes } from 'vue';
import type { ControlSize } from '../../../foundation/styles';
import type { LinkItemTone } from './LinkItem.variants';

/** Defines props for a styled link; anchor attributes reach the rendered element. */
export interface LinkItemProps extends /* @vue-ignore */ AnchorHTMLAttributes {
  /** The color role. Default `default`. */
  readonly tone?: LinkItemTone;

  /** The text size. Default `md`. */
  readonly size?: ControlSize;

  /** Merges onto the single slot child, such as a router link, instead of rendering an `<a>`. Default `false`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { HtmlElement, resolveElement } from '../../../foundation/dom';
import { Primitive } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { NavExtensions } from '../NavExtensions';
import { linkVariants } from './LinkItem.variants';

/** Renders a styled anchor with consistent focus and hover treatment, or lends its styling to a router link. */
defineOptions({ name: 'LinkItem', inheritAttrs: false });

defineSlots<{
  /** The link text, or — under `asChild` — the single element that becomes the link. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<LinkItemProps>(), { asChild: false });

const root = useTemplateRef<ComponentPublicInstance>('root');
const el = computed(() => resolveElement(root.value));

const { classes, rest } = useRootAttrs(() => linkVariants({ tone: props.tone, size: props.size }));
const link = computed(() => NavExtensions.withSafeHref(rest.value));

defineExpose({ el });
</script>

<template>
  <Primitive ref="root" :as="HtmlElement.Anchor" :as-child="props.asChild" v-bind="link" :class="classes">
    <slot />
  </Primitive>
</template>
