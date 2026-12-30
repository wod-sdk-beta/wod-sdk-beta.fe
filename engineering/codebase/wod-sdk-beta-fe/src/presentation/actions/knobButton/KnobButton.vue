<script lang="ts">
import type { ButtonHTMLAttributes } from 'vue';
import type { InlineSide } from '../../../foundation/styles';
import { KnobTone, KnobTrackTone } from './KnobButton.variants';

/** @internal The native button attributes the control forwards; `click` is the component's own emit. */
type KnobButtonAttributes = Omit<ButtonHTMLAttributes, 'type' | 'disabled' | 'onClick'>;

/** Defines props for the knob button. */
export interface KnobButtonProps extends /* @vue-ignore */ KnobButtonAttributes {
  /** The side of the track the knob rests at. */
  readonly knobSide: InlineSide;

  /** The colouring of the track. Default `neutral`. */
  readonly tone?: KnobTrackTone;

  /** The fill of the knob. Default `outline`. */
  readonly knobTone?: KnobTone;

  /** The disabled state: dims the track and drops clicks and the tab stop. Inherited from an enclosing `Field`. */
  readonly isDisabled?: boolean;

  /** The loading state: a spinner in the knob and `aria-busy`; clicks wait and the focus stays. */
  readonly isLoading?: boolean;

  /** The read-only state: a `div` that shows the same track and takes no action. */
  readonly isReadOnly?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import { AriaAttribute, AttributeValue, ButtonType, HtmlElement, dataAttr } from '../../../foundation/dom';
import { SpinnerGlyph } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';
import { OptionalExtensions } from '../../../foundation/optionals';
import { useFormControl } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { knobButtonVariants } from './KnobButton.variants';

/** Renders a toggle-shaped button: a pill track with words and a knob that rests at one of its ends. */
defineOptions({ name: 'KnobButton', inheritAttrs: false });

const props = withDefaults(defineProps<KnobButtonProps>(), {
  tone: KnobTrackTone.Neutral,
  knobTone: KnobTone.Outline,
  /* An `undefined` default stops Vue casting an absent boolean to `false`, so it can inherit from a `Field`. */
  isDisabled: undefined,
  isLoading: false,
  isReadOnly: false,
});

defineSlots<{
  /** The words on the track. */
  default?(): unknown;
  /** The icon in the knob; the loading spinner replaces it. */
  knob?(): unknown;
}>();

const emit = defineEmits<{
  /** Fires when the button is pressed while it can act. */
  click: [event: MouseEvent];
}>();

const attrs = useAttrs();

/* Bound as the object, never destructured: its fields are live getters. */
const formControl = useFormControl();
const isInactive = computed(() => props.isDisabled ?? formControl?.isDisabled ?? false);

/** Whether the caller names the control, which leaves the words to describe it. */
const isNamed = computed(() => Boolean(attrs[AriaAttribute.Label] ?? attrs[AriaAttribute.LabelledBy]));

/* The words' id, which describes a control the caller names. */
const wordsId = useId('knob-words');

const styles = computed(() =>
  knobButtonVariants({
    knobSide: props.knobSide,
    tone: props.tone,
    knobTone: props.knobTone,
    isDisabled: isInactive.value,
  }),
);

/** The caller's description, followed by the words of a control the caller names. */
const describedBy = computed(() => {
  const own = attrs[AriaAttribute.DescribedBy] as string | undefined;
  return [own, isNamed.value ? wordsId : undefined].filter(Boolean).join(' ') || undefined;
});

const { classes: rootClass, rest } = useRootAttrs(() => styles.value.root());

/** What only one of the two elements takes: the button's state, or the role a bare `div` needs to keep its name. */
const elementAttrs = computed(() =>
  props.isReadOnly
    ? { role: (attrs.role as string | undefined) ?? (isNamed.value ? 'group' : undefined) }
    : {
        type: ButtonType.Button,
        disabled: isInactive.value,
        [AriaAttribute.Disabled]: OptionalExtensions.from(props.isLoading, AttributeValue.True),
      },
);

/** The caller's attributes but `class`, under the control's own. */
const rootAttrs = computed(() => ({
  ...rest.value,
  ...elementAttrs.value,
  [AriaAttribute.DescribedBy]: describedBy.value,
  [AriaAttribute.Busy]: OptionalExtensions.from(props.isLoading, AttributeValue.True),
  'data-disabled': dataAttr(isInactive.value),
  'data-knob-side': props.knobSide,
  'data-track-tone': props.tone,
}));

/** Emits the press, unless the control cannot act. */
function handleClick(event: MouseEvent): void {
  if (props.isReadOnly || isInactive.value || props.isLoading) return;
  emit('click', event);
}

const root = useTemplateRef<HTMLElement>('root');

/** The rendered element. */
defineExpose({ el: root });
</script>

<template>
  <component
    :is="props.isReadOnly ? HtmlElement.Div : HtmlElement.Button"
    ref="root"
    v-bind="rootAttrs"
    :class="rootClass"
    @click="handleClick"
  >
    <span :class="styles.knob()" aria-hidden="true" data-knob :data-knob-tone="props.knobTone">
      <SpinnerGlyph v-if="props.isLoading" class="size-4" data-knob-spinner />
      <slot v-else name="knob" />
    </span>
    <span :id="wordsId" :class="styles.words()" data-knob-words>
      <slot />
    </span>
  </component>
</template>
