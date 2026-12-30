<script lang="ts">
import type { NativeAnchorAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the link that opens a card's subject from anywhere on the card. */
export interface CardLinkProps extends /* @vue-ignore */ NativeAnchorAttributes {
  /** The address the card opens. Omit it with `asChild` to merge onto a router link instead. */
  readonly href?: string;

  /** Renders the single slot child, such as a `RouterLink` or `AppLink`, with the stretched-link behaviour. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { HtmlElement, UrlExtensions } from '../../../foundation/dom';
import { Primitive } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { CardStretchedLinkClass } from './Card.variants';

/** Renders the card's one link, stretched over the whole `Card`; controls above it take `relative z-10`. */
defineOptions({ name: 'CardLink', inheritAttrs: false });

defineSlots<{
  /** The link text, the card's title. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<CardLinkProps>(), { href: undefined, asChild: false });

/* The pseudo-element covers the nearest positioned ancestor: the `Card`, which turns `relative` when it holds one. */
const { classes, rest } = useRootAttrs(() => CardStretchedLinkClass);

/** The link target, kept only for a navigation scheme: a `javascript:` address renders no `href`. */
const safeHref = computed(() => UrlExtensions.safeNavigation(props.href));
</script>

<template>
  <Primitive
    :as="HtmlElement.Anchor"
    :as-child="props.asChild"
    data-card-link
    v-bind="props.asChild ? rest : { ...rest, href: safeHref }"
    :class="classes"
    ><slot
  /></Primitive>
</template>
