<script lang="ts">
import { AriaAttribute } from '../../../../foundation/dom';
import type { NavigationProgressMode, NavigationProgressVariant } from '../../../NavigationProgressModes';
import type { NativeElementAttributes } from '../../../../presentation/forms/NativeElementAttributes';

/** Defines the props for {@link NavigationProgress}; `aria-label` falls through, `Loading` by default. */
export interface NavigationProgressProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The visual form — a slim top bar (default) or a pulsing heartbeat. */
  readonly variant?: NavigationProgressVariant;

  /** The busy sources that toggle visibility — route (default), manual (backend), or both. */
  readonly mode?: NavigationProgressMode;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { useRootAttrs } from '../../../../foundation/styles';

// The types are imported by the plain `<script>` block, so the values come in under aliases.
import {
  NavigationProgressMode as ModeToken,
  NavigationProgressVariant as VariantToken,
} from '../../../NavigationProgressModes';
import { useOptionalNavigationProgress } from '../../../hooks/UseNavigationProgress';
import { useRouteNavigating } from '../hooks/UseRouteNavigating';

/** Renders the navigation / backend-wait indicator — a slim bar or a pulsing heartbeat, shown only while busy. */
defineOptions({ name: 'NavigationProgress', inheritAttrs: false });

const props = withDefaults(defineProps<NavigationProgressProps>(), {
  variant: VariantToken.Bar,
  mode: ModeToken.Auto,
});

const isHeartbeat = computed(() => props.variant === VariantToken.Heartbeat);

const attrs = useAttrs();
const { classes, rest } = useRootAttrs(
  () =>
    isHeartbeat.value
      ? 'fixed right-4 top-4 z-toast inline-flex h-3 w-3 items-center justify-center'
      : 'fixed inset-x-0 top-0 z-toast h-0.5 overflow-hidden',
  [AriaAttribute.Label],
);

// Route waits come from `useRouteNavigating` and data fetches from the optional injected state.
const routeBusy = useRouteNavigating();
const progress = useOptionalNavigationProgress();

const isActive = computed(() => {
  const manualBusy = progress?.isBusy ?? false;
  if (props.mode === ModeToken.Manual) return manualBusy;
  if (props.mode === ModeToken.Both) return routeBusy.value || manualBusy;
  return routeBusy.value;
});

const ariaLabel = computed(() => (attrs[AriaAttribute.Label] as string | undefined) ?? 'Loading');
</script>

<template>
  <div
    v-if="isActive"
    role="progressbar"
    :aria-busy="true"
    :aria-label="ariaLabel"
    :data-variant="props.variant"
    v-bind="rest"
    :class="classes"
  >
    <template v-if="isHeartbeat">
      <!-- Ping ring conveys the beat; reduced-motion drops it, leaving the solid dot as a static cue. -->
      <span class="absolute inline-flex h-full w-full rounded-full bg-primary/60 animate-ping motion-reduce:hidden" />
      <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
    </template>
    <!-- Indeterminate slide; reduced-motion pins it full-width and static. -->
    <div v-else class="h-full w-1/3 bg-primary animate-indeterminate motion-reduce:w-full motion-reduce:animate-none" />
  </div>
</template>
