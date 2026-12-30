<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for clamped copy with a show-more toggle. */
export interface TruncatedTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The number of lines shown while collapsed; rounded, at least 1. Default 3. */
  readonly lines?: number;

  /** The expanded state, controlled: the `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial expanded state when uncontrolled. Default false. */
  readonly defaultOpen?: boolean;

  /** The toggle's text while collapsed. Default `Show more`, localized. */
  readonly moreLabel?: string;

  /** The toggle's text while expanded. Default `Show less`, localized. */
  readonly lessLabel?: string;
}

/** @internal The line count used when `lines` is not a finite number. */
const DefaultLines = 3;
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue';
import { openState } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { useMutationObserver, useResizeObserver } from '../../../foundation/observers';
import { useOpenState } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { TruncatedTextToggleClass } from './TruncatedText.variants';

/** Renders copy clamped to a number of lines, with a toggle that shows only when the copy overflows. */
defineOptions({ name: 'TruncatedText', inheritAttrs: false });

defineSlots<{
  /** The copy. */
  default(): unknown;

  /** Replaces the built-in toggle; receives the state and the toggle. */
  toggle?(props: { isOpen: boolean; toggle: () => void; contentId: string }): unknown;
}>();

const componentProps = withDefaults(defineProps<TruncatedTextProps>(), {
  lines: DefaultLines,
  open: undefined,
  defaultOpen: false,
});
const props = useLocaleDefaults(componentProps, 'TruncatedText', { moreLabel: 'Show more', lessLabel: 'Show less' });

const emit = defineEmits<{
  /** Fires when the reader expands or collapses the copy. */
  'update:open': [open: boolean];
}>();

const { open: isOpen, setOpen } = useOpenState(componentProps, emit);
const { classes, rest } = useRootAttrs();
const contentId = useId();
const content = useTemplateRef<HTMLDivElement>('content');

/** Whether the collapsed copy overflows its line clamp, from the last collapsed measurement. */
const isTruncated = shallowRef(false);

const lineCount = computed(() => Math.max(1, Math.round(Number.isFinite(props.lines) ? props.lines : DefaultLines)));

/** The clamp class, applied only while collapsed; the line count travels in a CSS variable. */
const clampClass = computed(() => (isOpen.value ? undefined : 'line-clamp-(--truncated-lines)'));

/** The clamped line count, exposed to the clamp class. */
const clampStyle = computed(() => (isOpen.value ? undefined : { '--truncated-lines': String(lineCount.value) }));

const hasToggle = computed(() => isOpen.value || isTruncated.value);

/** Re-measures the clamp when the state or the line count changes. */
watch([isOpen, lineCount, content], measure, { flush: 'post', immediate: true });

useResizeObserver(content, measure);
useMutationObserver(content, measure, { childList: true, subtree: true, characterData: true });

/** Measures whether the collapsed copy overflows; an expanded copy keeps the last collapsed answer. */
function measure(): void {
  const node = content.value;
  if (!node || isOpen.value) return;
  isTruncated.value = node.scrollHeight > node.clientHeight + 1;
}

/** Expands collapsed copy, or collapses expanded copy. */
function toggle(): void {
  setOpen(!isOpen.value);
}

defineExpose({ el: content });
</script>

<template>
  <div v-bind="rest" :class="classes">
    <div :id="contentId" ref="content" :class="clampClass" :style="clampStyle" :data-state="openState(isOpen)">
      <slot />
    </div>
    <template v-if="hasToggle">
      <slot name="toggle" :is-open="isOpen" :toggle="toggle" :content-id="contentId">
        <button
          type="button"
          :class="TruncatedTextToggleClass"
          :aria-expanded="isOpen"
          :aria-controls="contentId"
          @click="toggle"
        >
          {{ isOpen ? props.lessLabel : props.moreLabel }}
        </button>
      </slot>
    </template>
  </div>
</template>
