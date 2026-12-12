<script lang="ts">
import type { ButtonHTMLAttributes } from 'vue';
import type { ColorTone } from '../../../foundation/styles';
import type { ButtonVariant, ButtonShape, ButtonSize, ButtonVariants } from './Button.variants';

/** @internal The type-only surface `ButtonProps` inherits — native attributes plus the variant keys. `onClick` stays
    typed so `@click` compiles under strict templates; the button still gates it at runtime (see `handleClick`). */
type ButtonAttributes = Omit<ButtonHTMLAttributes, 'type' | 'disabled' | 'color'> &
  Omit<ButtonVariants, 'size' | 'variant' | 'tone' | 'shape' | 'unavailable'>;

/** Defines props for the button. */
export interface ButtonProps extends /* @vue-ignore */ ButtonAttributes {
  /** The visual surface style. */
  readonly variant?: ButtonVariant;

  /** The semantic tone palette. */
  readonly tone?: ColorTone;

  /** The button silhouette (default · square · circle · pill). */
  readonly shape?: ButtonShape;

  /** The size step. Default `md` through the variants. */
  readonly size?: ButtonSize;

  /** The action-loading state — a spinner replaces the leading icon, the label stays, it dims and blocks clicks. */
  readonly isLoading?: boolean;

  /** The text that replaces the label while loading; omit it to keep the label. Consumer-supplied (i18n). */
  readonly loadingText?: string;

  /** The content-loading state — keeps size and radius, masks content; follows a `DataRegion` first load. */
  readonly isSkeleton?: boolean;

  /** The disabled state — drops focus order and clicks. Inherited from an enclosing `Field`. */
  readonly isDisabled?: boolean;

  /** The unavailable state — keeps its tab stop with `aria-disabled`, swallows presses, and draws a dashed, dimmed
     box; `circle` and `square` shapes add a slash over the icon. Disabled, loading and skeleton states win. */
  readonly isUnavailable?: boolean;

  /** The reason shown through `Tooltip` and set as the accessible description while unavailable. Consumer-supplied
     (i18n). Defining it mounts the tooltip wrapper, so keep it defined while `isUnavailable` toggles. */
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
  readonly longPressDelay?: number;

  /** The click-throttle window (ms) — first wins; subsequent swallowed via `preventDefault()`. */
  readonly debounceMs?: number;
}
</script>

<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
  watchEffect,
  type ComponentPublicInstance,
  type FunctionalComponent,
} from 'vue';
import type { ClassValue } from 'clsx';
import {
  AriaAttribute,
  composeEventHandlers,
  ButtonType,
  HtmlElement,
  Key,
  PressExtensions,
  type PressEvent,
} from '../../../foundation/dom';
import { clampLongPressDelay, useLongPress } from '../../../foundation/gestures';
import { cn } from '../../../foundation/styles';
import { IsDevelopment } from '../../../foundation/config';
import { OptionalExtensions } from '../../../foundation/optionals';
import { Primitive, Slottable, renderableChildren } from '../../../foundation/primitives';
import { useFormControl } from '../../../foundation/primitives/formControlContext/FormControlContext';
import { Spinner } from '../../../foundation/icons';
import { useDebounceHandler } from '../../../foundation/async';
import { useId } from '../../../foundation/identifiers';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import Tooltip from '../../overlays/tooltip/Tooltip.vue';
import { buttonVariants } from './Button.variants';

const ComponentName = 'Button';

/* Observable state surfaced via the `data-state` DOM attribute. */
const ButtonDataState = {
  Loading: 'loading',
  Skeleton: 'skeleton',
  Disabled: 'disabled',
  Unavailable: 'unavailable',
} as const;
type ButtonDataState = (typeof ButtonDataState)[keyof typeof ButtonDataState];

/* `inheritAttrs: false` because three attrs are *owned*, not forwarded: `class` and `style` fold
   into the component's own `cn()` / style resolution so consumer values still win last (plain
   fallthrough would append outside `cn()`, losing tailwind-merge conflict resolution), and
   `onClick` is intercepted so loading / skeleton / long-press / the debounce window can swallow a
   click before the consumer's handler sees it. Everything else passes straight through. */
/* The name is spelled out, not `ComponentName`: `defineOptions()` is hoisted out of `setup()`,
   so it cannot reference a locally declared const. */
/** Renders a button that runs one command, carrying tone and size variants plus loading and skeleton states. */
defineOptions({ name: 'Button', inheritAttrs: false });

const props = withDefaults(defineProps<ButtonProps>(), {
  type: ButtonType.Button,
  longPressDelay: PressExtensions.longPressDelay.default,
  /* Explicit `undefined` defaults keep Vue's boolean casting from turning an absent prop into
     `false` — `isDisabled` must stay undefined to inherit from an enclosing `Field`. */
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

  /** Fires when the press ends — pointer-up/cancel OR Space/Enter keyup. */
  'press-end': [event: PressEvent<HTMLButtonElement>];

  /** Fires when the pointer is held for `longPressDelay` ms. Suppresses the next click. */
  'long-press': [event: PressEvent<HTMLButtonElement>];
}>();

const slots = defineSlots<{
  /** The button's own label. Under `asChild`, the single element the button merges onto. */
  default?(): unknown;

  /** The indicator shown while loading. Falls back to the built-in `Spinner`. */
  loading?(): unknown;

  /** Rendered before the label, for an icon. */
  leading?(): unknown;

  /** Rendered after the label, for an icon. */
  trailing?(): unknown;

  /** The content swapped in on hover / focus-visible, overlaying the label. */
  hover?(): unknown;
}>();

const attrs = useAttrs();

/* Inherit disabled-state from an enclosing `Field` when the local prop is omitted; standalone when
   no context. Bound to the object, never destructured — every field on it is a live getter. */
const formControl = useFormControl();
const resolvedDisabled = computed(() => props.isDisabled ?? formControl?.isDisabled ?? false);

/* An absent `isSkeleton` follows the nearest `DataRegion` first load; an explicit one wins either way. */
const skeleton = useSkeletonState(() => props.isSkeleton);
const skeletonActive = computed(() => skeleton.isSkeleton.value);
const loadingActive = computed(() => !skeletonActive.value && !!props.isLoading);
/* Unavailable joins the inactive set — `aria-disabled` arms `Primitive`'s activation guard, which also stops a link
   from navigating — but, unlike disabled, keeps the tab stop so the reason stays reachable. */
const isInactive = computed(
  () => loadingActive.value || skeletonActive.value || resolvedDisabled.value || !!props.isUnavailable,
);

/* The spinner swaps with a leading icon when there is one; without one it centers over the label, whose
   box keeps the button's width. */
function hasLeading(): boolean {
  return slots.leading !== undefined;
}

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

/* The reason reaches the tooltip and the description only while the unavailable state is the one shown. */
const unavailableReason = computed(() =>
  unavailableShown.value && props.unavailableLabel ? props.unavailableLabel : undefined,
);

/* The hidden copy of the reason, referenced by `aria-describedby` so the description holds without hovering. */
const descriptionId = useId('unavailable');

/* An open `Tooltip` adds its own id to `aria-describedby`; the hidden copy steps out meanwhile, so the reason is
   described once. */
const tooltipOpen = shallowRef(false);

/* The wrapper while no `unavailableLabel` asks for a `Tooltip`: it renders its single child as is, so the button
   keeps one template and its element root. */
/* The span a single-line label clips in: it shrinks with the button and lays its children out as the root does,
   so an icon and text in the label keep their gap and centring. */
const LabelClass = 'flex min-w-0 overflow-clip [align-items:inherit] [justify-content:inherit] [gap:inherit]';

/* The clip on the loading and hover wrappers, which already hold the label in a span of their own. */
const labelClipClass = computed(() => (props.isMultiline ? undefined : 'min-w-0 overflow-clip'));

const PassThrough: FunctionalComponent = (_props, { slots }) => renderableChildren(slots.default?.())[0] ?? null;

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

watchEffect(() => {
  if (!IsDevelopment) return;
  if (props.isLoading && props.isSkeleton) {
    console.warn(
      `[${ComponentName}] \`isLoading\` and \`isSkeleton\` are mutually exclusive — \`isSkeleton\` takes precedence.`,
    );
  }
  const clampedDelay = clampLongPressDelay(props.longPressDelay);
  if (clampedDelay !== props.longPressDelay) {
    console.warn(
      `[${ComponentName}] longPressDelay=${props.longPressDelay}ms is outside the range (${PressExtensions.longPressDelay.min}–${PressExtensions.longPressDelay.max}ms). Clamped to ${clampedDelay}ms.`,
    );
  }
  if (
    slots.default === undefined &&
    attrs[AriaAttribute.Label] === undefined &&
    attrs[AriaAttribute.LabelledBy] === undefined
  ) {
    console.warn(
      `[${ComponentName}] icon-only button (no text children) is missing an accessible name — pass \`aria-label\` or \`aria-labelledby\` (Button.standard.md rule 12).`,
    );
  }
});

const rootClass = computed(() =>
  cn(
    buttonVariants({
      variant: props.variant,
      tone: props.tone,
      size: props.size,
      shape: props.shape,
      fullWidth: props.isFullWidth,
      wrap: props.isMultiline,
      unavailable: unavailableShown.value,
    }),
    attrs.class as ClassValue,
  ),
);

// ---------------------------------------------------------------------------
// Press / long-press / debounce wiring.
// ---------------------------------------------------------------------------

let isPressing = false;
let longPressFired = false;

const instance = getCurrentInstance();

/* The element, read by `useLongPress` — declared before the call, which binds on the first post-flush run. */
const root = useTemplateRef<ComponentPublicInstance>('root');

/** The rendered element — the Vue stand-in for the React original's forwarded ref. */
const el = computed<HTMLElement | null>(() => {
  const node = root.value?.$el;
  return node instanceof HTMLElement ? node : null;
});

/* React armed the long-press timer only when an `onLongPress` prop was passed. A declared emit has
   no such signal — `emit()` on an unlistened event is a silent no-op, but the fired flag would
   still swallow the following click on every long hold. The listener is read off the incoming
   vnode props at event time (declared-emit listeners are stripped from `attrs`), so an unlistened
   button never emits or flags a hold. */
function hasLongPressListener(): boolean {
  return instance?.vnode.props?.onLongPress !== undefined;
}

/* A pointerdown the consumer rejected with `preventDefault()` arms no hold — React armed inside `handlePointerDown`,
   which the compose skips then. `useLongPress` shares the element and cannot see the rejection, so it is recorded
   here at this handler's own time: a parent's later `preventDefault()` (a toolbar keeping focus) cancels no hold. */
const rejectedPointerDowns = new WeakSet<Event>();

/* The hold itself is `useLongPress`: it clamps the delay, cancels on a 10px drift and, once the button turns inactive,
   re-runs and drops a pending hold. The press start and end stay here. */
useLongPress(
  () => el.value,
  (payload) => {
    if (isInactive.value || !hasLongPressListener() || rejectedPointerDowns.has(payload.event)) return;
    longPressFired = true;
    emit('long-press', payload.event as PressEvent<HTMLButtonElement>);
  },
  () => ({ delayMs: props.longPressDelay, disabled: isInactive.value }),
);

watch(isInactive, (inactive) => {
  if (!inactive) return;
  isPressing = false;
  longPressFired = false;
});

function endPress(event: PressEvent<HTMLButtonElement>): void {
  if (isPressing) {
    isPressing = false;
    emit('press-end', event);
  }
}

function handlePointerDown(event: PointerEvent): void {
  if (isInactive.value || event.defaultPrevented || (event.button != null && event.button !== 0)) return;
  // Only the first pointer of a gesture starts a press.
  if (!isPressing) {
    isPressing = true;
    longPressFired = false;
    emit('press-start', event as PressEvent<HTMLButtonElement>);
  }
}

function handlePointerUp(event: PointerEvent): void {
  endPress(event as PressEvent<HTMLButtonElement>);
}

function handlePointerCancel(event: PointerEvent): void {
  endPress(event as PressEvent<HTMLButtonElement>);
}

function handlePointerLeave(event: PointerEvent): void {
  // The subsequent pointerup may target elsewhere; release this gesture at its boundary.
  endPress(event as PressEvent<HTMLButtonElement>);
}

const isActivationKey = (event: KeyboardEvent) => event.key === Key.Space || event.key === Key.Enter;

function handleKeyDown(event: KeyboardEvent): void {
  if (isInactive.value || event.defaultPrevented || event.isComposing) return;
  if (isActivationKey(event) && !event.repeat && !isPressing) {
    isPressing = true;
    longPressFired = false;
    emit('press-start', event as PressEvent<HTMLButtonElement>);
  }
}

function handleKeyUp(event: KeyboardEvent): void {
  if (isActivationKey(event) && isPressing) {
    isPressing = false;
    emit('press-end', event as PressEvent<HTMLButtonElement>);
  }
}

/**
 * The consumer's listener for one attr, normalised. Vue merges several listeners for the same
 * event into an array (a wrapper component that binds `@click` on top of a forwarded `onClick`
 * produces exactly that), so the raw attr is not always callable.
 */
function toHandler<E extends Event>(value: unknown): ((event: E) => void) | undefined {
  if (typeof value === 'function') return value as (event: E) => void;
  if (!Array.isArray(value)) return undefined;
  const handlers = value.filter((entry): entry is (event: E) => void => typeof entry === 'function');
  if (handlers.length === 0) return undefined;
  return (event) => {
    for (const handler of handlers) handler(event);
  };
}

// Long-press suppression happens BEFORE this — a suppressed click does NOT advance the throttle window.
const debouncedOnClick = useDebounceHandler(
  (event: MouseEvent) => toHandler<MouseEvent>(attrs.onClick)?.(event),
  () => props.debounceMs,
);

function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  if (isInactive.value) {
    // Block native activation too — e.g. `type="submit"` must not submit while loading.
    event.preventDefault();
    return;
  }
  if (longPressFired) {
    longPressFired = false;
    event.preventDefault();
    return;
  }
  debouncedOnClick(event);
}

/* The attrs the component owns rather than forwards — see the `inheritAttrs: false` note above;
   `aria-describedby` is merged with the unavailable reason's id.
   Event names carry the single casing Vue's runtime understands (`on` + the event name with only
   its first letter capitalised); `onPointerDown` would bind a `pointer-down` listener. */
const OwnedAttributes: ReadonlySet<string> = new Set([
  'class',
  'style',
  AriaAttribute.DescribedBy,
  'onClick',
  'onPointerdown',
  'onPointerup',
  'onPointercancel',
  'onPointerleave',
  'onKeydown',
  'onKeyup',
]);

const passthroughAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => !OwnedAttributes.has(key))),
);

/** The consumer's own listener for an owned event, so it can be chained ahead of the component's. */
function consumerHandler<E extends Event>(name: string): ((event: E) => void) | undefined {
  return toHandler<E>(attrs[name]);
}

/* Assembled in the React original's spread order: the component's own attributes first, its event
   chain next, consumer attrs last so they still win. */
const rootProps = computed(() => ({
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
    composeEventHandlers(consumerHandler<PointerEvent>('onPointerdown'), handlePointerDown)(event);
    if (event.defaultPrevented) rejectedPointerDowns.add(event);
  },
  onPointerup: composeEventHandlers(consumerHandler<PointerEvent>('onPointerup'), handlePointerUp),
  onPointercancel: composeEventHandlers(consumerHandler<PointerEvent>('onPointercancel'), handlePointerCancel),
  onPointerleave: composeEventHandlers(consumerHandler<PointerEvent>('onPointerleave'), handlePointerLeave),
  onKeydown: composeEventHandlers(consumerHandler<KeyboardEvent>('onKeydown'), handleKeyDown),
  onKeyup: composeEventHandlers(consumerHandler<KeyboardEvent>('onKeyup'), handleKeyUp),
  ...passthroughAttrs.value,
}));

defineExpose({ el });
</script>

<template>
  <!-- Renders an action button — for text and/or icon content; an `unavailableLabel` wraps it in a `Tooltip`. -->
  <component :is="unavailableLabel === undefined ? PassThrough : Tooltip" v-bind="wrapperProps">
    <Primitive ref="root" :as="HtmlElement.Button" :as-child="asChild" v-bind="rootProps">
      <!-- asChild → the merge target owns its children; leading/trailing/loading chrome is not rendered. With an
         unavailable reason, `Slottable` marks the target so the hidden reason below composes inside it. -->
      <Slottable v-if="asChild && unavailableReason !== undefined"><slot /></Slottable>
      <slot v-else-if="asChild" />

      <template v-else-if="loadingActive && (hasLeading() || loadingText !== undefined)">
        <!-- The spinner stands where the leading icon was; the label (or loadingText) stays readable. -->
        <slot name="loading">
          <Spinner />
        </slot>
        <span v-if="loadingText !== undefined" :class="labelClipClass">{{ loadingText }}</span>
        <span v-else-if="!isMultiline && $slots.default" :class="LabelClass"><slot /></span>
        <slot v-else />
        <slot name="trailing" />
      </template>

      <template v-else-if="loadingActive">
        <!-- No icon to swap: the label turns transparent, keeping the width and the accessible name, and the
           spinner centers over it. -->
        <span :class="['relative inline-flex items-center justify-center', labelClipClass]">
          <span class="inline-flex items-center gap-2 opacity-0">
            <slot />
            <slot name="trailing" />
          </span>
          <span class="absolute inset-0 inline-flex items-center justify-center">
            <slot name="loading"><Spinner /></slot>
          </span>
        </span>
      </template>

      <template v-else-if="$slots.hover">
        <slot name="leading" />
        <!-- CSS-only hover/focus-visible swap: children occupy the box and reserve its size;
           the hover content overlays it centered. Toggle via `group-hover`/`group-focus-visible`
           on the root `group` — no JS hover state. `aria-hidden` on the hidden layer so AT
           reads one label. -->
        <span :class="['relative inline-flex items-center justify-center', labelClipClass]">
          <span class="inline-flex items-center justify-center group-hover:invisible group-focus-visible:invisible">
            <slot />
          </span>
          <span
            aria-hidden="true"
            class="invisible absolute inset-0 inline-flex items-center justify-center group-hover:visible group-focus-visible:visible"
          >
            <slot name="hover" />
          </span>
        </span>
        <slot name="trailing" />
      </template>

      <template v-else>
        <slot name="leading" />
        <!-- A single-line label clips in its own span, laid out as the root lays out its children, so the root never
           clips and its touch hit area reaches past the box under either pointer. -->
        <span v-if="!isMultiline && $slots.default" :class="LabelClass"><slot /></span>
        <slot v-else />
        <slot name="trailing" />
      </template>

      <!-- Hidden, so the name computed from content skips it, yet `aria-describedby` still reads it; inside the
         element, so a parent's `:last-child` rules (ButtonGroup) still see the button. -->
      <span v-if="unavailableReason !== undefined" :id="descriptionId" hidden>{{ unavailableReason }}</span>
    </Primitive>
  </component>
</template>
