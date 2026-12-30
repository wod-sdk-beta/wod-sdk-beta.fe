<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Represents one photo of the collage. */
export interface PhotoPreviewItem {
  /** The stable identity, kept when a protected preview URL arrives after the render. */
  readonly key: string;

  /** The preview address; absent while it resolves. */
  readonly src?: string | undefined;

  /** Whether the preview could not be resolved, which shows a notice in its place. */
  readonly isUnavailable?: boolean | undefined;
}

/** Defines props for the photo collage. */
export interface PhotoPreviewGridProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The photos in reading order; only the first `PhotoPreviewLimit` show. */
  readonly images: ReadonlyArray<PhotoPreviewItem>;

  /** The total photos when the caller resolves only the visible previews. */
  readonly total?: number | undefined;

  /** Caps the collage at `24rem` instead of `30rem`, for a tight header. */
  readonly isHeightFixed?: boolean;

  /** Draws the photos in grayscale, for a subject that is gone or inactive. */
  readonly isMuted?: boolean;
}

/** @internal The lead stands alone; the other photos stack in reading order within each column. */
const PreviewColumns = [[], [[0]], [[0], [1]], [[0], [1, 2]], [[0], [1], [2, 3]], [[0], [1, 2], [3, 4]]] as const;

/** The most photos the collage draws. */
export const PhotoPreviewLimit = PreviewColumns.length - 1;

/** @internal A photo's aspect until its image reports one, and the range a reported one is held to. */
const Aspect = { Default: 4 / 5, Min: 0.45, Max: 2.5 } as const;

/** @internal The gap between two columns, in rem. */
const GutterRem = 0.5;
</script>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useRootAttrs } from '../../../foundation/styles';
import { PhotoPreviewGridClass } from './PhotoPreviewGrid.variants';

/** Renders the visible photo collage and hands the selected index to its viewer. */
defineOptions({ name: 'PhotoPreviewGrid', inheritAttrs: false });

const props = defineProps<PhotoPreviewGridProps>();

const emit = defineEmits<{
  /** Fires with the position in `images` of the photo selected. */
  select: [index: number];
}>();

const locale = useLocale();
const { classes, rest } = useRootAttrs(() => PhotoPreviewGridClass.Root);
const aspects = reactive(new Map<string, number>());
const previews = computed(() =>
  props.images.slice(0, PhotoPreviewLimit).map((item, index) => ({
    ...item,
    index,
    aspect: aspects.get(item.key) ?? Aspect.Default,
  })),
);
const total = computed(() => Math.max(props.total ?? 0, props.images.length));
const overflow = computed(() => total.value - previews.value.length);
const columns = computed(() =>
  PreviewColumns[previews.value.length]!.map((column) => column.map((index) => previews.value[index]!)),
);

const mosaicStyle = computed(() => {
  // Stacked images share a width, so their heights per unit of width add up.
  const weights = columns.value.map((column) => 1 / column.reduce((height, photo) => height + 1 / photo.aspect, 0));
  const aspect = weights.reduce((width, weight) => width + weight, 0) || Aspect.Default;
  const gutters = Math.max(0, weights.length - 1) * GutterRem;
  const maxHeight = props.isHeightFixed ? '24rem' : '30rem';
  return {
    '--mosaic-columns': weights.map((weight) => `minmax(0, ${weight}fr)`).join(' '),
    '--mosaic-height': `min(${maxHeight}, calc((100cqw - ${gutters}rem) / ${aspect}))`,
    '--mosaic-width': `calc(var(--mosaic-height) * ${aspect} + ${gutters}rem)`,
  };
});

function readAspect(key: string, event: Event): void {
  const image = event.currentTarget as HTMLImageElement;
  const aspect = image.naturalWidth / image.naturalHeight;
  if (Number.isFinite(aspect) && aspect > 0) aspects.set(key, NumberExtensions.clamp(aspect, Aspect.Min, Aspect.Max));
}
</script>

<template>
  <div v-if="previews.length" v-bind="rest" :class="classes">
    <div :class="[PhotoPreviewGridClass.Mosaic, { 'justify-center': previews.length === 1 }]" :style="mosaicStyle">
      <div v-for="column in columns" :key="column[0]!.index" :class="PhotoPreviewGridClass.Column">
        <button
          v-for="photo in column"
          :key="photo.index"
          type="button"
          :class="PhotoPreviewGridClass.Photo"
          :style="{ '--photo-grow': 1 / photo.aspect, '--photo-width': `min(80cqw, ${14 * photo.aspect}rem)` }"
          :aria-label="
            overflow > 0 && photo.index === previews.length - 1
              ? locale.t('PhotoPreviewGrid.viewAll', { count: total }, 'View all {count} photos')
              : locale.t('PhotoPreviewGrid.open', { index: photo.index + 1 }, 'Open photo {index}')
          "
          @click="emit('select', photo.index)"
        >
          <img
            v-if="photo.src"
            :src="photo.src"
            alt=""
            decoding="async"
            referrerpolicy="no-referrer"
            :loading="photo.index ? 'lazy' : 'eager'"
            :class="[PhotoPreviewGridClass.Image, { grayscale: isMuted }]"
            @load="readAspect(photo.key, $event)"
          />
          <span v-else-if="photo.isUnavailable" :class="PhotoPreviewGridClass.Unavailable">{{
            locale.t('PhotoPreviewGrid.unavailable', undefined, 'Photo unavailable')
          }}</span>
          <span
            v-if="overflow > 0 && photo.index === previews.length - 1"
            aria-hidden="true"
            :class="PhotoPreviewGridClass.Overflow"
            >+{{ overflow }}</span
          >
        </button>
      </div>
    </div>
  </div>
</template>
