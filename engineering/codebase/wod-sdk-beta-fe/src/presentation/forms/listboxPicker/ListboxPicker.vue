<script lang="ts">
import type { EqualityComparer } from '../../../foundation/collections';
import type { SurfaceElevation, SurfacePadding, SurfaceRadius, Tone, SurfaceVariant } from '../../../foundation/styles';
import type { ChoiceValue } from '../ChoiceValue';
import type { ListboxPickerIndicator } from './ListboxPickerContext';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the listbox; the value is `T | null`, or `ReadonlyArray<T>` while `isMultiple`. */
export interface ListboxPickerProps<
  T = unknown,
  TMultiple extends boolean = false,
> extends /* @vue-ignore */ NativeHostAttributes {
  /** The visual recipe. */
  readonly variant?: SurfaceVariant;

  /** The color tone the recipe is tinted with. */
  readonly tone?: Tone;

  /** The corner rounding. */
  readonly radius?: SurfaceRadius;

  /** The inner spacing step. Default `xs`. */
  readonly padding?: SurfacePadding;

  /** The shadow depth. */
  readonly elevation?: SurfaceElevation;

  /** Whether the value is a set and a pick toggles one member of it. Default `false`. */
  readonly isMultiple?: boolean & TMultiple;

  /** The selection, controlled. The `v-model` binding target. */
  readonly modelValue?: ChoiceValue<T, TMultiple>;

  /** The initial selection when uncontrolled. Default none. */
  readonly defaultValue?: ChoiceValue<T, TMultiple>;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while the list stays in reach. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's state. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** Compares two values other than `null`. Default `Equality.strictEquals`. */
  readonly isEqual?: EqualityComparer<T>;

  /** The mark of a picked row. Default a check, or a checkbox while `isMultiple`. */
  readonly indicator?: ListboxPickerIndicator;

  /** The list's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The list's tab index. Default `0`, or `-1` while disabled. */
  readonly tabindex?: number;

  /** The name submitted with the form, once per picked value while `isMultiple`. */
  readonly name?: string;

  /** Writes a value for the form. Default `String(value)`. */
  readonly serializeValue?: (value: T) => string;
}

/** The number of rows Page Up and Page Down move. */
const PageStep = 10;
</script>

<script setup lang="ts" generic="T = unknown, TMultiple extends boolean = false">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useAttrs, useTemplateRef, watch } from 'vue';
import { toggleItem } from '../../../foundation/collections';
import { DomOrderExtensions, Key, KeyExtensions } from '../../../foundation/dom';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useControlled } from '../../../foundation/state';
import { Padding, surfaceVariants, useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { ListboxScrollExtensions } from '../ListboxScrollExtensions';
import { PickerOptionExtensions } from '../PickerOptionExtensions';
import { useActiveDescendant } from '../UseActiveDescendant';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useOptionTypeahead } from '../UseOptionTypeahead';
import { listboxVariants } from './ListboxPicker.variants';
import {
  listboxContextKey,
  ListboxPickerIndicator as ListboxPickerIndicatorValue,
  type ItemEntry,
  type ListboxPickerContextValue,
} from './ListboxPickerContext';

/** Renders a list of rows to pick one or several from, by click, by arrow keys and by typing. */
defineOptions({ name: 'ListboxPicker', inheritAttrs: false });

const props = withDefaults(defineProps<ListboxPickerProps<T, TMultiple>>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks a row, or toggles one while `isMultiple`: the `v-model` half. */
  'update:modelValue': [value: ChoiceValue<T, TMultiple>];
  /** Fires on every accepted activation of a row, after the value; picking the picked row again counts too. */
  select: [value: T];
  /** Fires when another row is highlighted, with its id. */
  'active-change': [id: string | null];
}>();

defineSlots<{
  /** The rows: `ListboxPickerItem`, `ListboxPickerGroup`, `ListboxPickerSeparator`, `ListboxPickerEmpty`. */
  default(): unknown;
}>();

const attrs = useAttrs();
const control = useFieldControl(props, { owned: ['form', 'onKeydown'], isHost: true });

const isEqual = computed(() => PickerOptionExtensions.comparerOf(props.isEqual));

const resolvedIndicator = computed(
  () =>
    props.indicator ?? (props.isMultiple ? ListboxPickerIndicatorValue.Checkbox : ListboxPickerIndicatorValue.Check),
);

const controlled = useControlled<unknown>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? (props.isMultiple ? [] : null),
  onChange: (next) => emit('update:modelValue', next as ChoiceValue<T, TMultiple>),
});

/** The picked values; `null` while single is one too, which a row may carry to stand for none. */
const values = computed<ReadonlyArray<unknown>>(() => {
  const current = controlled.value.value;
  if (!props.isMultiple) return [current];
  return Array.isArray(current) ? current : [];
});

/* A plain array: only event handlers read it, so a row that registers renders nothing. `activeId` is reactive. */
const items: Array<ItemEntry> = [];
const activeId = shallowRef<string | null>(null);
const root = useTemplateRef<HTMLDivElement>('root');
let mounted = false;

const rowOf = (item: ItemEntry): HTMLElement | null => root.value?.ownerDocument.getElementById(item.id) ?? null;

const inDrawnOrder = (list: ReadonlyArray<ItemEntry>): Array<ItemEntry> =>
  DomOrderExtensions.inDocumentOrder(list, rowOf);

/** Highlights and shows the first picked row, else the first enabled one, unless the highlighted row is still there. */
function reconcileActive(): void {
  const enabled = items.filter((item) => !item.isDisabled);
  if (enabled.some((item) => item.id === activeId.value)) return;
  const picked = enabled.filter((item) => values.value.some((value) => isEqual.value(value, item.value)));
  /* Only the picked rows are put in order, so a long list opens without a pass over all of them. */
  const next = inDrawnOrder(picked.length > 0 ? picked : enabled).at(0);
  activeId.value = next?.id ?? null;
  const row = next && rowOf(next);
  if (root.value && row) ListboxScrollExtensions.reveal(root.value, row);
}

/* One reconcile per flush: one per unregistered row would exceed Vue's recursive-update limit. */
const registryRevision = shallowRef(0);
function scheduleReconcile(): void {
  registryRevision.value++;
}
watch(
  registryRevision,
  () => {
    if (mounted) reconcileActive();
  },
  { flush: 'post' },
);
onBeforeUnmount(() => {
  mounted = false;
});

function registerItem(entry: ItemEntry): void {
  const idx = items.findIndex((i) => i.id === entry.id);
  if (idx >= 0) items[idx] = entry;
  else items.push(entry);
  scheduleReconcile();
}

function unregisterItem(id: string): void {
  const idx = items.findIndex((i) => i.id === id);
  if (idx >= 0) items.splice(idx, 1);
  scheduleReconcile();
}

function setActiveId(id: string | null): void {
  activeId.value = id;
}

function onItemSelect(next: unknown): void {
  if (control.isInactive || !items.some((item) => !item.isDisabled && isEqual.value(item.value, next))) return;
  controlled.setValue(props.isMultiple ? toggleItem(values.value, next, isEqual.value) : next);
  emit('select', next as T);
}

/* The rows have registered by now. */
onMounted(() => {
  mounted = true;
  reconcileActive();
});

watch(activeId, (id) => emit('active-change', id), { flush: 'post' });

useActiveDescendant(root, activeId);

/** Highlights a row and scrolls it into view. */
function activateById(id: string): void {
  activeId.value = id;
  root.value?.ownerDocument.getElementById(id)?.scrollIntoView({ block: 'nearest' });
}

function moveActive(direction: 1 | -1, jump = 1): void {
  const list = inDrawnOrder(items.filter((i) => !i.isDisabled));
  if (list.length === 0) return;
  const currentIdx = list.findIndex((i) => i.id === activeId.value);
  const last = list.length - 1;
  const firstStep = direction === 1 ? 0 : last;
  const nextIdx = currentIdx === -1 ? firstStep : NumberExtensions.clamp(currentIdx + direction * jump, 0, last);
  activateById(list[nextIdx]!.id);
}

/* Falls back to the text a row shows, so rows of any content work without a label prop. */
const typeahead = useOptionTypeahead<ItemEntry>({
  items: () => inDrawnOrder(items),
  getLabel: (entry) => entry.searchText ?? rowOf(entry)?.textContent?.trim() ?? '',
  isDisabled: (entry) => entry.isDisabled,
  getActiveIndex: () => inDrawnOrder(items).findIndex((i) => i.id === activeId.value),
  onMatch: (entry) => activateById(entry.id),
});

/** Runs the caller's handler first, then moves or picks by key. */
function onKeydown(event: KeyboardEvent): void {
  (attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined)?.(event);
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || control.isInactive) return;
  /* Typing first: a Space inside a typed word belongs to the word and picks nothing. */
  if (typeahead.onKeydown(event)) {
    event.preventDefault();
    return;
  }
  switch (event.key) {
    case Key.ArrowDown:
      event.preventDefault();
      moveActive(1);
      break;
    case Key.ArrowUp:
      event.preventDefault();
      moveActive(-1);
      break;
    case Key.Home:
      event.preventDefault();
      moveActive(-1, items.length);
      break;
    case Key.End:
      event.preventDefault();
      moveActive(1, items.length);
      break;
    case Key.PageDown:
      event.preventDefault();
      moveActive(1, PageStep);
      break;
    case Key.PageUp:
      event.preventDefault();
      moveActive(-1, PageStep);
      break;
    case Key.Enter:
    case Key.Space: {
      if (!activeId.value) return;
      const entry = items.find((i) => i.id === activeId.value);
      if (!entry || entry.isDisabled) return;
      event.preventDefault();
      onItemSelect(entry.value);
      break;
    }
  }
}

const context: ListboxPickerContextValue = {
  get isMultiple() {
    return props.isMultiple === true;
  },
  get values() {
    return values.value;
  },
  get isEqual() {
    return isEqual.value;
  },
  get activeId() {
    return activeId.value;
  },
  get indicator() {
    return resolvedIndicator.value;
  },
  get isDisabled() {
    return control.isInactive;
  },
  onItemSelect,
  registerItem,
  unregisterItem,
  setActiveId,
};

provide(listboxContextKey, context);

const { classes } = useRootAttrs(() => [
  surfaceVariants({
    variant: props.variant,
    tone: props.tone,
    radius: props.radius,
    padding: props.padding ?? Padding.Xs,
    elevation: props.elevation,
  }),
  listboxVariants(),
]);

/** The rendered list. */
defineExpose({ el: root });

/** What the list submits: each member of a set, else the picked value or an empty string. */
const submitted = computed<string | ReadonlyArray<string> | null>(() => {
  const serialize = (value: unknown): string => props.serializeValue?.(value as T) ?? String(value);
  if (props.isMultiple) return values.value.map(serialize);
  const [picked = null] = values.value;
  return picked === null ? null : serialize(picked);
});

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);
</script>

<template>
  <div
    :key="formResetRevision"
    ref="root"
    role="listbox"
    :id="control.id"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :aria-invalid="control.isInvalid || undefined"
    :aria-required="control.isRequired || undefined"
    :tabindex="control.isDisabled ? -1 : (props.tabindex ?? 0)"
    :aria-multiselectable="props.isMultiple || undefined"
    :aria-disabled="control.isDisabled || undefined"
    :aria-readonly="control.isReadOnly || undefined"
    :class="classes"
    v-bind="control.passthroughAttrs"
    @keydown="onKeydown"
  >
    <slot />
    <!-- Submits nothing without a name; its anchor ties the list to its form's reset. -->
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="submitted" />
  </div>
</template>
