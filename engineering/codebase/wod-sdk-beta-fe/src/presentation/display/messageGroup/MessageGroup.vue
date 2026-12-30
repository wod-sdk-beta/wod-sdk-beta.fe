<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the imperative surface of a `MessageGroup` template ref. */
export interface MessageGroupHandle {
  /** Scrolls to the newest content. */
  readonly scrollToBottom: (behavior?: ScrollBehavior) => void;
  /** Checks whether the reader is at the newest content. */
  readonly isAtBottom: () => boolean;
}

/** Defines props for the scrolling message viewport. */
export interface MessageGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Keeps the newest content in view while the reader is at the bottom. Default `true`. */
  readonly canStickToBottom?: boolean;

  /** The distance in pixels from the end that still counts as the bottom. Default `32`. */
  readonly bottomThreshold?: number;

  /** Shows a jump-to-latest button while the reader is scrolled away. Default `true`. */
  readonly showJumpToBottom?: boolean;
}
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { useReducedMotion } from '../../../foundation/device';
import { useLocale } from '../../../foundation/i18n';
import { useResizeObserver } from '../../../foundation/observers';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { MessageGroupJumpClasses, MessageGroupScrollerClasses } from './MessageGroup.variants';

/** Renders a scrolling message viewport with sticky auto-scroll and a jump-to-latest button. */
defineOptions({ name: 'MessageGroup', inheritAttrs: false });

defineSlots<{
  /** The region above the message stream, such as "load older". */
  header?(): unknown;
  /** The message rows. */
  default(): unknown;
  /** The region below the message stream, such as a typing indicator. */
  footer?(): unknown;
}>();

const props = withDefaults(defineProps<MessageGroupProps>(), {
  canStickToBottom: true,
  bottomThreshold: 32,
  showJumpToBottom: true,
});

const locale = useLocale();
const reducedMotion = useReducedMotion();
const { classes, rest } = useRootAttrs(() => 'relative flex h-full min-h-0 flex-col');
const el = useTemplateRef<HTMLDivElement>('el');
const scroller = useTemplateRef<HTMLDivElement>('scroller');
const content = useTemplateRef<HTMLDivElement>('content');

/* Recorded by the scroll handler, before new content lands; a plain `let`, since nothing renders from it. */
let isNearBottom = true;

const isAtBottom = ref(true);

/* A new message, a streamed answer or a loaded image grows the content; a footer or a resize shrinks the viewport. */
useResizeObserver(content, stickToBottom);
useResizeObserver(scroller, stickToBottom);

/* Scroll first, then listen and measure, so the first paint lands at the bottom. */
onMounted(() => {
  stickToBottom();
  const node = scroller.value;
  if (!node) return;
  node.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
});

onBeforeUnmount(() => {
  scroller.value?.removeEventListener('scroll', onScroll);
});

defineExpose({ el, scrollToBottom, isAtBottom: measureAtBottom });

/** Checks whether the viewport is within the threshold of its end. */
function measureAtBottom(): boolean {
  const node = scroller.value;
  if (!node) return true;
  return node.scrollHeight - node.clientHeight - node.scrollTop <= props.bottomThreshold;
}

/** Scrolls the viewport to the newest content, at once for a reader who asked for less motion. */
function scrollToBottom(behavior: ScrollBehavior = 'smooth'): void {
  const node = scroller.value;
  if (!node) return;
  node.scrollTo({ top: node.scrollHeight, behavior: reducedMotion.value ? 'auto' : behavior });
}

/** Jumps to the newest content; the button leaves at the bottom, so the focus it holds goes to the viewport. */
function jumpToLatest(event: MouseEvent): void {
  if (document.activeElement === event.currentTarget) scroller.value?.focus({ preventScroll: true });
  scrollToBottom();
}

/** Follows the newest content while the reader was at the bottom. */
function stickToBottom(): void {
  if (props.canStickToBottom && isNearBottom) scrollToBottom('auto');
}

/** Records where the reader is after a scroll. */
function onScroll(): void {
  isNearBottom = measureAtBottom();
  isAtBottom.value = isNearBottom;
}
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <div v-if="$slots.header" class="shrink-0"><slot name="header" /></div>
    <div
      ref="scroller"
      :class="cn(MessageGroupScrollerClasses)"
      role="log"
      tabindex="-1"
      aria-live="polite"
      aria-relevant="additions"
    >
      <div ref="content" class="flex flex-col gap-2"><slot /></div>
    </div>
    <div v-if="$slots.footer" class="shrink-0 border-t border-border px-3 py-2">
      <slot name="footer" />
    </div>
    <button
      v-if="props.showJumpToBottom && !isAtBottom"
      type="button"
      :aria-label="locale.t('MessageGroup.jumpToLatest', undefined, 'Jump to latest')"
      :class="cn(MessageGroupJumpClasses)"
      @click="jumpToLatest"
    >
      <ChevronDown class="h-4 w-4" />
    </button>
  </div>
</template>
