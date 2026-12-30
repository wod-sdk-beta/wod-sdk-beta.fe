<script lang="ts">
import { Size } from '../../../foundation/styles';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the row of emoji reactions. */
export interface ReactionPickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The emoji offered as buttons. */
  readonly emojis?: ReadonlyArray<string>;

  /** The pressed emoji, controlled: the `v-model` target. */
  readonly modelValue?: ReadonlyArray<string>;

  /** The initially pressed emoji when uncontrolled. */
  readonly defaultValue?: ReadonlyArray<string>;

  /* A prop, not an emit: its presence is what renders the button. */
  /** Opens the full picker from the trailing button, which renders only with this handler. */
  readonly onMore?: () => void;

  /** The button size. Default `md`. */
  readonly size?: Extract<Size, typeof Size.Sm | typeof Size.Md>;

  /** The id of the toolbar. Default the surrounding field's. */
  readonly id?: string;

  /** The disabled state. Default the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Keeps the pressed emoji and refuses changes. Default the surrounding field's. */
  readonly isReadOnly?: boolean;

  /** The name the form submits each pressed emoji under. */
  readonly name?: string;
}

/** @internal The emoji offered unless `emojis` says otherwise. */
const DefaultReactions: ReadonlyArray<string> = ['👍', '❤️', '😂', '🎉', '😮', '😢', '🚀'];
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import { Plus } from 'lucide-vue-next';
import { AriaAttribute, dataAttr, isRightToLeft, Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { cn, FocusRing, useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { ReactionSizeClass } from './ReactionPicker.variants';

/** Renders a toolbar of emoji toggles, plus a `+` that hands off to a fuller picker. */
defineOptions({ name: 'ReactionPicker', inheritAttrs: false });

const props = withDefaults(defineProps<ReactionPickerProps>(), {
  emojis: () => DefaultReactions,
  size: Size.Md,
  modelValue: undefined,
  defaultValue: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader presses or releases an emoji. */
  'update:modelValue': [value: ReadonlyArray<string>];
}>();

/* A toolbar has no `aria-readonly`, so a hint describes the read-only state. */
const control = useFieldControl(props, {
  owned: [AriaAttribute.Label, AriaAttribute.LabelledBy, 'form'],
  isHost: true,
  hasReadOnlyHint: true,
});
const locale = useLocale();

const controlled = useControlled<ReadonlyArray<string>>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? [],
  onChange: (next) => emit('update:modelValue', next),
});

const selected = controlled.value;

const isMoreShown = computed(() => props.onMore !== undefined);

/* The toolbar's one tab stop, moved by the arrows (mirrored right to left), Home, End and a pointer's focus. */
const stop = shallowRef(0);
/* Clamped, so a shorter emoji list never leaves the toolbar without a tab stop. */
const tabStop = computed(() => Math.min(stop.value, props.emojis.length - (isMoreShown.value ? 0 : 1)));

const { classes: rootClass } = useRootAttrs(() => [
  'inline-flex items-center gap-1 rounded-full border border-border bg-popover p-1 shadow-sm',
  control.isDisabled && 'cursor-not-allowed opacity-50',
  control.isReadOnly && 'bg-muted',
]);

const buttonClass = computed(() =>
  cn(
    'inline-flex items-center justify-center rounded-full',
    FocusRing.Ring,
    ReactionSizeClass[props.size],
    control.isDisabled && 'cursor-not-allowed',
    control.isReadOnly && 'cursor-default',
  ),
);

function isActive(emoji: string): boolean {
  return selected.value.includes(emoji);
}

/** Presses the emoji, or releases a pressed one. */
function toggle(emoji: string): void {
  if (control.isInactive) return;
  controlled.setValue(isActive(emoji) ? selected.value.filter((entry) => entry !== emoji) : [...selected.value, emoji]);
}

function openFullPicker(): void {
  if (!control.isInactive) props.onMore?.();
}

const root = useTemplateRef<HTMLDivElement>('root');
const formInput = useTemplateRef<FormElementHandle>('formInput');
useNativeFormReset(formInput, controlled.reset);

/** The rendered toolbar. */
defineExpose({ el: root });

function buttons(): Array<HTMLButtonElement> {
  return [...(root.value?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
}

function onFocusin(event: FocusEvent): void {
  const index = buttons().indexOf(event.target as HTMLButtonElement);
  if (index >= 0) stop.value = index;
}

function onKeydown(event: KeyboardEvent): void {
  const all = buttons();
  const index = all.indexOf(event.target as HTMLButtonElement);
  if (index < 0) return;
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(root.value));
  let target: number;
  if (event.key === next) target = (index + 1) % all.length;
  else if (event.key === previous) target = (index - 1 + all.length) % all.length;
  else if (event.key === Key.Home) target = 0;
  else if (event.key === Key.End) target = all.length - 1;
  else return;
  event.preventDefault();
  all[target]?.focus();
}
</script>

<template>
  <div
    ref="root"
    role="toolbar"
    :id="control.id"
    :aria-label="control.ariaLabel ?? locale.t('ReactionPicker.reactionPicker', undefined, 'Reaction picker')"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :data-invalid="dataAttr(control.isInvalid)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
    @keydown="onKeydown"
    @focusin="onFocusin"
  >
    <button
      v-for="(emoji, index) in props.emojis"
      :key="emoji"
      type="button"
      :tabindex="index === tabStop ? 0 : -1"
      :disabled="control.isDisabled"
      :data-active="dataAttr(isActive(emoji))"
      :aria-pressed="isActive(emoji)"
      :aria-label="locale.t('ReactionPicker.reactWith', { emoji }, 'React with {emoji}')"
      :class="
        cn(
          buttonClass,
          'leading-none transition-transform',
          !control.isInactive && 'hover:scale-125 hover:bg-muted active:scale-125 active:bg-muted',
          isActive(emoji) && 'bg-primary-soft',
        )
      "
      @click="toggle(emoji)"
    >
      <span aria-hidden="true">{{ emoji }}</span>
    </button>
    <button
      v-if="isMoreShown"
      type="button"
      :tabindex="props.emojis.length === tabStop ? 0 : -1"
      :disabled="control.isDisabled"
      :aria-label="locale.t('ReactionPicker.moreReactions', undefined, 'More reactions')"
      :class="
        cn(
          buttonClass,
          'text-muted-foreground transition-colors',
          !control.isInactive && 'hover:bg-muted hover:text-foreground active:bg-muted active:text-foreground',
        )
      "
      @click="openFullPicker"
    >
      <Plus class="h-4 w-4" />
    </button>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="selected" />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
  </div>
</template>
