<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the DiffViewer layout mode. */
export const DiffView = {
  /** Refers to side-by-side columns. */
  Split: 'split',
  /** Refers to a single interleaved column. */
  Unified: 'unified',
} as const;

export type DiffView = (typeof DiffView)[keyof typeof DiffView];

/** Defines which side of a split diff a column renders. */
const DiffSide = {
  /** Refers to the column of the text before. */
  Before: 'before',
  /** Refers to the column of the text after. */
  After: 'after',
} as const;

type DiffSide = (typeof DiffSide)[keyof typeof DiffSide];

/** Defines props for the diff viewer. */
export interface DiffViewerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The original text. */
  readonly before: string;

  /** The modified text. */
  readonly after: string;

  /** The layout. Default `split`. */
  readonly view?: DiffView;

  /** The label of the original text. Default `Before`; rich content goes in the `beforeLabel` slot. */
  readonly beforeLabel?: string | number;

  /** The label of the modified text. Default `After`; rich content goes in the `afterLabel` slot. */
  readonly afterLabel?: string | number;

  /** Shows the header with the labels and the added and removed counts. Default `true`. */
  readonly showStats?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { DiffOp } from './DiffOp';
import { computeDiff, type DiffRow } from './LineDiff';
import { DiffViewerClass } from './DiffViewer.variants';

/** Renders a line-level diff in split or unified columns, without highlighting changes inside a line. */
defineOptions({ name: 'DiffViewer', inheritAttrs: false });

defineSlots<{
  /** The before-label override, when a plain string is not enough. */
  beforeLabel?(): unknown;

  /** The after-label override, when a plain string is not enough. */
  afterLabel?(): unknown;
}>();

/* `before` and `after` are required; their empty defaults keep a missing value from breaking the diff. */
const componentProps = withDefaults(defineProps<DiffViewerProps>(), {
  before: '',
  after: '',
  view: DiffView.Split,
  showStats: true,
});
const props = useLocaleDefaults(componentProps, 'DiffViewer', { beforeLabel: 'Before', afterLabel: 'After' });

const el = useTemplateRef<HTMLDivElement>('el');

/** Represents one line of a split column; a `null` operation fills where the other side has no counterpart. */
interface DiffCell {
  readonly key: number;
  readonly op: DiffOp | null;
  readonly num: number | null;
  readonly text: string;
  readonly rowClass: string;
}

/** Represents one line of the unified column, with both line numbers and its marker. */
interface UnifiedCell {
  readonly key: number;
  readonly op: DiffOp;
  readonly beforeNum: number | null;
  readonly afterNum: number | null;
  readonly sign: string;
  readonly text: string;
  readonly rowClass: string;
}

const rows = computed(() => computeDiff(props.before, props.after));

const stats = computed(() => {
  let added = 0;
  let removed = 0;
  for (const row of rows.value) {
    if (row.op === DiffOp.Added) added += 1;
    if (row.op === DiffOp.Removed) removed += 1;
  }
  return { added, removed };
});

const isSplit = computed(() => props.view === DiffView.Split);

function toCell(row: DiffRow | undefined, index: number, side: DiffSide): DiffCell {
  if (!row) return { key: index, op: null, num: null, text: '', rowClass: '' };
  const isChanged =
    (side === DiffSide.Before && row.op === DiffOp.Removed) || (side === DiffSide.After && row.op === DiffOp.Added);
  const wash = side === DiffSide.Before ? DiffViewerClass.Removed : DiffViewerClass.Added;
  return {
    key: index,
    op: row.op,
    num: side === DiffSide.Before ? row.beforeNum : row.afterNum,
    text: row.text,
    rowClass: cn('flex', isChanged && wash),
  };
}

/** The two split columns; a removed line shares its row with the added line that follows it. */
const splitColumns = computed<ReadonlyArray<{ side: DiffSide; cells: ReadonlyArray<DiffCell> }>>(() => {
  const pairs: Array<{ before?: DiffRow; after?: DiffRow }> = [];
  const source = rows.value;
  for (let i = 0; i < source.length; i++) {
    const row = source[i]!;
    if (row.op === DiffOp.Unchanged) {
      pairs.push({ before: row, after: row });
    } else if (row.op === DiffOp.Removed) {
      const next = source[i + 1];
      if (next && next.op === DiffOp.Added) {
        pairs.push({ before: row, after: next });
        i++;
      } else {
        pairs.push({ before: row });
      }
    } else {
      pairs.push({ after: row });
    }
  }
  return [
    { side: DiffSide.Before, cells: pairs.map((pair, i) => toCell(pair.before, i, DiffSide.Before)) },
    { side: DiffSide.After, cells: pairs.map((pair, i) => toCell(pair.after, i, DiffSide.After)) },
  ];
});

const unifiedRows = computed<ReadonlyArray<UnifiedCell>>(() =>
  rows.value.map((row, i) => ({
    key: i,
    op: row.op,
    beforeNum: row.beforeNum,
    afterNum: row.afterNum,
    sign: row.op === DiffOp.Added ? '+' : row.op === DiffOp.Removed ? '−' : ' ',
    text: row.text,
    rowClass: cn(
      'flex',
      row.op === DiffOp.Added && DiffViewerClass.Added,
      row.op === DiffOp.Removed && DiffViewerClass.Removed,
    ),
  })),
);

const { classes, rest } = useRootAttrs(() => DiffViewerClass.Root);

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <div v-if="props.showStats" :class="DiffViewerClass.Header">
      <div class="text-muted-foreground">
        <slot name="beforeLabel">{{ props.beforeLabel }}</slot> →
        <slot name="afterLabel">{{ props.afterLabel }}</slot>
      </div>
      <div class="flex items-center gap-3">
        <span class="font-medium text-success-soft-foreground">+{{ stats.added }}</span>
        <span class="font-medium text-destructive-soft-foreground">−{{ stats.removed }}</span>
      </div>
    </div>

    <div v-if="isSplit" class="grid grid-cols-2 divide-x divide-border">
      <div v-for="column in splitColumns" :key="column.side" class="overflow-x-auto">
        <template v-for="cell in column.cells" :key="cell.key">
          <div v-if="cell.op === null" class="flex bg-muted/30">
            <span class="select-none w-10 shrink-0 px-2 py-0.5 text-end text-muted-foreground">·</span>
            <span :class="DiffViewerClass.Text">&nbsp;</span>
          </div>
          <div v-else :data-state="cell.op" :class="cell.rowClass">
            <span :class="DiffViewerClass.Number">{{ cell.num ?? '' }}</span>
            <span :class="DiffViewerClass.Text">{{ cell.text || ' ' }}</span>
          </div>
        </template>
      </div>
    </div>

    <div v-else class="overflow-x-auto">
      <div v-for="row in unifiedRows" :key="row.key" :data-state="row.op" :class="row.rowClass">
        <span :class="DiffViewerClass.Number">{{ row.beforeNum ?? '' }}</span>
        <span :class="DiffViewerClass.Number">{{ row.afterNum ?? '' }}</span>
        <span class="w-5 shrink-0 px-1 py-0.5 text-center text-muted-foreground">{{ row.sign }}</span>
        <span :class="DiffViewerClass.Text">{{ row.text || ' ' }}</span>
      </div>
    </div>
  </div>
</template>
