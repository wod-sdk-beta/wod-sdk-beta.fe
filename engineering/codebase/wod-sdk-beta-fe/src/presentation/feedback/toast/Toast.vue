<script lang="ts">
import { ChevronDown, Pin, Trash2, X } from 'lucide-vue-next';

import type { NoticeProgress } from '../../../feedback';
import type { IconAdapter } from '../../../foundation/icons';
import { Severity, Size, SurfaceBlur, cn, useRootAttrs } from '../../../foundation/styles';
import { ToastSurface } from './ToastSurface';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** The most member rows an expanded group shows before its details scroll. */
const MaxVisibleGroupRows = 3;

/** The share of the viewport's height a group's details take when the card sets no height limit. */
const FallbackViewportShare = 0.55;

/** Defines props for the toast card. */
export interface ToastProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic severity palette. */
  readonly severity?: Severity;

  /** The leading icon's component. Other content → the `icon` slot. */
  readonly icon?: IconAdapter;

  /** The bold heading line. Rich content → the `title` slot. */
  readonly title?: string;

  /** The body text below the title. Rich content → the `description` slot. */
  readonly description?: string;

  /** The accessible label for the close button. Default `"Dismiss"`. */
  readonly closeLabel?: string;

  /** The accessible label for removing a retained notice. Default "Delete notification". */
  readonly deleteLabel?: string;

  /** The pin toggle's pressed state; the toggle renders only when this is supplied. */
  readonly pinned?: boolean;

  /** The accessible label for the pin toggle. Default "Pin notification". */
  readonly pinLabel?: string;

  /** The tooltip shown on a pinned toggle. Default "Unpin notification". */
  readonly unpinLabel?: string;

  /** The details disclosure's open state; supplying it makes the disclosure controlled. */
  readonly detailsOpen?: boolean;

  /** The compact layout, which places actions alongside the copy and wraps them as space requires. */
  readonly isCompact?: boolean;

  /** @internal The grouped layout, which fits the details viewport to at most three complete rows. */
  readonly isGrouped?: boolean;

  /** The switch for the severity's own glyph, shown when no `icon` is given; `neutral` has none. Default `true`. */
  readonly showSeverityIcon?: boolean;

  /** The card material. Default `ToastSurface.Solid`. */
  readonly surface?: ToastSurface;

  /** The running operation's progress, shown under the copy when supplied. */
  readonly progress?: NoticeProgress;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUpdate, onUpdated, useId, useSlots, useTemplateRef, watch } from 'vue';

import { useHasListener } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Icon, SeverityIconClasses, SeverityIcons } from '../../../foundation/icons';
import { useControlled } from '../../../foundation/state';
import { Button, ButtonVariant } from '../../actions/button';
import ToastSimple from '../toastSimple/ToastSimple.vue';
import { ToastGlassClass, ToastGlassEdgeClass, ToastIconControlClass } from './Toast.variants';
import ToastContent from './ToastContent.vue';
import ToastRunningProgress from './ToastRunningProgress.vue';

/** Renders a transient toast card — icon, title, description, actions and close. */
defineOptions({ name: 'Toast', inheritAttrs: false });

const componentProps = withDefaults(defineProps<ToastProps>(), {
  showSeverityIcon: true,
  pinned: undefined,
  detailsOpen: undefined,
});
const props = useLocaleDefaults(componentProps, 'Toast', {
  closeLabel: 'Dismiss',
  deleteLabel: 'Delete notification',
  pinLabel: 'Pin notification',
  unpinLabel: 'Unpin notification',
});

const emit = defineEmits<{
  /** Fires when the reader closes the card; without a listener no close button is drawn. */
  close: [];
  /** Fires when the reader deletes the notice; without a listener no delete button is drawn. */
  delete: [];
  /** Requests a change to the pin toggle's pressed state. */
  'update:pinned': [value: boolean];
  /** Requests expanding or collapsing the details panel. */
  'update:detailsOpen': [value: boolean];
}>();

defineSlots<{
  /** The extra content below the description. */
  default?(): unknown;
  /** The leading icon. Falls back to the `icon` prop. */
  icon?(): unknown;
  /** The heading line. Falls back to the `title` prop. */
  title?(): unknown;
  /** The body text below the title. Falls back to the `description` prop. */
  description?(): unknown;
  /** The action row. */
  actions?(): unknown;
  /** Extra content shown on demand below the summary and its controls. */
  details?(): unknown;
  /** The adornment beside the close button — a countdown, a timestamp. */
  trailing?(): unknown;
  /** The decorative indicator wrapping the close glyph. */
  closeIndicator?(): unknown;
}>();

const canClose = useHasListener('close');
const canDelete = useHasListener('delete');
const slots = useSlots();
const locale = useLocale();
const inner = useTemplateRef<InstanceType<typeof ToastSimple>>('inner');
const header = useTemplateRef<HTMLDivElement>('header');
const details = useTemplateRef<HTMLDivElement>('details');
const detailsId = useId();
const titleId = useId();

let readingAnchor: { row: HTMLElement; offset: number } | undefined;

/** Whether the details disclosure is open — the controlled `detailsOpen`, else the card's own state. */
const { value: isDetailsOpen, setValue: setDetailsOpen } = useControlled<boolean>({
  controlled: () => props.detailsOpen,
  default: false,
  onChange: (value) => emit('update:detailsOpen', value),
});

/** The glyph standing in for a missing `icon`, or `null` when switched off or for a neutral toast. */
const severityIcon = computed(() =>
  props.showSeverityIcon && !props.icon ? SeverityIcons[props.severity ?? Severity.Neutral] : null,
);
const severityIconClass = computed(() => SeverityIconClasses[props.severity ?? Severity.Neutral]);

const isGlass = computed(() => props.surface === ToastSurface.Glass);

/** The card's classes and attributes, the caller's `class` merged last. */
const { classes, rest } = useRootAttrs(() => [
  'min-w-0 [overflow-wrap:anywhere]',
  isGlass.value && ToastGlassClass,
  isGlass.value && SurfaceBlur.Default,
  isGlass.value && (props.severity ?? Severity.Neutral) === Severity.Neutral && ToastGlassEdgeClass,
  props.isCompact && 'py-2',
  props.isGrouped && 'flex max-h-(--toast-available-height) flex-col overflow-hidden p-0',
]);

/** The underlying `ToastSimple` root element. */
const el = computed(() => inner.value?.el ?? null);

defineExpose({ el });

watch(
  [details, isDetailsOpen, () => props.isGrouped],
  ([viewport, open, grouped], _previous, onCleanup) => {
    if (!viewport || !open || !grouped) {
      if (viewport?.style.maxHeight) viewport.style.removeProperty('max-height');
      return;
    }
    fitGroupDetails();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(fitGroupDetails);
    if (header.value) observer?.observe(header.value);
    if (viewport.firstElementChild) observer?.observe(viewport.firstElementChild);
    window.addEventListener('resize', fitGroupDetails);
    onCleanup(() => {
      observer?.disconnect();
      window.removeEventListener('resize', fitGroupDetails);
    });
  },
  { flush: 'post' },
);

onBeforeUpdate(() => {
  const viewport = details.value;
  if (!props.isGrouped || !isDetailsOpen.value || !viewport) return;
  if (viewport.scrollTop === 0 && !viewport.contains(document.activeElement)) return;
  const row = Array.from(groupRows(viewport)).find((item) => item.offsetTop + item.offsetHeight > viewport.scrollTop);
  if (row) readingAnchor = { row, offset: row.offsetTop - viewport.scrollTop };
});

onUpdated(() => {
  fitGroupDetails();
  const viewport = details.value;
  if (viewport && readingAnchor && viewport.contains(readingAnchor.row)) {
    viewport.scrollTop = readingAnchor.row.offsetTop - readingAnchor.offset;
  }
  readingAnchor = undefined;
});

// Slot presence is read through calls, never cached: `slots` is not reactive.
function hasIcon(): boolean {
  return Boolean(props.icon) || Boolean(slots.icon) || severityIcon.value !== null;
}

function hasTitle(): boolean {
  return Boolean(props.title) || Boolean(slots.title);
}

function hasDescription(): boolean {
  return Boolean(props.description) || Boolean(slots.description);
}

function hasActions(): boolean {
  return Boolean(slots.actions);
}

/** Lists the member rows of an expanded group's details viewport. */
function groupRows(viewport: HTMLElement): NodeListOf<HTMLElement> {
  return viewport.querySelectorAll<HTMLElement>(':scope > ul > [data-toast-group-row]');
}

/** Sums an element's vertical padding and border widths, in px. */
function blockEdges(style: CSSStyleDeclaration): number {
  return [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth].reduce(
    (sum, value) => sum + (Number.parseFloat(value) || 0),
    0,
  );
}

/** Caps the grouped details viewport at its first complete rows, within the card's available height. */
function fitGroupDetails(): void {
  if (!props.isGrouped || !isDetailsOpen.value || !details.value || !header.value || !el.value) return;
  const viewport = details.value;
  const rows = groupRows(viewport);
  const first = rows[0];
  if (!first) return;

  const surfaceStyle = getComputedStyle(el.value);
  const viewportStyle = getComputedStyle(viewport);
  const boxEdges = blockEdges(viewportStyle);
  const limit = Number.parseFloat(surfaceStyle.maxHeight);
  const chrome =
    header.value.offsetHeight + blockEdges(surfaceStyle) + (Number.parseFloat(viewportStyle.marginTop) || 0);
  const room = Number.isFinite(limit)
    ? Math.max(0, limit - chrome - boxEdges)
    : window.innerHeight * FallbackViewportShare;
  let height = 0;
  for (const row of Array.from(rows).slice(0, MaxVisibleGroupRows)) {
    if (height + row.offsetHeight > room) break;
    height += row.offsetHeight;
  }
  // A single long row can scroll when even that row exceeds the viewport.
  const cap = `${boxEdges + (height || Math.min(first.offsetHeight, room))}px`;
  if (viewport.style.maxHeight !== cap) viewport.style.maxHeight = cap;
}
</script>

<template>
  <ToastSimple
    ref="inner"
    :severity="props.severity"
    data-toast-card
    :data-toast-surface="isGlass ? ToastSurface.Glass : undefined"
    v-bind="rest"
    :class="classes"
  >
    <div
      ref="header"
      class="flex shrink-0 items-start gap-3"
      :class="props.isGrouped && ['px-3', props.isCompact ? 'py-2' : 'py-3']"
    >
      <span v-if="hasIcon()" data-toast-icon class="mt-0.5 shrink-0">
        <slot name="icon">
          <Icon v-if="props.icon" :icon="props.icon" :size="16" />
          <Icon v-else-if="severityIcon" :icon="severityIcon" :size="16" :class="severityIconClass" />
        </slot>
      </span>
      <ToastContent class="min-w-0 flex-1" :is-compact="props.isCompact" :title-id="titleId">
        <template v-if="hasTitle()" #title>
          <slot name="title">{{ props.title }}</slot>
        </template>
        <template v-if="hasDescription()" #description>
          <slot name="description">{{ props.description }}</slot>
        </template>
        <template v-if="props.progress" #progress>
          <ToastRunningProgress
            :progress="props.progress"
            :severity="props.severity"
            :is-compact="props.isCompact"
            :aria-labelledby="hasTitle() ? titleId : undefined"
          />
        </template>
        <template v-if="hasActions() || slots.details" #actions>
          <slot name="actions" />
          <Button
            v-if="slots.details"
            :size="Size.Xs"
            :variant="ButtonVariant.Ghost"
            :aria-expanded="isDetailsOpen"
            :aria-controls="detailsId"
            @click="setDetailsOpen(!isDetailsOpen)"
          >
            <template #trailing
              ><Icon :icon="ChevronDown" :size="12" :class="{ 'rotate-180': isDetailsOpen }"
            /></template>
            {{
              isDetailsOpen
                ? locale.t('Toast.hideDetails', undefined, 'Hide details')
                : locale.t('Toast.showDetails', undefined, 'Show details')
            }}
          </Button>
        </template>
        <template v-if="slots.default" #default><slot /></template>
      </ToastContent>
      <button
        v-if="props.pinned !== undefined"
        type="button"
        :aria-label="props.pinLabel"
        :aria-pressed="props.pinned"
        :title="props.pinned ? props.unpinLabel : props.pinLabel"
        :class="cn(ToastIconControlClass, props.pinned && 'bg-primary-soft text-primary-soft-foreground')"
        @mousedown.prevent
        @click="emit('update:pinned', !props.pinned)"
      >
        <Icon :icon="Pin" :size="14" :class="props.pinned ? 'fill-current' : undefined" />
      </button>
      <button
        v-if="canDelete"
        type="button"
        :aria-label="props.deleteLabel"
        :class="ToastIconControlClass"
        @click="emit('delete')"
      >
        <Icon :icon="Trash2" :size="14" />
      </button>
      <span v-if="slots.trailing" class="flex h-5 shrink-0 items-center">
        <slot name="trailing" />
      </span>
      <button
        v-if="canClose"
        type="button"
        :aria-label="props.closeLabel"
        :class="cn(ToastIconControlClass, 'relative -me-1')"
        @click="emit('close')"
      >
        <span v-if="slots.closeIndicator" aria-hidden="true" class="pointer-events-none absolute inset-0">
          <slot name="closeIndicator" />
        </span>
        <Icon :icon="X" :size="14" />
      </button>
    </div>
    <div
      v-if="slots.details"
      v-show="isDetailsOpen"
      :id="detailsId"
      ref="details"
      data-toast-details
      class="relative max-h-[min(18rem,55dvh)] overflow-y-auto overscroll-contain border-t border-border"
      :class="props.isGrouped ? 'scroll-py-1 [overflow-anchor:none]' : 'mt-2 pt-2'"
    >
      <slot v-if="isDetailsOpen" name="details" />
    </div>
  </ToastSimple>
</template>
