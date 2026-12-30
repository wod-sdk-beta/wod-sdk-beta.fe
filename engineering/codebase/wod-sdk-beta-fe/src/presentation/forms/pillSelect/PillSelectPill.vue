<script lang="ts">
import type { PillSelectOption } from './PillSelectOption';

/** Defines props for one pill of a `PillSelect` field: a chosen option, or the `+N` of the hidden ones. */
export interface PillSelectPillProps {
  /** The chosen option the pill shows. Omit it for the `+N` pill, which reads `moreCount`. */
  readonly option?: PillSelectOption;

  /** Whether the option matches no rows, which mutes the pill. */
  readonly isEmpty?: boolean;

  /** The number of chosen options the field has no room for; the `+N` pill shows it. */
  readonly moreCount?: number;

  /** The `+N` pill's accessible name, such as `3 more selected`. */
  readonly moreLabel?: string;
}
</script>

<script setup lang="ts">
import { dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { Icon } from '../../../foundation/icons';

/** Renders one pill of a `PillSelect` field: an icon named by its option, a label, or the `+N` of the hidden ones. */
defineOptions({ name: 'PillSelectPill' });

const props = defineProps<PillSelectPillProps>();

const { locale } = useLocale();
</script>

<template>
  <span
    v-if="props.option"
    :role="props.option.icon ? 'img' : undefined"
    :aria-label="props.option.icon ? String(props.option.label) : undefined"
    :title="props.option.hint ? undefined : String(props.option.label)"
    :data-empty="dataAttr(props.isEmpty)"
    data-pill-select-pill
    class="inline-flex h-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-medium whitespace-nowrap text-primary-soft-foreground data-[empty]:text-muted-foreground data-[empty]:opacity-60"
    :class="props.option.icon ? 'w-6' : 'max-w-32 min-w-6 px-1.5'"
  >
    <Icon v-if="props.option.icon" :icon="props.option.icon" :size="14" />
    <span v-else class="truncate">{{ props.option.label }}</span>
  </span>
  <span
    v-else
    role="img"
    :aria-label="props.moreLabel"
    data-pill-select-more
    class="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-medium tabular-nums text-muted-foreground"
  >
    +{{ writeNumber(props.moreCount ?? 0, locale) }}
  </span>
</template>
