<script lang="ts">
import type { ButtonHTMLAttributes } from 'vue';
import { AriaAttribute, ButtonType } from '../../../foundation/dom';
import type { IconAdapter } from '../../../foundation/icons';
import { Align, Side, Size, type InlineSide } from '../../../foundation/styles';
import { ButtonIconSize } from '../button/Button.variants';
import { SpeedDialGroupDirection } from './SpeedDialGroupContext';

/** @internal An attribute name this component derives or requires. */
type RequiredAttribute = typeof AriaAttribute.Label;

/** @internal The native attributes, with the name an icon-only button must carry. */
type SpeedDialGroupActionAttributes = Omit<ButtonHTMLAttributes, 'children'> & Record<RequiredAttribute, string>;

/** Defines props for one speed-dial action. */
export interface SpeedDialGroupActionProps extends /* @vue-ignore */ SpeedDialGroupActionAttributes {
  /** The action's glyph as an icon component; the `icon` slot and plain children win. */
  readonly icon?: IconAdapter;

  /** The label pill rendered beside the button. Prefer the `tooltip` slot. */
  readonly tooltip?: string;

  /** The button type. Default `ButtonType.Button`. */
  readonly type?: ButtonType;
}

/** @internal The inline side of its button the label pill sits on: the start only when the dial fans to the end. */
const DirectionLabelEdge: Readonly<Record<SpeedDialGroupDirection, InlineSide>> = {
  [SpeedDialGroupDirection.Up]: Align.End,
  [SpeedDialGroupDirection.Down]: Align.End,
  [SpeedDialGroupDirection.Start]: Align.End,
  [SpeedDialGroupDirection.End]: Align.Start,
};

/** @internal The size of the `icon` glyph: the one a 40px `Button` draws. */
const IconSize = ButtonIconSize[Size.Md];
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { Direction, useDirection } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { SpeedDialActionClass } from './SpeedDialGroup.variants';
import { InactiveActionSelector, useSpeedDialContext } from './SpeedDialGroupContext';

/** Renders one icon button of an open speed dial, with an optional label pill beside it. */
defineOptions({ name: 'SpeedDialGroupAction', inheritAttrs: false });

const props = withDefaults(defineProps<SpeedDialGroupActionProps>(), {
  type: ButtonType.Button,
});

const emit = defineEmits<{
  /** Fires when the action is chosen — the dial closes and focus returns to the trigger afterwards. */
  select: [];
}>();

defineSlots<{
  /** The action's glyph. Preferred over the `icon` prop. */
  icon?(): unknown;
  /** The glyph as plain children; the `icon` slot wins. */
  default?(): unknown;
  /** The label pill beside the button. Preferred over the `tooltip` prop. */
  tooltip?(): unknown;
}>();

const context = useSpeedDialContext();
const direction = useDirection();
const { classes: buttonClass, rest: passthroughAttrs } = useRootAttrs(() => SpeedDialActionClass.Button);

const root = useTemplateRef<HTMLButtonElement>('root');

const labelEdge = computed(() => DirectionLabelEdge[context.direction]);

/** The physical side the pill lands on: the inline start is the left in LTR and the right in RTL. */
const labelSide = computed<Side>(() => {
  const isStart = labelEdge.value === Align.Start;
  return isStart === (direction.value === Direction.Ltr) ? Side.Left : Side.Right;
});

const hasTooltipSlot = useHasSlot('tooltip');
const hasTooltip = computed(() => props.tooltip !== undefined || hasTooltipSlot.value);

/** Whether the action takes a press: its dial is open and nothing marks it inactive. */
function isUsable(): boolean {
  return context.open && !root.value?.matches(InactiveActionSelector);
}

/** Chooses the action, unless the caller's own click cancelled it. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented || !isUsable()) return;
  emit('select');
  context.setOpen(false);
}

/** Stops a press on an unusable action before any listener, the caller's included. */
function handleClickCapture(event: MouseEvent): void {
  if (isUsable()) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}

defineExpose({ el: root });
</script>

<template>
  <li role="none" :data-side="labelSide" :class="SpeedDialActionClass.Item">
    <span v-if="hasTooltip && labelEdge === Align.Start" :class="SpeedDialActionClass.Label">
      <slot name="tooltip">{{ tooltip }}</slot>
    </span>
    <button
      ref="root"
      v-bind="passthroughAttrs"
      :type="type"
      role="menuitem"
      :class="buttonClass"
      @click.capture="handleClickCapture"
      @click="handleClick"
    >
      <!-- Precedence: the `icon` slot, then plain children, then the `icon` prop. -->
      <slot name="icon">
        <slot><Icon v-if="icon !== undefined" :icon="icon" :size="IconSize" /></slot>
      </slot>
    </button>
    <span v-if="hasTooltip && labelEdge === Align.End" :class="SpeedDialActionClass.Label">
      <slot name="tooltip">{{ tooltip }}</slot>
    </span>
  </li>
</template>
