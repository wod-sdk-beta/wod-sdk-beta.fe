<script lang="ts">
import { Padding, Radius, SurfaceVariant, type Tone } from '../../../foundation/styles';
import type { ContainerLayoutProps } from '../containerLayout';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `Section`. */
export interface SectionProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The tint of the band, drawn as the `subtle` surface; omitted, the band has no fill and no border. */
  readonly tone?: Tone;

  /** The max width of the inner `ContainerLayout`. Default `lg`. */
  readonly containerSize?: ContainerLayoutProps['size'];

  /** The top and bottom padding of the band. Default `md`. */
  readonly paddingY?: Extract<
    Padding,
    typeof Padding.None | typeof Padding.Sm | typeof Padding.Md | typeof Padding.Lg | typeof Padding.Xl
  >;

  /** Whether the content runs edge to edge, with no inner `ContainerLayout`. Default `false`. */
  readonly isFullBleed?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { surfaceVariants, useRootAttrs } from '../../../foundation/styles';
import ContainerLayout from '../containerLayout/ContainerLayout.vue';
import { sectionVariants } from './Section.variants';

/** Renders a `<section>` band across the page, its content held in a centered `ContainerLayout`. */
defineOptions({ name: 'Section', inheritAttrs: false });

const props = withDefaults(defineProps<SectionProps>(), { isFullBleed: false });

defineSlots<{
  /** The band content, inside a `ContainerLayout` unless `isFullBleed` is set. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => [
  sectionVariants({ paddingY: props.paddingY }),
  props.tone && surfaceVariants({ variant: SurfaceVariant.Subtle, tone: props.tone, radius: Radius.None }),
]);
const el = useTemplateRef<HTMLElement>('el');

defineExpose({ el });
</script>

<template>
  <section ref="el" v-bind="rest" :class="classes">
    <slot v-if="props.isFullBleed" />
    <ContainerLayout v-else :size="props.containerSize"><slot /></ContainerLayout>
  </section>
</template>
