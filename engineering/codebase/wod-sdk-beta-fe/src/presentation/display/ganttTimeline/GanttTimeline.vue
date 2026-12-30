<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import { addDays } from '../../../foundation/datetime/TemporalExtensions';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines one task of the chart, a span of whole days. */
export interface GanttTimelineTask {
  /** The task's identity, which dependencies name. */
  readonly id: string;

  /** The row label; the `task` slot takes rich content. */
  readonly label: string | number;

  /** The task's first day. */
  readonly start: Temporal.PlainDate;

  /** The task's last day. */
  readonly end: Temporal.PlainDate;

  /** The CSS color of the bar; the theme's primary when omitted. */
  readonly color?: string;

  /** The share done, 0 to 1, which fills the bar from its start. */
  readonly progress?: number;
}

/** Defines an arrow from one task's end to another's start. */
export interface GanttTimelineDependency {
  /** The id of the task the arrow leaves. */
  readonly from: string;

  /** The id of the task the arrow reaches. */
  readonly to: string;
}

/** Defines a dated marker. */
export interface GanttTimelineMilestone {
  /** The milestone's identity. */
  readonly id: string;

  /** The name of the marker, which draws no text. */
  readonly label: string | number;

  /** The day the marker sits on. */
  readonly date: Temporal.PlainDate;
}

/** Defines props for the Gantt chart. */
export interface GanttTimelineProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The tasks, one per row. */
  readonly tasks: ReadonlyArray<GanttTimelineTask>;

  /** The arrows between tasks. */
  readonly dependencies?: ReadonlyArray<GanttTimelineDependency>;

  /** The dated markers. */
  readonly milestones?: ReadonlyArray<GanttTimelineMilestone>;

  /** The first day drawn. Default the earliest task start, else today. */
  readonly from?: Temporal.PlainDate;

  /** The last day drawn. Default the latest task end, else the first day. */
  readonly to?: Temporal.PlainDate;

  /** The width of one day (px). Default 40. */
  readonly cellWidth?: number;

  /** The height of one row (px). Default 36. */
  readonly rowHeight?: number;

  /** The width of the label column (px). Default 200. */
  readonly labelWidth?: number;

  /** Shades the weekends. Default `true`. */
  readonly hasWeekends?: boolean;
}

/** The room a bar leaves free at each end (px). */
const BarGapPx = 4;

/** The date format of a month's header. */
const MonthFormat: Intl.DateTimeFormatOptions = { month: 'short', year: '2-digit' };

/** @internal Returns the earlier of two dates. */
function minDate(a: Temporal.PlainDate, b: Temporal.PlainDate): Temporal.PlainDate {
  return Temporal.PlainDate.compare(a, b) <= 0 ? a : b;
}

/** @internal Returns the later of two dates. */
function maxDate(a: Temporal.PlainDate, b: Temporal.PlainDate): Temporal.PlainDate {
  return Temporal.PlainDate.compare(a, b) >= 0 ? a : b;
}

/** @internal Yields each day from `from` to `to`. */
function* eachDay(from: Temporal.PlainDate, to: Temporal.PlainDate): Generator<Temporal.PlainDate> {
  let cur = from;
  while (Temporal.PlainDate.compare(cur, to) <= 0) {
    yield cur;
    cur = addDays(cur, 1);
  }
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type CSSProperties, type StyleValue } from 'vue';
import { daysBetween, isWeekend } from '../../../foundation/datetime/TemporalExtensions';
import { formatDay, useLocale } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useRootAttrs } from '../../../foundation/styles';
import { colorBlockStyle } from '../TimeBlockStyles';
import { useToday } from '../../../foundation/datetime/hooks/UseMinuteClock';
import {
  GanttTimelineRootClass,
  ganttBarClass,
  ganttGridlineClass,
  ganttHeaderCellClass,
} from './GanttTimeline.variants';

/** Renders a label column beside a day-scaled timeline of task bars, dependency arrows, milestones and today. */
defineOptions({ name: 'GanttTimeline', inheritAttrs: false });

const props = withDefaults(defineProps<GanttTimelineProps>(), {
  // A default keeps an absent or not yet loaded value out of the reads below.
  tasks: () => [],
  dependencies: () => [],
  milestones: () => [],
  from: undefined,
  to: undefined,
  cellWidth: 40,
  rowHeight: 36,
  labelWidth: 200,
  hasWeekends: true,
});

const emit = defineEmits<{
  /** Fires when a task bar is clicked. */
  'task-click': [task: GanttTimelineTask];
}>();

defineSlots<{
  /** Overrides a task's label, in both the label column and the bar. */
  task?(props: { task: GanttTimelineTask }): unknown;
}>();

/** @internal One dependency arrow as SVG geometry. */
interface DependencyArrow {
  readonly key: number;
  readonly path: string;
  readonly points: string;
}

/** @internal One row of the chart; a task with no day inside the range has no bar. */
interface TaskRow {
  readonly task: GanttTimelineTask;
  readonly barStyle: CSSProperties | undefined;
  /** The fill of the days done inside the range; none where no such day is drawn. */
  readonly progressStyle: CSSProperties | undefined;
}

const locale = useLocale();
const today = useToday();
const { classes, rest } = useRootAttrs(() => GanttTimelineRootClass);
const root = useTemplateRef<HTMLDivElement>('root');

const range = computed(() => {
  const [first, ...others] = props.tasks;
  const earliest = first && others.map((t) => t.start).reduce(minDate, first.start);
  const latest = first && others.map((t) => t.end).reduce(maxDate, first.end);
  const from = props.from ?? earliest ?? props.to ?? today.value;
  const to = maxDate(from, props.to ?? latest ?? from);
  return { from, to, totalDays: daysBetween(from, to) + 1 };
});

const rangeFrom = computed(() => range.value.from);
const totalDays = computed(() => range.value.totalDays);

const headerDates = computed(() => Array.from(eachDay(range.value.from, range.value.to)));
const todayOffset = computed(() => daysBetween(rangeFrom.value, today.value));
const todayInRange = computed(() => todayOffset.value >= 0 && todayOffset.value < totalDays.value);

const taskIndex = computed(() => new Map(props.tasks.map((t, i) => [t.id, i])));

const timelineWidth = computed(() => totalDays.value * props.cellWidth);

const labelColumnStyle = computed<StyleValue>(() => ({ width: `${props.labelWidth}px` }));
const rowStyle = computed<StyleValue>(() => ({ height: `${props.rowHeight}px` }));
const cellStyle = computed<StyleValue>(() => ({ width: `${props.cellWidth}px` }));
const timelineStyle = computed<StyleValue>(() => ({ width: `${timelineWidth.value}px` }));
const overlayStyle = computed<StyleValue>(() => ({
  top: `${props.rowHeight}px`,
  width: `${timelineWidth.value}px`,
  height: `${props.tasks.length * props.rowHeight}px`,
}));

const rows = computed(() =>
  props.tasks.map((task): TaskRow => {
    const offset = daysBetween(rangeFrom.value, task.start);
    const length = Math.max(1, daysBetween(task.start, task.end) + 1);
    const first = Math.max(0, offset);
    const drawn = Math.min(totalDays.value, offset + length) - first;
    if (drawn <= 0) return { task, barStyle: undefined, progressStyle: undefined };
    const done = NumberExtensions.clamp(offset + (task.progress ?? 0) * length - first, 0, drawn);
    return {
      task,
      barStyle: {
        insetInlineStart: `${first * props.cellWidth + BarGapPx}px`,
        width: `${drawn * props.cellWidth - 2 * BarGapPx}px`,
        ...colorBlockStyle(task.color),
      },
      progressStyle: done > 0 ? { width: `${(done / drawn) * 100}%` } : undefined,
    };
  }),
);

const dependencyArrows = computed<ReadonlyArray<DependencyArrow>>(() => {
  const arrows: Array<DependencyArrow> = [];
  props.dependencies.forEach((dep, i) => {
    const fromIdx = taskIndex.value.get(dep.from);
    const toIdx = taskIndex.value.get(dep.to);
    if (fromIdx === undefined || toIdx === undefined) return;
    const fromTask = props.tasks[fromIdx]!;
    const toTask = props.tasks[toIdx]!;
    const fromX = (daysBetween(rangeFrom.value, fromTask.end) + 1) * props.cellWidth;
    const fromY = fromIdx * props.rowHeight + props.rowHeight / 2;
    const toX = daysBetween(rangeFrom.value, toTask.start) * props.cellWidth;
    const toY = toIdx * props.rowHeight + props.rowHeight / 2;
    const midX = Math.max(fromX + 8, (fromX + toX) / 2);
    arrows.push({
      key: i,
      path: `M ${fromX} ${fromY} L ${midX} ${fromY} L ${midX} ${toY} L ${toX - 4} ${toY}`,
      points: `${toX - 4},${toY - 3} ${toX - 4},${toY + 3} ${toX},${toY}`,
    });
  });
  return arrows;
});

const todayX = computed(() => todayOffset.value * props.cellWidth + props.cellWidth / 2);
const todayY2 = computed(() => props.tasks.length * props.rowHeight);

/** Checks whether a day is drawn shaded as a weekend. */
function isShaded(d: Temporal.PlainDate): boolean {
  return props.hasWeekends && isWeekend(d);
}

function monthLabel(d: Temporal.PlainDate): string {
  return formatDay(d, locale.locale.value, MonthFormat);
}

function taskLabel(task: GanttTimelineTask): string {
  const days = [task.start, task.end].map((d) => d.toLocaleString(locale.locale.value));
  return `${task.label}: ${days.join(' – ')}`;
}

function milestonePoints(m: GanttTimelineMilestone): string {
  const x = daysBetween(rangeFrom.value, m.date) * props.cellWidth + props.cellWidth / 2;
  return `${x},2 ${x + 6},10 ${x},18 ${x - 6},10`;
}

defineExpose({ el: root });
</script>

<template>
  <div
    ref="root"
    role="group"
    :aria-label="locale.t('GanttTimeline.ganttTimelineChart', undefined, 'Gantt chart')"
    :class="classes"
    v-bind="rest"
  >
    <div class="flex">
      <!-- Label column -->
      <div class="shrink-0 border-e border-border bg-muted/30" :style="labelColumnStyle">
        <div class="border-b border-border px-3 py-2 text-xs font-medium text-muted-foreground" :style="rowStyle">
          {{ locale.t('GanttTimeline.task', undefined, 'Task') }}
        </div>
        <div
          v-for="task in tasks"
          :key="task.id"
          class="flex items-center border-b border-border px-3 text-xs last:border-b-0"
          :style="rowStyle"
        >
          <span class="truncate font-medium">
            <slot name="task" :task="task">{{ task.label }}</slot>
          </span>
        </div>
      </div>
      <!-- Timeline -->
      <div class="relative flex-1 overflow-x-auto" style="min-width: 0">
        <div :style="timelineStyle">
          <!-- Header -->
          <div class="flex border-b border-border" :style="rowStyle">
            <div
              v-for="(d, index) in headerDates"
              :key="d.toString()"
              :class="ganttHeaderCellClass(isShaded(d), d.day === 1)"
              :style="cellStyle"
            >
              <div
                v-if="d.day === 1 || index === 0"
                class="truncate border-b border-border bg-muted px-px text-center font-medium leading-[15px] text-muted-foreground"
              >
                {{ monthLabel(d) }}
              </div>
              <div class="px-1 py-0.5 text-center text-muted-foreground">{{ d.day }}</div>
            </div>
          </div>
          <!-- Rows, over one layer of day gridlines and weekend shading -->
          <div class="relative">
            <div aria-hidden="true" class="absolute inset-0 flex pointer-events-none">
              <div
                v-for="d in headerDates"
                :key="d.toString()"
                :style="cellStyle"
                :class="ganttGridlineClass(isShaded(d))"
              />
            </div>
            <div
              v-for="{ task, barStyle, progressStyle } in rows"
              :key="task.id"
              class="relative border-b border-border last:border-b-0"
              :style="rowStyle"
            >
              <button
                v-if="barStyle"
                type="button"
                :aria-label="taskLabel(task)"
                :style="barStyle"
                :class="ganttBarClass(!!task.color)"
                @click="emit('task-click', task)"
              >
                <!-- Progress fill -->
                <div
                  v-if="progressStyle"
                  aria-hidden="true"
                  class="absolute inset-y-0 start-0 bg-foreground/20"
                  :style="progressStyle"
                />
                <span class="relative inline-flex h-full items-center truncate">
                  <slot name="task" :task="task">{{ task.label }}</slot>
                </span>
              </button>
            </div>
          </div>
        </div>
        <!-- Dependency arrows, milestones and the today line; mirrored as a whole when days run right to left -->
        <svg class="pointer-events-none absolute start-0 rtl:-scale-x-100" :style="overlayStyle">
          <g v-for="arrow in dependencyArrows" :key="arrow.key">
            <path :d="arrow.path" fill="none" stroke="currentColor" :stroke-width="1" class="text-border-strong" />
            <polygon :points="arrow.points" class="fill-border-strong" />
          </g>
          <g v-for="m in milestones" :key="m.id">
            <polygon :points="milestonePoints(m)" class="fill-warning stroke-warning-foreground" :stroke-width="1">
              <title>{{ m.label }}</title>
            </polygon>
          </g>
          <line
            v-if="todayInRange"
            :x1="todayX"
            :x2="todayX"
            :y1="0"
            :y2="todayY2"
            class="stroke-primary"
            :stroke-width="1.5"
            stroke-dasharray="4 3"
          />
        </svg>
      </div>
    </div>
  </div>
</template>
