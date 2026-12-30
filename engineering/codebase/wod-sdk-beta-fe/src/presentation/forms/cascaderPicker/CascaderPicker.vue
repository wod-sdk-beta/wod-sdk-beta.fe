<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { PickerOptionNode } from '../PickerOption';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the cascading-columns picker. */
export interface CascaderPickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The first column's options. One with children opens another column and cannot be picked itself. */
  readonly options: ReadonlyArray<PickerOptionNode>;

  /** The picked path of values, root first, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: ReadonlyArray<string> | null;

  /** The initial path when uncontrolled. */
  readonly defaultValue?: ReadonlyArray<string> | null;

  /** The trigger text with nothing picked. Default `"Pick an option"`, localized. */
  readonly placeholder?: string;

  /** The joiner between path labels on the trigger. Default `" / "`. */
  readonly separator?: string;

  /** The trigger size. Default `md`. */
  readonly size?: InputSize;

  /** The trigger's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's state. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** Whether a × button over the trigger sets the value back to `null`. Default `false`. */
  readonly isClearable?: boolean;

  /** The × button's accessible name. Default `"Clear selection"`, localized. */
  readonly clearLabel?: string;

  /** The hidden input name; each path value ships as its own entry, root first. */
  readonly name?: string;
}

/** Returns the options along a path, up to the first value no option matches. */
function resolvePath(
  options: ReadonlyArray<PickerOptionNode>,
  path: ReadonlyArray<string>,
): ReadonlyArray<PickerOptionNode> {
  const resolved: Array<PickerOptionNode> = [];
  let level: ReadonlyArray<PickerOptionNode> = options;
  for (const value of path) {
    const option = level.find((candidate) => candidate.value === value);
    if (!option) break;
    resolved.push(option);
    level = option.children ?? [];
  }
  return resolved;
}
</script>

<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { ChevronDown, ChevronRight } from 'lucide-vue-next';
import { Key, KeyExtensions, isRightToLeft } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { Placement } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { cn } from '../../../foundation/styles';
import { Popover, PopoverContent } from '../../overlays';
import HiddenFormInput from '../HiddenFormInput.vue';
import PickerOptionContent from '../PickerOptionContent.vue';
import { PickerOptionExtensions } from '../PickerOptionExtensions';
import PickerTrigger from '../PickerTrigger.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';

/** Renders a trigger that opens columns side by side, one per level, and shows the picked path. */
defineOptions({ name: 'CascaderPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<CascaderPickerProps>(), {
  separator: ' / ',
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  isClearable: false,
});
const props = useLocaleDefaults(componentProps, 'CascaderPicker', { placeholder: 'Pick an option' });

const emit = defineEmits<{
  /** Fires when the reader picks a leaf, with its path root first, or clears it to `null`: the `v-model` half. */
  'update:modelValue': [path: ReadonlyArray<string> | null];
}>();

const control = useFieldControl(props, { owned: ['form'], hasReadOnlyHint: true });
const baseId = useId('cascader');

const controlled = useControlled<ReadonlyArray<string> | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

/** Whether no path is picked. */
const isEmpty = computed(() => !value.value?.length);

const open = shallowRef(false);
const columnsEl = useTemplateRef<HTMLElement>('columnsEl');

/** The path the reader is browsing, which starts at the picked one on every opening. */
const browsePath = shallowRef<ReadonlyArray<string>>([]);
watch(open, (isOpen) => {
  if (isOpen) browsePath.value = resolvePath(props.options, value.value ?? []).map((option) => option.value);
});

const browsed = computed(() => resolvePath(props.options, browsePath.value));

/** The visible columns: the roots, then the children of every browsed branch. */
const columns = computed(() => {
  const list: Array<ReadonlyArray<PickerOptionNode>> = [props.options];
  for (const option of browsed.value) {
    if (!PickerOptionExtensions.isBranch(option)) break;
    list.push(option.children!);
  }
  return list;
});

/** Returns the option of a column that Tab reaches: the browsed one, else the first enabled. */
function tabStop(column: number): string | undefined {
  const onPath = browsed.value[column]?.value;
  if (onPath !== undefined) return onPath;
  return columns.value[column]?.find((option) => !option.isDisabled)?.value;
}

function optionId(column: number, option: PickerOptionNode): string {
  return `${baseId}-${column}-${option.value}`;
}

async function focusOption(column: number, value: string | undefined): Promise<void> {
  await nextTick();
  if (value === undefined) return;
  const option = columns.value[column]?.find((candidate) => candidate.value === value);
  if (option) columnsEl.value?.ownerDocument.getElementById(optionId(column, option))?.focus();
}

/** Opens a branch's column, or picks a leaf and closes. */
function activate(column: number, option: PickerOptionNode, isKeyboard: boolean): void {
  if (option.isDisabled || control.isInactive) return;
  const path = [...browsePath.value.slice(0, column), option.value];
  browsePath.value = path;
  if (PickerOptionExtensions.isBranch(option)) {
    if (isKeyboard) void focusOption(column + 1, tabStop(column + 1));
    return;
  }
  controlled.setValue(path);
  open.value = false;
}

/** Walks a column, opens the next level, or goes back to the one before. */
function onOptionKeydown(event: KeyboardEvent, column: number, option: PickerOptionNode): void {
  const siblings = columns.value[column]!.filter((candidate) => !candidate.isDisabled);
  const position = siblings.findIndex((candidate) => candidate.value === option.value);
  const inline = KeyExtensions.inlineKeys(isRightToLeft(columnsEl.value));
  let target: string | undefined;
  if (event.key === Key.ArrowDown) target = siblings[Math.min(siblings.length - 1, position + 1)]?.value;
  else if (event.key === Key.ArrowUp) target = siblings[Math.max(0, position - 1)]?.value;
  else if (event.key === Key.Home) target = siblings[0]?.value;
  else if (event.key === Key.End) target = siblings.at(-1)?.value;
  else if (
    KeyExtensions.isActivation(event) ||
    (event.key === inline.next && PickerOptionExtensions.isBranch(option))
  ) {
    event.preventDefault();
    activate(column, option, true);
    return;
  } else if (event.key === inline.previous && column > 0) {
    event.preventDefault();
    browsePath.value = browsePath.value.slice(0, column);
    void focusOption(column - 1, browsePath.value[column - 1]);
    return;
  } else return;
  event.preventDefault();
  void focusOption(column, target);
}

const picked = computed(() => resolvePath(props.options, value.value ?? []));
const displayText = computed(() => {
  if (!value.value?.length) return props.placeholder;
  return picked.value.length === value.value.length
    ? picked.value.map((option) => option.label).join(props.separator)
    : value.value.join(props.separator);
});

/** Returns a column's `aria-label`: the branch it lists, or the picker's for the first, unless a label names it. */
function columnName(column: number): string | undefined {
  if (column === 0) return control.ariaLabel ?? (control.labelledBy ? undefined : props.placeholder);
  const branch = browsed.value[column - 1];
  return branch && String(branch.label);
}

function optionClass(column: number, option: PickerOptionNode): string {
  const isOnPath = browsed.value[column]?.value === option.value;
  return cn(
    'flex min-h-8 cursor-default items-center gap-2 rounded-sm px-2 text-sm outline-hidden transition-colors',
    'hover:bg-muted active:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
    isOnPath && 'bg-primary-soft text-primary-soft-foreground hover:bg-primary-soft active:bg-primary-soft',
    option.isDisabled && 'pointer-events-none opacity-40',
  );
}

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);
</script>

<template>
  <Popover :key="formResetRevision" v-model:open="open" :placement="Placement.BottomStart" :offset="6">
    <PickerTrigger
      :control="control"
      :size="props.size"
      :icon="ChevronDown"
      :is-empty="isEmpty"
      :is-clearable="props.isClearable"
      :clear-label="props.clearLabel"
      :class="$attrs.class"
      @clear="controlled.setValue(null)"
    >
      {{ displayText }}
    </PickerTrigger>
    <PopoverContent
      :aria-label="columnName(0)"
      :aria-labelledby="control.labelledBy"
      class="max-w-[calc(100vw-2rem)] overflow-x-auto p-0"
    >
      <div ref="columnsEl" class="flex divide-x divide-border rtl:divide-x-reverse">
        <div
          v-for="(options, column) in columns"
          :key="`${column}-${browsePath.slice(0, column).join('/')}`"
          role="listbox"
          :aria-label="columnName(column)"
          :aria-labelledby="column === 0 ? control.labelledBy : undefined"
          class="flex max-h-72 min-w-40 flex-col gap-0.5 overflow-y-auto p-1"
          :data-column="column"
        >
          <div
            v-for="option in options"
            :id="optionId(column, option)"
            :key="option.value"
            role="option"
            :aria-selected="browsed[column]?.value === option.value"
            :aria-disabled="option.isDisabled || undefined"
            :aria-haspopup="PickerOptionExtensions.isBranch(option) ? 'listbox' : undefined"
            :tabindex="tabStop(column) === option.value ? 0 : -1"
            :class="optionClass(column, option)"
            @click="activate(column, option, false)"
            @keydown="onOptionKeydown($event, column, option)"
          >
            <PickerOptionContent :option="option" class="flex-1 [&_[data-option-text]]:truncate" />
            <ChevronRight
              v-if="PickerOptionExtensions.isBranch(option)"
              class="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100"
            />
          </div>
        </div>
      </div>
    </PopoverContent>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="isEmpty ? null : value" />
  </Popover>
</template>
