<script lang="ts">
/** Defines the props of `FormattedRelative`. */
export interface FormattedRelativeProps {
  /** The distance: negative is the past, positive the future. */
  readonly value: number;
  /** The unit of the distance. */
  readonly unit: Intl.RelativeTimeFormatUnit;
  /** The `Intl` options. */
  readonly options?: Intl.RelativeTimeFormatOptions;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';

import { useLocale } from '../providers/LocaleContext';
import { formatRelativeTime } from '../RelativeTimeFormatter';

/** Renders a relative time in the active locale, such as "3 days ago". */
defineOptions({ name: 'FormattedRelative' });

const props = defineProps<FormattedRelativeProps>();

const { locale } = useLocale();
const text = computed(() => formatRelativeTime(props.value, props.unit, locale.value, props.options));
</script>

<template>{{ text }}</template>
