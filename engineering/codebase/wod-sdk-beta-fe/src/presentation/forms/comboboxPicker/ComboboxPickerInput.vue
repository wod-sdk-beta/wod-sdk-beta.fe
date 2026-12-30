<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the combobox picker's text box; an omitted one takes the root's. */
export interface ComboboxPickerInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The size of the box. Default `md`. */
  readonly size?: InputSize;

  /** The text of the empty box. */
  readonly placeholder?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { AriaAttribute, Key, KeyExtensions } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { inputBaseVariants } from '../InputStyles';
import { joinIds } from '../UseFieldControl';
import { useComboboxContext, type ComboboxPickerItemEntry } from './ComboboxPickerContext';

/** Renders the text box of a combobox picker: it opens the panel, narrows its rows and moves the highlight. */
defineOptions({ name: 'ComboboxPickerInput', inheritAttrs: false });

const props = defineProps<ComboboxPickerInputProps>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useComboboxContext();
const attrs = useAttrs();
const { classes, rest } = useRootAttrs(
  () => inputBaseVariants({ size: props.size ?? ctx.partDefaults.size, state: ctx.control.state }),
  [AriaAttribute.DescribedBy],
);

const ariaLabel = computed(() => (attrs[AriaAttribute.Label] as string | undefined) ?? ctx.control.ariaLabel);
const describedBy = computed(() =>
  joinIds(ctx.control.describedBy, attrs[AriaAttribute.DescribedBy] as string | undefined),
);
/* The root's `aria-labelledby`, else the field's label for an id of its own; a part's `aria-label` beats both. */
const labelledBy = computed(() => {
  if (attrs[AriaAttribute.Label] !== undefined) return undefined;
  const own = ctx.control.passthroughAttrs[AriaAttribute.LabelledBy] as string | undefined;
  return own ?? ctx.control.ownIdLabel;
});

function setRef(node: unknown): void {
  ctx.inputEl.value = (node ?? null) as HTMLInputElement | null;
}

function highlight(entry: ComboboxPickerItemEntry | undefined): void {
  if (!entry) return;
  ctx.setActiveId(entry.id);
  ctx.rowOf(entry)?.scrollIntoView({ block: 'nearest' });
}

/** Moves the highlight one row on, around the ends. */
function moveHighlight(direction: 1 | -1): void {
  const list = ctx.enabledItems();
  const index = list.findIndex((item) => item.id === ctx.activeId);
  const next = index === -1 && direction === -1 ? list.length - 1 : index + direction;
  highlight(list[(next + list.length) % list.length]);
}

/** Moves or picks by key; bound after the caller's own handler, whose prevented event it leaves alone. */
function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.defaultPrevented || ctx.control.isInactive) return;
  switch (event.key) {
    case Key.ArrowDown:
    case Key.ArrowUp:
      event.preventDefault();
      if (!ctx.open) ctx.setOpen(true);
      else moveHighlight(event.key === Key.ArrowDown ? 1 : -1);
      break;
    case Key.Home:
    case Key.End:
      /* With Shift the key selects text in the box. */
      if (!ctx.open || event.shiftKey) break;
      event.preventDefault();
      highlight(ctx.enabledItems().at(event.key === Key.Home ? 0 : -1));
      break;
    case Key.Tab:
      /* The focus moves on by itself; nothing else would close the panel. */
      if (ctx.open) ctx.setOpen(false);
      break;
    case Key.Enter: {
      const entry = ctx.open ? ctx.items.find((item) => item.id === ctx.activeId) : undefined;
      if (!entry) break;
      event.preventDefault();
      ctx.select(entry);
      break;
    }
    case Key.Escape:
      if (!ctx.open && !ctx.inputValue) break;
      event.preventDefault();
      if (ctx.open) ctx.setOpen(false);
      else ctx.clear();
      break;
  }
}

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  ctx.setInputValue((event.target as HTMLInputElement).value);
  ctx.setOpen(true);
  /* The panel highlights the first row of the new list. */
  ctx.setActiveId(null);
}

/** Opens the panel, and selects a picked label so typing replaces it. */
function onFocus(): void {
  if (ctx.isAtRest) ctx.inputEl.value?.select();
  ctx.setOpen(true);
}

function onBlur(event: FocusEvent): void {
  /* With no next element the press was outside, which the panel's own layer handles. */
  const next = event.relatedTarget as Node | null;
  if (!next || !ctx.open || ctx.contentEl.value?.contains(next)) return;
  ctx.setOpen(false);
}

/** The rendered text box. */
defineExpose({ el: ctx.inputEl });
</script>

<template>
  <!-- The highlighted row is named only while open: the rows unmount on close, and the id would point at nothing. -->
  <input
    :ref="setRef"
    type="text"
    role="combobox"
    autocomplete="off"
    :id="ctx.control.id"
    :placeholder="props.placeholder ?? ctx.partDefaults.placeholder"
    :aria-expanded="ctx.open"
    :aria-controls="ctx.listboxId"
    :aria-activedescendant="ctx.open ? (ctx.activeId ?? undefined) : undefined"
    aria-autocomplete="list"
    :aria-label="ariaLabel"
    :aria-labelledby="labelledBy"
    :aria-describedby="describedBy"
    :aria-invalid="ctx.control.isInvalid || undefined"
    :aria-required="ctx.control.isRequired || undefined"
    :disabled="ctx.control.isDisabled"
    :readonly="ctx.control.isReadOnly"
    :value="ctx.inputValue"
    :class="classes"
    v-bind="rest"
    @input="onInput"
    @compositionend="onInput"
    @focus="onFocus"
    @click="ctx.setOpen(true)"
    @blur="onBlur"
    @keydown="onKeydown"
  />
</template>
