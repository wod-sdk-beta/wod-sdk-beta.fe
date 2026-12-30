<script lang="ts">
import { Tone } from '../../../foundation/styles';
import type { InputSize } from '../InputStyles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the field that collects tags. */
export interface TagsInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** The committed tags, controlled. The `v-model` binding target. */
  readonly modelValue?: ReadonlyArray<string>;

  /** The initial tags when uncontrolled. */
  readonly defaultValue?: ReadonlyArray<string>;

  /** The in-flight text, controlled. The `v-model:input-value` binding target. */
  readonly inputValue?: string;

  /** The empty-state placeholder. */
  readonly placeholder?: string;

  /** The characters that commit the current input. Enter and Tab always do. */
  readonly delimiters?: ReadonlyArray<string>;

  /** Decides which tags commit; a prop, since it returns a verdict. Default: non-empty after trim. */
  readonly validate?: (tag: string) => boolean;

  /** Whether the same tag may be committed twice. Default `false`. */
  readonly canAddDuplicates?: boolean;

  /** The cap on committed tags. */
  readonly maxTags?: number;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The field name; each tag submits under it, one entry per tag. */
  readonly name?: string;

  /** The color treatment of the tags. Default `neutral`. */
  readonly tagVariant?: Tone;

  /** The control's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** Marks the draft field required. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useAttrs, useTemplateRef } from 'vue';
import { AriaAttribute, dataAttr, Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { cn, useRootAttrs } from '../../../foundation/styles';
import Tag from '../../display/tag/Tag.vue';
import { frameRingVariants } from '../FrameRingStyles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { inputBaseVariants } from '../InputStyles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { TagsInputFieldClass } from './TagsInput.variants';

/** Renders committed tags as pills beside a free-form input — Enter, comma or Tab commits the next one. */
/* `inheritAttrs: false`: `class` lands on the frame, every other attribute on the inner `<input>`. */
defineOptions({ name: 'TagsInput', inheritAttrs: false });

const inputProps = withDefaults(defineProps<TagsInputProps>(), {
  delimiters: () => [','],
  validate: (tag: string) => tag.trim().length > 0,
  tagVariant: Tone.Neutral,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isInvalid: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});
const props = useLocaleDefaults(inputProps, 'TagsInput', { placeholder: 'Add tag…' });

const emit = defineEmits<{
  /** Fires when the reader commits or removes a tag. */
  'update:modelValue': [tags: ReadonlyArray<string>];
  /** Fires when the reader edits the uncommitted draft text. */
  'update:inputValue': [input: string];
}>();

const attrs = useAttrs();
const locale = useLocale();
/* The tags are the value: the empty draft field takes `aria-required`, never a native `required`. */
const control = useFieldControl(props, { owned: ['value', AriaAttribute.Required] });

const tagsControlled = useControlled<ReadonlyArray<string>>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? [],
  onChange: (next) => emit('update:modelValue', next),
});
const textControlled = useControlled<string>({
  controlled: () => props.inputValue,
  default: () => '',
  onChange: (next) => emit('update:inputValue', next),
});
const tags = tagsControlled.value;
const text = textControlled.value;

const root = useTemplateRef<HTMLDivElement>('root');
const input = useTemplateRef<HTMLInputElement>('input');
const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  tagsControlled.reset();
  textControlled.reset();
});
/* A first Backspace on an empty draft marks the last tag, a second removes it. */
const pendingDelete = ref(false);

const requiredAttr = computed(
  () => (attrs[AriaAttribute.Required] as 'true' | 'false' | boolean | undefined) ?? (control.isRequired || undefined),
);
const inputPlaceholder = computed(() => (tags.value.length === 0 ? props.placeholder : undefined));

const { classes: rootClass } = useRootAttrs(() => [
  inputBaseVariants({ size: props.size, state: control.state }),
  frameRingVariants({ isInvalid: control.isInvalid, isReadOnly: control.isReadOnly }),
  'h-auto min-h-10 flex-wrap items-center gap-1.5 py-1.5',
  control.isDisabled && 'cursor-not-allowed opacity-60',
]);

/** Adds the text as a tag and empties the draft; returns whether the text made a tag. */
function commit(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || !props.validate(trimmed)) return false;
  if (!props.canAddDuplicates && tags.value.includes(trimmed)) return false;
  if (props.maxTags != null && tags.value.length >= props.maxTags) return false;
  tagsControlled.setValue([...tags.value, trimmed]);
  textControlled.setValue('');
  return true;
}

function removeAt(index: number): void {
  tagsControlled.setValue(tags.value.filter((_, i) => i !== index));
}

/** Removes a tag by its close button, whose focus goes to the next close button, else to the draft field. */
async function close(index: number): Promise<void> {
  const hadFocus = root.value?.contains(root.value.ownerDocument.activeElement) ?? false;
  removeAt(index);
  if (!hadFocus) return;
  await nextTick();
  const buttons = root.value?.querySelectorAll('button');
  (buttons?.[Math.min(index, buttons.length - 1)] ?? input.value)?.focus();
}

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  const field = event.target as HTMLInputElement;
  /* A phone keyboard reports no key for a delimiter, so there it arrives in the text. */
  const delimiter = props.delimiters.find((mark) => mark !== '' && field.value.endsWith(mark));
  if (delimiter) field.value = field.value.slice(0, -delimiter.length);
  textControlled.setValue(field.value);
  if (delimiter && commit(field.value)) field.value = '';
}

/* Runs after any `@keydown` of the caller, which is bound first. */
function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.defaultPrevented || control.isInactive) return;
  if (event.key === Key.Enter || (event.key === Key.Tab && text.value)) {
    if (text.value) {
      if (event.key === Key.Enter) event.preventDefault();
      commit(text.value);
      pendingDelete.value = false;
    }
    return;
  }
  if (props.delimiters.includes(event.key)) {
    event.preventDefault();
    commit(text.value);
    pendingDelete.value = false;
    return;
  }
  if (event.key === Key.Backspace && !text.value && tags.value.length > 0) {
    if (pendingDelete.value) {
      event.preventDefault();
      removeAt(tags.value.length - 1);
      pendingDelete.value = false;
    } else {
      pendingDelete.value = true;
    }
    return;
  }
  pendingDelete.value = false;
}

/* Blur commits whatever the caller's handler did. */
function onBlur(): void {
  if (text.value && !control.isInactive) commit(text.value);
  pendingDelete.value = false;
}

function onContainerClick(event: MouseEvent): void {
  if (event.target === event.currentTarget) input.value?.focus();
}

function isPendingDelete(index: number): boolean {
  return pendingDelete.value && index === tags.value.length - 1;
}

/** `Tag` draws its close button only while `close` has a listener, so a locked field binds none. */
function tagListeners(index: number): Record<string, () => void> {
  if (control.isInactive) return {};
  return { close: () => void close(index) };
}

function tagClass(index: number): string {
  return cn(isPendingDelete(index) && 'ring-1 ring-ring');
}

/** The rendered `<input>`. */
defineExpose({ el: input });
</script>

<template>
  <div
    :key="formResetRevision"
    ref="root"
    role="group"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :data-invalid="dataAttr(control.isInvalid)"
    :class="rootClass"
    @click="onContainerClick"
  >
    <Tag
      v-for="(tag, index) in tags"
      :key="`${tag}-${index}`"
      :variant="props.tagVariant"
      :close-label="locale.t('TagsInput.removeTag', { label: tag }, 'Remove {label}')"
      :data-pending-delete="dataAttr(isPendingDelete(index))"
      :class="tagClass(index)"
      v-on="tagListeners(index)"
    >
      {{ tag }}
    </Tag>
    <input
      ref="input"
      type="text"
      :id="control.id"
      :value="text"
      :placeholder="inputPlaceholder"
      :disabled="control.isDisabled"
      :readonly="control.isReadOnly"
      :aria-invalid="control.isInvalid || undefined"
      :aria-labelledby="control.ownIdLabel"
      :aria-describedby="control.describedBy"
      :aria-required="requiredAttr"
      :class="TagsInputFieldClass"
      v-bind="control.passthroughAttrs"
      @input="onInput"
      @compositionend="onInput"
      @keydown="onKeydown"
      @blur="onBlur"
    />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="tags" />
  </div>
</template>
