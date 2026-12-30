<script lang="ts">
import { Placement } from '../../../foundation/primitives';
import type { OpenStateProps } from '../../../foundation/state';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** @internal The hint that holds each document: it drops its body at once and says whether one was on screen. */
const tooltipOwners = new WeakMap<Document, () => boolean>();

/** Defines props for the tooltip. */
export interface TooltipProps extends OpenStateProps, /* @vue-ignore */ NativeElementAttributes {
  /** The tooltip body; the `content` slot takes rich content. */
  readonly content?: string | number;

  /** Where the body sits against its trigger. Default `top`. */
  readonly placement?: Placement;

  /** The delay before opening on hover or focus (ms). Default 350. */
  readonly openDelayMs?: number;

  /** The grace before closing once the pointer and focus have left (ms). Default 100. */
  readonly closeDelayMs?: number;

  /** The time the body takes to fade in and out (ms); 0 and reduced motion switch at once. Default 200. */
  readonly fadeDurationMs?: number;

  /** Shows nothing on hover or focus. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import {
  cloneVNode,
  computed,
  createCommentVNode,
  onBeforeUnmount,
  shallowRef,
  useAttrs,
  useSlots,
  watch,
  type VNode,
} from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { AriaAttribute, resolveElement, useHasSlot } from '../../../foundation/dom';
import { useOpenState } from '../../../foundation/state';
import { useId } from '../../../foundation/identifiers';
import { useRootAttrs } from '../../../foundation/styles';
import { AnchoredPositioner, Portal, renderableChildren, useDismissableLayer } from '../../../foundation/primitives';
import { TooltipClass } from './Tooltip.variants';
import { HoverChannel, isHoldingFocus, useHoverIntent } from '../UseHoverIntent';

/** Renders a hover or focus hint beside its one child; the body takes the caller's `class`, `id` and `data-*`. */
defineOptions({ name: 'Tooltip', inheritAttrs: false });

defineSlots<{
  /** The one element that triggers the hint; it receives the handlers, the ref and `aria-describedby`. */
  default(): unknown;
  /** The rich body, in place of the `content` prop. */
  content?(): unknown;
}>();

const props = withDefaults(defineProps<TooltipProps>(), {
  content: undefined,
  placement: Placement.Top,
  openDelayMs: 350,
  closeDelayMs: 100,
  fadeDurationMs: 200,
  open: undefined,
  defaultOpen: false,
  isDisabled: undefined,
});

const emit = defineEmits<{
  /** Fires when the tooltip shows or hides, for `v-model:open`. */
  'update:open': [open: boolean];
}>();

const slots = useSlots();
const attrs = useAttrs();
const { open, setOpen } = useOpenState(props, emit);

const anchor = shallowRef<HTMLElement | null>(null);
const generatedId = useId('tooltip');
const tooltipId = computed(() => (typeof attrs.id === 'string' && attrs.id !== '' ? attrs.id : generatedId));
const { classes: bodyClass, rest } = useRootAttrs(() => TooltipClass.Body);
const bodyAttrs = computed(() =>
  Object.fromEntries(Object.entries(rest.value).filter(([name]) => name.startsWith('data-'))),
);
const hasContentSlot = useHasSlot('content');

/** Whether there is anything to show; a zero is. */
const hasContent = computed(() => hasContentSlot.value || Boolean(props.content) || props.content === 0);

/** The document the hint may show in, or null while it has nothing to show or may not. */
const eligibleDocument = computed(() =>
  !props.isDisabled && hasContent.value ? (anchor.value?.ownerDocument ?? null) : null,
);
const ownedDocument = shallowRef<Document | null>(null);
const visible = computed(
  () => ownedDocument.value !== null && ownedDocument.value === eligibleDocument.value && open.value,
);

const intent = useHoverIntent({
  openDelayMs: () => props.openDelayMs,
  closeDelayMs: () => props.closeDelayMs,
  onOpen: () => {
    if (ownedDocument.value === eligibleDocument.value && ownedDocument.value !== null) setOpen(true);
    else releasePage();
  },
  onClose: () => setOpen(false),
});

/** Closes now and forgets every channel, so only a new pointer enter or focus opens the hint again. */
function dismiss(): void {
  intent.reset();
  if (!open.value && !isFadingOut.value) releasePage();
  setOpen(false);
}

/** The kind of pointer last seen on the trigger. */
let lastPointer: string | undefined;

/** Whether this claim took the page from a tooltip still on screen, so its first body appears opaque at once. */
let inherited = false;

function releasePage(): void {
  const page = ownedDocument.value;
  if (page && tooltipOwners.get(page) === yieldPage) tooltipOwners.delete(page);
  ownedDocument.value = null;
  inherited = false;
}

/** Takes the old body out at once for a replacement, a close fade in progress included. */
function yieldPage(): boolean {
  const wasOnScreen = mounted.value;
  releasePage();
  cancelFade();
  isFadingOut.value = false;
  dismiss();
  return wasOnScreen;
}

function claimPage(page: Document): boolean {
  if (ownedDocument.value === page) return true;
  releasePage();
  const previous = tooltipOwners.get(page);
  tooltipOwners.set(page, yieldPage);
  const wasOnScreen = previous?.() ?? false;
  // Dismissing a controlled tooltip can synchronously trigger another claim.
  if (tooltipOwners.get(page) !== yieldPage) return false;
  ownedDocument.value = page;
  inherited = wasOnScreen;
  return true;
}

/** Opens after the delay while any channel holds the hint, and closes after the grace once none does. */
function setHover(channel: HoverChannel, isActive: boolean): void {
  const page = eligibleDocument.value;
  if (!page) return;
  if (intent.set(channel, isActive)) {
    intent.cancelClose();
    if (visible.value || intent.isOpenPending() || !claimPage(page) || open.value) return;
    intent.scheduleOpen();
    return;
  }

  if (ownedDocument.value === null) return;
  intent.cancelOpen();
  if (!open.value) {
    if (!isFadingOut.value) releasePage();
    return;
  }
  intent.scheduleClose();
}

watch(
  () => props.isDisabled,
  (disabled) => {
    if (disabled) dismiss();
  },
);

/* Controlled and initially open hints claim once their trigger is mounted. */
watch(
  () => (open.value ? eligibleDocument.value : null),
  (page) => {
    if (page) claimPage(page);
  },
  { flush: 'sync' },
);

/* Escape hides the hint without moving focus; an outside press passes through to the layer below. */
useDismissableLayer({
  node: anchor,
  isEnabled: () => visible.value && !intent.isClosing.value,
  isPassthrough: true,
  onEscape: dismiss,
});

/* A fade ends on a timer of its own length, since `transitionend` never fires in a hidden tab. */
const reducedMotion = useReducedMotion();
const fadeMs = computed(() => (reducedMotion.value ? 0 : Math.max(0, props.fadeDurationMs ?? 0)));
const fades = computed(() => fadeMs.value > 0);

/** Whether the body is opaque, the target of the opacity transition. */
const isOpaque = shallowRef(false);

/** Whether the closed body is still on screen, fading out; it stays mounted until `fadeTimer` fires. */
const isFadingOut = shallowRef(false);
let fadeTimer: ReturnType<typeof setTimeout> | undefined;

function cancelFade(): void {
  clearTimeout(fadeTimer);
}

watch(visible, (now) => {
  cancelFade();
  /* A tip that closes under the pointer sends no `pointerleave`, so its channel would hold the next hint open. */
  if (!now) intent.set(HoverChannel.Panel, false);
  /* Opaque at once when reopening during a fade-out or taking over from a visible tip; else `startFadeIn` does it. */
  isOpaque.value = now && (isFadingOut.value || inherited);
  if (now) inherited = false;
  isFadingOut.value = false;
  if (now) return;
  if (!ownedDocument.value || !fades.value) {
    releasePage();
    return;
  }
  isFadingOut.value = true;
  fadeTimer = setTimeout(() => {
    isFadingOut.value = false;
    if (!intent.isOpenPending()) releasePage();
  }, fadeMs.value);
});

onBeforeUnmount(() => {
  cancelFade();
  releasePage();
});

const mounted = computed(() => ownedDocument.value !== null && (visible.value || isFadingOut.value));

/* A body that unmounts, such as when a fade-out ends, takes its hover with it. */
watch(mounted, (on) => {
  if (!on) intent.set(HoverChannel.Panel, false);
});

const bodyStyle = computed(() =>
  fades.value ? { opacity: isOpaque.value ? 1 : 0, transition: `opacity ${fadeMs.value}ms ease-out` } : undefined,
);

/** Turns a freshly mounted body opaque after reading its layout, which commits the transparent start of the fade. */
function startFadeIn(vnode: VNode): void {
  const body = vnode.el as HTMLElement | null;
  if (!fades.value || !body) return;
  void body.offsetHeight;
  isOpaque.value = true;
}

/** Keeps the trigger's DOM node; a function ref may receive a component instance. */
function setAnchor(value: unknown): void {
  anchor.value = resolveElement(value);
}

/** Clones the child with the ref and handlers; template-only, as a vnode ref records the rendering instance. */
function renderTrigger(): VNode {
  const child = renderableChildren(slots.default?.())[0];
  if (!child) return createCommentVNode('');
  const own = child.props?.[AriaAttribute.DescribedBy] as string | undefined;
  return cloneVNode(
    child,
    {
      ref: setAnchor,
      [AriaAttribute.DescribedBy]: visible.value ? [own, tooltipId.value].filter(Boolean).join(' ') : own,
      // Lowercase after `on`: Vue hyphenates the rest of the key into the event name.
      onPointerenter: (event: PointerEvent) => {
        lastPointer = event.pointerType;
        setHover(HoverChannel.Pointer, true);
      },
      onPointerleave: () => setHover(HoverChannel.Pointer, false),
      onFocus: (event: FocusEvent) => {
        if (isHoldingFocus(event, lastPointer)) setHover(HoverChannel.Focus, true);
      },
      onBlur: () => setHover(HoverChannel.Focus, false),
    },
    true,
  );
}
</script>

<template>
  <component :is="renderTrigger()" />
  <Portal v-if="mounted">
    <!-- The layer sits on the positioned root, whose transform makes a stacking context. -->
    <AnchoredPositioner :anchor="anchor" :placement="props.placement" :offset="6" class="z-tooltip">
      <div
        v-bind="bodyAttrs"
        :id="tooltipId"
        role="tooltip"
        :style="bodyStyle"
        :class="bodyClass"
        @pointerenter="setHover(HoverChannel.Panel, true)"
        @pointerleave="setHover(HoverChannel.Panel, false)"
        @vue:mounted="startFadeIn"
      >
        <slot name="content">{{ props.content }}</slot>
      </div>
    </AnchoredPositioner>
  </Portal>
</template>
