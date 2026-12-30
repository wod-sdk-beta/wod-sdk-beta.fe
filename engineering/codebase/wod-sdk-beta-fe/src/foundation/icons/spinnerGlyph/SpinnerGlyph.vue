<script lang="ts">
import type { SVGAttributes } from 'vue';
/** Defines the props of `SpinnerGlyph`, all of them native SVG attributes. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the glyph's attribute set
export interface SpinnerGlyphProps extends /* @vue-ignore */ SVGAttributes {}
</script>

<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next';
import { useRootAttrs } from '../../styles/hooks/UseRootAttrs';

/** Renders a spinning loader icon — for inline action-loading feedback or standalone progress indication. */
defineOptions({ name: 'SpinnerGlyph', inheritAttrs: false });

defineProps<SpinnerGlyphProps>();
const { classes, rest } = useRootAttrs(() => 'animate-spin motion-reduce:animate-none size-[1em]');
</script>

<template>
  <!--
    Sized by class, not by the `size` prop: `lucide-vue-next` types `size` as `number`, so the
    original's `size="1em"` (which `lucide-react` accepted) has no Vue equivalent. `size-[1em]`
    wins over the icon's default `width`/`height` attributes, keeping the spinner scaled to the
    current font-size — and `useRootAttrs` puts it first, so a caller's own sizing class still overrides it.
  -->
  <Loader2 v-bind="rest" :class="classes" aria-hidden="true" />
</template>
