<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Shape, Size, type SurfaceBlur } from '../../../foundation/styles';
import { InertPillBorderStyle, InertPillVariant } from './InertPill.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for an `InertPill`. */
export interface InertPillProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The color treatment. Default `neutral`. */
  readonly variant?: InertPillVariant;
  /** The size step. Default `md`. */
  readonly size?: Size;
  /** Draws the pill's border in its tint's colour, a status pill rather than a plain label. */
  readonly isOutlined?: boolean;
  /** The border's line style wherever the pill draws one. Default `solid`. */
  readonly borderStyle?: InertPillBorderStyle;
  /** The quieter text after the label, such as a version or a count; the `detail` slot is the rich override. */
  readonly detail?: string | number;
  /** The leading icon, drawn at the size step's glyph size; the `leading` slot wins. */
  readonly icon?: IconAdapter;
  /** Turns the leading icon slowly for a state still in progress; it holds still under reduced motion. */
  readonly isSpinning?: boolean;
  /** Draws the pill as its placeholder; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
  /** Lets the pill shrink below its copy in a flex row, cutting the label with an ellipsis; the icon stays. */
  readonly isShrinkable?: boolean;
  /** The silhouette: `default`, or `square` / `circle` for an icon-only pill. Default `default`. */
  readonly shape?: Extract<Shape, typeof Shape.Default | typeof Shape.Square | typeof Shape.Circle>;
  /** The backdrop blur behind the pill, a `SurfaceBlur` member; absent draws none. */
  readonly blur?: SurfaceBlur;
  /** Wraps long copy onto more lines instead of cutting it; the size step is the minimum height. */
  readonly isWrapping?: boolean;
  /** Makes the pill a tab stop with the keyboard focus ring, for a tooltip's trigger. */
  readonly isFocusable?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useSlots, useTemplateRef } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { renderableChildren } from '../../../foundation/primitives';
import { cn, FocusRing, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import {
  InertPillIconSize,
  InertPillLeadingInset,
  InertPillLeadingSize,
  inertPillVariants,
  isTintedInertPill,
} from './InertPill.variants';

/** Renders a non-interactive status or category pill, with an optional leading icon and a quieter detail. */
defineOptions({ name: 'InertPill', inheritAttrs: false });

defineSlots<{
  /** The pill's copy. */
  default(): unknown;
  /** The leading icon; decorative, so the label must carry the meaning. */
  leading?(): unknown;
  /** The rich override of the `detail` prop. */
  detail?(): unknown;
}>();

const props = withDefaults(defineProps<InertPillProps>(), {
  variant: InertPillVariant.Neutral,
  isOutlined: false,
  borderStyle: InertPillBorderStyle.Solid,
  detail: undefined,
  icon: undefined,
  isSpinning: false,
  isSkeleton: undefined,
  isShrinkable: false,
  shape: Shape.Default,
  size: Size.Md,
  isWrapping: false,
  isFocusable: false,
});

const { classes: callerClass, rest } = useRootAttrs();
const slots = useSlots();
const el = useTemplateRef<HTMLSpanElement>('el');
const skeleton = useSkeletonState(() => props.isSkeleton);
const hasLeadingSlot = useHasSlot('leading');
const hasDetailSlot = useHasSlot('detail');

const isIconOnly = computed(() => props.shape !== Shape.Default);
const isShrinking = computed(() => props.isShrinkable && !props.isWrapping);
const hasLeading = computed(() => hasLeadingSlot.value || Boolean(props.icon));
const hasDetail = computed(() => hasDetailSlot.value || (props.detail ?? '') !== '');

/** Whether the label sits in its own truncating span, beside an icon or detail or in a shrinkable pill. */
const hasParts = computed(() => hasLeading.value || hasDetail.value || isShrinking.value);

const leadingClasses = computed(() =>
  cn(
    'inline-flex shrink-0',
    !isIconOnly.value && InertPillLeadingInset,
    InertPillLeadingSize[props.size],
    props.isSpinning && 'animate-spin [animation-duration:2s] motion-reduce:animate-none',
  ),
);

// A tinted pill keeps its tint on the detail; a neutral one mutes it beside the label.
const detailClasses = computed(() =>
  cn('min-w-0 truncate font-normal tabular-nums', !isTintedInertPill(props.variant) && 'text-muted-foreground'),
);

/** The pill's classes; the placeholder merges last, masking the fill and copy at the same size. */
const rootClasses = computed(() =>
  cn(
    inertPillVariants({
      variant: props.variant,
      size: props.size,
      isOutlined: props.isOutlined,
      borderStyle: props.borderStyle,
      isShrinkable: isShrinking.value,
      shape: props.shape,
      blur: props.blur,
      isWrapping: props.isWrapping,
    }),
    (hasLeading.value || hasDetail.value) && !props.isWrapping && 'whitespace-nowrap',
    props.isFocusable && FocusRing.Default,
    callerClass.value,
    skeleton.boxClass.value,
  ),
);

/** Returns whether the pill has copy, so an empty one still loading keeps a stand-in width. Read during render. */
function hasContent(): boolean {
  return renderableChildren(slots.default?.()).length > 0;
}

defineExpose({ el });
</script>

<template>
  <span
    ref="el"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :aria-hidden="skeleton.isSkeleton.value || undefined"
    :data-variant="props.variant"
    :tabindex="props.isFocusable && !skeleton.isSkeleton.value ? 0 : undefined"
    v-bind="rest"
    :class="rootClasses"
    ><span v-if="skeleton.isSkeleton.value && !hasContent()" class="inline-block w-[4ch]">&nbsp;</span
    ><template v-else-if="hasParts"
      ><span v-if="hasLeading" data-pill-leading aria-hidden="true" :class="leadingClasses"
        ><slot name="leading"
          ><Icon v-if="props.icon" :icon="props.icon" :size="InertPillIconSize[props.size]" /></slot></span
      ><span data-pill-label :class="props.isWrapping ? 'min-w-0' : 'min-w-0 truncate'"><slot /></span
      ><span v-if="hasDetail" data-detail :class="detailClasses"
        ><slot name="detail">{{ props.detail }}</slot></span
      ></template
    ><slot v-else
  /></span>
</template>
