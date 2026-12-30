<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Breakpoint } from '../../../foundation/device';
import { cn, CssExtensions, useRootAttrs, type SizeValue } from '../../../foundation/styles';
import { HiddenBelowClass, HiddenFromClass } from '../BreakpointStyles';
import { BackButtonClass, SideBySideClass } from './ListDetailLayout.variants';
import { useListDetailFocus } from './UseListDetailFocus';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** @internal Defines the two panes, by the names their `data-*` attributes carry. */
const ListDetailPane = {
  /** Refers to the list. */
  List: 'list',
  /** Refers to the detail. */
  Detail: 'detail',
} as const;

/** Defines props for a master-detail page. */
export interface ListDetailLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether a detail is open. Below `breakpoint` it replaces the list; drive it from the route so back works. */
  readonly isDetailOpen?: boolean;

  /** The panes sit side by side from this breakpoint; below it one shows at a time. Default `lg`. */
  readonly breakpoint?: Breakpoint;

  /** The list column's width from `breakpoint` up: a CSS length, or a number of pixels. Default `20rem`. */
  readonly listWidth?: SizeValue;

  /** The back control's label. Default `"Back"`, localized. */
  readonly backLabel?: string;

  /** Extra classes on the back row, merged over its `mb-2`; pad it to match padded detail content. */
  readonly backClass?: HTMLAttributes['class'];
}
</script>

<script setup lang="ts">
import { computed, normalizeStyle, useAttrs, useTemplateRef } from 'vue';
import { ChevronLeft } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';

/** Renders a list and its detail side by side from `breakpoint`, one at a time below it. */
defineOptions({ name: 'ListDetailLayout', inheritAttrs: false });

defineSlots<{
  /** The list pane: items the reader picks a detail from. */
  list(): unknown;
  /** The detail pane's content. Its first heading takes focus when it replaces the list. */
  detail(): unknown;
  /** Replaces the back control above the detail below `breakpoint`; call `back` to return to the list. */
  back?(props: { back: () => void; label: string }): unknown;
}>();

const props = withDefaults(defineProps<ListDetailLayoutProps>(), {
  isDetailOpen: false,
  breakpoint: Breakpoint.Lg,
  listWidth: '20rem',
  backLabel: undefined,
  backClass: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader asks to return to the list; set `isDetailOpen` to `false` or step the route back. */
  back: [];
}>();

const attrs = useAttrs();
const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');
const listPane = useTemplateRef<HTMLDivElement>('listPane');
const detailPane = useTemplateRef<HTMLDivElement>('detailPane');

const { rememberClick, rememberKey } = useListDetailFocus({
  isDetailOpen: () => props.isDetailOpen,
  root: el,
  list: listPane,
  detail: detailPane,
});

const { classes, rest } = useRootAttrs(() => ['grid grid-cols-1', SideBySideClass[props.breakpoint]], ['style']);

const rootStyle = computed(() =>
  normalizeStyle([{ '--ui-list-detail-list-width': CssExtensions.toCss(props.listWidth) }, attrs.style]),
);

const label = computed(() => props.backLabel ?? locale.t('ListDetailLayout.back', undefined, 'Back'));

/* The hiding class comes last: the caller's class pads the row but never shows it side by side. */
const backRowClasses = computed(() => cn('mb-2', props.backClass, HiddenFromClass[props.breakpoint]));

/** Returns a pane's classes; the pane that is not shown hides below the breakpoint. */
function paneClasses(isShown: boolean): string {
  return cn('min-w-0 outline-none', !isShown && HiddenBelowClass[props.breakpoint]);
}

function back(): void {
  emit('back');
}

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    v-bind="rest"
    :style="rootStyle"
    :class="classes"
    :data-view="props.isDetailOpen ? ListDetailPane.Detail : ListDetailPane.List"
  >
    <div
      ref="listPane"
      :data-list-detail-pane="ListDetailPane.List"
      tabindex="-1"
      :class="paneClasses(!props.isDetailOpen)"
      @click.capture="rememberClick"
      @keydown.capture="rememberKey"
    >
      <slot name="list" />
    </div>
    <div
      ref="detailPane"
      :data-list-detail-pane="ListDetailPane.Detail"
      tabindex="-1"
      :class="paneClasses(props.isDetailOpen)"
    >
      <div :class="backRowClasses">
        <slot name="back" :back="back" :label="label">
          <button type="button" data-list-detail-back :class="BackButtonClass" @click="back">
            <ChevronLeft class="size-4 rtl:-scale-x-100" aria-hidden="true" />
            {{ label }}
          </button>
        </slot>
      </div>
      <slot name="detail" />
    </div>
  </div>
</template>
