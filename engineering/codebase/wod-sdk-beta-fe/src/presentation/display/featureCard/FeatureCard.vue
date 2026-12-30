<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the marketing feature tile. */
export interface FeatureCardProps extends /* @vue-ignore */ Omit<NativeElementAttributes, 'title'> {
  /** The feature title. Rich content goes through the `title` slot. */
  readonly title: string | number;

  /** The copy under the title; without it the default slot is the body. */
  readonly description?: string | number;

  /** The icon in the tinted badge. Rich content goes through the `icon` slot. */
  readonly icon?: IconAdapter;

  /** The step number of a "how it works" row, drawn large and faint in the top corner. */
  readonly step?: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import type { ComponentElement } from '../../../foundation/primitives';
import { cn, Radius, Size, SurfaceVariant, useRootAttrs } from '../../../foundation/styles';
import Card from '../card/Card.vue';
import Heading from '../heading/Heading.vue';
import { HeadingSize } from '../heading/Heading.variants';
import Text from '../text/Text.vue';
import { TextTone } from '../text/Text.variants';
import { FeatureCardIconClass, FeatureCardStepClass } from './FeatureCard.variants';

/** Renders a feature tile in an outlined card: step number, icon badge, title and description. */
defineOptions({ name: 'FeatureCard', inheritAttrs: false });

const slots = defineSlots<{
  /** The icon in the tinted badge, sized by the caller; wins over the `icon` prop. */
  icon?(): unknown;
  /** The rich override for the `title` prop. */
  title?(): unknown;
  /** The rich override for the `description` prop. */
  description?(): unknown;
  /** The body, used with neither `description` nor its slot. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<FeatureCardProps>(), {
  description: undefined,
  icon: undefined,
  step: undefined,
});

const { classes, rest } = useRootAttrs(() => ['bg-card p-6', props.step !== undefined && 'relative overflow-hidden']);
const el = useTemplateRef<ComponentElement>('el');

/** The inner card's root element, never its component instance. */
const rootElement = computed(() => resolveElement(el.value));

defineExpose({ el: rootElement });

/** Checks for a body; read during render, since slot presence is not reactive. */
function hasBody(): boolean {
  return props.description !== undefined || Boolean(slots.description) || Boolean(slots.default);
}
</script>

<template>
  <Card ref="el" :variant="SurfaceVariant.Outline" :radius="Radius.Xl" :elevation="0" v-bind="rest" :class="classes">
    <span v-if="props.step !== undefined" data-step :class="FeatureCardStepClass">{{ props.step }}</span>
    <span v-if="$slots.icon || props.icon" :class="FeatureCardIconClass">
      <slot name="icon"><Icon v-if="props.icon" :icon="props.icon" :size="20" /></slot>
    </span>
    <Heading :level="3" :size="HeadingSize.Md" :class="cn('tracking-normal', ($slots.icon || props.icon) && 'mt-4')">
      <slot name="title">{{ props.title }}</slot>
    </Heading>
    <Text
      v-if="hasBody()"
      :size="Size.Sm"
      :tone="TextTone.Muted"
      :class="cn('mt-2', props.step === undefined && 'leading-relaxed')"
    >
      <slot name="description">
        <template v-if="props.description !== undefined">{{ props.description }}</template>
        <slot v-else />
      </slot>
    </Text>
  </Card>
</template>
