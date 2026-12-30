import { computed, getCurrentInstance, inject, provide, toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';
import { PresenceKey } from '../presence/PresenceContext';
import { LayerKey, pushLayer, type LayerEntry } from './LayerStack';

/** Defines when a layer is open and what dismisses it. */
export interface DismissableLayerOptions {
  /** The layer's root element; the layer opens once it is mounted. Omit it for a layer without an element. */
  readonly node?: MaybeRefOrGetter<HTMLElement | null | undefined>;

  /** Keep the layer open on the stack. Default true; pass the open state when the owner outlives its panel. */
  readonly isEnabled?: MaybeRefOrGetter<boolean>;

  /** Let an outside press also reach the layer below, as a hover panel needs; Escape stops here. Default false. */
  readonly isPassthrough?: boolean;

  /** Called when Escape is pressed while this is the top layer. */
  readonly onEscape?: (event: KeyboardEvent) => void;

  /** Called when a press lands outside this layer and everything opened from it. */
  readonly onOutsidePointerDown?: (event: PointerEvent) => void;
}

/** Joins the document's stack of open layers, so Escape and an outside press reach the top one only. */
export function useDismissableLayer(options: DismissableLayerOptions): void {
  // An effect scope outside a component nests in nothing and hands nothing down.
  const isInComponent = getCurrentInstance() !== null;
  const entry: LayerEntry = {
    parent: isInComponent ? inject(LayerKey, null) : null,
    node: () => toValue(options.node) ?? null,
    portals: new Set(),
    isPassthrough: options.isPassthrough ?? false,
    onEscape: (event) => options.onEscape?.(event),
    onOutsidePointerDown: (event) => options.onOutsidePointerDown?.(event),
  };
  if (isInComponent) provide(LayerKey, entry);
  const isPresent = isInComponent ? inject(PresenceKey, () => true) : () => true;

  // The document to join while open: a getter that re-runs with the same answer leaves the layer where it is.
  const openIn = computed((): Document | null => {
    // A panel that plays its exit is closed already, and must not use up the next Escape or press.
    if (!toValue(options.isEnabled ?? true) || !isPresent() || typeof document === 'undefined') return null;
    return options.node === undefined ? document : (entry.node()?.ownerDocument ?? null);
  });

  watchPostEffect((onCleanup) => {
    if (openIn.value) onCleanup(pushLayer(openIn.value, entry));
  });
}
