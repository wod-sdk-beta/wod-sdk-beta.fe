<script lang="ts">
import type { PickerOption } from '../PickerOption';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the dual-list transfer picker; `TOption` is the caller's own option type, for the slot. */
export interface TransferPickerProps<
  T,
  TOption extends PickerOption<T> = PickerOption<T>,
> extends /* @vue-ignore */ NativeHostAttributes {
  /** Every option, in the order the available list shows them. */
  readonly options: ReadonlyArray<TOption & PickerOption<T>>;

  /** The values in the selected list, controlled. The `v-model` binding target. */
  readonly modelValue?: ReadonlyArray<T>;

  /** The initial values when uncontrolled. */
  readonly defaultValue?: ReadonlyArray<T>;

  /** The available list's heading. Default `"Available"`, localized. */
  readonly sourceLabel?: string;

  /** The selected list's heading. Default `"Selected"`, localized. */
  readonly targetLabel?: string;

  /** Whether each list has a search box. Default `false`. */
  readonly isSearchable?: boolean;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the values submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** The group's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The name submitted with the form, once per selected value. */
  readonly name?: string;

  /** Writes a value for the form. Default `String(value)`. */
  readonly serializeValue?: (value: T) => string;
}

/** Defines the two lists. */
export const TransferSide = {
  /** Refers to the options left to pick. */
  Source: 'source',
  /** Refers to the picked options. */
  Target: 'target',
} as const;

export type TransferSide = (typeof TransferSide)[keyof typeof TransferSide];
</script>

<script setup lang="ts" generic="T, TOption extends PickerOption<T> = PickerOption<T>">
import { computed, shallowReactive, shallowRef, useTemplateRef } from 'vue';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-vue-next';
import { ButtonType } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import type { IconAdapter } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';
import { useControlled } from '../../../foundation/state';
import { FocusRing, Size, useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { ListboxPicker, ListboxPickerEmpty, ListboxPickerItem } from '../listboxPicker';
import { OptionSearchExtensions } from '../OptionSearchExtensions';
import PickerOptionContent from '../PickerOptionContent.vue';
import { PickerOptionExtensions } from '../PickerOptionExtensions';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import SearchInput from '../searchInput/SearchInput.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';

type Option = TOption & PickerOption<T>;

/** Renders two lists, the available options and the selected ones, with buttons that move options across. */
defineOptions({ name: 'TransferPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<TransferPickerProps<T, TOption>>(), {
  isSearchable: false,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(componentProps, 'TransferPicker', {
  sourceLabel: 'Available',
  targetLabel: 'Selected',
});

const emit = defineEmits<{
  /** Fires when the reader moves options across, with the selected values in their order: the `v-model` half. */
  'update:modelValue': [values: ReadonlyArray<T>];
}>();

defineSlots<{
  /** Replaces the content of an option's row in either list. */
  option?(props: { option: TOption; side: TransferSide }): unknown;
}>();

const control = useFieldControl(props, { owned: ['form'], isHost: true, hasReadOnlyHint: true });
const { classes } = useRootAttrs(
  () => 'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2 readonly:text-muted-foreground',
);
const locale = useLocale();

const controlled = useControlled<ReadonlyArray<T>>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? [],
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

/** What each list holds: the options left in their order, and the picked ones in the value's order. */
const listed = computed<Record<TransferSide, ReadonlyArray<Option>>>(() => {
  const byValue = new Map(props.options.map((option) => [option.value, option]));
  const picked = new Set(value.value);
  return {
    source: props.options.filter((option) => !picked.has(option.value)),
    target: value.value.flatMap((entry) => byValue.get(entry) ?? []),
  };
});

const serialize = (entry: T): string => props.serializeValue?.(entry) ?? String(entry);

const queries = shallowReactive<Record<TransferSide, string>>({ source: '', target: '' });
const checked = shallowReactive<Record<TransferSide, ReadonlyArray<T>>>({ source: [], target: [] });

const visible = computed<Record<TransferSide, ReadonlyArray<Option>>>(() => ({
  source: OptionSearchExtensions.filter(listed.value.source, queries.source, locale.locale.value),
  target: OptionSearchExtensions.filter(listed.value.target, queries.target, locale.locale.value),
}));

/** Returns the values a button would move: a list's visible, enabled options, or the checked ones among them. */
function movable(side: TransferSide, isAll: boolean): ReadonlyArray<T> {
  const ticked = new Set(checked[side]);
  return visible.value[side]
    .filter((option) => !option.isDisabled && (isAll || ticked.has(option.value)))
    .map((option) => option.value);
}

/** Moves values out of a list: picked ones go to the end of the selected list. */
function move(from: TransferSide, values: ReadonlyArray<T>): void {
  if (control.isInactive || values.length === 0) return;
  const moving = new Set(values);
  const stays = (entry: T): boolean => !moving.has(entry);
  controlled.setValue(from === TransferSide.Source ? [...value.value, ...values] : value.value.filter(stays));
  checked[from] = checked[from].filter(stays);
}

const headingIds: Record<TransferSide, string> = { source: useId('transfer-source'), target: useId('transfer-target') };
const sides = computed(() => [
  { side: TransferSide.Source, label: props.sourceLabel, headingId: headingIds.source },
  { side: TransferSide.Target, label: props.targetLabel, headingId: headingIds.target },
]);

/** Defines one button between the lists. */
interface MoveButton {
  readonly label: string;
  readonly icon: IconAdapter;
  readonly from: TransferSide;
  readonly values: ReadonlyArray<T>;
}

const moveButtons = computed<ReadonlyArray<MoveButton>>(() => {
  const { Source, Target } = TransferSide;
  return [
    {
      label: locale.t('TransferPicker.addChecked', undefined, 'Add checked'),
      icon: ChevronRight,
      from: Source,
      values: movable(Source, false),
    },
    {
      label: locale.t('TransferPicker.addAll', undefined, 'Add all'),
      icon: ChevronsRight,
      from: Source,
      values: movable(Source, true),
    },
    {
      label: locale.t('TransferPicker.removeChecked', undefined, 'Remove checked'),
      icon: ChevronLeft,
      from: Target,
      values: movable(Target, false),
    },
    {
      label: locale.t('TransferPicker.removeAll', undefined, 'Remove all'),
      icon: ChevronsLeft,
      from: Target,
      values: movable(Target, true),
    },
  ];
});

/** The label of the move button that holds the focus: one that runs out is only marked disabled, and keeps it. */
const focusedButton = shallowRef<string | null>(null);

const searchLabel = computed(() => locale.t('TransferPicker.search', undefined, 'Filter'));

/** Returns the `checked/total` count of a list's heading. */
const tally = (side: TransferSide): string =>
  locale.t(
    'TransferPicker.count',
    { checked: checked[side].length, total: listed.value[side].length },
    '{checked}/{total}',
  );

const emptyText = (side: TransferSide): string =>
  queries[side].trim()
    ? locale.t('TransferPicker.noMatches', undefined, 'No matches')
    : locale.t('TransferPicker.empty', undefined, 'Nothing here');

const formInput = useTemplateRef<FormElementHandle>('formInput');
useNativeFormReset(formInput, () => {
  controlled.reset();
  for (const side of Object.values(TransferSide)) {
    queries[side] = '';
    checked[side] = [];
  }
});
</script>

<template>
  <div
    :id="control.id"
    role="group"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :data-invalid="control.isInvalid || undefined"
    :data-readonly="Boolean(control.readOnlyHintId) || undefined"
    v-bind="control.passthroughAttrs"
    :class="classes"
  >
    <template v-for="(panel, position) in sides" :key="panel.side">
      <div v-if="position === 1" class="flex flex-col items-center justify-center gap-1.5">
        <button
          v-for="button in moveButtons"
          :key="button.label"
          :type="ButtonType.Button"
          :class="[
            'grid size-8 place-items-center rounded-md border border-border bg-background text-muted-foreground',
            'transition-colors hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
            'disabled:pointer-events-none disabled:opacity-40',
            'aria-disabled:pointer-events-none aria-disabled:opacity-40',
            FocusRing.Ring,
          ]"
          :aria-label="button.label"
          :disabled="control.isInactive || (button.values.length === 0 && focusedButton !== button.label)"
          :aria-disabled="button.values.length === 0 || undefined"
          @focus="focusedButton = button.label"
          @blur="focusedButton = null"
          @click="move(button.from, button.values)"
        >
          <component :is="button.icon" class="size-4 rtl:-scale-x-100" />
        </button>
      </div>
      <section class="flex min-w-0 flex-col gap-1.5 rounded-md border border-border p-2" :data-side="panel.side">
        <div class="flex items-center justify-between gap-2 px-1 text-sm">
          <span :id="panel.headingId" class="font-medium">{{ panel.label }}</span>
          <span class="text-xs text-muted-foreground tabular-nums" aria-hidden="true">{{ tally(panel.side) }}</span>
        </div>
        <!-- A search changes nothing, so a read-only picker keeps it. -->
        <SearchInput
          v-if="props.isSearchable"
          v-model="queries[panel.side]"
          :size="Size.Sm"
          :aria-label="`${searchLabel} ${panel.label}`"
          :placeholder="searchLabel"
          :is-disabled="control.isDisabled"
          :is-read-only="false"
        />
        <ListboxPicker
          is-multiple
          :is-disabled="control.isDisabled"
          :is-read-only="control.isReadOnly"
          :model-value="checked[panel.side]"
          :aria-labelledby="panel.headingId"
          class="h-56 overflow-y-auto"
          @update:model-value="checked[panel.side] = $event as ReadonlyArray<T>"
        >
          <ListboxPickerItem
            v-for="(option, index) in visible[panel.side]"
            :key="PickerOptionExtensions.keyOf(option, index)"
            :value="option.value"
            :is-disabled="option.isDisabled"
            @dblclick="move(panel.side, option.isDisabled ? [] : [option.value])"
          >
            <slot name="option" :option="option" :side="panel.side">
              <PickerOptionContent :option="option" class="[&_[data-option-text]]:truncate" />
            </slot>
          </ListboxPickerItem>
          <ListboxPickerEmpty v-if="visible[panel.side].length === 0">{{ emptyText(panel.side) }}</ListboxPickerEmpty>
        </ListboxPicker>
      </section>
    </template>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="value.map(serialize)" />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
  </div>
</template>
