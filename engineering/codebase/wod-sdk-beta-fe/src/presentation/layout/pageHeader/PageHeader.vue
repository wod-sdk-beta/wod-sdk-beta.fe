<script lang="ts">
import { resolveElement } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { HeadingSize, type HeadingLevel } from '../../display/heading/Heading.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a page's header. */
export interface PageHeaderProps extends /* @vue-ignore */ Omit<NativeElementAttributes, 'title'> {
  /** The page title. The `title` slot is its rich override. */
  readonly title?: string | number;

  /** The supporting line under the title. The `description` slot is its rich override. */
  readonly description?: string | number;

  /** The heading level. Default `1`. */
  readonly level?: HeadingLevel;

  /** The title size. Default `xl`. */
  readonly size?: Extract<
    HeadingSize,
    typeof HeadingSize.Md | typeof HeadingSize.Lg | typeof HeadingSize.Xl | typeof HeadingSize.Xxl
  >;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useSlots, useTemplateRef, type ComponentPublicInstance } from 'vue';
import SectionHeading from '../../display/sectionHeading/SectionHeading.vue';
import { usePageHeaderOutlet } from './PageHeaderOutlet';

/** Renders a page's identity: title, description, its own actions and those a page adds with `PageHeaderActions`. */
defineOptions({ name: 'PageHeader', inheritAttrs: false });

defineSlots<{
  /** The rich override for the `title` prop. */
  title?(): unknown;
  /** The rich override for the `description` prop. */
  description?(): unknown;
  /** The header's own actions, before any a page contributes through `PageHeaderActions`. */
  actions?(): unknown;
}>();

const props = withDefaults(defineProps<PageHeaderProps>(), { level: 1, size: HeadingSize.Xl });

const slots = useSlots();
const inner = useTemplateRef<ComponentPublicInstance>('inner');
const el = computed(() => resolveElement(inner.value));
const outletEl = useTemplateRef<HTMLDivElement>('outlet');
const outlet = usePageHeaderOutlet();

onMounted(() => {
  outlet.value = outletEl.value;
});
onBeforeUnmount(() => {
  if (outlet.value === outletEl.value) outlet.value = null;
});

const { classes, rest } = useRootAttrs(() => 'flex-wrap items-end pb-0');

defineExpose({ el });
</script>

<template>
  <SectionHeading
    ref="inner"
    v-bind="rest"
    :class="classes"
    :title="props.title"
    :description="props.description"
    :level="props.level"
    :size="props.size"
    :has-border="false"
  >
    <template v-if="slots.title" #title><slot name="title" /></template>
    <template v-if="slots.description" #description><slot name="description" /></template>
    <template #actions>
      <slot name="actions" />
      <div ref="outlet" class="contents" data-page-header-actions />
    </template>
  </SectionHeading>
</template>
