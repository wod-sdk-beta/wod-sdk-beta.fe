<script lang="ts">
import { Placement } from '../../../foundation/primitives';
import { MenuEdge } from './MenuEdge';
import type { MenuSurfaceProps } from './MenuSurfaceProps';

/** Defines props for the menu surface. */
export interface MenuProps extends MenuSurfaceProps {
  /** The open state; the caller owns it and `update:open` requests a change. Default `false`. */
  readonly open?: boolean;

  /** The element the surface anchors to. */
  readonly anchor: HTMLElement | null;

  /** Where the surface sits against the anchor. Default `bottom-start`. */
  readonly placement?: Placement;

  /** The distance between anchor and surface in px. Default 6. */
  readonly offset?: number;

  /** The row that takes focus on open. Default `first`. */
  readonly initialFocus?: MenuEdge;

  /** Optional pre-gesture focus target, restored only while this menu owns focus. */
  readonly returnFocus?: () => HTMLElement | null;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef, watch } from 'vue';
import { isRightToLeft, Key, KeyExtensions } from '../../../foundation/dom';
import { AnchoredPositioner, DismissableLayer, FocusScope, Portal, Presence } from '../../../foundation/primitives';
import { Padding, PopMotion, Radius, SurfaceVariant, surfaceVariants, useRootAttrs } from '../../../foundation/styles';
import { menuVariants } from './Menu.variants';
import { MenuKey, MenuSubOpenReason } from './MenuContext';
import { useMenuTree } from './UseMenuTree';
import { useMenuWalk } from './UseMenuWalk';
import { useOpenSubmenu } from './UseOpenSubmenu';

/** Renders the anchored, focus-trapped menu surface the arrow keys walk. */
defineOptions({ name: 'Menu', inheritAttrs: false });

/** The rows — `MenuItem`, `MenuGroup`, `MenuLabel`, `MenuSeparator` and the other row kinds. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<MenuProps>(), {
  open: false,
  placement: Placement.BottomStart,
  offset: 6,
  variant: SurfaceVariant.Raised,
  tone: undefined,
  radius: Radius.Md,
  padding: Padding.Xs,
  elevation: undefined,
  initialFocus: MenuEdge.First,
  returnFocus: undefined,
});

const emit = defineEmits<{
  /** Fires when the menu asks to close — Escape, an outside press, Tab or a selection. */
  'update:open': [open: boolean];

  /** Fires on a key press ahead of the menu's own handling; `preventDefault()` opts out of it. */
  keydown: [event: KeyboardEvent];
}>();

const layer = useTemplateRef<{ readonly el: HTMLElement | null }>('layer');

const { tree, submenu } = useMenuTree({ surface, anchor: () => props.anchor, close: requestClose });
const { closeUnlessOwner, ...submenus } = useOpenSubmenu();
const walk = useMenuWalk({ surface, isOpen: () => props.open, onRowFocus: closeUnlessOwner });

provide(MenuKey, {
  ...submenus,
  registerItem: walk.registerItem,
  navigate: walk.navigate,
  focusSurface: walk.focusSurface,
  isOpen: computed(() => props.open),
  close: () => tree.closeTree(),
});

const { classes, rest } = useRootAttrs(() => [
  surfaceVariants({
    variant: props.variant,
    tone: props.tone,
    radius: props.radius,
    padding: props.padding,
    elevation: props.elevation,
  }),
  menuVariants(),
  PopMotion.Own,
]);

/** Closes an open submenu with the menu, and focuses the requested row of a menu that reopens during its exit. */
watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) closeUnlessOwner(null);
    else walk.focusEdge(props.initialFocus);
  },
  { flush: 'post' },
);

/** Returns the rendered surface, or null while it is not mounted. */
function surface(): HTMLElement | null {
  return layer.value?.el ?? null;
}

function requestClose(): void {
  if (props.open) emit('update:open', false);
}

function handleOutsidePointerDown(event: PointerEvent): void {
  const target = event.target as Node | null;
  if (props.anchor?.contains(target)) return;
  // A submenu keeps its tree open for a press on a sibling surface, and closes it for one on the page.
  if (submenu && !tree.contains(target)) tree.closeTree();
  else requestClose();
}

/** Leaves focus on the trigger row of a submenu the pointer opened, and focuses the last row where asked to. */
function handleMountAutoFocus(event: CustomEvent): void {
  const isPointerSubmenu = submenu?.openReason.current === MenuSubOpenReason.Pointer;
  const isLastFocused = props.initialFocus === MenuEdge.Last && walk.focusEdge(MenuEdge.Last);
  if (isPointerSubmenu || isLastFocused) event.preventDefault();
}

function handleKeydown(event: KeyboardEvent): void {
  emit('keydown', event);
  if (event.defaultPrevented || KeyExtensions.isComposing(event)) return;
  if (walk.typeahead(event)) event.preventDefault();
  else if (event.key === Key.Tab) {
    event.preventDefault();
    tree.closeTree();
  } else if (submenu && event.key === KeyExtensions.inlineKeys(isRightToLeft(surface())).previous) {
    event.preventDefault();
    requestClose();
  }
}
</script>

<template>
  <!-- `Presence` clones the surface itself, so its exit animation is the one waited for. -->
  <Portal v-if="props.open || layer">
    <AnchoredPositioner :anchor="props.anchor" :placement="props.placement" :offset="props.offset" class="z-popover">
      <Presence :is-present="props.open">
        <FocusScope
          as-child
          :is-trapped="!submenu"
          can-loop
          :return-focus="props.returnFocus"
          :on-mount-auto-focus="handleMountAutoFocus"
        >
          <DismissableLayer
            ref="layer"
            role="menu"
            :on-escape="requestClose"
            :on-outside-pointer-down="handleOutsidePointerDown"
            v-bind="rest"
            :class="classes"
            @keydown="handleKeydown"
          >
            <slot />
          </DismissableLayer>
        </FocusScope>
      </Presence>
    </AnchoredPositioner>
  </Portal>
</template>
