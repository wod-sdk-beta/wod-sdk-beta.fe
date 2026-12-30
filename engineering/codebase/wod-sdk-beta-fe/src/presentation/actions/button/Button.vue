<script lang="ts">
import type { ButtonHTMLAttributes, FunctionalComponent } from 'vue';
import { AriaAttribute, ButtonType } from '../../../foundation/dom';
import type { IconAdapter } from '../../../foundation/icons';
import { renderableChildren } from '../../../foundation/primitives';
import { Size, type ColorTone, type Shape } from '../../../foundation/styles';
import type { ButtonVariant, ButtonVariants } from './Button.variants';

/** @internal The native attributes and variant keys `ButtonProps` inherits; `onClick` stays typed for `@click`. */
type ButtonAttributes = Omit<ButtonHTMLAttributes, 'type' | 'disabled' | 'color'> &
  Omit<ButtonVariants, 'size' | 'variant' | 'tone' | 'shape' | 'unavailable'>;

/** Defines props for the button. */
export interface ButtonProps extends /* @vue-ignore */ ButtonAttributes {
  /** The visual surface style. */
  readonly variant?: ButtonVariant;

  /** The semantic tone palette. */
  readonly tone?: ColorTone;

  /** The button silhouette (default · square · circle · pill). */
  readonly shape?: Shape;

  /** The size step. Default `md` through the variants. */
  readonly size?: Size;

  /** The leading glyph, drawn at the step's icon size; the `leading` slot wins over it. */
  readonly icon?: IconAdapter;

  /** The action-loading state — a spinner replaces the leading icon, the label stays, it dims and blocks clicks. */
  readonly isLoading?: boolean;

  /** The text that replaces the label while loading; omit it to keep the label. Consumer-supplied (i18n). */
  readonly loadingLabel?: string;

  /** The content-loading state — keeps size and radius, masks content; follows a `DataRegion` first load. */
  readonly isSkeleton?: boolean;

  /** The disabled state — drops focus order and clicks. Inherited from an enclosing `Field`. */
  readonly isDisabled?: boolean;

  /** The unavailable state — keeps the tab stop, swallows presses and draws a dashed, dimmed box. */
  readonly isUnavailable?: boolean;

  /** The reason shown in a `Tooltip` and read as the description while unavailable. Consumer-supplied (i18n). */
  readonly unavailableLabel?: string;

  /** The full-width state — stretches to fill container width. */
  readonly isFullWidth?: boolean;

  /** The multi-line state — allows label wrap; default truncates to single line. */
  readonly isMultiline?: boolean;

  /** The as-child flag — renders as the single child element via `Primitive`'s `asChild` merge. */
  readonly asChild?: boolean;

  /** The button type. Default `ButtonType.Button` — NOT browser-default `'submit'`. */
  readonly type?: ButtonType;

  /** The long-press duration (ms). Default 500. Out-of-range values trigger a dev warning. */
  readonly longPressDelayMs?: number;

  /** The click-throttle window (ms) — first wins; subsequent swallowed via `preventDefault()`. */
  readonly throttleMs?: number;
}

/** @internal The component's name in its development warnings. */
const ComponentName = 'Button';

/** Defines the `data-state` of an inactive button. */
const ButtonDataState = {
  /** Refers to a running action. */
  Loading: 'loading',
  /** Refers to content not yet loaded. */
  Skeleton: 'skeleton',
  /** Refers to a disabled button. */
  Disabled: 'disabled',
  /** Refers to an unavailable button that keeps its tab stop. */
  Unavailable: 'unavailable',
} as const;

type ButtonDataState = (typeof ButtonDataState)[keyof typeof ButtonDataState];

/** @internal The attributes and listeners the button binds itself; `useRootAttrs` folds `class` in. */
const OwnedAttributes = [
  'style',
  AriaAttribute.DescribedBy,
  'onClick',
  'onPointerdown',
  'onPointerup',
  'onPointercancel',
  'onPointerleave',
  'onKeydown',
  'onKeyup',
  'onBlur',
] as const;

/** @internal Runs a release handler after a caller's `preventDefault()` too. */
const AnyRelease = { checkForDefaultPrevented: false } as const;

/** @internal Renders the button as it is where no `unavailableLabel` asks for a `Tooltip`. */
const PassThrough: FunctionalComponent = (_props, { slots }) => renderableChildren(slots.default?.())[0] ?? null;
</script>

<script setup lang="ts">
import { computed, shallowRef, useAttrs, useTemplateRef, watch, watchEffect, type ComponentPublicInstance } from 'vue';
import {
  composeEventHandlers,
  HtmlElement,
  PressExtensions,
  resolveElement,
  useHasListener,
  type PressEvent,
} from '../../../foundation/dom';
import { isActivation, isComposing } from '../../../foundation/dom/KeyExtensions';
import { clampLongPressDelay, useLongPress } from '../../../foundation/gestures';
import { useRootAttrs } from '../../../foundation/styles';
import { IsDevelopment } from '../../../foundation/config';
import { OptionalExtensions } from '../../../foundation/optionals';
import { Primitive, Slottable } from '../../../foundation/primitives';
import { useFormControl } from '../../../foundation/primitives/formControlContext/FormControlContext';
import { Icon, SpinnerGlyph } from '../../../foundation/icons';
import { useThrottleHandler } from '../../../foundation/async';
import { useId } from '../../../foundation/identifiers';
import { useIsSkeleton } from '../../feedback/skeletonState/SkeletonStateContext';
import Tooltip from '../../overlays/tooltip/Tooltip.vue';
import { ButtonIconSize, ButtonPartClass, buttonVariants } from './Button.variants';

/* The name is spelled out: `defineOptions()` is hoisted and cannot read `ComponentName`. */
/** Renders a button that runs one command, carrying tone and size variants plus loading and skeleton states. */
defineOptions({ name: 'Button', inheritAttrs: false });

const props = withDefaults(defineProps<ButtonProps>(), {
  type: ButtonType.Button,
  longPressDelayMs: PressExtensions.longPressDelayMs.default,
  /* `undefined` defaults stop Vue casting an absent boolean to `false`, so `isDisabled` can inherit from a `Field`. */
  isDisabled: undefined,
  isUnavailable: undefined,
  isLoading: undefined,
  isSkeleton: undefined,
  isFullWidth: undefined,
  isMultiline: undefined,
  asChild: false,
});

const emit = defineEmits<{
  /** Fires when the press begins — pointer-down OR Space/Enter keydown (first event in a gesture). */
  'press-start': [event: PressEvent<HTMLButtonElement>];

  /** Fires once per press, on its release, on the pointer or focus leaving, or on the button turning inactive. */
  'press-end': [event: PressEvent<HTMLButtonElement>];

  /** Fires when the pointer is held for `longPressDelayMs`. Suppresses the next click. */
  'long-press': [event: PressEvent<HTMLButtonElement>];
}>();

const slots = defineSlots<{
  /** The button's own label. Under `asChild`, the single element the button merges onto. */
  default?(): unknown;

  /** The indicator shown while loading. Falls back to the built-in `SpinnerGlyph`. */
  loading?(): unknown;

  /** Rendered before the label, for an icon. */
  leading?(): unknown;

  /** Rendered after the label, for an icon. */
  trailing?(): unknown;

  /** The content swapped in on hover / focus-visible, overlaying the label. */
  hover?(): unknown;
}>();

const attrs = useAttrs();

/* Bound as the object, never destructured: its fields are live getters. */
const formControl = useFormControl();
const resolvedDisabled = computed(() => props.isDisabled ?? formControl?.isDisabled ?? false);

/* An absent `isSkeleton` follows the nearest `DataRegion` first load. */
const skeletonActive = useIsSkeleton(() => props.isSkeleton);
const loadingActive = computed(() => !skeletonActive.value && !!props.isLoading);
/* `aria-disabled` arms `Primitive`'s activation guard, so an unavailable link does not navigate either. */
const isInactive = computed(
  () => loadingActive.value || skeletonActive.value || resolvedDisabled.value || !!props.isUnavailable,
);

/** Whether a long press is listened to: an unlistened button swallows no click after a hold. */
const hasLongPressListener = useHasListener('longPress');

/** The element's `data-state`, the strongest inactive state first. */
const dataState = computed<ButtonDataState | undefined>(() =>
  skeletonActive.value
    ? ButtonDataState.Skeleton
    : loadingActive.value
      ? ButtonDataState.Loading
      : resolvedDisabled.value
        ? ButtonDataState.Disabled
        : props.isUnavailable
          ? ButtonDataState.Unavailable
          : undefined,
);

const unavailableShown = computed(() => dataState.value === ButtonDataState.Unavailable);

/** The reason for the tooltip and the description, only while the unavailable state is the one shown. */
const unavailableReason = computed(() =>
  unavailableShown.value && props.unavailableLabel ? props.unavailableLabel : undefined,
);

/* The id of the hidden copy of the reason, which describes the button without a hover. */
const descriptionId = useId('unavailable');

/* An open `Tooltip` adds its own id to `aria-describedby`, so the hidden copy steps out meanwhile. */
const tooltipOpen = shallowRef(false);

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(
  () =>
    buttonVariants({
      variant: props.variant,
      tone: props.tone,
      size: props.size,
      shape: props.shape,
      fullWidth: props.isFullWidth,
      wrap: props.isMultiline,
      unavailable: unavailableShown.value,
    }),
  OwnedAttributes,
);

const iconSize = computed(() => ButtonIconSize[props.size ?? Size.Md]);

/** The clip on the loading and hover wrappers, which hold the label in a span of their own. */
const labelClipClass = computed(() => (props.isMultiline ? undefined : ButtonPartClass.Clip));

const wrapperProps = computed(() =>
  props.unavailableLabel === undefined
    ? {}
    : {
        content: props.unavailableLabel,
        isDisabled: unavailableReason.value === undefined,
        'onUpdate:open': (open: boolean) => {
          tooltipOpen.value = open;
        },
      },
);

const describedBy = computed(() => {
  const ids = [attrs[AriaAttribute.DescribedBy] as string | undefined];
  if (unavailableReason.value !== undefined && !tooltipOpen.value) ids.push(descriptionId);
  return ids.filter(Boolean).join(' ') || undefined;
});

/** The event that opened the press in progress, `null` between presses. */
let openPress: PressEvent<HTMLButtonElement> | null = null;
let longPressFired = false;

/* Read by `useLongPress`, which binds on the first post-flush run. */
const root = useTemplateRef<ComponentPublicInstance>('root');

/** The rendered element. */
const el = computed<HTMLElement | null>(() => resolveElement(root.value));

/* `useLongPress` cannot see a `pointerdown` the consumer prevented, so it is recorded at this handler's own time. */
const rejectedPointerDowns = new WeakSet<Event>();

/* The hold is `useLongPress`: it clamps the delay, cancels on a drift and drops a pending hold once inactive. */
useLongPress(
  () => el.value,
  (payload) => {
    if (isInactive.value || !hasLongPressListener.value || rejectedPointerDowns.has(payload.event)) return;
    longPressFired = true;
    emit('long-press', payload.event as PressEvent<HTMLButtonElement>);
  },
  () => ({ delayMs: props.longPressDelayMs, isEnabled: !isInactive.value }),
);

/* The attributes in merge order: the button's own, its event chain, then the caller's, which win. */
const rootProps = computed(() => ({
  as: HtmlElement.Button,
  type: props.asChild ? undefined : props.type,
  class: rootClass.value,
  style: attrs.style,
  disabled: OptionalExtensions.from(resolvedDisabled.value, true),
  [AriaAttribute.Busy]: OptionalExtensions.from(loadingActive.value || skeletonActive.value, true),
  [AriaAttribute.Disabled]: OptionalExtensions.from(isInactive.value, true),
  [AriaAttribute.DescribedBy]: describedBy.value,
  tabindex: OptionalExtensions.from(skeletonActive.value || resolvedDisabled.value, -1),
  'data-state': dataState.value,
  onClick: handleClick,
  onPointerdown: (event: PointerEvent) => {
    chain('onPointerdown', handlePointerDown)(event);
    if (event.defaultPrevented) rejectedPointerDowns.add(event);
  },
  /* A press that began must end, so the caller's `preventDefault()` does not skip a release. */
  onPointerup: chain('onPointerup', handleRelease, AnyRelease),
  onPointercancel: chain('onPointercancel', handleRelease, AnyRelease),
  /* The release may target another element, so the press ends at the button's edge. */
  onPointerleave: chain('onPointerleave', handleRelease, AnyRelease),
  onKeydown: chain('onKeydown', handleKeyDown),
  onKeyup: chain('onKeyup', handleKeyUp, AnyRelease),
  onBlur: chain('onBlur', handleBlur, AnyRelease),
  ...definedAttrs(passthroughAttrs.value),
}));

if (IsDevelopment) watchEffect(warnOfMisuse);

/** Warns of props that contradict each other, a clamped delay and a missing accessible name. */
function warnOfMisuse(): void {
  if (props.isLoading && props.isSkeleton) {
    console.warn(
      `[${ComponentName}] \`isLoading\` and \`isSkeleton\` are mutually exclusive — \`isSkeleton\` takes precedence.`,
    );
  }
  const clampedDelay = clampLongPressDelay(props.longPressDelayMs);
  if (clampedDelay !== props.longPressDelayMs) {
    console.warn(
      `[${ComponentName}] longPressDelayMs=${props.longPressDelayMs}ms is outside the range (${PressExtensions.longPressDelayMs.min}–${PressExtensions.longPressDelayMs.max}ms). Clamped to ${clampedDelay}ms.`,
    );
  }
  if (
    slots.default === undefined &&
    attrs[AriaAttribute.Label] === undefined &&
    attrs[AriaAttribute.LabelledBy] === undefined
  ) {
    console.warn(
      `[${ComponentName}] icon-only button (no text children) is missing an accessible name — pass \`aria-label\` or \`aria-labelledby\`.`,
    );
  }
}

/** Ends an open press and drops a fired hold once the button turns inactive. */
watch(isInactive, (inactive) => {
  if (!inactive) return;
  if (openPress) endPress(openPress);
  longPressFired = false;
});

/** Whether something stands before the label, which the loading spinner then replaces. */
function hasLeading(): boolean {
  return slots.leading !== undefined || props.icon !== undefined;
}

/** Returns the attributes that hold a value: one bound to `undefined` leaves the button's own in place. */
function definedAttrs(values: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
}

/** Starts a press, unless one is open. */
function startPress(event: PressEvent<HTMLButtonElement>): void {
  if (openPress) return;
  openPress = event;
  longPressFired = false;
  emit('press-start', event);
}

/** Ends the open press, once. */
function endPress(event: PressEvent<HTMLButtonElement>): void {
  if (!openPress) return;
  openPress = null;
  emit('press-end', event);
}

/** Starts a press with the first primary pointer of a gesture. */
function handlePointerDown(event: PointerEvent): void {
  if (isInactive.value || event.defaultPrevented || (event.button != null && event.button !== 0)) return;
  startPress(event as PressEvent<HTMLButtonElement>);
}

/** Ends the press as its pointer lifts, leaves or is taken over by the platform. */
function handleRelease(event: PointerEvent): void {
  endPress(event as PressEvent<HTMLButtonElement>);
}

/** Starts a press with Enter or Space, ignoring key repeats. */
function handleKeyDown(event: KeyboardEvent): void {
  if (isInactive.value || event.defaultPrevented || isComposing(event) || event.repeat) return;
  if (isActivation(event)) startPress(event as PressEvent<HTMLButtonElement>);
}

/** Ends the keyboard press. */
function handleKeyUp(event: KeyboardEvent): void {
  if (isActivation(event)) endPress(event as PressEvent<HTMLButtonElement>);
}

/** Ends a keyboard press whose release lands on the element that took focus; a pointer still ends its own. */
function handleBlur(): void {
  if (openPress && 'key' in openPress) endPress(openPress);
}

/** Returns one attribute as a listener: Vue merges several listeners of one event into an array. */
function toHandler<E extends Event>(value: unknown): ((event: E) => void) | undefined {
  if (typeof value === 'function') return value as (event: E) => void;
  if (!Array.isArray(value)) return undefined;
  const handlers = value.filter((entry): entry is (event: E) => void => typeof entry === 'function');
  if (handlers.length === 0) return undefined;
  return (event) => {
    for (const handler of handlers) handler(event);
  };
}

/** Chains the caller's listener for an owned event ahead of the button's. */
function chain<E extends Event>(
  name: string,
  own: (event: E) => void,
  options?: Parameters<typeof composeEventHandlers>[2],
): (event: E) => void {
  return composeEventHandlers(toHandler<E>(attrs[name]), own, options);
}

/* A click the long press suppresses never reaches this, so it does not advance the throttle window. */
const throttledOnClick = useThrottleHandler(
  (event: MouseEvent) => toHandler<MouseEvent>(attrs.onClick)?.(event),
  () => props.throttleMs,
);

/** Gates the caller's click behind the inactive states, a fired hold and the throttle window. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  if (isInactive.value) {
    // Block native activation too: a `type="submit"` button must not submit while loading.
    event.preventDefault();
    return;
  }
  if (longPressFired) {
    longPressFired = false;
    event.preventDefault();
    return;
  }
  throttledOnClick(event);
}

defineExpose({ el });
</script>

<template>
  <!-- A button for text and icon content; an `unavailableLabel` wraps it in a `Tooltip`. -->
  <component :is="unavailableLabel === undefined ? PassThrough : Tooltip" v-bind="wrapperProps">
    <Primitive ref="root" :as-child="asChild" v-bind="rootProps">
      <!-- Under `asChild` the target owns its children; `Slottable` marks it so the hidden reason lands inside. -->
      <Slottable v-if="asChild && unavailableReason !== undefined"><slot /></Slottable>
      <slot v-else-if="asChild" />

      <template v-else-if="loadingActive && (hasLeading() || loadingLabel !== undefined)">
        <!-- The spinner stands where the leading icon was; the label stays readable. -->
        <slot name="loading">
          <SpinnerGlyph />
        </slot>
        <span v-if="loadingLabel !== undefined" :class="labelClipClass">{{ loadingLabel }}</span>
        <span v-else-if="!isMultiline && $slots.default" :class="ButtonPartClass.Label"><slot /></span>
        <slot v-else />
        <slot name="trailing" />
      </template>

      <template v-else-if="loadingActive">
        <!-- No icon to swap: the label turns transparent, keeping width and name, under a centred spinner. -->
        <span :class="[ButtonPartClass.Stack, labelClipClass]">
          <span :class="ButtonPartClass.Masked">
            <slot />
            <slot name="trailing" />
          </span>
          <span :class="ButtonPartClass.Cover">
            <slot name="loading"><SpinnerGlyph /></slot>
          </span>
        </span>
      </template>

      <template v-else>
        <Icon v-if="icon !== undefined && !$slots.leading" :icon="icon" :size="iconSize" />
        <slot v-else name="leading" />
        <!-- A CSS-only swap: the label reserves the box, the hover content overlays it and stays hidden from AT. -->
        <span v-if="$slots.hover" :class="[ButtonPartClass.Stack, labelClipClass]">
          <span :class="ButtonPartClass.Rest">
            <slot />
          </span>
          <span aria-hidden="true" :class="ButtonPartClass.Hover">
            <slot name="hover" />
          </span>
        </span>
        <!-- A single-line label clips in its own span, so the root's touch hit area reaches past the box. -->
        <span v-else-if="!isMultiline && $slots.default" :class="ButtonPartClass.Label"><slot /></span>
        <slot v-else />
        <slot name="trailing" />
      </template>

      <!-- Hidden from the computed name yet read by `aria-describedby`; inside, so `:last-child` still matches. -->
      <span v-if="unavailableReason !== undefined" :id="descriptionId" hidden>{{ unavailableReason }}</span>
    </Primitive>
  </component>
</template>
