<script lang="ts">
import { focusTarget } from '../../../../foundation/dom';
import type { NativeElementAttributes } from '../../../../presentation/forms/NativeElementAttributes';

/** Defines the props for {@link RouteAnnouncer}. */
export interface RouteAnnouncerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether the very first mount resets focus and announces the route too. Default `false`. */
  readonly canAnnounceInitial?: boolean;
}

/** Moves focus to the shell `<main>`, any `<main>` or `<h1>` without a focus ring. */
function focusMainContent(): void {
  const target =
    document.getElementById('app-shell-main') ??
    document.querySelector<HTMLElement>('main') ??
    document.querySelector<HTMLElement>('h1');
  if (target) focusTarget(target);
}
</script>

<script setup lang="ts">
import { nextTick, onMounted, onScopeDispose, shallowRef, watch } from 'vue';
import { START_LOCATION, useRoute, useRouter } from 'vue-router';

import { deepestHandleValue, resolveHandleValue } from '../RouteHandles';

/** Announces each new page title and focuses main content, skipping the initial page. */
defineOptions({ name: 'RouteAnnouncer' });

const props = defineProps<RouteAnnouncerProps>();

const route = useRoute();
const router = useRouter();
const message = shallowRef('');

// Keyed on `path`, so a query or hash change never steals focus.
let lastPath: string | null = null;
let isInitialPending = false;
let generation = 0;
let disposed = false;
onScopeDispose(() => {
  disposed = true;
  generation += 1;
});

// `onMounted` never runs on the server, which is what this needs: it reads and focuses the DOM.
onMounted(() => {
  const announcesInitial = props.canAnnounceInitial;
  // A first navigation still resolving at mount is the initial page, not a change.
  if (router.currentRoute.value === START_LOCATION) {
    isInitialPending = true;
    const settleInitial = (): void => {
      isInitialPending = false;
      if (disposed) return;
      if (announcesInitial) void announce(route.path);
      else lastPath = route.path;
    };
    router.isReady().then(settleInitial, settleInitial);
    return;
  }
  lastPath = announcesInitial ? null : route.path;
  if (announcesInitial) void announce(route.path);
});

watch(
  () => route.path,
  (path) => {
    if (isInitialPending || lastPath === path) return;
    void announce(path);
  },
  { flush: 'post' },
);

async function announce(path: string): Promise<void> {
  const current = ++generation;
  lastPath = path;
  // Clear the live region so adjacent pages with the same title still announce once.
  message.value = '';
  await nextTick();
  if (disposed || current !== generation || route.path !== path) return;
  focusMainContent();
  message.value = deepestHandleValue(route, (handle) => resolveHandleValue(handle.title, route)) ?? document.title;
}
</script>

<template>
  <div aria-live="polite" aria-atomic="true" class="sr-only">{{ message }}</div>
</template>
