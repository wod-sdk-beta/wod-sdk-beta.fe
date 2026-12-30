<script lang="ts">
import type { NativeTextareaAttributes } from '../NativeControlAttributes';

/** Defines one person, tag or item a mention can insert. */
export interface MentionOption {
  /** The option's identity, carried by the `mention` event. */
  readonly value: string;

  /** The visible name; also what the default filter matches and what gets inserted. */
  readonly label: string;

  /** The secondary line under the label. */
  readonly description?: string;
}

/** Defines props for the text field with mention suggestions. */
export interface MentionInputProps extends /* @vue-ignore */ NativeTextareaAttributes {
  /** The text, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial text when uncontrolled. */
  readonly defaultValue?: string;

  /** The suggestions; update them from `search` for server-side lookup. */
  readonly options: ReadonlyArray<MentionOption>;

  /** The character that starts a mention. Default `@`. */
  readonly trigger?: string;

  /** Decides which options match the typed query. Default the label, whatever the case or accents. */
  readonly filter?: (option: MentionOption, query: string) => boolean;

  /** Builds the inserted text. Default the trigger and the label (`@Ada Lovelace`). */
  readonly format?: (option: MentionOption) => string;

  /** The most suggestions listed. Default 8. */
  readonly maxSuggestions?: number;

  /** The visible text rows. Default 3. */
  readonly rows?: number;

  /** The empty-state text. */
  readonly placeholder?: string;

  /** The field's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the text submitted. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The field name; the text submits with the form. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { Key, KeyExtensions } from '../../../foundation/dom';
import { CaretExtensions } from '../../../foundation/dom/CaretExtensions';
import { useLocale } from '../../../foundation/i18n';
import { translateCount } from '../../../foundation/i18n/TranslateCount';
import { useId } from '../../../foundation/identifiers';
import { AnchoredPositioner, Placement, Portal } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { inputBaseVariants } from '../InputStyles';
import { OptionSearchExtensions } from '../OptionSearchExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';
import { MentionExtensions, type ActiveMention } from './MentionExtensions';
import { MentionListClass, mentionOptionVariants } from './MentionInput.variants';

/** Renders a multi-line field that suggests items after a trigger character (`@`) and inserts the pick in place. */
defineOptions({ name: 'MentionInput', inheritAttrs: false });

defineSlots<{
  /** Replaces a suggestion's content. */
  option?(props: { option: MentionOption; isHighlighted: boolean }): unknown;
}>();

const props = withDefaults(defineProps<MentionInputProps>(), {
  modelValue: undefined,
  defaultValue: '',
  trigger: '@',
  filter: undefined,
  format: undefined,
  maxSuggestions: 8,
  rows: 3,
  placeholder: undefined,
  id: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  name: undefined,
});

const emit = defineEmits<{
  /** Fires when the text changes. */
  'update:modelValue': [text: string];

  /** Fires when the typed mention query changes, to fetch matching `options` for server-side lookup. */
  search: [query: string];

  /** Fires when the reader inserts a suggestion. */
  mention: [option: MentionOption];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['value'] });
const { classes: textareaClass } = useRootAttrs(() => [
  inputBaseVariants({ state: control.state }),
  'h-auto min-h-20 resize-y py-2',
]);
const listId = useId('mention-list');

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue,
  onChange: (next) => emit('update:modelValue', next),
});
const text = controlled.value;

const textarea = useTemplateRef<HTMLTextAreaElement>('textarea');
const marker = useTemplateRef<HTMLElement>('marker');
const active = shallowRef<ActiveMention | null>(null);
const dismissedStart = ref<number | null>(null);
const highlighted = ref(0);
const markerStyle = shallowRef<Record<string, string>>({ top: '0px', left: '0px', height: '0px' });

const suggestions = computed<ReadonlyArray<MentionOption>>(() => {
  const mention = active.value;
  if (!mention) return [];
  const matches =
    props.filter ??
    ((option: MentionOption, query: string) =>
      OptionSearchExtensions.matches(option.label, query, locale.locale.value));
  return props.options.filter((option) => matches(option, mention.query)).slice(0, Math.max(1, props.maxSuggestions));
});

const isOpen = computed(
  () =>
    active.value !== null &&
    active.value.start !== dismissedStart.value &&
    suggestions.value.length > 0 &&
    !control.isInactive,
);

const announcement = computed(() => {
  if (!isOpen.value) return '';
  const count = suggestions.value.length;
  return translateCount(
    locale,
    count,
    { count },
    {
      one: ['MentionInput.suggestionsOne', '{count} suggestion'],
      many: ['MentionInput.suggestions', '{count} suggestions'],
    },
  );
});

watch(
  () => active.value?.query,
  (query) => {
    if (query !== undefined) emit('search', query);
  },
);

watch(suggestions, (list) => {
  if (highlighted.value >= list.length) highlighted.value = 0;
});

useNativeFormReset(textarea, controlled.reset, restore);

/** Shows the model in the text box again and closes the suggestions, after a form reset. */
function restore(): void {
  if (textarea.value) textarea.value.value = text.value;
  active.value = null;
  dismissedStart.value = null;
}

/** Moves the anchor marker under the mention's trigger, where the suggestions open. */
function place(start: number): void {
  const element = textarea.value;
  if (!element) return;
  const caret = CaretExtensions.offsetOf(element, start);
  markerStyle.value = {
    top: `${element.offsetTop + caret.top}px`,
    left: `${element.offsetLeft + caret.left}px`,
    height: `${caret.height}px`,
  };
}

/** Reads the mention around the caret after every edit or caret move. */
function sync(): void {
  const element = textarea.value;
  if (!element) return;
  const caret = element.selectionStart ?? element.value.length;
  const found = element.selectionEnd === caret ? MentionExtensions.find(element.value, caret, props.trigger) : null;
  if (!found) {
    active.value = null;
    dismissedStart.value = null;
    return;
  }
  if (active.value?.start !== found.start) {
    highlighted.value = 0;
    place(found.start);
  }
  active.value = found;
}

function onInput(event: Event): void {
  /* An IME's half-composed text is not the value yet: `compositionend` commits it. */
  if ((event as InputEvent).isComposing) return;
  controlled.setValue((event.target as HTMLTextAreaElement).value);
  sync();
}

/** Replaces the typed mention with the formatted pick and parks the caret after it. */
function insert(option: MentionOption): void {
  const element = textarea.value;
  const mention = active.value;
  if (!element || !mention) return;
  const caret = element.selectionStart ?? element.value.length;
  const picked = props.format ? props.format(option) : `${props.trigger}${option.label}`;
  const insertion = MentionExtensions.insert(element.value, mention, caret, picked);
  controlled.setValue(insertion.text);
  emit('mention', option);
  active.value = null;
  void nextTick(() => {
    element.focus();
    element.setSelectionRange(insertion.caret, insertion.caret);
  });
}

function onKeydown(event: KeyboardEvent): void {
  /* Enter or Tab that confirms an IME conversion belongs to the IME. */
  if (KeyExtensions.isComposing(event) || !isOpen.value) return;
  const count = suggestions.value.length;
  if (event.key === Key.ArrowDown) highlight((highlighted.value + 1) % count);
  else if (event.key === Key.ArrowUp) highlight((highlighted.value - 1 + count) % count);
  else if (event.key === Key.Enter || event.key === Key.Tab) insert(suggestions.value[highlighted.value]!);
  else if (event.key === Key.Escape) dismissedStart.value = active.value?.start ?? null;
  else return;
  event.preventDefault();
}

function optionId(index: number): string {
  return `${listId}-${index}`;
}

/** Highlights a suggestion by key, and scrolls the list to it: the focus stays in the text box. */
function highlight(index: number): void {
  highlighted.value = index;
  textarea.value?.ownerDocument.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' });
}

/** The rendered `<textarea>`. */
defineExpose({ el: textarea });
</script>

<template>
  <div class="relative w-full">
    <textarea
      ref="textarea"
      v-bind="control.inputAttrs"
      :value="text"
      :rows="props.rows"
      :name="props.name"
      :placeholder="props.placeholder"
      aria-autocomplete="list"
      :aria-controls="isOpen ? listId : undefined"
      :aria-activedescendant="isOpen ? optionId(highlighted) : undefined"
      :class="textareaClass"
      @input="onInput"
      @compositionend="onInput"
      @keydown="onKeydown"
      @keyup="sync"
      @click="sync"
      @blur="active = null"
    />
    <span ref="marker" class="pointer-events-none absolute w-px" :style="markerStyle" aria-hidden="true" />
    <Portal v-if="isOpen">
      <AnchoredPositioner :anchor="marker" :placement="Placement.BottomStart" :offset="4" class="z-popover">
        <ul
          :id="listId"
          role="listbox"
          :aria-label="locale.t('MentionInput.label', undefined, 'Suggestions')"
          :class="MentionListClass"
        >
          <li
            v-for="(option, index) in suggestions"
            :id="optionId(index)"
            :key="option.value"
            role="option"
            :aria-selected="index === highlighted"
            :class="mentionOptionVariants({ isHighlighted: index === highlighted })"
            @mousedown.prevent
            @pointermove="highlighted = index"
            @click="insert(option)"
          >
            <slot name="option" :option="option" :is-highlighted="index === highlighted">
              <span class="truncate">{{ option.label }}</span>
              <span v-if="option.description" class="truncate text-xs text-muted-foreground">
                {{ option.description }}
              </span>
            </slot>
          </li>
        </ul>
      </AnchoredPositioner>
    </Portal>
    <span class="sr-only" aria-live="polite">{{ announcement }}</span>
  </div>
</template>
