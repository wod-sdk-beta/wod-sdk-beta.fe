<script lang="ts">
import type { NativeInputAttributes } from '../../forms/NativeControlAttributes';

/** Defines props for the search field of a `CommandPaletteModal`; its attributes reach the `<input>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CommandPaletteModalInputProps extends /* @vue-ignore */ NativeInputAttributes {}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, watch } from 'vue';
import { Search } from 'lucide-vue-next';
import { AriaAttribute, DomOrderExtensions, Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useRootAttrs } from '../../../foundation/styles';
import { useCommandPaletteContext, type CommandItemEntry } from './CommandPaletteModalContext';

/** Renders the palette's search field, which filters the items and moves the highlight between them. */
defineOptions({ name: 'CommandPaletteModalInput', inheritAttrs: false });

defineProps<CommandPaletteModalInputProps>();

const attrs = useAttrs();
const locale = useLocale();
const context = useCommandPaletteContext();
const { activeId, inputValue, open } = context;
const { classes, rest } = useRootAttrs(
  () => [
    'flex h-12 w-full bg-transparent text-sm text-foreground placeholder:text-subtle-foreground outline-hidden',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ],
  ['placeholder', AriaAttribute.Label],
);
const el = useTemplateRef<HTMLInputElement>('el');

const placeholder = computed(
  () =>
    (attrs.placeholder as string | undefined) ??
    locale.t('CommandPaletteModalInput.placeholder', undefined, 'Type a command…'),
);

/** The field's name, since it has no visible label. */
const label = computed(
  () =>
    (attrs[AriaAttribute.Label] as string | undefined) ??
    locale.t('CommandPaletteModalInput.label', undefined, 'Search commands'),
);

/** Focuses the field whenever the palette is open. */
watch(
  [open, el],
  ([isOpen, input]) => {
    if (isOpen) input?.focus();
  },
  { flush: 'post' },
);

/** Highlights the first item when the search or the items leave none highlighted. */
watch(
  [inputValue, context.items],
  () => {
    const items = reachableItems();
    if (!items.some((item) => item.id === activeId.value)) context.setActiveId(items[0]?.id ?? null);
  },
  { immediate: true, flush: 'post' },
);

/** Returns the enabled items the search keeps, as they stand on screen. */
function reachableItems(): Array<CommandItemEntry> {
  return DomOrderExtensions.inDocumentOrder(
    context.items.value.filter((item) => !item.isDisabled && context.isMatch(item.searchText)),
    (item) => el.value?.ownerDocument.getElementById(item.id),
  );
}

/** Highlights an item and scrolls it into view. */
function highlight(item: CommandItemEntry | undefined): void {
  if (!item) return;
  context.setActiveId(item.id);
  el.value?.ownerDocument.getElementById(item.id)?.scrollIntoView({ block: 'nearest' });
}

/** Moves the highlight by one item, around the ends. */
function step(direction: 1 | -1): void {
  const items = reachableItems();
  const index = items.findIndex((item) => item.id === activeId.value);
  highlight(items.at(index < 0 && direction < 0 ? -1 : (index + direction) % items.length));
}

/** Moves the highlight with the arrows, Home and End, and picks the item with Enter. */
function handleKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || !open.value) return;
  switch (event.key) {
    case Key.ArrowDown:
      event.preventDefault();
      step(1);
      break;
    case Key.ArrowUp:
      event.preventDefault();
      step(-1);
      break;
    case Key.Home:
      highlight(reachableItems()[0]);
      break;
    case Key.End:
      highlight(reachableItems().at(-1));
      break;
    case Key.Enter: {
      const item = reachableItems().find(({ id }) => id === activeId.value);
      if (!item) return;
      event.preventDefault();
      item.select();
      break;
    }
  }
}

/** Reports the edited search text. */
function handleInput(event: Event): void {
  context.setInputValue((event.target as HTMLInputElement).value);
}

defineExpose({ el });
</script>

<template>
  <div class="flex items-center gap-2 border-b border-border px-3">
    <Icon :icon="Search" :size="16" class="text-muted-foreground" />
    <!-- The caller's attributes come first, so they cannot replace the wiring to the list. -->
    <input
      v-bind="rest"
      :id="context.inputId"
      ref="el"
      type="text"
      role="combobox"
      aria-expanded="true"
      :aria-controls="context.listboxId"
      :aria-activedescendant="activeId ?? undefined"
      aria-autocomplete="list"
      :aria-label="label"
      :placeholder="placeholder"
      :value="inputValue"
      :class="classes"
      @input="handleInput"
      @keydown="handleKeydown"
    />
  </div>
</template>
