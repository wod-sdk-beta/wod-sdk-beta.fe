<script lang="ts">
import type { Direction } from './DirectionContext';

/** Defines the props of `DirectionProvider`. */
export interface DirectionProviderProps {
  readonly dir: Direction;
}
</script>

<script setup lang="ts">
import { provideDirection } from './DirectionContext';

/** Provides the reading direction to its subtree and renders no element of its own. */
defineOptions({ name: 'DirectionProvider' });

const props = defineProps<DirectionProviderProps>();

defineSlots<{
  /** The subtree that reads the provided reading direction. */
  default(): unknown;
}>();

provideDirection(() => props.dir);
</script>

<template>
  <slot />
</template>
