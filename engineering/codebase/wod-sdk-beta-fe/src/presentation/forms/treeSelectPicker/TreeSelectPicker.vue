<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { PickerOptionNode } from '../PickerOption';
import { PickerOptionExtensions } from '../PickerOptionExtensions';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the tree-select picker. */
export interface TreeSelectPickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The top level of the tree. An option with children is a branch, which opens and cannot be picked. */
  readonly options: ReadonlyArray<PickerOptionNode>;

  /** The picked leaf's value, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: string | null;

  /** The initial leaf when uncontrolled. */
  readonly defaultValue?: string | null;

  /** Whether the trigger shows the leaf's full path, as `Europe / France / Paris`. Default `false`. */
  readonly showPath?: boolean;

  /** The trigger text with nothing picked. Default `"Pick an item"`, localized. */
  readonly placeholder?: string;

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

  /** The hidden input name; the leaf value ships with the form. */
  readonly name?: string;
}

/** Defines a leaf's label and the branches above it. */
interface LeafEntry {
  readonly label: string;
  readonly path: ReadonlyArray<string>;
  readonly ancestors: ReadonlyArray<string>;
}

/** The joiner between the labels of a path. */
const PathSeparator = ' / ';

/** Indexes every leaf of the tree by its value. */
function indexLeaves(
  options: ReadonlyArray<PickerOptionNode>,
  path: ReadonlyArray<string> = [],
  ancestors: ReadonlyArray<string> = [],
  into = new Map<string, LeafEntry>(),
): ReadonlyMap<string, LeafEntry> {
  for (const option of options) {
    const label = String(option.label);
    if (PickerOptionExtensions.isBranch(option)) {
      indexLeaves(option.children!, [...path, label], [...ancestors, option.value], into);
    } else {
      into.set(option.value, { label, path: [...path, label], ancestors });
    }
  }
  return into;
}
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Placement } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { TreeViewer } from '../../display';
import { Popover, PopoverContent } from '../../overlays';
import HiddenFormInput from '../HiddenFormInput.vue';
import PickerTrigger from '../PickerTrigger.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import TreeSelectPickerNode from './TreeSelectPickerNode.vue';

/** Renders a trigger that opens a tree of options and shows the picked leaf. */
defineOptions({ name: 'TreeSelectPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<TreeSelectPickerProps>(), {
  showPath: false,
  isClearable: false,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(componentProps, 'TreeSelectPicker', { placeholder: 'Pick an item' });

const emit = defineEmits<{
  /** Fires when the reader picks a leaf, or clears the value to `null`: the `v-model` half. */
  'update:modelValue': [value: string | null];
}>();

const control = useFieldControl(props, { owned: ['form'], hasReadOnlyHint: true });

const controlled = useControlled<string | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const open = shallowRef(false);
const leaves = computed(() => indexLeaves(props.options));
const picked = computed(() => (value.value === null ? undefined : leaves.value.get(value.value)));

/** The branches above the picked leaf, which start open so the pick is in view. */
const initialExpanded = computed(() => [...(picked.value?.ancestors ?? [])]);

function onPick(next: string): void {
  if (control.isInactive) return;
  controlled.setValue(next);
  open.value = false;
}

const displayText = computed(() => {
  if (!picked.value) return value.value ?? props.placeholder;
  return props.showPath ? picked.value.path.join(PathSeparator) : picked.value.label;
});

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);
</script>

<template>
  <Popover :key="formResetRevision" v-model:open="open" :placement="Placement.BottomStart" :offset="6">
    <PickerTrigger
      :control="control"
      :size="props.size"
      :icon="ChevronDown"
      :is-empty="value === null"
      :is-clearable="props.isClearable"
      :clear-label="props.clearLabel"
      :class="$attrs.class"
      @clear="controlled.setValue(null)"
    >
      {{ displayText }}
    </PickerTrigger>
    <PopoverContent
      :aria-label="control.ariaLabel"
      :aria-labelledby="control.labelledBy"
      class="max-h-80 min-w-56 overflow-y-auto p-1"
    >
      <TreeViewer
        :model-value="value"
        :default-expanded="initialExpanded"
        :aria-label="control.ariaLabel"
        :aria-labelledby="control.labelledBy"
        @update:model-value="onPick"
      >
        <TreeSelectPickerNode v-for="option in props.options" :key="option.value" :option="option" />
      </TreeViewer>
    </PopoverContent>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="value" />
  </Popover>
</template>
