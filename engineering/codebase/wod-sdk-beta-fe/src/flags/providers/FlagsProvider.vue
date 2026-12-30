<script lang="ts">
import type { FlagClient, FlagErrorListener } from '../FlagClient';
import type { FlagProvider } from '../FlagProvider';
import type { EvaluationContext } from '../FlagTypes';

/** Defines the props for {@link FlagsProvider}. */
export interface FlagsProviderProps {
  /** An existing client to serve, shared with non-Vue callers. Takes precedence over `provider` / `onError`. */
  readonly client?: FlagClient;

  /** The flag source to build a client around, when no `client` is passed. Read once, at setup. */
  readonly provider?: FlagProvider;

  /** The evaluation context. Kept in sync on every change — a fresh object literal per render is safe. */
  readonly context?: EvaluationContext;

  /** Receives evaluation faults, when no `client` is passed. Read once, at setup. */
  readonly onError?: FlagErrorListener;
}
</script>

<script setup lang="ts">
import { watch } from 'vue';

import { createFlagClient } from '../FlagClient';
import { provideFlags } from './FlagsContext';

/** Provides flag evaluation to its subtree and renders no element of its own. */
defineOptions({ name: 'FlagsProvider' });

defineSlots<{
  /** The subtree whose flag evaluations read this client. */
  default(): unknown;
}>();

const props = defineProps<FlagsProviderProps>();

// Created once per instance.
const ownClient =
  props.client ?? createFlagClient({ provider: props.provider, context: props.context, onError: props.onError });

// A getter, not a snapshot: a swapped `client` prop re-subscribes and reaches every consumer.
provideFlags(() => props.client ?? ownClient);

// Synced in setup before descendants evaluate; an unchanged context does nothing.
watch(
  [() => props.client ?? ownClient, () => props.context],
  ([client, context]) => {
    if (context !== undefined) client.setContext(context);
  },
  { immediate: true },
);
</script>

<template>
  <slot />
</template>
