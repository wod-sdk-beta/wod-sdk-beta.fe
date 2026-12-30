<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a list row. */
export interface ListGroupItemProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** Forces the check marker on or off for this row; omitted, the list's `marker="check"` decides. */
  readonly showCheckMarker?: boolean;

  /** The quieter line under the content; an empty string keeps the line, so a placeholder row draws both bars. */
  readonly description?: string;

  /** Marks the current row with `aria-current="true"` and the brand's soft fill. */
  readonly isSelected?: boolean;

  /** The glyph before the content; the `leading` slot replaces it. */
  readonly icon?: IconAdapter;
}

/** @internal The size of the leading glyph, that of the check marker (px). */
const IconSize = 16;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Check } from 'lucide-vue-next';
import { AttributeValue, ButtonType, HtmlElement, useHasListener } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { cn, FocusRing, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import { ListGroupMarker, listItemVariants } from './ListGroup.variants';
import { useListContext } from './ListGroupContext';

/** Renders a list row with adornments and a second line; with `@select`, a row that selects itself. */
defineOptions({ name: 'ListGroupItem', inheritAttrs: false });

defineSlots<{
  /** The adornment before the content, such as an avatar; replaces the `icon` glyph. */
  leading?(): unknown;

  /** The adornment after the content, such as a badge or a chevron. */
  trailing?(): unknown;

  /** The row content. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<ListGroupItemProps>(), {
  showCheckMarker: undefined,
  description: undefined,
  isSelected: false,
  icon: undefined,
});

const emit = defineEmits<{
  /** Fires when the row is selected; binding it makes the whole row a button. */
  select: [];
}>();

const isAction = useHasListener('select');
// A selectable row moves the layout onto its button, so the whole row is the hit area; the item keeps the class.
const { classes, rest } = useRootAttrs(() => !isAction.value && listItemVariants());
const el = useTemplateRef<HTMLLIElement>('el');
const list = useListContext();
// Follows the nearest `ListGroup` or `DataRegion`: the row keeps its box, its text turns into bars.
const skeleton = useSkeletonState();

const showCheck = computed(() => props.showCheckMarker ?? list.marker === ListGroupMarker.Check);

const actionClasses = computed(() =>
  cn(
    listItemVariants(),
    'w-full rounded-lg px-3 py-2 text-start transition-colors motion-reduce:transition-none',
    FocusRing.Default,
    props.isSelected ? 'bg-primary-soft text-primary-soft-foreground' : 'hover:bg-muted active:bg-muted',
  ),
);

const descriptionClasses = computed(() =>
  cn('truncate text-xs', props.isSelected ? 'text-primary-soft-foreground' : 'text-muted-foreground'),
);

/** Selects the row unless it is still a placeholder. */
function select(): void {
  if (skeleton.isSkeleton.value) return;
  emit('select');
}

defineExpose({ el });
</script>

<template>
  <li
    ref="el"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :aria-current="!isAction && props.isSelected ? AttributeValue.True : undefined"
    v-bind="rest"
    :class="classes"
  >
    <component
      :is="isAction ? HtmlElement.Button : HtmlElement.Div"
      v-bind="
        isAction
          ? {
              type: ButtonType.Button,
              class: actionClasses,
              'aria-current': props.isSelected ? AttributeValue.True : undefined,
              onClick: select,
            }
          : { class: 'contents' }
      "
    >
      <span
        v-if="showCheck"
        aria-hidden="true"
        :class="cn('mt-0.5 shrink-0 text-primary-soft-foreground', skeleton.isSkeleton.value && 'invisible')"
      >
        <Check class="h-4 w-4" />
      </span>
      <span v-if="$slots.leading || props.icon" aria-hidden="true" class="mt-0.5 shrink-0 text-muted-foreground">
        <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value" :is-text="false"
          ><slot name="leading"
            ><Icon
              v-if="props.icon"
              :icon="props.icon"
              :size="IconSize"
              :class="skeleton.isSkeleton.value && 'invisible'" /></slot
        ></SkeletonStateLine>
      </span>
      <span v-if="props.description !== undefined" class="flex min-w-0 flex-1 flex-col"
        ><span class="truncate"
          ><SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value" :is-text="false"
            ><slot /></SkeletonStateLine></span
        ><span data-description :class="descriptionClasses"
          ><SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value">{{ props.description }}</SkeletonStateLine></span
        ></span
      >
      <span v-else class="flex-1"
        ><SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value" :is-text="false"><slot /></SkeletonStateLine
      ></span>
      <span v-if="$slots.trailing" class="shrink-0 text-muted-foreground"
        ><SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value" :is-text="false"
          ><slot name="trailing" /></SkeletonStateLine
      ></span>
    </component>
  </li>
</template>
