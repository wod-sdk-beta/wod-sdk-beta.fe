<script lang="ts">
import { FloatingCorner, Gap } from '../../../foundation/styles';
import { SpeedDialGroupDirection } from './SpeedDialGroupContext';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the speed dial. */
export interface SpeedDialGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The viewport anchor, named by the writing direction. Default `bottom-end`. */
  readonly position?: FloatingCorner;

  /** The axis the action items fan out along. Defaults to the one implied by `position`. */
  readonly direction?: SpeedDialGroupDirection;

  /** The controlled open state. */
  readonly open?: boolean;

  /** The uncontrolled initial state. */
  readonly defaultOpen?: boolean;

  /** The space between stacked action items, as a step of the spacing scale. Default `Gap.Step3` (12px). */
  readonly gap?: Gap;
}

/** @internal The direction a dial fans without one of its own: away from the edge it sits on. */
const PositionToDirection: Readonly<Record<FloatingCorner, SpeedDialGroupDirection>> = {
  [FloatingCorner.BottomEnd]: SpeedDialGroupDirection.Up,
  [FloatingCorner.BottomStart]: SpeedDialGroupDirection.Up,
  [FloatingCorner.BottomCenter]: SpeedDialGroupDirection.Up,
  [FloatingCorner.TopEnd]: SpeedDialGroupDirection.Down,
  [FloatingCorner.TopStart]: SpeedDialGroupDirection.Down,
  [FloatingCorner.TopCenter]: SpeedDialGroupDirection.Down,
};

/** @internal The action buttons the arrow keys walk. */
const ActionSelector = '[role="menuitem"]';
</script>

<script setup lang="ts">
import { computed, onBeforeUpdate, provide, shallowRef, useSlots, useTemplateRef, watch, type VNode } from 'vue';
import { FloatingCornerClass, Orientation, useRootAttrs } from '../../../foundation/styles';
import { isRightToLeft, Key, KeyExtensions, openState, type InlineKeys } from '../../../foundation/dom';
import { Presence, renderableChildren, useDismissableLayer } from '../../../foundation/primitives';
import { useOpenState } from '../../../foundation/state';
import { SpeedDialStackClass } from './SpeedDialGroup.variants';
import { InactiveActionSelector, SpeedDialGroupKey } from './SpeedDialGroupContext';
import SpeedDialGroupList from './SpeedDialGroupList.vue';
import SpeedDialGroupTrigger from './SpeedDialGroupTrigger.vue';

/** Renders a pinned trigger that fans a stack of action buttons out across the viewport when opened. */
defineOptions({ name: 'SpeedDialGroup', inheritAttrs: false });

const props = withDefaults(defineProps<SpeedDialGroupProps>(), {
  position: FloatingCorner.BottomEnd,
  direction: undefined,
  gap: Gap.Step3,
  defaultOpen: false,
  open: undefined,
});

const emit = defineEmits<{
  /** Fires when the dial opens or closes, carrying the new open state. */
  'update:open': [open: boolean];
}>();

defineSlots<{
  /** The `SpeedDialGroupTrigger` and the `SpeedDialGroupAction` items, in the order they fan out. */
  default?(): unknown;
}>();

const slots = useSlots();

const { open, setOpen } = useOpenState(props, emit);

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() => [
  'fixed',
  FloatingCornerClass[props.position],
]);

const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
const triggerEl = shallowRef<HTMLElement | null>(null);

const resolvedDirection = computed(() => props.direction ?? PositionToDirection[props.position]);

const isHorizontal = computed(
  () =>
    resolvedDirection.value === SpeedDialGroupDirection.Start ||
    resolvedDirection.value === SpeedDialGroupDirection.End,
);

/* `Presence` draws the actions in a slot of its own, which a render of the dial alone does not reach. */
const renderVersion = shallowRef(0);
onBeforeUpdate(() => {
  renderVersion.value += 1;
});

/* One place in the layer stack: Escape closes the dial before the layer around it, an outside press reaches both. */
useDismissableLayer({
  node: rootEl,
  isEnabled: open,
  isPassthrough: true,
  onEscape: () => setOpen(false),
  onOutsidePointerDown: () => setOpen(false),
});

/** Returns focus to the trigger when a dial that holds it closes. */
watch(
  open,
  (isOpen) => {
    const root = rootEl.value;
    if (!isOpen && root?.contains(root.ownerDocument.activeElement)) triggerEl.value?.focus();
  },
  { flush: 'pre' },
);

provide(SpeedDialGroupKey, {
  get open() {
    return open.value;
  },
  setOpen,
  triggerEl,
  get direction() {
    return resolvedDirection.value;
  },
  get position() {
    return props.position;
  },
});

/** Splits the slot into the trigger, which always renders, and the actions, which the open state gates. */
function splitChildren(keepTrigger: boolean): Array<VNode> {
  void renderVersion.value;
  return renderableChildren(slots.default?.()).filter(
    (child) => (child.type === SpeedDialGroupTrigger) === keepTrigger,
  );
}

/** Returns the arrow keys that walk the fan: the one that points away from the trigger moves to the next action. */
function fanKeys(root: HTMLElement): InlineKeys {
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(root));
  switch (resolvedDirection.value) {
    case SpeedDialGroupDirection.Up:
      return { next: Key.ArrowUp, previous: Key.ArrowDown };
    case SpeedDialGroupDirection.Down:
      return { next: Key.ArrowDown, previous: Key.ArrowUp };
    case SpeedDialGroupDirection.Start:
      return { next: previous, previous: next };
    case SpeedDialGroupDirection.End:
      return { next, previous };
  }
}

/** Moves focus over the usable actions with the arrows of the fan's axis, wrapping at both ends. */
function handleKeydown(event: KeyboardEvent): void {
  const root = rootEl.value;
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || !open.value || !root) return;
  const keys = fanKeys(root);
  if (event.key !== keys.next && event.key !== keys.previous) return;
  const items = Array.from(root.querySelectorAll<HTMLButtonElement>(ActionSelector)).filter(
    (item) => !item.matches(`${InactiveActionSelector},[hidden]`) && !item.closest('[inert]'),
  );
  if (items.length === 0) return;
  event.preventDefault();
  const currentIndex = items.indexOf(root.ownerDocument.activeElement as HTMLButtonElement);
  const step = event.key === keys.next ? 1 : -1;
  const nextIndex =
    currentIndex === -1 ? (step === 1 ? 0 : items.length - 1) : (currentIndex + step + items.length) % items.length;
  items[nextIndex]?.focus();
}

defineExpose({ el: rootEl });
</script>

<template>
  <div ref="rootEl" :data-state="openState(open)" :class="rootClass" v-bind="passthroughAttrs" @keydown="handleKeydown">
    <!-- `Presence` hands the list its `data-state` and holds it until the fade-out ends. -->
    <Presence :is-present="open">
      <SpeedDialGroupList
        :aria-labelledby="triggerEl?.id || undefined"
        :aria-orientation="isHorizontal ? Orientation.Horizontal : undefined"
        :data-direction="resolvedDirection"
        :style="{ gap: `calc(var(--spacing) * ${gap})` }"
        :class="SpeedDialStackClass[resolvedDirection]"
      >
        <component :is="node" v-for="(node, index) in splitChildren(false)" :key="node.key ?? index" />
      </SpeedDialGroupList>
    </Presence>
    <component :is="node" v-for="(node, index) in splitChildren(true)" :key="node.key ?? index" />
  </div>
</template>
