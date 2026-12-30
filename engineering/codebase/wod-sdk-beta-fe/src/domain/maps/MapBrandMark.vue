<script lang="ts">
import type { MapProvider } from './MapProvider';
import type { SVGAttributes } from 'vue';

/** Defines props for the mark of a web map's brand. */
export interface MapBrandMarkProps extends /* @vue-ignore */ Omit<SVGAttributes, 'class' | 'style'> {
  /** The map whose mark to draw. */
  readonly provider: MapProvider;

  /** The side of the square mark (px), 16 by default. */
  readonly size?: number;

  /** Paints with `currentColor` in place of the brand colors. */
  readonly isMonochrome?: boolean;

  /** The accessible name; without it the mark is decorative. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import type { ClassValue } from 'clsx';
import { cn } from '../../foundation/styles';
import { MapBrandMarkData } from './MapBrandMarkData';

/** Draws the pin of a web map as inline SVG, and nothing for a provider without one. */
defineOptions({ name: 'MapBrandMark', inheritAttrs: false });

const props = withDefaults(defineProps<MapBrandMarkProps>(), { size: 16, isMonochrome: false, label: undefined });
const attrs = useAttrs();
const rest = computed(() => {
  const { class: _class, ...others } = attrs;
  return others;
});

/** The drawn art, or `undefined` for a provider without a mark. */
const art = computed(() => {
  if (!Object.hasOwn(MapBrandMarkData, props.provider)) return undefined;
  const entry = MapBrandMarkData[props.provider];
  return props.isMonochrome ? entry.mono : entry.color;
});

const isNamed = computed(() => props.label !== undefined && props.label !== '');
</script>

<template>
  <svg
    v-if="art !== undefined"
    v-bind="rest"
    :class="cn('inline-block shrink-0', attrs.class as ClassValue)"
    :width="size"
    :height="size"
    :viewBox="art.viewBox"
    :data-map-provider="provider"
    :data-variant="isMonochrome ? 'mono' : 'color'"
    :role="isNamed ? 'img' : undefined"
    :aria-label="isNamed ? label : undefined"
    :aria-hidden="isNamed ? undefined : 'true'"
    focusable="false"
  >
    <path v-for="shape in art.shapes" :key="shape.d" :d="shape.d" :fill="shape.fill" :fill-rule="shape.fillRule" />
  </svg>
</template>
