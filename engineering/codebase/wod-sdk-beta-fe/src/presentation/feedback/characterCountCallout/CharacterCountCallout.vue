<script lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** The share of the budget, from the end, in which the remaining count is spoken. */
const SpokenShare = 0.1;

/** Defines props for the character count. */
export interface CharacterCountCalloutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The current length. */
  readonly value: number;

  /** The maximum allowed length (also flips text to destructive when exceeded). */
  readonly max: number;

  /** Draws `current / max`; `false` draws the current length alone. Default `true`. */
  readonly showMax?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useLocale } from '../../../foundation/i18n';
import { translateCount } from '../../../foundation/i18n/TranslateCount';

/** Renders the live character count for a limited field, going destructive once `value` passes `max`. */
defineOptions({ name: 'CharacterCountCallout', inheritAttrs: false });

const props = withDefaults(defineProps<CharacterCountCalloutProps>(), { showMax: true });

const locale = useLocale();
const isOver = computed(() => props.value > props.max);

/* Speaking every keystroke floods a screen reader, so a sentence is spoken only near and past the limit. */
const announcement = computed(() => {
  const remaining = props.max - props.value;
  if (remaining < 0) {
    return translateCount(
      locale,
      -remaining,
      { count: -remaining },
      {
        one: ['CharacterCountCallout.overOne', '{count} character over the limit'],
        many: ['CharacterCountCallout.over', '{count} characters over the limit'],
      },
    );
  }
  if (remaining <= Math.max(1, Math.ceil(props.max * SpokenShare))) {
    return translateCount(
      locale,
      remaining,
      { count: remaining },
      {
        one: ['CharacterCountCallout.leftOne', '{count} character left'],
        many: ['CharacterCountCallout.left', '{count} characters left'],
      },
    );
  }
  return '';
});

const { classes, rest } = useRootAttrs(() => [
  'text-end text-xs',
  // `-soft-foreground`: the tone's text token, AA on every neutral surface in every theme.
  isOver.value ? 'text-destructive-soft-foreground' : 'text-muted-foreground',
]);

const root = useTemplateRef<HTMLDivElement>('root');

defineExpose({ el: root });
</script>

<template>
  <div ref="root" :class="classes" v-bind="rest">
    <span aria-hidden="true">{{ props.value }}{{ props.showMax ? ` / ${props.max}` : '' }}</span>
    <span class="sr-only" aria-live="polite">{{ announcement }}</span>
  </div>
</template>
