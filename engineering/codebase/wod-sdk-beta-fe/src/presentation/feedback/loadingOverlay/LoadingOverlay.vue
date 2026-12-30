<script lang="ts">
import { Size, SurfaceBlur, useRootAttrs } from '../../../foundation/styles';
import { SpinnerTone } from '../spinner/Spinner.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the loading scrim. */
export interface LoadingOverlayProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The mount state. Default `true`. */
  readonly isOpen?: boolean;

  /** The caption under the spinner. Default `"Loading…"`. Rich content → the `label` slot. */
  readonly label?: string;

  /** Scopes the scrim to a `position: relative` parent instead of the viewport. */
  readonly isInline?: boolean;

  /** Blurs what the scrim covers. */
  readonly isBlurred?: boolean;

  /** The spinner diameter step. Default `lg`. */
  readonly spinnerSize?: Size;

  /** The spinner color tone. Default `primary`. */
  readonly spinnerTone?: SpinnerTone;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Presence } from '../../../foundation/primitives';
import BackdropOverlay from '../../overlays/backdropOverlay/BackdropOverlay.vue';
import { FocusHold } from '../FocusHold';
import Spinner from '../spinner/Spinner.vue';

/** Renders a scrim and spinner that block a region or the viewport; the `role="status"` scrim speaks once. */
defineOptions({ name: 'LoadingOverlay', inheritAttrs: false });

defineSlots<{
  /** Extra content below the caption. */
  default?(): unknown;
  /** The caption under the spinner. Falls back to the `label` prop. */
  label?(): unknown;
}>();

const componentProps = withDefaults(defineProps<LoadingOverlayProps>(), {
  isOpen: true,
  isInline: false,
  isBlurred: false,
  spinnerSize: Size.Lg,
  spinnerTone: SpinnerTone.Primary,
});
const props = useLocaleDefaults(componentProps, 'LoadingOverlay', { label: 'Loading…' });

const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');

/** The hidden text of a region whose caption the caller blanked: `"Loading"`. */
const spinnerLabel = computed(() => props.label || locale.t('LoadingOverlay.loading', undefined, 'Loading'));

/* The fades key on `data-state`. The viewport scrim is click-through: `BackdropOverlay` behind it paints. */
const { classes, rest } = useRootAttrs(() => [
  'flex flex-col items-center justify-center gap-3 outline-hidden',
  'motion-safe:data-[state=open]:animate-(--animate-fade-in)',
  'motion-safe:data-[state=closed]:animate-(--animate-fade-out)',
  'motion-reduce:animate-none',
  props.isInline
    ? ['absolute inset-0 z-banner bg-background/70', props.isBlurred && SurfaceBlur.Sm]
    : 'fixed inset-0 z-modal pointer-events-none',
]);

defineExpose({ el });
</script>

<template>
  <!-- `BackdropOverlay` wraps itself in `Presence`, so driving `is-open` lets its fade-out play. -->
  <BackdropOverlay
    v-if="!props.isInline"
    :is-open="props.isOpen"
    :is-blurred="props.isBlurred"
    class="bg-background/70"
  />
  <Presence :is-present="props.isOpen">
    <!-- The viewport scrim blocks the pointer and the held focus blocks the keyboard the same way. -->
    <FocusHold :is-held="!props.isInline">
      <div ref="el" role="status" :tabindex="props.isInline ? undefined : -1" v-bind="rest" :class="classes">
        <Spinner :size="props.spinnerSize" :tone="props.spinnerTone" is-decorative />
        <div v-if="$slots.label || props.label" class="text-sm text-foreground">
          <slot name="label">{{ props.label }}</slot>
        </div>
        <span v-else class="sr-only">{{ spinnerLabel }}</span>
        <slot />
      </div>
    </FocusHold>
  </Presence>
</template>
