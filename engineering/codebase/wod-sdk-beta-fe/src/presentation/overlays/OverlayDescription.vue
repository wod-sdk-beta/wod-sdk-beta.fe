<script lang="ts">
import type { NativeElementAttributes } from '../forms/NativeElementAttributes';

/** Defines props for the description of a dialog panel. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface OverlayDescriptionProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../foundation/styles';
import { useOverlayChromeContext, useOverlayPartId } from './OverlayChrome';

/** Renders the text that describes the enclosing dialog. */
defineOptions({ name: 'OverlayDescription', inheritAttrs: false });

defineProps<OverlayDescriptionProps>();

/** The description text. */
defineSlots<{ default(): unknown }>();

const context = useOverlayChromeContext();
const id = useOverlayPartId(context.describedBy, context.descriptionId);
const { classes, rest } = useRootAttrs(() => 'text-sm text-muted-foreground', ['id']);
const el = useTemplateRef<HTMLParagraphElement>('el');

defineExpose({ el });
</script>

<template>
  <p :id="id" ref="el" v-bind="rest" :class="classes"><slot /></p>
</template>
