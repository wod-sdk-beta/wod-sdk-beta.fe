<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Density, Radius } from '../../../foundation/styles';
import { Breakpoint } from '../../../foundation/device';
import { TablePhoneLayout, TableRole } from './TableContext';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the table root. */
export interface TableProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether every second body row is shaded. Default `false`. */
  readonly isStriped?: boolean;

  /** Whether the hovered body row lights up. Default `false`. */
  readonly isHoverable?: boolean;

  /** The cell spacing. Default `comfortable`. */
  readonly density?: Density;

  /** Whether the table drops its scroll wrapper and frame. Default `false`. */
  readonly isBare?: boolean;

  /** The corner radius of the scroll wrapper, ignored when `isBare`. Default `md`. */
  readonly radius?: Exclude<Radius, typeof Radius.Full>;

  /** Classes for the scroll wrapper, ignored when `isBare`; a fallthrough `class` lands on the `<table>`. */
  readonly containerClass?: HTMLAttributes['class'];

  /** Pins the header while the body scrolls in the wrapper, or in a scrolling ancestor when `isBare`. */
  readonly hasStickyHeader?: boolean;

  /** The layout below `stackBreakpoint`: `stack`, a card per row, or `scroll`, sideways. Default `stack`. */
  readonly phoneLayout?: TablePhoneLayout;

  /** Rows stack into cards below this breakpoint. Default `md`. */
  readonly stackBreakpoint?: Breakpoint;
}

/** The direct children of `parent` with one of `tags` — never a nested table's parts. */
function childrenOf(parent: Element, tags: ReadonlyArray<string>): Array<Element> {
  return [...parent.children].filter((child) => tags.includes(child.tagName));
}

function spanOf(cell: Element): number {
  return Math.max(1, Number(cell.getAttribute('colspan')) || 1);
}

/** The header text a body cell's label repeats: the last header row, one entry per spanned column. */
function headerLabels(table: Element): Array<string> {
  const row = childrenOf(table, ['THEAD'])
    .flatMap((head) => childrenOf(head, ['TR']))
    .at(-1);
  if (!row) return [];
  return childrenOf(row, ['TH', 'TD']).flatMap((cell) => {
    const text = (cell.textContent ?? '').replace(/\s+/g, ' ').trim();
    return Array.from({ length: spanOf(cell) }, () => text);
  });
}

/** Writes each body and footer cell's `data-label` from its header, leaving fixed and spanning cells without one. */
function syncCellLabels(table: Element): void {
  const labels = headerLabels(table);
  const rows = childrenOf(table, ['TBODY', 'TFOOT']).flatMap((section) => childrenOf(section, ['TR']));
  for (const row of rows) {
    let column = 0;
    for (const cell of childrenOf(row, ['TD', 'TH'])) {
      const span = spanOf(cell);
      if (!cell.hasAttribute('data-fixed-label')) {
        const label = span === 1 ? (labels[column] ?? '') : '';
        if (!label) cell.removeAttribute('data-label');
        else if (cell.getAttribute('data-label') !== label) cell.setAttribute('data-label', label);
      }
      column += span;
    }
  }
}

/** @internal The table parts whose child list decides which header a cell sits under. */
const StructureTags: ReadonlySet<string> = new Set(['TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR']);

/** Whether a mutation can change a cell's label: a change of rows or cells, or any change inside a head. */
function canChangeLabels({ type, target }: MutationRecord): boolean {
  const element = target.nodeType === Node.ELEMENT_NODE ? (target as Element) : target.parentElement;
  if (!element) return false;
  return (type === 'childList' && StructureTags.has(element.tagName)) || element.closest('thead') !== null;
}
</script>

<script setup lang="ts">
import { computed, onMounted, provide, useTemplateRef, watch } from 'vue';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { useMutationObserver } from '../../../foundation/observers';
import { TableKey, stackAttribute, stackRole, type TableContextValue } from './TableContext';
import { StackedWrapperClass, TableRootClass, WrapperClass, WrapperRadius } from './Table.variants';

/** Renders the table root and its scroll wrapper, sharing density and striping with its parts. */
defineOptions({ name: 'Table', inheritAttrs: false });

/** The table sections. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<TableProps>(), {
  isStriped: false,
  isHoverable: false,
  density: Density.Comfortable,
  isBare: false,
  radius: Radius.Md,
  containerClass: undefined,
  hasStickyHeader: false,
  phoneLayout: TablePhoneLayout.Stack,
  stackBreakpoint: Breakpoint.Md,
});

const el = useTemplateRef<HTMLTableElement>('el');

/* Live getters, so a density change on the root reaches every mounted cell. */
const context: TableContextValue = {
  get isStriped() {
    return props.isStriped;
  },
  get isHoverable() {
    return props.isHoverable;
  },
  get density() {
    return props.density;
  },
  get hasStickyHeader() {
    return props.hasStickyHeader;
  },
  get phoneLayout() {
    return props.phoneLayout;
  },
  get stackBreakpoint() {
    return props.stackBreakpoint;
  },
};
provide<TableContextValue>(TableKey, context);

const stack = computed(() => stackAttribute(context));

const { classes, rest } = useRootAttrs(() => TableRootClass);

const containerClasses = computed(() =>
  cn(WrapperClass, WrapperRadius[props.radius], StackedWrapperClass, props.containerClass),
);

function syncLabels(): void {
  if (el.value && stack.value !== undefined) syncCellLabels(el.value);
}

/* Cell labels follow the header. A cell's own content changes no label, so it walks nothing. */
useMutationObserver(
  () => (stack.value === undefined ? null : el.value),
  (records) => {
    if (records.some(canChangeLabels)) syncLabels();
  },
  { childList: true, subtree: true, characterData: true },
);

onMounted(syncLabels);
watch([stack, () => props.isBare], syncLabels, { flush: 'post' });

defineExpose({ el });
</script>

<template>
  <table
    v-if="props.isBare"
    ref="el"
    :role="stackRole(context, TableRole.Table)"
    :data-stack="stack"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </table>
  <div v-else :data-stack="stack" :class="containerClasses">
    <table ref="el" :role="stackRole(context, TableRole.Table)" :data-stack="stack" v-bind="rest" :class="classes">
      <slot />
    </table>
  </div>
</template>
