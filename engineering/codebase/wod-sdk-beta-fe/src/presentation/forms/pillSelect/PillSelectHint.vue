<script lang="ts">
import type { Placement } from '../../../foundation/primitives';
import type { PillSelectOption } from './PillSelectOption';

/** Defines props for the hint tooltip around one option's pill or row. */
export interface PillSelectHintProps {
  /** The option whose hint the card shows. Omit it to draw the pill or the row alone. */
  readonly option?: PillSelectOption;

  /** The count line of the card; `{count}` marks the number. */
  readonly hintCountLabel: string;

  /** The wait before the card opens, in ms. Default the tooltip's own. */
  readonly hintOpenDelayMs?: number;

  /** The time the card takes to fade in and out, in ms. Default the tooltip's own. */
  readonly hintFadeDurationMs?: number;

  /** Whether to dismiss the card and suppress new hover hints. */
  readonly isDisabled?: boolean;

  /** The side of the pill or row the card opens on. Default the tooltip's own. */
  readonly placement?: Placement;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { interpolate, useLocale } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { Icon } from '../../../foundation/icons';
import { Tooltip } from '../../overlays';

/** Renders an option's pill or row with a hint card on hover: its image or icon, label, description and count. */
defineOptions({ name: 'PillSelectHint' });

const props = defineProps<PillSelectHintProps>();

defineSlots<{
  /** The pill or the row. */
  default(): unknown;
  /** Replaces the content of the card. */
  content?(): unknown;
}>();

const { locale } = useLocale();

/** The count line, such as `12 events`; none for an option without a count. */
const countLine = computed(() => {
  const count = props.option?.count;
  return count === undefined
    ? undefined
    : interpolate(props.hintCountLabel, { count: writeNumber(count, locale.value) });
});
</script>

<template>
  <Tooltip
    v-if="props.option?.hint"
    :placement="props.placement"
    :open-delay-ms="props.hintOpenDelayMs"
    :fade-duration-ms="props.hintFadeDurationMs"
    :is-disabled="props.isDisabled"
  >
    <slot />
    <template #content>
      <slot name="content">
        <div class="grid w-64 max-w-[calc(100vw-3rem)] gap-1.5" data-pill-select-hint>
          <img
            v-if="props.option.hint.imageSrc"
            :src="props.option.hint.imageSrc"
            :alt="props.option.hint.imageAlt ?? ''"
            class="h-28 w-full rounded object-cover"
            data-pill-select-hint-image
          />
          <Icon
            v-else-if="props.option.icon"
            :icon="props.option.icon"
            :size="28"
            class="text-muted-foreground"
            data-pill-select-hint-icon
          />
          <span class="text-sm font-semibold" data-pill-select-hint-label>{{ props.option.label }}</span>
          <span class="text-xs leading-snug" data-pill-select-hint-description>{{
            props.option.hint.description
          }}</span>
          <span v-if="countLine" class="text-xs tabular-nums text-muted-foreground" data-pill-select-hint-count>
            {{ countLine }}
          </span>
        </div>
      </slot>
    </template>
  </Tooltip>
  <slot v-else />
</template>
