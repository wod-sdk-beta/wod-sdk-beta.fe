<script lang="ts">
import type { ChoiceValue } from '../ChoiceValue';
import { PillSelectSurface, type PillSelectOption } from './PillSelectOption';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the pill select; the payload is a `ChoiceValue<string, TMultiple>`. */
export interface PillSelectProps<TMultiple extends boolean = false> extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The choices, in display order. */
  readonly options: ReadonlyArray<PillSelectOption>;

  /** The chosen value (`null` for none), or the chosen set while `isMultiple`. The `v-model` target. */
  readonly modelValue?: ChoiceValue<string, TMultiple>;

  /** The initial choice when uncontrolled. Default none. */
  readonly defaultValue?: ChoiceValue<string, TMultiple>;

  /** Whether the select takes several values. Default `false`: a pick chooses one and closes the panel. */
  readonly isMultiple?: boolean & TMultiple;

  /** The field's text while nothing is chosen. Default the `label`. */
  readonly placeholder?: string;

  /** The control's name, which starts its accessible name: `Format: Conference, Fair`. Default the `placeholder`. */
  readonly label?: string;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's state. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** The field button's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The name submitted with the form: once, or once per chosen value while `isMultiple`. */
  readonly name?: string;

  /** The text of the row that clears a single select, and the summary of no choice. Default `"Any"`, localized. */
  readonly anyLabel?: string;

  /** The summary of more than three choices; `{count}` marks their number. Default `"{count} selected"`, localized. */
  readonly selectedLabel?: string;

  /** The `+N` pill's accessible name; `{count}` marks the hidden ones. Default `"{count} more selected"`, localized. */
  readonly moreLabel?: string;

  /** The count line of a hint card; `{count}` marks the number. Default `"{count}"`, localized. */
  readonly hintCountLabel?: string;

  /** Whether dropdown rows show option hints. Default `true`. */
  readonly showRowHints?: boolean;

  /** How long a pill or row waits before its hint card opens, in ms. Default the tooltip's own. */
  readonly hintOpenDelayMs?: number;

  /** How long a hint card takes to fade in and out, in ms. Default the tooltip's own. */
  readonly hintFadeDurationMs?: number;
}

/** The most labels the field's accessible name lists; past it the name carries their number. */
const NamedUpTo = 3;

/** The gap between the field and its panel, in px. */
const PanelOffsetPx = 6;
</script>

<script setup lang="ts" generic="TMultiple extends boolean = false">
import { computed, shallowRef, useAttrs, useTemplateRef, watch } from 'vue';
import type { ClassValue } from 'clsx';
import { Check, ChevronDown } from 'lucide-vue-next';
import { ButtonType, Key, KeyExtensions, dataAttr } from '../../../foundation/dom';
import { interpolate, useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { writeList, writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { Icon } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';
import { Placement } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { Padding, Radius, Size, SurfaceVariant, cn } from '../../../foundation/styles';
import { Popover, PopoverContent, PopoverTrigger } from '../../overlays';
import HiddenFormInput from '../HiddenFormInput.vue';
import { ListboxPicker, ListboxPickerIndicator, ListboxPickerItem } from '../listboxPicker';
import { selectTriggerVariants } from '../selectPicker/SelectPicker.variants';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import PillSelectHint from './PillSelectHint.vue';
import PillSelectPill from './PillSelectPill.vue';
import { usePillFit } from './UsePillFit';

/** Renders a field that shows its choices as icon pills, with a panel that lists every option with its count. */
defineOptions({ name: 'PillSelect', inheritAttrs: false });

const componentProps = withDefaults(defineProps<PillSelectProps<TMultiple>>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  showRowHints: true,
});
/* The text defaults do not depend on the mode, so the view reads the props with `TMultiple` widened to `boolean`. */
const props = useLocaleDefaults(componentProps as unknown as Readonly<PillSelectProps<boolean>>, 'PillSelect', {
  anyLabel: 'Any',
  selectedLabel: '{count} selected',
  moreLabel: '{count} more selected',
  hintCountLabel: '{count}',
});

const emit = defineEmits<{
  /** Fires when the reader changes the choice: a value or `null`, or the whole set while `isMultiple`. */
  'update:modelValue': [value: ChoiceValue<string, TMultiple>];
}>();

const slots = defineSlots<{
  /** Replaces the content of an option's hint card. */
  hint?(props: { option: PillSelectOption; surface: PillSelectSurface }): unknown;
}>();

const attrs = useAttrs();
const control = useFieldControl(props, { owned: ['form'], isHost: true });
const { locale } = useLocale();
const listboxId = useId('pill-select');

const valueCtl = useControlled<string | ReadonlyArray<string> | null>({
  controlled: () => props.modelValue as string | ReadonlyArray<string> | null | undefined,
  default: () =>
    (props.defaultValue as string | ReadonlyArray<string> | null | undefined) ?? (props.isMultiple ? [] : null),
  onChange: (next) => emit('update:modelValue', next as ChoiceValue<string, TMultiple>),
});

/** The chosen values, in the order the value holds them. */
const chosenValues = computed<ReadonlyArray<string>>(() => {
  const value = valueCtl.value.value;
  if (value === null || value === '') return [];
  return typeof value === 'string' ? [value] : value;
});

const isChosen = (option: PillSelectOption): boolean => chosenValues.value.includes(option.value);

/** The chosen options, in the order the list shows them. */
const chosenOptions = computed(() => props.options.filter(isChosen));

/** The listbox's value: the set while `isMultiple`, else one value, where an empty one is the "Any" row. */
const listValue = computed(() => (props.isMultiple ? chosenValues.value : (chosenValues.value[0] ?? '')));

/** The field's text with nothing chosen. */
const placeholderText = computed(() => props.placeholder ?? props.label);

/** The field's accessible name: the control's name and what is chosen, as `Format: Conference, Fair`. */
const fieldName = computed(() => {
  const labels = chosenOptions.value.map((option) => String(option.label));
  const summary =
    labels.length === 0
      ? props.anyLabel
      : labels.length > NamedUpTo
        ? interpolate(props.selectedLabel, { count: writeNumber(labels.length, locale.value) })
        : writeList(labels, locale.value);
  const name = props.label ?? props.placeholder;
  return name === undefined ? summary : `${name}: ${summary}`;
});

const isOpen = shallowRef(false);

/** Opens or closes the panel; a locked field only closes. */
function setOpen(next: boolean): void {
  if (!next || !control.isInactive) isOpen.value = next;
}

function countText(count: number | undefined): string | undefined {
  return count === undefined ? undefined : writeNumber(count, locale.value);
}

const field = useTemplateRef<HTMLButtonElement>('field');
const strip = useTemplateRef<HTMLElement>('strip');
const probe = useTemplateRef<HTMLElement>('probe');

const fitCount = usePillFit({ strip, probe, items: () => chosenOptions.value });
const shownOptions = computed(() =>
  fitCount.value === null ? chosenOptions.value : chosenOptions.value.slice(0, fitCount.value),
);
const hiddenCount = computed(() => chosenOptions.value.length - shownOptions.value.length);
const moreName = computed(() => interpolate(props.moreLabel, { count: writeNumber(hiddenCount.value, locale.value) }));

/* A row never takes the focus, so the keyboard-active one gets a `focus` event of its own, which opens its hint. */
let isKeyboardDriven = false;
let virtuallyFocused: HTMLElement | null = null;

function setVirtualFocus(next: HTMLElement | null): void {
  if (virtuallyFocused === next) return;
  virtuallyFocused?.dispatchEvent(new FocusEvent('blur'));
  virtuallyFocused = next;
  next?.dispatchEvent(new FocusEvent('focus'));
}

/** Gives the hint tooltip of the row the keyboard moved to the focus it would have on a button. */
function onActiveChange(id: string | null): void {
  const row =
    props.showRowHints && id !== null && isKeyboardDriven
      ? (field.value?.ownerDocument.getElementById(id) ?? null)
      : null;
  setVirtualFocus(row);
}

watch(isOpen, (open) => {
  if (!open) virtuallyFocused = null;
});

/** Stores the listbox's value, where the empty one of the "Any" row is none. */
function onValueChange(next: string | ReadonlyArray<string> | null): void {
  if (!control.isInactive) valueCtl.setValue(next === '' ? null : next);
}

/** Closes a single panel on every pick, the chosen row's own included. */
function onPick(): void {
  if (!props.isMultiple) isOpen.value = false;
}

function onListKeydown(): void {
  isKeyboardDriven = true;
}

function onListPointerMove(): void {
  isKeyboardDriven = false;
}

/** Focuses the button before the panel opens, so closing returns focus to it in browsers that do not focus on click. */
function onFieldClick(event: MouseEvent): void {
  isKeyboardDriven = event.detail === 0;
  (event.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
}

function onFieldKeydown(event: KeyboardEvent): void {
  isKeyboardDriven = true;
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || isOpen.value) return;
  if (event.key === Key.ArrowDown || event.key === Key.ArrowUp) {
    event.preventDefault();
    setOpen(true);
  }
}

const fieldClass = computed(() =>
  cn(
    selectTriggerVariants({ size: Size.Md, state: control.state }),
    'h-9 w-72 max-w-full min-w-[min(12rem,100%)] shrink gap-1.5 rounded-full ps-1.5 pe-3',
    attrs.class as ClassValue,
  ),
);

const chevronClass = computed(() =>
  cn('size-4 shrink-0 text-muted-foreground motion-safe:transition-transform', isOpen.value && 'rotate-180'),
);

const formInput = useTemplateRef<FormElementHandle>('formInput');
useNativeFormReset(formInput, () => {
  isOpen.value = false;
  valueCtl.reset();
});
</script>

<template>
  <Popover :open="isOpen" :placement="Placement.BottomStart" :offset="PanelOffsetPx" is-modal @update:open="setOpen">
    <PopoverTrigger as-child>
      <button
        ref="field"
        :type="ButtonType.Button"
        role="combobox"
        aria-haspopup="listbox"
        :aria-expanded="isOpen"
        :aria-controls="isOpen ? listboxId : undefined"
        :id="control.id"
        :aria-label="fieldName"
        :aria-labelledby="control.labelledBy ? `${control.labelledBy} ${control.id}` : undefined"
        :aria-describedby="control.describedBy"
        :aria-invalid="control.isInvalid || undefined"
        :aria-required="control.isRequired || undefined"
        :aria-readonly="(control.isReadOnly && !control.isDisabled) || undefined"
        :disabled="control.isDisabled"
        :class="fieldClass"
        data-pill-select
        v-bind="control.passthroughAttrs"
        @click="onFieldClick"
        @keydown="onFieldKeydown"
      >
        <span
          ref="strip"
          class="relative flex h-full min-w-0 flex-1 items-center gap-1 overflow-hidden"
          data-pill-select-pills
        >
          <span
            v-if="chosenOptions.length === 0"
            class="truncate ps-1.5 text-muted-foreground"
            data-pill-select-placeholder
          >
            {{ placeholderText }}
          </span>
          <template v-else>
            <PillSelectHint
              v-for="option in shownOptions"
              :key="option.value"
              :option="option"
              :hint-count-label="props.hintCountLabel"
              :hint-open-delay-ms="props.hintOpenDelayMs"
              :hint-fade-duration-ms="props.hintFadeDurationMs"
              :is-disabled="isOpen || control.isDisabled"
            >
              <PillSelectPill :option="option" :is-empty="option.count === 0" />
              <template v-if="slots.hint" #content>
                <slot name="hint" :option="option" :surface="PillSelectSurface.Pill" />
              </template>
            </PillSelectHint>
            <PillSelectPill v-if="hiddenCount > 0" :more-count="hiddenCount" :more-label="moreName" />
            <span
              ref="probe"
              aria-hidden="true"
              class="pointer-events-none invisible absolute start-0 top-0 flex w-max items-center gap-1"
              data-pill-select-probe
            >
              <PillSelectPill v-for="option in chosenOptions" :key="option.value" :option="option" />
              <PillSelectPill :more-count="chosenOptions.length" />
            </span>
          </template>
        </span>
        <ChevronDown :class="chevronClass" aria-hidden="true" />
      </button>
    </PopoverTrigger>
    <PopoverContent
      :padding="Padding.None"
      :aria-label="props.label ?? props.placeholder"
      :aria-labelledby="control.labelledBy"
      class="w-auto max-w-[calc(100vw-2.5rem)] min-w-(--anchor-width) overflow-hidden"
      data-pill-select-panel
    >
      <ListboxPicker
        :id="listboxId"
        :aria-label="props.label ?? props.placeholder"
        :aria-labelledby="control.labelledBy"
        :is-multiple="props.isMultiple"
        :model-value="listValue"
        :is-disabled="control.isInactive"
        :indicator="ListboxPickerIndicator.None"
        :variant="SurfaceVariant.Flat"
        :radius="Radius.None"
        @update:model-value="onValueChange"
        @select="onPick"
        @active-change="onActiveChange"
        @keydown="onListKeydown"
        @pointermove="onListPointerMove"
      >
        <ListboxPickerItem v-if="!props.isMultiple" value="" class="max-lg:min-h-10" data-pill-select-any>
          <span class="min-w-0 flex-1 truncate">{{ props.anyLabel }}</span>
          <span class="size-4 shrink-0">
            <Check v-if="chosenOptions.length === 0" class="size-4" data-pill-select-check />
          </span>
        </ListboxPickerItem>
        <PillSelectHint
          v-for="option in props.options"
          :key="option.value"
          :option="props.showRowHints ? option : undefined"
          :hint-count-label="props.hintCountLabel"
          :hint-open-delay-ms="props.hintOpenDelayMs"
          :hint-fade-duration-ms="props.hintFadeDurationMs"
          :placement="Placement.Right"
        >
          <ListboxPickerItem
            :value="option.value"
            :is-disabled="option.isDisabled"
            :data-empty="dataAttr(option.count === 0 && !isChosen(option))"
            class="data-[empty]:text-muted-foreground data-[empty]:opacity-60 max-lg:min-h-10"
          >
            <Icon v-if="option.icon" :icon="option.icon" :size="16" class="text-muted-foreground" />
            <span class="min-w-0 flex-1 truncate">{{ option.label }}</span>
            <span
              v-if="option.count !== undefined"
              data-pill-select-count
              class="min-w-[2ch] text-end tabular-nums text-muted-foreground"
            >
              {{ countText(option.count) }}
            </span>
            <span class="size-4 shrink-0">
              <Check v-if="isChosen(option)" class="size-4" data-pill-select-check />
            </span>
          </ListboxPickerItem>
          <template v-if="slots.hint" #content>
            <slot name="hint" :option="option" :surface="PillSelectSurface.Row" />
          </template>
        </PillSelectHint>
      </ListboxPicker>
    </PopoverContent>
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="props.name"
      :value="props.isMultiple ? chosenValues : (chosenValues[0] ?? null)"
    />
  </Popover>
</template>
