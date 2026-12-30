<script lang="ts">
import { HtmlElement } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the typewriter text. */
export interface TypewriterTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The phrase, or the phrases to cycle through. */
  readonly text: string | ReadonlyArray<string>;

  /** The ms between typed characters. Default `60`. */
  readonly typeDelayMs?: number;

  /** The ms between deleted characters. Default `40`. */
  readonly deleteDelayMs?: number;

  /** The ms held on a completed phrase before deleting. Default `1500`. */
  readonly pauseBetweenMs?: number;

  /** The cycle-forever flag. Defaults to `true` when more than one phrase was given. */
  readonly canLoop?: boolean;

  /** The localized name of the pause button. It stays the same while paused; `aria-pressed` carries the state. */
  readonly pauseLabel?: string;

  /** The blinking caret. Default `true`. */
  readonly showCursor?: boolean;

  /** The caret glyph. Default `│`. */
  readonly cursorChar?: string;

  /** The rendered tag. Default `span`. */
  readonly as?: HtmlElement;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import MotionPauseButton from '../MotionPauseButton.vue';

/** Renders text typed character by character, cycling through an array; reduced motion shows it whole. */
defineOptions({ name: 'TypewriterText', inheritAttrs: false });

const componentProps = withDefaults(defineProps<TypewriterTextProps>(), {
  typeDelayMs: 60,
  deleteDelayMs: 40,
  pauseBetweenMs: 1500,
  // `undefined` follows whether there are several phrases; an absent Boolean would be cast to `false`.
  canLoop: undefined,
  showCursor: true,
  cursorChar: '│',
  as: HtmlElement.Span,
});
const props = useLocaleDefaults(componentProps, 'TypewriterText', {
  pauseLabel: 'Pause animation',
});

const el = useTemplateRef<HTMLElement>('el');
/* Subscribes before the hooks below, so the preference is settled when `step` first runs. */
const reducedMotion = useReducedMotion();

/** The phrases, the same list until their words change, so a parent's new but equal array restarts nothing. */
const phrases = computed<ReadonlyArray<string>>((previous) => {
  const next = typeof props.text === 'string' ? [props.text] : [...props.text];
  return previous?.length === next.length && previous.every((phrase, i) => phrase === next[i]) ? previous : next;
});
const shouldLoop = computed(() => props.canLoop ?? phrases.value.length > 1);

const phraseIndex = ref(0);
const charIndex = ref(0);
const isDeleting = ref(false);
const isPaused = ref(false);

/** The current phrase by character, since a cut inside a surrogate pair shows a broken glyph. */
const characters = computed(() => Array.from(phrases.value[phraseIndex.value] ?? ''));

/* Started from `onMounted`, so the server never touches `window.setTimeout`. */
let timer: number | undefined;

function clearTimer(): void {
  if (timer !== undefined) {
    window.clearTimeout(timer);
    timer = undefined;
  }
}

function step(): void {
  clearTimer();
  if (reducedMotion.value || isPaused.value || phrases.value.length === 0) return;

  if (!isDeleting.value) {
    if (charIndex.value < characters.value.length) {
      timer = window.setTimeout(() => {
        charIndex.value += 1;
      }, props.typeDelayMs);
    } else {
      if (!shouldLoop.value && phraseIndex.value === phrases.value.length - 1) return;
      timer = window.setTimeout(() => {
        isDeleting.value = true;
      }, props.pauseBetweenMs);
    }
    return;
  }

  if (charIndex.value > 0) {
    timer = window.setTimeout(() => {
      charIndex.value -= 1;
    }, props.deleteDelayMs);
    return;
  }

  const nextIndex = (phraseIndex.value + 1) % phrases.value.length;
  if (!shouldLoop.value && nextIndex === 0) return;
  isDeleting.value = false;
  phraseIndex.value = nextIndex;
}

onMounted(step);

watch(
  [
    charIndex,
    isDeleting,
    phraseIndex,
    phrases,
    shouldLoop,
    reducedMotion,
    isPaused,
    () => props.typeDelayMs,
    () => props.deleteDelayMs,
    () => props.pauseBetweenMs,
  ],
  step,
);

watch(phrases, () => {
  phraseIndex.value = 0;
  charIndex.value = 0;
  isDeleting.value = false;
});

onBeforeUnmount(clearTimer);

const shownText = computed(() =>
  reducedMotion.value ? (phrases.value[0] ?? '') : characters.value.slice(0, charIndex.value).join(''),
);

const showsCursor = computed(() => props.showCursor && !reducedMotion.value && !isPaused.value);

const { classes, rest } = useRootAttrs(() => 'inline-block');

defineExpose({ el });
</script>

<template>
  <component :is="props.as" ref="el" v-bind="rest" :class="classes">
    <span class="sr-only">{{ phrases.join(' ') }}</span>
    <span aria-hidden="true"
      >{{ shownText
      }}<span v-if="showsCursor" class="ms-0.5 inline-block motion-safe:animate-[blink-caret_1s_step-end_infinite]">{{
        props.cursorChar
      }}</span></span
    >
  </component>
  <!-- After the element, so a heading's text never takes in the button's name. -->
  <MotionPauseButton v-if="!reducedMotion" v-model="isPaused" :label="props.pauseLabel" class="ms-2" />
</template>
