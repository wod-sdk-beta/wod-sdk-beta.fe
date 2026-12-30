<script lang="ts">
import type { OpenStateProps } from '../../../foundation/state';
import { defaultFilter } from './CommandPaletteModalContext';

/** Defines props for the command palette's root. */
export interface CommandPaletteModalProps extends OpenStateProps {
  /** The search text, controlled. The `v-model:input-value` binding target. */
  readonly inputValue?: string;

  /** The initial search text when uncontrolled. Default empty. */
  readonly defaultInputValue?: string;

  /** The key that opens the palette with Cmd or Ctrl; without it there is no shortcut. */
  readonly triggerKey?: string;

  /** Checks whether an item's text matches the search. Default a case-insensitive substring. */
  readonly filter?: (searchText: string, search: string) => boolean;
}

/** @internal The name a chord gives the plus key, whose character separates its parts. */
const PlusKey = 'plus';

/** @internal A key that keeps the chord valid while the palette has no shortcut. */
const PlaceholderKey = 'k';
</script>

<script setup lang="ts">
import { computed, provide, shallowRef, watch } from 'vue';
import { useId } from '../../../foundation/identifiers';
import { useHotkeys } from '../../../foundation/shortcuts';
import { useControlled, useOpenState } from '../../../foundation/state';
import { Modal } from '../modal';
import { commandPaletteContextKey, type CommandItemEntry } from './CommandPaletteModalContext';

/** Renders a modal dialog that finds and runs one of the commands in it. */
defineOptions({ name: 'CommandPaletteModal', inheritAttrs: false });

/** The `CommandPaletteModalContent` and its parts. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<CommandPaletteModalProps>(), {
  open: undefined,
  defaultOpen: false,
  defaultInputValue: '',
  filter: defaultFilter,
});

const emit = defineEmits<{
  /** Fires when the palette opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];

  /** Fires when the reader edits the search text, for `v-model:input-value`. */
  'update:inputValue': [input: string];
}>();

const { open: isOpen, setOpen } = useOpenState(props, emit);
const { value: inputValue, setValue: setInputValue } = useControlled<string>({
  controlled: () => props.inputValue,
  default: () => props.defaultInputValue,
  onChange: (input) => emit('update:inputValue', input),
});
const inputId = useId();
const listboxId = useId();

const items = shallowRef<ReadonlyArray<CommandItemEntry>>([]);
const activeId = shallowRef<string | null>(null);

/** The key of the shortcut, spelled as a chord part. */
const chordKey = computed(() => (props.triggerKey === '+' ? PlusKey : props.triggerKey || PlaceholderKey));

// Cmd and Ctrl both open it, on every platform.
useHotkeys(
  () => [`mod+${chordKey.value}`, `ctrl+${chordKey.value}`, `meta+${chordKey.value}`],
  () => setOpen(true),
  { isEnabled: () => Boolean(props.triggerKey) },
);

/** Clears the highlight when the palette closes. */
watch(
  isOpen,
  (open) => {
    if (!open) activeId.value = null;
  },
  { flush: 'post' },
);

/** Adds an item, or replaces the one with its id. */
function registerItem(entry: CommandItemEntry): void {
  const isKnown = items.value.some((item) => item.id === entry.id);
  items.value = isKnown ? items.value.map((item) => (item.id === entry.id ? entry : item)) : [...items.value, entry];
}

/** Drops an item. */
function unregisterItem(id: string): void {
  items.value = items.value.filter((item) => item.id !== id);
}

provide(commandPaletteContextKey, {
  open: isOpen,
  setOpen,
  inputValue,
  setInputValue,
  activeId,
  setActiveId: (id) => {
    activeId.value = id;
  },
  items,
  registerItem,
  unregisterItem,
  isMatch: (searchText) => inputValue.value === '' || props.filter(searchText, inputValue.value),
  inputId,
  listboxId,
});
</script>

<template>
  <Modal :open="isOpen" @update:open="setOpen"><slot /></Modal>
</template>
