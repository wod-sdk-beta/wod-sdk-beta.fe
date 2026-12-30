<script lang="ts">
/** Defines props for the title of a dialog panel. */
export type OverlayTitleProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../foundation/styles';
import { useOverlayChromeContext, useOverlayPartId } from './OverlayChrome';

/** Renders the title that names the enclosing dialog. */
defineOptions({ name: 'OverlayTitle', inheritAttrs: false });

/** The title text. */
defineSlots<{ default(): unknown }>();

const context = useOverlayChromeContext();
const id = useOverlayPartId(context.labelledBy, context.titleId);
const { classes, rest } = useRootAttrs(() => 'text-lg font-semibold leading-none text-foreground', ['id']);
const el = useTemplateRef<HTMLHeadingElement>('el');

defineExpose({ el });
</script>

<template>
  <h2 :id="id" ref="el" v-bind="rest" :class="classes"><slot /></h2>
</template>
