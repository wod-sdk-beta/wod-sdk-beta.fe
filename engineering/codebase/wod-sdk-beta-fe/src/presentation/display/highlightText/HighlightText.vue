<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `HighlightText`. */
export interface HighlightTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The text to render; a prop, since a slot's vnodes cannot be split into runs. */
  readonly text: string;

  /** The substring or substrings to highlight, matched without regard to case. */
  readonly query: string | ReadonlyArray<string>;

  /** Matches whole words only. Default false. */
  readonly isWholeWord?: boolean;
}

/** @internal One run of the source text, flagged for `MarkText` wrapping. */
interface HighlightTextSegment {
  readonly text: string;
  readonly isMatch: boolean;
}

/** @internal Matches the characters a regular expression reads as syntax. */
const RegexSyntaxRegex = /[.*+?^${}()|[\]\\]/g;

/** @internal Returns a term as a pattern that matches it literally. */
function escapeRegExp(term: string): string {
  return term.replace(RegexSyntaxRegex, '\\$&');
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import MarkText from '../markText/MarkText.vue';

/** Renders `text` with every occurrence of `query` wrapped in a `<MarkText>`. */
defineOptions({ name: 'HighlightText', inheritAttrs: false });

// The required `text` and `query` default to empty, so a missing one draws unmarked text instead of throwing.
const props = withDefaults(defineProps<HighlightTextProps>(), { text: '', query: '', isWholeWord: false });

const { classes, rest } = useRootAttrs();
const el = useTemplateRef<HTMLSpanElement>('el');

// `typeof`, since `Array.isArray` does not narrow a `ReadonlyArray`.
const queries = computed<Array<string>>(() =>
  (typeof props.query === 'string' ? [props.query] : [...props.query]).filter(Boolean),
);

/** The text split into runs; without a usable query it is one run that matches nothing. */
const segments = computed<Array<HighlightTextSegment>>(() => {
  const list = queries.value;
  if (list.length === 0) return [{ text: props.text, isMatch: false }];

  // Longest first: alternation takes the first branch that matches, which would split "javascript" after "java".
  const pattern = [...list]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|');
  // `\b` knows ASCII word characters only, so whole words are fenced with Unicode letter and number lookarounds.
  const regex = new RegExp(
    props.isWholeWord ? `(?<![\\p{L}\\p{N}_])(${pattern})(?![\\p{L}\\p{N}_])` : `(${pattern})`,
    'giu',
  );

  // With one capture group, `split` puts every match at an odd index.
  return props.text
    .split(regex)
    .map((part, index) => ({ text: part, isMatch: index % 2 === 1 }))
    .filter((segment) => segment.text !== '');
});

defineExpose({ el });
</script>

<template>
  <span ref="el" v-bind="rest" :class="classes">
    <template v-for="(segment, i) in segments" :key="i">
      <MarkText v-if="segment.isMatch">{{ segment.text }}</MarkText>
      <template v-else>{{ segment.text }}</template>
    </template>
  </span>
</template>
