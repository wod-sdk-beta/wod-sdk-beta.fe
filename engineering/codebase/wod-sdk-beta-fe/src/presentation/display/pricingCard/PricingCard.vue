<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one pricing tier. */
export interface PricingCardProps extends /* @vue-ignore */ Omit<NativeElementAttributes, 'title'> {
  /** The tier name, such as "Pro". Rich content goes through the `title` slot. */
  readonly title: string | number;

  /** The headline price, such as "$9". Rich content goes through the `price` slot. */
  readonly price: string | number;

  /** The billing cadence beside the price, such as "/mo". Rich content goes through the `cadence` slot. */
  readonly cadence?: string | number;

  /** The positioning line below the price. Rich content goes through the `description` slot. */
  readonly description?: string | number;

  /** The feature bullets, each with a leading check; the `feature` slot overrides a row's copy. */
  readonly features: ReadonlyArray<string | number>;

  /** Highlights the tier with a primary border, a shadow and a badge. */
  readonly isFeatured?: boolean;

  /** The badge copy of a featured tier. Default "Most popular". */
  readonly badgeLabel?: string | number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Check } from 'lucide-vue-next';
import { resolveElement } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import type { ComponentElement } from '../../../foundation/primitives';
import { Radius, Size, SurfaceVariant, useRootAttrs } from '../../../foundation/styles';
import InertPill from '../inertPill/InertPill.vue';
import { InertPillVariant } from '../inertPill/InertPill.variants';
import Card from '../card/Card.vue';
import Heading from '../heading/Heading.vue';
import { HeadingSize } from '../heading/Heading.variants';
import Text from '../text/Text.vue';
import { TextTone } from '../text/Text.variants';
import { PricingCardBadgeClass, PricingCardFeaturedClass } from './PricingCard.variants';

/** Renders a pricing tier: title, price, description, checked features and a call to action pinned at the bottom. */
defineOptions({ name: 'PricingCard', inheritAttrs: false });

defineSlots<{
  /** The rich override for the `title` prop. */
  title?(): unknown;
  /** The rich override for the `price` prop. */
  price?(): unknown;
  /** The rich override for the `cadence` prop. */
  cadence?(): unknown;
  /** The rich override for the `description` prop. */
  description?(): unknown;
  /** The rich override for the `badgeLabel` prop. */
  badgeLabel?(): unknown;
  /** One feature's copy; the leading check stays. */
  feature?(props: { feature: string | number; index: number }): unknown;
  /** The call to action pinned to the bottom, such as a `Button`. */
  default?(): unknown;
}>();

const componentProps = withDefaults(defineProps<PricingCardProps>(), {
  cadence: undefined,
  description: undefined,
  isFeatured: undefined,
});
const props = useLocaleDefaults(componentProps, 'PricingCard', { badgeLabel: 'Most popular' });

const { classes, rest } = useRootAttrs(() => [
  'relative flex flex-col bg-card p-6',
  props.isFeatured ? PricingCardFeaturedClass : 'border-border',
]);
const el = useTemplateRef<ComponentElement>('el');

/** The inner card's root element, never its component instance. */
const rootElement = computed(() => resolveElement(el.value));

defineExpose({ el: rootElement });
</script>

<template>
  <Card ref="el" :variant="SurfaceVariant.Outline" :radius="Radius.Xxl" :elevation="0" v-bind="rest" :class="classes">
    <InertPill
      v-if="props.isFeatured"
      :variant="InertPillVariant.Primary"
      :size="Size.Md"
      :class="PricingCardBadgeClass"
    >
      <slot name="badgeLabel">{{ props.badgeLabel }}</slot>
    </InertPill>
    <Heading :level="3" :size="HeadingSize.Md" class="tracking-normal">
      <slot name="title">{{ props.title }}</slot>
    </Heading>
    <div class="mt-2 flex items-baseline gap-1">
      <span class="text-3xl font-bold tracking-tight">
        <slot name="price">{{ props.price }}</slot>
      </span>
      <Text v-if="props.cadence !== undefined || $slots.cadence" as="span" :size="Size.Sm" :tone="TextTone.Muted">
        <slot name="cadence">{{ props.cadence }}</slot>
      </Text>
    </div>
    <Text
      v-if="props.description !== undefined || $slots.description"
      :size="Size.Sm"
      :tone="TextTone.Muted"
      class="mt-2"
    >
      <slot name="description">{{ props.description }}</slot>
    </Text>
    <!-- Safari drops the list role of a list drawn without markers, so it is stated. -->
    <ul role="list" class="mt-5 flex flex-1 flex-col gap-2.5">
      <li v-for="(feature, index) in props.features" :key="index" class="flex items-start gap-2 text-sm">
        <Icon :icon="Check" :size="16" class="mt-0.5 text-primary-soft-foreground" />
        <span
          ><slot name="feature" :feature="feature" :index="index">{{ feature }}</slot></span
        >
      </li>
    </ul>
    <div v-if="$slots.default" class="mt-6"><slot /></div>
  </Card>
</template>
