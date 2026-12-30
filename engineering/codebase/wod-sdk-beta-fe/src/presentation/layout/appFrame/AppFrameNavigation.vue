<script lang="ts">
import { dataAttr } from '../../../foundation/dom';

/** @internal Defines props for the navigation an `AppFrame` shows in its sidebar and in its drawer. */
export interface AppFrameNavigationProps {
  /** Whether the navigation shows as the icon rail. */
  readonly isRail: boolean;

  /** Whether the navigation stands in a drawer, where its rows are finger-sized. */
  readonly isDrawer: boolean;

  /** The colour of the footer's hairline. */
  readonly edgeClass: string;
}
</script>

<script setup lang="ts">
/** Renders the app's navigation with its footer under a hairline, and reports a picked destination. */
defineOptions({ name: 'AppFrameNavigation', inheritAttrs: false });

defineSlots<{
  /** The app's navigation. */
  default(props: { isRail: boolean; close: () => void }): unknown;

  /** What stands at the sidebar's foot. */
  footer?(props: { isRail: boolean }): unknown;
}>();

const props = defineProps<AppFrameNavigationProps>();

const emit = defineEmits<{
  /** Fires when the reader picks a link or the app asks to close; the link itself navigates. */
  close: [];
}>();

function close(): void {
  emit('close');
}

function onClick(event: MouseEvent): void {
  if ((event.target as Element | null)?.closest?.('a[href]')) close();
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col" :data-sidebar-drawer="dataAttr(props.isDrawer)" @click="onClick">
    <slot :is-rail="props.isRail" :close="close" />
  </div>
  <div
    v-if="$slots.footer"
    :class="['mt-2 shrink-0 border-t pt-2', props.edgeClass]"
    data-app-frame-nav-footer
    @click="onClick"
  >
    <slot name="footer" :is-rail="props.isRail" />
  </div>
</template>
