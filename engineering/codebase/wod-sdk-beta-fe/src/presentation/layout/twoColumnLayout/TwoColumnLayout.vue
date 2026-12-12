<script lang="ts">
/* `Side` is imported here (not in `<script setup>`) so the one binding serves
   as both the type below and the runtime value used in `withDefaults`. */
import { Side } from '../../../foundation/styles';
import type { Breakpoint } from '../appShell/AppShell.vue';

export interface TwoColumnLayoutProps {
  /** The aside width — Tailwind class string (e.g. `w-64`). Default `w-64`. */
  readonly asideWidth?: string;

  /** The side the aside sits on — `left` or `right`. Default `left`. */
  readonly asideSide?: Side;

  /** The gap between aside and main. Default `6`. */
  readonly gap?: '0' | '4' | '6' | '8' | '10';

  /** The panes sit side by side from this breakpoint and stack below it, aside first. Default `md`. */
  readonly breakpoint?: Breakpoint;

  /** The aside's element: a neutral `div`, or the `aside` landmark. Default `div`. */
  readonly asideAs?: 'div' | 'aside';

  /** The main pane's element: a neutral `div`, or the `main` landmark (one per page, so not inside an app shell). */
  readonly mainAs?: 'div' | 'main';

  /** The accessible name of the aside landmark. Applied only when `asideAs` is `aside`. */
  readonly asideLabel?: string;
}

/* Static per-breakpoint classes, so Tailwind finds every one in the source. */
const RowClass: Record<Breakpoint, string> = {
  sm: 'sm:flex-row',
  md: 'md:flex-row',
  lg: 'lg:flex-row',
  xl: 'xl:flex-row',
  '2xl': '2xl:flex-row',
};

const RowReverseClass: Record<Breakpoint, string> = {
  sm: 'sm:flex-row-reverse',
  md: 'md:flex-row-reverse',
  lg: 'lg:flex-row-reverse',
  xl: 'xl:flex-row-reverse',
  '2xl': '2xl:flex-row-reverse',
};

/** Below the breakpoint the aside spans the stack, whatever fixed width it takes from there up. */
const StackedWidthClass: Record<Breakpoint, string> = {
  sm: 'max-sm:w-full',
  md: 'max-md:w-full',
  lg: 'max-lg:w-full',
  xl: 'max-xl:w-full',
  '2xl': 'max-2xl:w-full',
};

const GapClass: Record<NonNullable<TwoColumnLayoutProps['gap']>, string> = {
  '0': 'gap-0',
  '4': 'gap-4',
  '6': 'gap-6',
  '8': 'gap-8',
  '10': 'gap-10',
};
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import { cn } from '../../../foundation/styles';

/**
 * Renders a two-pane layout — fixed-width aside + flexible main, stacked below `breakpoint`. Sidebar+content,
 * filter+results, table-of-contents+article patterns. Both panes are neutral `div`s; `asideAs` and `mainAs` opt in
 * to the landmarks.
 */
defineOptions({ name: 'TwoColumnLayout', inheritAttrs: false });

/**
 * React's `aside` / `children` ReactNode props become slots: structural content
 * regions have no prop equivalent in Vue, and a slot is what a template can
 * fill. `aside` was required in React and stays required here.
 */
defineSlots<{
  /** The sidebar / aside content. */
  aside(): unknown;
  /** The main content. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TwoColumnLayoutProps>(), {
  asideWidth: 'w-64',
  asideSide: Side.Left,
  gap: '6',
  breakpoint: 'md',
  asideAs: 'div',
  mainAs: 'div',
  asideLabel: undefined,
});

const attrs = useAttrs();
const el = useTemplateRef<HTMLDivElement>('el');

const classes = computed(() =>
  cn(
    'flex w-full flex-col',
    props.asideSide === Side.Right ? RowReverseClass[props.breakpoint] : RowClass[props.breakpoint],
    GapClass[props.gap],
    attrs.class as string | undefined,
  ),
);

const asideClasses = computed(() => cn('shrink-0', props.asideWidth, StackedWidthClass[props.breakpoint]));

/** Everything but `class`, which is re-applied through `cn` above. */
const rest = computed(() => {
  const { class: _class, ...others } = attrs;
  return others;
});

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <component :is="asideAs" :class="asideClasses" :aria-label="asideAs === 'aside' ? asideLabel : undefined">
      <slot name="aside" />
    </component>
    <component :is="mainAs" class="min-w-0 flex-auto"><slot /></component>
  </div>
</template>
