import type { InjectionKey } from 'vue';
import { Key } from '../../dom/enums/Key';
import { isComposing } from '../../dom/KeyExtensions';
import { isInPersistentPortal } from '../portal/PersistentPortal';

/** Defines one open layer of a document. */
export interface LayerEntry {
  /** The layer this one was opened from; it survives Vue Teleport. */
  readonly parent: LayerEntry | null;

  /** The layer's root element, or null for a layer without one. */
  readonly node: () => HTMLElement | null;

  /** The portal wrappers its tree renders elsewhere in the document. */
  readonly portals: Set<HTMLElement>;

  /** Whether an outside press also reaches the layer below. */
  readonly isPassthrough: boolean;

  readonly onEscape: (event: KeyboardEvent) => void;
  readonly onOutsidePointerDown: (event: PointerEvent) => void;
}

/** Carries the enclosing layer to the layers and portals rendered inside it. */
export const LayerKey: InjectionKey<LayerEntry> = Symbol('DismissableLayer');

/** @internal The open layers of one document, bottom first, and the listeners they share. */
interface LayerStack {
  readonly entries: Array<LayerEntry>;
  readonly release: () => void;
}

const LayerStacks = new WeakMap<Document, LayerStack>();

/** Lists a layer and every layer around it, innermost first. */
function layerBranch(entry: LayerEntry): Array<LayerEntry> {
  const branch: Array<LayerEntry> = [];
  for (let current: LayerEntry | null = entry; current; current = current.parent) branch.push(current);
  return branch;
}

/** Checks whether a press landed in the layer, in a layer opened from it, or in a portal of either. */
function isInsideLayer(entries: ReadonlyArray<LayerEntry>, entry: LayerEntry, event: PointerEvent): boolean {
  const path = event.composedPath();
  const nodes = entries
    .filter((candidate) => layerBranch(candidate).includes(entry))
    .map((candidate) => candidate.node());
  return [...nodes, ...entry.portals].some((node) => node !== null && path.includes(node));
}

function createLayerStack(document: Document): LayerStack {
  const entries: Array<LayerEntry> = [];

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== Key.Escape || isComposing(event) || event.defaultPrevented) return;
    entries.at(-1)?.onEscape(event);
  }

  /** Walks down from the top layer until one keeps the press; the copy survives a callback that closes layers. */
  function onPointerDown(event: PointerEvent): void {
    if (isInPersistentPortal(event.target as Node | null)) return;
    const open = [...entries];
    for (const entry of [...open].reverse()) {
      if (!isInsideLayer(open, entry, event)) entry.onOutsidePointerDown(event);
      if (!entry.isPassthrough) return;
    }
  }

  document.addEventListener('keydown', onKeydown);
  document.addEventListener('pointerdown', onPointerDown, true);
  return {
    entries,
    release: () => {
      document.removeEventListener('keydown', onKeydown);
      document.removeEventListener('pointerdown', onPointerDown, true);
      LayerStacks.delete(document);
    },
  };
}

/** Opens a layer on top of its document's stack, but under any layer already opened from it. */
export function pushLayer(document: Document, entry: LayerEntry): () => void {
  const stack = LayerStacks.get(document) ?? createLayerStack(document);
  LayerStacks.set(document, stack);

  const child = stack.entries.findIndex((candidate) => layerBranch(candidate).includes(entry));
  if (child < 0) stack.entries.push(entry);
  else stack.entries.splice(child, 0, entry);

  return () => {
    const index = stack.entries.indexOf(entry);
    if (index < 0) return;
    stack.entries.splice(index, 1);
    if (stack.entries.length === 0) stack.release();
  };
}

/** Counts a portal's content as inside the layer it was rendered from, and inside every layer around that one. */
export function registerLayerPortal(entry: LayerEntry, node: HTMLElement): () => void {
  const owners = layerBranch(entry);
  owners.forEach((owner) => owner.portals.add(node));
  return () => owners.forEach((owner) => owner.portals.delete(node));
}
