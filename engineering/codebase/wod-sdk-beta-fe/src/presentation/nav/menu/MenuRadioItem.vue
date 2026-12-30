<script lang="ts">
import type { MenuItemTone } from './Menu.variants';
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one choice inside a `MenuRadioGroup`. */
export interface MenuRadioItemProps extends /* @vue-ignore */ Omit<NativeButtonAttributes, 'disabled'> {
  /** The value this row selects. */
  readonly value: string;

  /** The tone of the row. Default `neutral`. */
  readonly tone?: MenuItemTone;

  /** The disabled state — blocks selection. Falls back to the group's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** The close-after-select toggle. Default `true`; `false` keeps the menu open. */
  readonly canCloseOnSelect?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { menuItemIndicatorVariants } from './Menu.variants';
import { MenuCheckedState } from './MenuCheckedState';
import { useMenuRadioGroupContext } from './MenuContext';
import { useMenuRow } from './UseMenuRow';

/** Renders one single-choice menu row that marks the group's selected value with a dot. */
defineOptions({ name: 'MenuRadioItem', inheritAttrs: false });

defineSlots<{
  /** The row label. */
  default(): unknown;

  /** The selection mark override; receives whether this row is selected. */
  indicator?(props: { isChecked: boolean }): unknown;
}>();

/* An absent `isDisabled` stays absent, so the group's disabled state can apply. */
const props = withDefaults(defineProps<MenuRadioItemProps>(), {
  tone: undefined,
  isDisabled: undefined,
  canCloseOnSelect: true,
});

const emit = defineEmits<{
  /** Fires after the reader picks this row with Enter, Space or a click. */
  select: [];
}>();

const group = useMenuRadioGroupContext();

/** Whether this row is disabled by itself or through its group. */
const isRowDisabled = computed(() => props.isDisabled ?? group.isDisabled.value);

/** Whether this row holds the group's value. */
const isChecked = computed(() => group.value.value === props.value);

const { el, classes, attributes, handlers } = useMenuRow({
  tone: () => props.tone,
  isDisabled: () => isRowDisabled.value,
  canCloseOnSelect: () => props.canCloseOnSelect,
  activate: choose,
});

/** Selects this row's value. */
function choose(): void {
  group.select(props.value);
  emit('select');
}

defineExpose({ el });
</script>

<template>
  <button
    ref="el"
    type="button"
    role="menuitemradio"
    :aria-checked="isChecked"
    :disabled="isRowDisabled"
    :data-state="isChecked ? MenuCheckedState.Checked : MenuCheckedState.Unchecked"
    v-bind="attributes"
    :class="classes"
    v-on="handlers"
  >
    <span :class="menuItemIndicatorVariants()" aria-hidden="true">
      <slot name="indicator" :is-checked="isChecked">
        <span v-if="isChecked" class="size-2 rounded-full bg-current" />
      </slot>
    </span>
    <slot />
  </button>
</template>
