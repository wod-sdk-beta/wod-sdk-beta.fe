<script lang="ts">
import type { ButtonHTMLAttributes } from 'vue';
import { AriaAttribute, ButtonType } from '../../../foundation/dom';
import type { ControlSize, FloatingCorner } from '../../../foundation/styles';
import type { FabButtonVariants, FabButtonVariant } from './FabButton.variants';

/** @internal An attribute name this component derives or requires. */
type RequiredAttribute = typeof AriaAttribute.Label;

/** @internal The native attributes, with the name an icon-only button must carry. */
type FabButtonAttributes = ButtonHTMLAttributes & Record<RequiredAttribute, string>;

/** @internal The heritage of `FabButtonProps`, which the SFC compiler cannot walk. */
type FabButtonBase = FabButtonAttributes & Omit<FabButtonVariants, 'variant' | 'size' | 'position'>;

/** Defines props for the floating action button. */
export interface FabButtonProps extends /* @vue-ignore */ FabButtonBase {
  /** The visual surface style. */
  readonly variant?: FabButtonVariant;

  /** The button diameter. */
  readonly size?: ControlSize;

  /** The anchor position on the viewport, named by the writing direction. Default `bottom-end`. */
  readonly position?: FloatingCorner;

  /** The button type. Default `ButtonType.Button`. */
  readonly type?: ButtonType;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { fabVariants } from './FabButton.variants';

/** Renders a floating action button — a circular, shadowed control pinned to a corner of the viewport. */
defineOptions({ name: 'FabButton', inheritAttrs: false });

/* `aria-label` is no declared prop: Vue camelizes prop keys, so it stays a fallthrough attribute. */
const props = withDefaults(defineProps<FabButtonProps>(), { type: ButtonType.Button });

defineSlots<{
  /** The button's content — typically a single icon. */
  default(): unknown;
}>();

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() =>
  fabVariants({ variant: props.variant, size: props.size, position: props.position }),
);

const root = useTemplateRef<HTMLButtonElement>('root');

defineExpose({ el: root });
</script>

<template>
  <button ref="root" :type="type" :class="rootClass" v-bind="passthroughAttrs">
    <slot />
  </button>
</template>
