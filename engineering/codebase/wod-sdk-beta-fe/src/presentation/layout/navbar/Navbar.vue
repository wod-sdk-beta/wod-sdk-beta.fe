<script lang="ts">
import type { HTMLAttributes } from 'vue';
import {
  cn,
  Orientation,
  Radius,
  SurfaceVariant,
  surfaceVariants,
  useRootAttrs,
  type ControlSize,
  type Tone,
} from '../../../foundation/styles';
import type { ContainerLayoutProps } from '../containerLayout';
import { NavbarElement, NavbarSurfaceClass, NavbarVariant, navbarVariants } from './Navbar.variants';
import { bannerHostKey, navbarContextKey } from './NavbarContext';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a header band or a side rail. */
export interface NavbarProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The element. Default `header`; `div` inside an `AppShellHeader`, which already is the banner. */
  readonly as?: NavbarElement;

  /** Native attributes for the inner `ContainerLayout`; its `class` merges before `containerClass`. */
  readonly containerAttrs?: HTMLAttributes;

  /** Extra classes on the inner `ContainerLayout`. */
  readonly containerClass?: HTMLAttributes['class'];

  /** The max-width of the inner centered `ContainerLayout`. Default `lg`. */
  readonly containerSize?: ContainerLayoutProps['size'];

  /** The band height. Default `md`; the host's height inside an `AppShellHeader`. */
  readonly height?: ControlSize;

  /** Pins the bar to the top of the scroll container. Default `false`. */
  readonly isSticky?: boolean;

  /** The tone of a tinted band, painted with the `subtle` surface. Wins over `variant`. */
  readonly tone?: Tone;

  /** The border under the bar, or at a rail's end. Default `true`; `false` inside an `AppShellHeader`. */
  readonly hasBorder?: boolean;

  /** Which way the bar runs: a full-width top bar or a full-height side rail. Default `horizontal`. */
  readonly orientation?: Orientation;

  /** The surface. Default `solid`; `transparent` inside an `AppShellHeader`. */
  readonly variant?: NavbarVariant;
}
</script>

<script setup lang="ts">
import { computed, inject, provide, useTemplateRef } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import ContainerLayout from '../containerLayout/ContainerLayout.vue';

/** Renders a header band, or a side rail, with `start`, `center` and `end` content. */
defineOptions({ name: 'Navbar', inheritAttrs: false });

defineSlots<{
  /** The start of the bar: brand, logo, links. */
  start?(): unknown;
  /** The middle of the bar: search, primary navigation. */
  center?(): unknown;
  /** The end of the bar: actions, account. */
  end?(): unknown;
  /** The bar's raw content, in place of the three slots above. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<NavbarProps>(), {
  as: undefined,
  isSticky: false,
  hasBorder: undefined,
  orientation: Orientation.Horizontal,
  variant: undefined,
});

const hasCenter = useHasSlot('center');
const el = useTemplateRef<HTMLElement>('el');

/** Whether an `AppShellHeader` around the bar already is the banner and owns the band's height, border and surface. */
const isHosted = inject(bannerHostKey, false);

provide(navbarContextKey, { orientation: computed(() => props.orientation) });

const isVertical = computed(() => props.orientation === Orientation.Vertical);
const tag = computed(() => props.as ?? (isHosted ? NavbarElement.Div : NavbarElement.Header));

const surfaceClass = computed(() =>
  props.tone
    ? surfaceVariants({ variant: SurfaceVariant.Subtle, tone: props.tone, radius: Radius.None })
    : NavbarSurfaceClass[props.variant ?? (isHosted ? NavbarVariant.Transparent : NavbarVariant.Solid)],
);

const { classes, rest } = useRootAttrs(() => [
  navbarVariants({ orientation: props.orientation, isSticky: props.isSticky, height: props.height }),
  isHosted && 'min-w-0 flex-1 self-stretch',
  isHosted && props.height === undefined && 'h-auto',
  (props.hasBorder ?? !isHosted) && (isVertical.value ? 'border-e border-border' : 'border-b border-border'),
  surfaceClass.value,
]);

/** The end's classes: pushed to the far edge when no centre takes the slack. */
const endClasses = computed(() => cn('flex min-w-0 items-center gap-3', !hasCenter.value && 'ms-auto'));

/** The inner box's classes, a row or a rail's column, the caller's last. */
const containerClasses = computed(() =>
  cn(
    isVertical.value ? 'flex h-full min-h-0 flex-col items-stretch gap-3 p-3' : 'flex h-full items-center gap-3',
    props.containerAttrs?.class,
    props.containerClass,
  ),
);

/** The inner box's attributes except `class`, merged above. */
const containerRest = computed(() => {
  const { class: _class, ...others } = props.containerAttrs ?? {};
  return others;
});

defineExpose({ el });
</script>

<template>
  <component :is="tag" v-if="isVertical" ref="el" v-bind="rest" :class="classes">
    <div v-bind="containerRest" :class="containerClasses">
      <slot v-if="$slots.default" />
      <template v-else>
        <div v-if="$slots.start" class="flex min-w-0 shrink-0 items-center gap-3">
          <slot name="start" />
        </div>
        <div v-if="$slots.center" class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          <slot name="center" />
        </div>
        <div v-if="$slots.end" class="mt-auto flex min-w-0 shrink-0 items-center gap-3">
          <slot name="end" />
        </div>
      </template>
    </div>
  </component>
  <component :is="tag" v-else ref="el" v-bind="rest" :class="classes">
    <ContainerLayout v-bind="containerRest" :size="props.containerSize" :class="containerClasses">
      <slot v-if="$slots.default" />
      <template v-else>
        <div v-if="$slots.start" class="flex min-w-0 items-center gap-3">
          <slot name="start" />
        </div>
        <div v-if="$slots.center" class="flex min-w-0 flex-1 items-center justify-center gap-3">
          <slot name="center" />
        </div>
        <div v-if="$slots.end" :class="endClasses">
          <slot name="end" />
        </div>
      </template>
    </ContainerLayout>
  </component>
</template>
