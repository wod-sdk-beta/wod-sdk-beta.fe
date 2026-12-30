<script lang="ts">
/** Represents the prop surface of `PageHeaderActions`: content only. */
export type PageHeaderActionsProps = Record<string, never>;
</script>

<script setup lang="ts">
import { usePageHeaderOutlet } from './PageHeaderOutlet';

/** Renders a page's actions in the app's mounted `PageHeader`, or in place without one. */
defineOptions({ name: 'PageHeaderActions' });

defineSlots<{
  /** The actions, usually buttons. */
  default(): unknown;
}>();

const outlet = usePageHeaderOutlet();
</script>

<template>
  <Teleport :to="outlet ?? 'body'" :disabled="!outlet"><slot /></Teleport>
</template>
