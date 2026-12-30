<script lang="ts">
import type { NavigationProgressState } from './hooks/UseNavigationProgress';

/** Defines the props for {@link ProgressProvider}. */
export interface ProgressProviderProps {
  /** An externally created state to provide (from `createNavigationProgress()`); a fresh one when omitted. */
  readonly state?: NavigationProgressState;
}
</script>

<script setup lang="ts">
// `NavigationProgressState` is imported by the plain `<script>` block above.
import { createNavigationProgress, provideNavigationProgress } from './hooks/UseNavigationProgress';

/** Provides the navigation-progress state to its subtree and renders no element of its own. */
defineOptions({ name: 'ProgressProvider' });

defineSlots<{
  /** The subtree that can drive and observe the shared manual busy state. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<ProgressProviderProps>(), { state: undefined });

const local = createNavigationProgress();
const current = (): NavigationProgressState => props.state ?? local;

provideNavigationProgress({
  get isBusy() {
    return current().isBusy;
  },
  begin: () => current().begin(),
  end: () => current().end(),
  track: <T,>(promise: Promise<T>): Promise<T> => current().track(promise),
});
</script>

<template>
  <slot />
</template>
