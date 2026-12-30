<script lang="ts">
import { CodeTextVariant } from '../codeText/CodeText.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `SnippetText`. */
export interface SnippetTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The code text to show and copy. */
  readonly text: string;

  /** A single line or a multi-line block. Default `inline`. */
  readonly variant?: CodeTextVariant;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Check, Copy, X } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { cn, Shape, Size, Tone, useRootAttrs } from '../../../foundation/styles';
import CopyButton from '../../actions/copyButton/CopyButton.vue';
import CodeText from '../codeText/CodeText.vue';
import { SnippetTextButtonClass, SnippetTextButtonPlaceClass, SnippetTextRootClass } from './SnippetText.variants';

/** Renders code text with a copy button; a block keeps its line breaks and scrolls sideways. */
defineOptions({ name: 'SnippetText', inheritAttrs: false });

const props = withDefaults(defineProps<SnippetTextProps>(), { variant: CodeTextVariant.Inline });

const locale = useLocale();
const { classes, rest } = useRootAttrs(() => [
  'group relative inline-flex w-full items-start',
  SnippetTextRootClass[props.variant],
]);
const el = useTemplateRef<HTMLDivElement>('el');

// A block keeps its line breaks and indentation, which a caller cannot set through `CodeText`'s slot here.
const codeClasses = computed(() => cn('flex-1 pr-10', props.variant === CodeTextVariant.Block && 'whitespace-pre'));

const buttonClasses = computed(() => cn(SnippetTextButtonClass, SnippetTextButtonPlaceClass[props.variant]));

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <CodeText :variant="props.variant" :class="codeClasses">{{ props.text }}</CodeText>
    <CopyButton
      v-slot="{ isCopied, error }"
      :text="props.text"
      :size="Size.Xs"
      :shape="Shape.Square"
      :tone="Tone.Neutral"
      :aria-label="locale.t('SnippetText.copy', undefined, 'Copy')"
      :copied-label="locale.t('SnippetText.copied', undefined, 'Copied')"
      :class="buttonClasses"
    >
      <Icon :icon="isCopied ? Check : error ? X : Copy" :size="14" />
    </CopyButton>
  </div>
</template>
