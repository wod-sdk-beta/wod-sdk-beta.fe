<script lang="ts">
import { AiBrandMarkVariant } from './AiBrandMarkVariant';
import type { AiBrand } from './AiBrands';
import type { HTMLAttributes } from 'vue';

/** Defines props for the mark of an AI brand. */
export interface AiBrandMarkProps extends /* @vue-ignore */ Omit<HTMLAttributes, 'class' | 'style'> {
  /** The brand to draw, over `provider` and `model`; `null` draws the neutral pill. */
  readonly brand?: AiBrand | null;

  /** The operator's provider key, read when `brand` is absent. */
  readonly provider?: string | null;

  /** The model id, read when `brand` is absent. */
  readonly model?: string | null;

  /** The side of the square mark (px), 20 by default. */
  readonly size?: number;

  /** The artwork drawn, `color` by default. */
  readonly variant?: AiBrandMarkVariant;

  /** The accessible name; without it the mark is decorative. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import type { ClassValue } from 'clsx';
import { Cpu } from 'lucide-vue-next';
import { Icon } from '../../foundation/icons';
import { useId } from '../../foundation/identifiers';
import { cn } from '../../foundation/styles';
import { resolveAiBrand } from './AiBrands';
import { aiBrandIdToken, aiBrandMarkData } from './AiBrandMarkData';

/** Draws the mark of the AI brand that named a model, or a neutral pill for an unknown one. */
defineOptions({ name: 'AiBrandMark', inheritAttrs: false });

const props = withDefaults(defineProps<AiBrandMarkProps>(), { size: 20, variant: AiBrandMarkVariant.Color });
const attrs = useAttrs();
const rest = computed(() => {
  const { class: _class, ...others } = attrs;
  return others;
});

/** Unique per instance and the same on server and client; `-` keeps it valid in `url(#…)`. */
const instanceId = useId('mark').replace(/[^\w-]/g, '-');

const resolvedBrand = computed<AiBrand | null>(() =>
  props.brand !== undefined ? props.brand : resolveAiBrand({ provider: props.provider, model: props.model }),
);

/** The drawn art, or `null` for the pill. A brand without a color mark draws its mono art under `color`. */
const drawn = computed(() => {
  if (resolvedBrand.value === null) return null;
  const entry = aiBrandMarkData[resolvedBrand.value];
  const art = props.variant === AiBrandMarkVariant.Color ? (entry.color ?? entry.mono) : entry.mono;
  return { art, isMono: art === entry.mono };
});

/** The inner markup is generated, allow-listed data, never caller input. */
const markup = computed(() => drawn.value?.art.markup.replaceAll(aiBrandIdToken, instanceId) ?? '');

const isNamed = computed(() => props.label !== undefined && props.label !== '');
const glyphSize = computed(() => Math.max(8, Math.round(props.size * 0.6)));
</script>

<template>
  <svg
    v-if="drawn !== null"
    v-bind="rest"
    :class="cn('inline-block shrink-0', attrs.class as ClassValue)"
    :width="size"
    :height="size"
    :viewBox="drawn.art.viewBox"
    :fill="drawn.isMono ? 'currentColor' : undefined"
    :data-ai-brand="resolvedBrand"
    :data-variant="drawn.isMono ? AiBrandMarkVariant.Mono : AiBrandMarkVariant.Color"
    :role="isNamed ? 'img' : undefined"
    :aria-label="isNamed ? label : undefined"
    :aria-hidden="isNamed ? undefined : 'true'"
    focusable="false"
    v-html="markup"
  />
  <span
    v-else
    v-bind="rest"
    :class="
      cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground',
        attrs.class as ClassValue,
      )
    "
    :style="{ width: `${size}px`, height: `${size}px` }"
    data-ai-brand="unknown"
    :role="isNamed ? 'img' : undefined"
    :aria-label="isNamed ? label : undefined"
    :aria-hidden="isNamed ? undefined : 'true'"
  >
    <Icon :icon="Cpu" :size="glyphSize" />
  </span>
</template>
