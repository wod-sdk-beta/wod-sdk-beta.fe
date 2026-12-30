<script lang="ts">
import type { HeadingLevel } from '../heading/Heading.variants';
import { EyebrowTextTone } from './EyebrowText.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for an `EyebrowText`. */
export interface EyebrowTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The outline level, 1 to 6. Default 3. */
  readonly level?: HeadingLevel;

  /** The color tone. Default `muted`. */
  readonly tone?: EyebrowTextTone;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { HeadingTag } from '../heading/Heading.variants';
import { EyebrowTextClass, EyebrowTextToneClass } from './EyebrowText.variants';

/** Renders a tiny uppercase mini-heading above a section. */
defineOptions({ name: 'EyebrowText', inheritAttrs: false });

defineSlots<{
  /** The eyebrow's copy. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<EyebrowTextProps>(), {
  level: 3,
  tone: EyebrowTextTone.Muted,
});

const { classes, rest } = useRootAttrs(() => [EyebrowTextClass, EyebrowTextToneClass[props.tone]]);
const el = useTemplateRef<HTMLHeadingElement>('el');

const tag = computed(() => HeadingTag[props.level]);

defineExpose({ el });
</script>

<template>
  <component :is="tag" ref="el" v-bind="rest" :class="classes"><slot /></component>
</template>
