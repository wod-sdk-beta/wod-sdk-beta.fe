<script lang="ts">
import type { SizeValue } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the image-first card whose text sits on a faded glass panel over the media. */
export interface MediaCardProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The card's width divided by its height, held at any column width. Default `4 / 5`. */
  readonly ratio?: number;

  /** The address the card opens; for an in-app route, omit it and slot a `CardLink` around the title. */
  readonly href?: string;

  /** Draws the media in grayscale — a subject that is gone or inactive. Default `false`. */
  readonly isDimmed?: boolean;

  /** The text panel's height cap, the foot padding included: pixels or a CSS length. Default `8.5rem`. */
  readonly panelHeight?: SizeValue;
}
</script>

<script setup lang="ts">
import { computed, normalizeStyle, useAttrs, useTemplateRef } from 'vue';
import { UrlExtensions } from '../../../foundation/dom';
import { cn, CssExtensions, useRootAttrs } from '../../../foundation/styles';
import CardLink from '../card/CardLink.vue';
import {
  MediaCardBlurClass,
  MediaCardDimmedClass,
  MediaCardFallbackClass,
  MediaCardMediaClass,
  MediaCardPanelClass,
  MediaCardRootClass,
  MediaCardTextClass,
} from './MediaCard.variants';

/** Renders an image-first card: the media fills it at a fixed ratio, the text sits on a blurred panel below. */
defineOptions({ name: 'MediaCard', inheritAttrs: false });

defineSlots<{
  /** The media filling the card: an `img`, a `video` or a `Carousel`. */
  media?(): unknown;
  /** The content of the soft tile shown when there is no media, such as the subject's icon. */
  fallback?(): unknown;
  /** The text panel: pills, the title, a meta line. */
  default?(): unknown;
  /** The controls at the top start corner. */
  topStart?(): unknown;
  /** The content at the top centre, such as a glass pill around a `DotsIndicator`. */
  topCenter?(): unknown;
  /** The controls at the top end corner, such as an open-original button. */
  topEnd?(): unknown;
}>();

const props = withDefaults(defineProps<MediaCardProps>(), {
  ratio: 4 / 5,
  href: undefined,
  isDimmed: false,
  panelHeight: '8.5rem',
});

const attrs = useAttrs();
const { classes, rest } = useRootAttrs(() => MediaCardRootClass, ['style']);
const el = useTemplateRef<HTMLDivElement>('el');

/** The link target, kept only for a navigation scheme: a `javascript:` address renders no link. */
const safeHref = computed(() => UrlExtensions.safeNavigation(props.href));

/** The ratio first, so a caller's `style` wins. */
const styles = computed(() => normalizeStyle([{ aspectRatio: `${props.ratio}` }, attrs.style]));

defineExpose({ el });
</script>

<template>
  <div ref="el" :data-dimmed="props.isDimmed || undefined" v-bind="rest" :class="classes" :style="styles">
    <!-- The cap sits on the panel, the card's child, so a percentage is a share of the card. -->
    <div
      data-media-card-panel
      :class="MediaCardPanelClass"
      :style="{ maxHeight: CssExtensions.toCss(props.panelHeight) }"
    >
      <div :class="MediaCardBlurClass" aria-hidden="true"></div>
      <div data-media-card-text :class="MediaCardTextClass">
        <CardLink v-if="safeHref" :href="safeHref" class="flex min-w-0 flex-col justify-end gap-2"><slot /></CardLink>
        <slot v-else />
      </div>
    </div>
    <div
      v-if="$slots.media"
      data-media-card-media
      :class="cn(MediaCardMediaClass, props.isDimmed && MediaCardDimmedClass)"
    >
      <slot name="media" />
    </div>
    <div v-else data-media-card-fallback :class="cn(MediaCardFallbackClass, props.isDimmed && 'grayscale')">
      <slot name="fallback" />
    </div>
    <div
      v-if="$slots.topStart"
      data-media-card-top="start"
      class="absolute start-3 top-3 z-20 flex items-center gap-1.5"
    >
      <slot name="topStart" />
    </div>
    <div
      v-if="$slots.topCenter"
      data-media-card-top="center"
      class="absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center"
    >
      <slot name="topCenter" />
    </div>
    <div v-if="$slots.topEnd" data-media-card-top="end" class="absolute end-3 top-3 z-20 flex items-center gap-1.5">
      <slot name="topEnd" />
    </div>
  </div>
</template>
