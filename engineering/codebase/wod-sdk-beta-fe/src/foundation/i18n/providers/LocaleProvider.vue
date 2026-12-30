<script lang="ts">
import type { Messages } from './LocaleContext';

/** Defines the props of `LocaleProvider`. */
export interface LocaleProviderProps {
  /** The BCP 47 locale; `en-US` by default, on the server and the client. */
  readonly locale?: string;
  /** The app's message overrides. */
  readonly messages?: Messages;
}
</script>

<script setup lang="ts">
import { toRef } from 'vue';
import { provideLocale } from './LocaleContext';

/** Provides the locale and its messages to the components inside; renders no element of its own. */
defineOptions({ name: 'LocaleProvider' });

const props = defineProps<LocaleProviderProps>();

defineSlots<{
  /** The subtree that reads the provided locale and messages. */
  default(): unknown;
}>();

provideLocale(() => props.locale, toRef(props, 'messages'));
</script>

<template>
  <slot />
</template>
