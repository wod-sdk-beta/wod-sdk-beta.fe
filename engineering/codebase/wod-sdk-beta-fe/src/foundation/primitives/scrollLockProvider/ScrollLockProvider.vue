<script lang="ts">
/** Defines the props of `ScrollLockProvider`. */
export interface ScrollLockProviderProps {
  readonly isEnabled?: boolean;
}
</script>

<script setup lang="ts">
import { useScrollLock } from '../../dom/hooks/UseScrollLock';

/** Locks page scroll while mounted and renders its slot as is; locks stack. */
defineOptions({ name: 'ScrollLockProvider' });

const props = withDefaults(defineProps<ScrollLockProviderProps>(), { isEnabled: true });

defineSlots<{
  /** The content whose mount lifetime holds the scroll lock. */
  default(): unknown;
}>();

// A getter, so the lock follows the prop.
useScrollLock(() => props.isEnabled);
</script>

<template>
  <slot />
</template>
