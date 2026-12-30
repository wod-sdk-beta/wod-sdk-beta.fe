<script lang="ts">
import { cn, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the password strength meter. */
export interface PasswordStrengthCalloutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The password to measure. */
  readonly value: string;

  /** The override score (0–4). When set, internal scoring is bypassed. */
  readonly score?: 0 | 1 | 2 | 3 | 4;

  /** Draws the verdict under the bars; `false` leaves it to screen readers. Default `true`. */
  readonly showLabel?: boolean;
}

const StrengthLabels = ['Too weak', 'Weak', 'Fair', 'Strong', 'Excellent'];

/** The length below which a password stays weak, and the length that earns a second point. */
const ShortLength = 8;
const LongLength = 12;

const LowercasePattern = /[a-z]/;
const UppercasePattern = /[A-Z]/;
const DigitPattern = /\d/;
const SymbolPattern = /[^A-Za-z0-9]/;

/** Scores a password from 0 to 4 by its length and character classes. */
function scorePassword(pw: string): 0 | 1 | 2 | 3 | 4 {
  let score = 0;
  if (pw.length >= ShortLength) score++;
  if (pw.length >= LongLength) score++;
  if (LowercasePattern.test(pw) && UppercasePattern.test(pw)) score++;
  if (DigitPattern.test(pw)) score++;
  if (SymbolPattern.test(pw)) score++;
  /* Length dominates guessability: a short password stays "Weak" however many character classes it mixes. */
  const ceiling = pw.length < ShortLength ? 1 : 4;
  return Math.min(ceiling, score) as 0 | 1 | 2 | 3 | 4;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useLocale } from '../../../foundation/i18n';
import { PasswordStrengthBarClass } from './PasswordStrengthCallout.variants';

/** Renders a four-bar password strength meter from naive 0–4 scoring, or from a `score` you supply. */
defineOptions({ name: 'PasswordStrengthCallout', inheritAttrs: false });

const props = withDefaults(defineProps<PasswordStrengthCalloutProps>(), { score: undefined, showLabel: true });
const locale = useLocale();

const resolvedScore = computed<0 | 1 | 2 | 3 | 4>(
  () => props.score ?? (props.value.length === 0 ? 0 : scorePassword(props.value)),
);

const label = computed(() =>
  locale.t('PasswordStrengthCallout.score' + resolvedScore.value, undefined, StrengthLabels[resolvedScore.value] ?? ''),
);
const tone = computed(() => PasswordStrengthBarClass[resolvedScore.value]);

function barClass(index: number): string {
  return cn('h-1 flex-1 rounded-full bg-muted transition-colors', index < resolvedScore.value && tone.value);
}

/* The verdict is always spoken once there is a password; `showLabel` only hides it visually. */
const hasVerdict = computed(() => Boolean(props.value) || props.score !== undefined);
const labelClass = computed(() => (props.showLabel && hasVerdict.value ? 'text-xs text-muted-foreground' : 'sr-only'));

const { classes, rest } = useRootAttrs(() => 'flex flex-col gap-1');

const root = useTemplateRef<HTMLDivElement>('root');

defineExpose({ el: root });
</script>

<template>
  <div ref="root" :class="classes" v-bind="rest">
    <div class="flex gap-1" aria-hidden="true">
      <div v-for="i in 4" :key="i" :class="barClass(i - 1)" />
    </div>
    <!-- The region stands empty before the first character: one added with its text is not announced. -->
    <div aria-live="polite" :class="labelClass">
      <template v-if="hasVerdict">
        <!-- The separating space lives inside the string: template whitespace beside a tag is condensed away. -->
        <span class="sr-only">{{
          `${locale.t('PasswordStrengthCallout.prefix', undefined, 'Password strength:')} `
        }}</span
        >{{ label }}
      </template>
    </div>
  </div>
</template>
