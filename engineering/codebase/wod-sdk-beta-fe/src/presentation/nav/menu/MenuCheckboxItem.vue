<script lang="ts">
import type { MenuItemTone } from './Menu.variants';
import type { NativeTriggerAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the checkable menu row. */
export interface MenuCheckboxItemProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The checked state, controlled. The `v-model` binding target. */
  readonly modelValue?: boolean;

  /** The initial checked state when uncontrolled. Default `false`. */
  readonly defaultValue?: boolean;

  /** The mixed state — announces `aria-checked="mixed"` and draws a dash; the next toggle checks the row. */
  readonly isIndeterminate?: boolean;

  /** The tone of the row. Default `neutral`. */
  readonly tone?: MenuItemTone;

  /** The disabled state — blocks toggling. */
  readonly isDisabled?: boolean;

  /** The close-after-toggle toggle. Default `true`; `false` keeps the menu open to flip several rows. */
  readonly canCloseOnSelect?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { Check, Minus } from 'lucide-vue-next';
import { Icon } from '../../../foundation/icons';
import { useControlled } from '../../../foundation/state';
import { menuItemIndicatorVariants } from './Menu.variants';
import { MenuCheckedState } from './MenuCheckedState';
import { useMenuRow } from './UseMenuRow';

/** Renders a menu row that toggles one boolean option and marks it with a check. */
defineOptions({ name: 'MenuCheckboxItem', inheritAttrs: false });

defineSlots<{
  /** The row label. */
  default(): unknown;

  /** The check mark override; receives the current state. */
  indicator?(props: { isChecked: boolean; isIndeterminate: boolean }): unknown;
}>();

/* An absent `modelValue` must stay `undefined`: `false` would select controlled mode for every row. */
const props = withDefaults(defineProps<MenuCheckboxItemProps>(), {
  modelValue: undefined,
  defaultValue: false,
  isIndeterminate: false,
  tone: undefined,
  isDisabled: undefined,
  canCloseOnSelect: true,
});

const emit = defineEmits<{
  /** Fires when the reader toggles the row — the `v-model` half. */
  'update:modelValue': [checked: boolean];

  /** Fires after each toggle from Enter, Space or a click. */
  select: [];
}>();

const { value: isChecked, setValue } = useControlled<boolean>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue,
  onChange: (next) => emit('update:modelValue', next),
});

const { el, classes, attributes, handlers } = useMenuRow({
  tone: () => props.tone,
  isDisabled: () => props.isDisabled,
  canCloseOnSelect: () => props.canCloseOnSelect,
  activate: toggle,
});

const state = computed(() => {
  if (props.isIndeterminate) return MenuCheckedState.Indeterminate;
  return isChecked.value ? MenuCheckedState.Checked : MenuCheckedState.Unchecked;
});

/** Toggles the row; a mixed row becomes checked. */
function toggle(): void {
  setValue(props.isIndeterminate || !isChecked.value);
  emit('select');
}

defineExpose({ el });
</script>

<template>
  <button
    ref="el"
    type="button"
    role="menuitemcheckbox"
    :aria-checked="props.isIndeterminate ? 'mixed' : isChecked"
    :disabled="props.isDisabled"
    :data-state="state"
    v-bind="attributes"
    :class="classes"
    v-on="handlers"
  >
    <span :class="menuItemIndicatorVariants()" aria-hidden="true">
      <slot name="indicator" :is-checked="isChecked" :is-indeterminate="props.isIndeterminate">
        <Icon v-if="props.isIndeterminate" :icon="Minus" :size="14" />
        <Icon v-else-if="isChecked" :icon="Check" :size="14" />
      </slot>
    </span>
    <slot />
  </button>
</template>
