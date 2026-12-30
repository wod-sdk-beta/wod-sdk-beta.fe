<script lang="ts">
import {
  FocusRing,
  OverlayPosition,
  Padding,
  Radius,
  surfaceVariants,
  SurfaceVariant,
  useRootAttrs,
} from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the undo snackbar. */
export interface UndoBarProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The visibility of the bar. */
  readonly open: boolean;

  /** The snackbar copy. Rich content → the `message` slot. Supply this or the slot. */
  readonly message?: string;

  /** The text of the undo button. Default `"Undo"`, localized. */
  readonly undoLabel?: string;

  /** The auto-dismiss delay in ms; `Infinity` = sticky. Default 5000. */
  readonly durationMs?: number;

  /** The switch for holding the clock while the bar is hovered or holds focus. Default `true`. */
  readonly canPauseOnHover?: boolean;

  /** The corner or centered edge the bar sits in. Default bottom center. */
  readonly position?: OverlayPosition;

  /** The switch for the draining bar that shows the time left. Default `false`. */
  readonly showCountdown?: boolean;
}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { useHasListener } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Portal, Presence } from '../../../foundation/primitives';
import { UndoBarPanelClass, UndoBarPositionClass } from './UndoBar.variants';

/** Renders a snackbar with one message and an Undo action; it dismisses itself. `ToastHost` queues several. */
defineOptions({ name: 'UndoBar', inheritAttrs: false });

const componentProps = withDefaults(defineProps<UndoBarProps>(), {
  durationMs: 5000,
  canPauseOnHover: true,
  position: OverlayPosition.BottomCenter,
  showCountdown: false,
});
const props = useLocaleDefaults(componentProps, 'UndoBar', { undoLabel: 'Undo' });

const emit = defineEmits<{
  /** Fires when the bar opens or closes — it closes on auto-dismiss and right after Undo. */
  'update:open': [open: boolean];
  /** Fires when the reader presses Undo; without a listener the button is not drawn. */
  undo: [];
}>();

defineSlots<{
  /** The snackbar message. Falls back to the `message` prop. */
  message?(): unknown;
}>();

const canUndo = useHasListener('undo');

const progress = ref(1);
const hovered = ref(false);
const focused = ref(false);
const paused = computed(() => props.canPauseOnHover && (hovered.value || focused.value));

/* Read and written across clock ticks, never rendered. */
let start = 0;
let remaining = props.durationMs;

/* Runs the clock while open and not held; its cleanup banks the elapsed time back into `remaining`. */
watch(
  [() => props.open, () => props.durationMs, paused, () => props.showCountdown],
  ([isOpen, durationMs, isPaused, showCountdown], previous, onCleanup) => {
    if (!previous[0] || previous[1] !== durationMs) {
      remaining = durationMs;
      progress.value = 1;
    }
    if (!isOpen) {
      remaining = durationMs;
      progress.value = 1;
      hovered.value = false;
      focused.value = false;
      return;
    }
    if (durationMs === Infinity) {
      progress.value = 1;
      return;
    }
    if (isPaused) return;
    // `immediate` runs this on the server too, which has neither clock; the client arms it.
    if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') return;

    start = performance.now();
    if (!showCountdown) {
      // No visible countdown: one timeout, no render per frame.
      const handle = window.setTimeout(() => {
        emit('update:open', false);
      }, remaining);
      onCleanup(() => {
        window.clearTimeout(handle);
        const elapsed = performance.now() - start;
        remaining = Math.max(0, remaining - elapsed);
      });
      return;
    }
    let frame = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      const left = Math.max(0, remaining - elapsed);
      progress.value = left / durationMs;
      if (left <= 0) {
        emit('update:open', false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    onCleanup(() => {
      cancelAnimationFrame(frame);
      const elapsed = performance.now() - start;
      remaining = Math.max(0, remaining - elapsed);
    });
  },
  { immediate: true, flush: 'post' },
);

/** Releases the focus hold once focus leaves the panel. */
function onFocusout(event: FocusEvent): void {
  const panel = event.currentTarget as HTMLElement;
  if (!(event.relatedTarget instanceof Node) || !panel.contains(event.relatedTarget)) focused.value = false;
}

/** Reports the undo, then closes the bar; a press during the exit animation is a repeat. */
function onUndoClick(): void {
  if (!props.open) return;
  emit('undo');
  emit('update:open', false);
}

/** The panel's classes and attributes; the caller's land here, not on the positioning wrapper. */
const { classes: panelClasses, rest } = useRootAttrs(() => [
  'relative flex items-center gap-3 overflow-hidden text-sm',
  surfaceVariants({ variant: SurfaceVariant.Surface, radius: Radius.Md, padding: Padding.Sm, elevation: 3 }),
  UndoBarPanelClass,
]);

const isCountdownShown = computed(() => props.showCountdown && props.durationMs !== Infinity);
</script>

<template>
  <!-- The wrapper holds the corner and the centering translate; the panel's slide would overwrite it on one node. -->
  <Portal is-persistent>
    <div :class="['fixed z-toast', UndoBarPositionClass[props.position]]">
      <Presence :is-present="props.open">
        <div
          role="status"
          aria-live="polite"
          v-bind="rest"
          :class="panelClasses"
          @mouseenter="hovered = true"
          @mouseleave="hovered = false"
          @focusin="focused = true"
          @focusout="onFocusout"
        >
          <span class="flex-1">
            <slot name="message">{{ props.message }}</slot>
          </span>
          <button
            v-if="canUndo"
            type="button"
            :class="[
              'rounded-sm px-1 font-medium text-primary-soft-foreground transition-colors',
              'hover:underline active:underline',
              FocusRing.Ring,
            ]"
            @click="onUndoClick"
          >
            {{ props.undoLabel }}
          </button>
          <div v-if="isCountdownShown" class="absolute start-0 bottom-0 h-0.5 w-full bg-border">
            <div
              class="h-full bg-primary transition-[width] duration-100 ease-linear"
              :style="{ width: `${progress * 100}%` }"
            />
          </div>
        </div>
      </Presence>
    </div>
  </Portal>
</template>
