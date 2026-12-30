<script lang="ts">
import type { HTMLAttributes } from 'vue';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a page whose head holds still while its body scrolls. */
export interface LockedHeadLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Extra classes on the head. */
  readonly headClass?: HTMLAttributes['class'];

  /** Extra classes on the body, the page's own scroll region on a tablet and a desktop. */
  readonly bodyClass?: HTMLAttributes['class'];
}
</script>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import type { ClassValue } from 'clsx';
import { ScrollRegionAttribute } from '../../../foundation/dom';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { appFramePageKey } from '../appFrame/AppFramePageContext';

/** Renders a page whose head holds still while its body scrolls inside an `AppFrame`, on a tablet and a desktop. */
defineOptions({ name: 'LockedHeadLayout', inheritAttrs: false });

defineSlots<{
  /** What holds still above the body: a banner, the tabs, a page header. */
  head?(): unknown;
  /** The page's body, which scrolls under the head. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<LockedHeadLayoutProps>(), { headClass: undefined, bodyClass: undefined });

const el = useTemplateRef<HTMLDivElement>('el');
const bodyEl = useTemplateRef<HTMLDivElement>('body');

/* Absent outside a frame, where the page stays in the flow. */
const frame = inject(appFramePageKey, null);

const isLocked = computed(() => frame?.isLocked.value === true);

/* Registered on mount only: the server and the first render keep the phone flow. */
let unregister: (() => void) | undefined;
onMounted(() => {
  unregister = frame?.register();
});
onBeforeUnmount(() => {
  unregister?.();
  unregister = undefined;
});

/* Locked, the page takes the height main leaves it. */
const { classes, rest } = useRootAttrs(() => isLocked.value && 'flex min-h-0 flex-1 flex-col');

const headClasses = computed(() => cn(isLocked.value && 'shrink-0', props.headClass as ClassValue));

/* Locked, the body is the one scroll region, padded by what the frame's column gave up, with its gutter reserved. */
const bodyClasses = computed(() =>
  cn(
    isLocked.value && [
      'min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] print:overflow-visible',
      frame?.endClass.value,
    ],
    props.bodyClass as ClassValue,
  ),
);

/* The app router saves, restores and resets a marked region's scroll as it does main's. */
const bodyAttrs = computed(() => (isLocked.value ? { [ScrollRegionAttribute]: '' } : {}));

defineExpose({ el, bodyEl, isLocked });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes" data-locked-head-layout>
    <div v-if="$slots.head" :class="headClasses" data-locked-head>
      <slot name="head" />
    </div>
    <div ref="body" v-bind="bodyAttrs" :class="bodyClasses" data-locked-body>
      <slot />
    </div>
  </div>
</template>
