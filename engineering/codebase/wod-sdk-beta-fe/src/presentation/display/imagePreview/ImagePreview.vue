<script lang="ts">
import type { NativeImageAttributes } from '../../forms/NativeElementAttributes';

/** Defines the props of the image, which are the `<img>` attributes; the error fallback is a slot. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface ImagePreviewProps extends /* @vue-ignore */ NativeImageAttributes {}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs, useTemplateRef, watch } from 'vue';
import { UrlExtensions } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders an `<img>` that swaps to the `fallback` slot when the source fails to load. */
defineOptions({ name: 'ImagePreview', inheritAttrs: false });

defineProps<ImagePreviewProps>();

defineSlots<{
  /** The element rendered when the image fails to load. */
  fallback?(): unknown;
}>();

const attrs = useAttrs();
const el = useTemplateRef<HTMLImageElement>('el');

const hasFailed = ref(false);

/* A new source deserves a fresh load; the sources are fallthrough attributes, so they are read off `attrs`. */
watch([() => attrs.src, () => attrs.srcset], () => {
  hasFailed.value = false;
});

const alt = computed(() => (attrs.alt as string | undefined) ?? '');

const { classes, rest } = useRootAttrs(() => 'block max-w-full', ['alt']);
const imageAttrs = computed(() => ({ ...rest.value, src: UrlExtensions.safeResource(rest.value.src) }));

/** Runs beside the caller's `error` listener, which `imageAttrs` carries. */
function onError(): void {
  hasFailed.value = true;
}

defineExpose({ el });
</script>

<template>
  <slot v-if="hasFailed && $slots.fallback" name="fallback" />
  <img v-else ref="el" v-bind="imageAttrs" :alt="alt" :class="classes" @error="onError" />
</template>
