<script lang="ts">
/** Defines props for the description of a dialog panel. */
export type OverlayDescriptionProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../foundation/styles';
import { useOverlayChromeContext, useOverlayPartId } from './OverlayChrome';

/** Renders the text that describes the enclosing dialog. */
defineOptions({ name: 'OverlayDescription', inheritAttrs: false });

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
