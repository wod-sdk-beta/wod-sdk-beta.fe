<script lang="ts">
import type { QueryClient } from '@tanstack/vue-query';

/** Defines the props for {@link QueryProvider}. */
export interface QueryProviderProps {
  /** The app client captured at mount; remount the provider to replace its query scope. */
  readonly client: QueryClient;
}
</script>

<script setup lang="ts">
import { onMounted, onUnmounted, provide } from 'vue';
// `QueryClient` is imported as a type by the plain `<script>` block above.
import { VUE_QUERY_CLIENT } from '@tanstack/vue-query';

/** Provides a `QueryClient` to a subtree and renders no element; use `queryPlugin` for the whole app. */
defineOptions({ name: 'QueryProvider' });

defineSlots<{
  /** The subtree with access to the client. */
  default(): unknown;
}>();

const props = defineProps<QueryProviderProps>();
const client = props.client;

provide(VUE_QUERY_CLIENT, client);

onMounted(() => client.mount());
onUnmounted(() => client.unmount());
</script>

<template>
  <slot />
</template>
