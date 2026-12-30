<script lang="ts">
import { cn, Size, useRootAttrs, type ControlSize } from '../../../foundation/styles';
import { TypingTone } from './TypingTone';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** The bounce delay of each of the three dots. */
const DotDelays: ReadonlyArray<string> = ['0ms', '150ms', '300ms'];

/** Defines props for the "someone is typing" cue. */
export interface TypingIndicatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The name of who is typing, drawn as a leading label. Rich content → the `who` slot. */
  readonly who?: string;

  /** The size of the bouncing dots. Default `md`. */
  readonly size?: ControlSize;

  /** The colour of the dots. Default `muted`. */
  readonly tone?: TypingTone;

  /** The subtle mode, which dims the dots between bounces. */
  readonly isSubtle?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useLocale } from '../../../foundation/i18n';
import { TypingSizeClass, TypingToneClass } from './TypingIndicator.variants';

/** Renders an optional name beside three bouncing dots; under reduced motion the dots stay still. */
defineOptions({ name: 'TypingIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<TypingIndicatorProps>(), {
  size: Size.Md,
  tone: TypingTone.Muted,
});

defineSlots<{
  /** The "who is typing" label. Falls back to the `who` prop. */
  who?(): unknown;
}>();

const locale = useLocale();
const el = useTemplateRef<HTMLSpanElement>('el');
const { classes, rest } = useRootAttrs(() => 'inline-flex items-center gap-2 text-xs text-muted-foreground');

const dot = computed(() =>
  cn(
    'inline-block rounded-full motion-safe:animate-bounce',
    TypingSizeClass[props.size],
    TypingToneClass[props.tone],
    props.isSubtle && 'motion-safe:opacity-60',
  ),
);

/** Only the string `who` prop can name the typist; the slot form falls back to the generic label. */
const ariaLabel = computed(() =>
  props.who
    ? locale.t('TypingIndicator.named', { name: props.who }, '{name} is typing')
    : locale.t('TypingIndicator.typing', undefined, 'Typing'),
);

defineExpose({ el });
</script>

<template>
  <span ref="el" role="status" aria-live="polite" :aria-label="ariaLabel" v-bind="rest" :class="classes">
    <span v-if="$slots.who || props.who" class="truncate">
      <slot name="who">{{ props.who }}</slot>
    </span>
    <span class="inline-flex items-end gap-1" aria-hidden="true">
      <span v-for="delay in DotDelays" :key="delay" :class="dot" :style="{ animationDelay: delay }" />
    </span>
  </span>
</template>
