<script lang="ts">
import { Size, Tone, useRootAttrs, type ColorTone } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the first-load screen. */
export interface SplashScreenProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The mount state. Default `true`; closing fades the screen out before it unmounts. */
  readonly isOpen?: boolean;

  /** The overlay toggle — the screen covers the viewport above the app instead of filling its parent as a page. */
  readonly isOverlay?: boolean;

  /** The load progress, 0–`max`. Omit for indeterminate. */
  readonly value?: number;

  /** The value that completes the progress. Default `100`. */
  readonly max?: number;

  /** The progress fill tone. Default `primary`. */
  readonly tone?: ColorTone;

  /** The accessible name of the progress. Default `"Loading…"`. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { useLocaleDefaults } from '../../../foundation/i18n';
import { Presence } from '../../../foundation/primitives';
import { FocusHold } from '../FocusHold';
import ProgressBar from '../progressBar/ProgressBar.vue';

/** Renders a first-load screen of logo and progress bar; `isOverlay` covers the viewport and holds focus. */
defineOptions({ name: 'SplashScreen', inheritAttrs: false });

defineSlots<{
  /** The product logo, centred above the progress bar. */
  logo?(): unknown;
  /** Extra content below the progress bar. */
  default?(): unknown;
}>();

const componentProps = withDefaults(defineProps<SplashScreenProps>(), {
  isOpen: true,
  isOverlay: false,
  max: 100,
  tone: Tone.Primary,
});
const props = useLocaleDefaults(componentProps, 'SplashScreen', { label: 'Loading…' });

const el = useTemplateRef<HTMLDivElement>('el');

/* No enter fade, so it takes over a static twin without a flash; the exit fade keys on `isOpen`. */
const { classes, rest } = useRootAttrs(() => [
  'flex flex-col items-center justify-center gap-6 bg-background px-6 text-center outline-hidden',
  !props.isOpen && 'motion-safe:animate-(--animate-fade-out)',
  props.isOverlay ? 'fixed inset-0 z-modal' : 'min-h-dvh w-full',
]);

defineExpose({ el });
</script>

<template>
  <Presence :is-present="props.isOpen">
    <!-- The overlay covers the pointer; the held focus covers the keyboard. -->
    <FocusHold :is-held="props.isOverlay">
      <div ref="el" role="status" :tabindex="props.isOverlay ? -1 : undefined" v-bind="rest" :class="classes">
        <slot name="logo" />
        <ProgressBar
          :value="props.value"
          :max="props.max"
          :tone="props.tone"
          :size="Size.Sm"
          :label="props.label"
          class="w-48 max-w-full"
        />
        <slot />
      </div>
    </FocusHold>
  </Presence>
</template>
