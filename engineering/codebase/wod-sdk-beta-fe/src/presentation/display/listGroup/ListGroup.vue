<script lang="ts">
import type { Density } from '../../../foundation/styles';
import { ListGroupMarker, listVariants } from './ListGroup.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a list. */
export interface ListGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether the list renders as `<ol>` in place of `<ul>`. */
  readonly isOrdered?: boolean;

  /** The item marker style. Default `none`. */
  readonly marker?: ListGroupMarker;

  /** The vertical spacing between items. Default `comfortable`. */
  readonly density?: Density;

  /** Keeps every row and draws its content as skeletons; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import { HtmlElement } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { ListGroupKey } from './ListGroupContext';

/** Renders a bulleted, numbered or check list, for `ListGroupItem` rows or bare `<li>` elements. */
defineOptions({ name: 'ListGroup', inheritAttrs: false });

defineSlots<{
  /** The list items. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<ListGroupProps>(), { isOrdered: undefined, isSkeleton: undefined });

// One flag switches every row: each keeps its box and masks its own content.
const skeleton = useSkeletonState(() => props.isSkeleton);
provideSkeletonState(skeleton);

const { classes, rest } = useRootAttrs(() => listVariants({ marker: props.marker, density: props.density }));
const el = useTemplateRef<HTMLElement>('el');

const tag = computed(() => (props.isOrdered ? HtmlElement.Ol : HtmlElement.Ul));

// A check marker is drawn by each row, so the rows read the list's marker.
provide(ListGroupKey, {
  get marker() {
    return props.marker ?? ListGroupMarker.None;
  },
});

/* In the template the list role is stated, since Safari drops it from a list drawn without markers. */
defineExpose({ el });
</script>

<template>
  <component
    :is="tag"
    ref="el"
    role="list"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :aria-busy="props.isSkeleton || undefined"
    v-bind="rest"
    :class="classes"
    ><slot
  /></component>
</template>
