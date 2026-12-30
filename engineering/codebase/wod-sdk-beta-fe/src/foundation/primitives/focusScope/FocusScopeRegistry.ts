import { isInPersistentPortal, persistentPortals } from '../portal/PersistentPortal';
import type { FocusScopeEntry } from './FocusScopeContext';

/** @internal The scopes of one document, the background they made inert, and what the scopes share. */
interface ScopeRegistry {
  readonly entries: Array<FocusScopeEntry>;

  /** The inert branches, each with the `inert` attribute it had before. */
  readonly inert: Map<Element, string | null>;
  readonly observer: MutationObserver;

  /** Whether the observer is attached: only while a modal entry exists. */
  isObserving: boolean;

  /** The pending animation frame that batches mutations into one inert pass, or null. */
  frame: number | null;
  readonly onFocus: (event: FocusEvent) => void;
  readonly onKeydown: (event: KeyboardEvent) => void;
}

const Registries = new WeakMap<Document, ScopeRegistry>();

/** Checks logical ancestry, including scopes whose DOM lives in another portal. */
function isScopeDescendant(entry: FocusScopeEntry, ancestor: FocusScopeEntry): boolean {
  for (let current: FocusScopeEntry | null = entry; current; current = current.parent) {
    if (current === ancestor) return true;
  }
  return false;
}

/** Returns every mounted DOM branch owned by the scope. */
export function scopeContainers(entry: FocusScopeEntry): Array<HTMLElement> {
  const node = entry.node();
  if (!node) return [];
  const entries = Registries.get(node.ownerDocument)?.entries ?? [entry];
  return entries
    .filter((candidate) => isScopeDescendant(candidate, entry))
    .flatMap((candidate) => {
      const element = candidate.node();
      return element?.isConnected ? [element] : [];
    });
}

/** Checks whether a DOM node belongs to the scope or a logical portal branch. */
export function scopeContains(entry: FocusScopeEntry, target: Node | null): boolean {
  return target !== null && scopeContainers(entry).some((container) => container.contains(target));
}

/** Checks whether the scope lets a node hold focus: its own content, and any persistent portal. */
export function canHoldFocus(entry: FocusScopeEntry, target: Node | null): boolean {
  return scopeContains(entry, target) || isInPersistentPortal(target);
}

/** Returns the currently active focus trap for this document. */
export function topFocusScope(document: Document): FocusScopeEntry | undefined {
  return Registries.get(document)
    ?.entries.filter((entry) => entry.isTrapped())
    .at(-1);
}

/** Gives a branch back the `inert` attribute it had before the modal opened. */
function restoreBranch(registry: ScopeRegistry, node: Element): void {
  const previous = registry.inert.get(node) ?? null;
  if (previous === null) node.removeAttribute('inert');
  else node.setAttribute('inert', previous);
  registry.inert.delete(node);
}

/** Attaches the mutation observer while a modal needs it and detaches it otherwise. */
function observeWhile(document: Document, registry: ScopeRegistry, isWanted: boolean): void {
  if (isWanted === registry.isObserving) return;
  registry.isObserving = isWanted;
  if (isWanted) registry.observer.observe(document.body, { childList: true, subtree: true });
  else registry.observer.disconnect();
}

/** Lists the outermost branches of the page that hold none of the allowed elements. */
function backgroundBranches(document: Document, allowed: ReadonlyArray<HTMLElement>): Set<Element> {
  const branches = new Set<Element>();
  const walk = (parent: Element): void => {
    for (const child of parent.children) {
      if (allowed.some((node) => node === child || node.contains(child))) continue;
      if (allowed.some((node) => child.contains(node))) walk(child);
      else branches.add(child);
    }
  };
  walk(document.body);
  return branches;
}

/** Brings the inert branches in line with the top modal, touching only what changed and keeping prior attributes. */
function updateInert(document: Document, registry: ScopeRegistry): void {
  const modal = registry.entries.filter((entry) => entry.isModal()).at(-1);
  observeWhile(document, registry, modal !== undefined && Boolean(document.body));

  const containers = modal && document.body ? scopeContainers(modal) : [];
  const wanted =
    containers.length > 0
      ? backgroundBranches(document, [...containers, ...persistentPortals(document)])
      : new Set<Element>();

  for (const node of [...registry.inert.keys()]) if (!wanted.has(node)) restoreBranch(registry, node);
  for (const node of wanted) {
    if (registry.inert.has(node)) continue;
    registry.inert.set(node, node.getAttribute('inert'));
    node.setAttribute('inert', '');
  }
}

/** Batches the mutations of one frame into a single inert pass. */
function scheduleInertUpdate(document: Document, registry: ScopeRegistry): void {
  if (registry.frame !== null) return;
  const view = document.defaultView;
  const run = (): void => {
    registry.frame = null;
    if (Registries.get(document) === registry) updateInert(document, registry);
  };
  if (!view || typeof view.requestAnimationFrame !== 'function') run();
  else registry.frame = view.requestAnimationFrame(run);
}

function createRegistry(document: Document, view: Window & typeof globalThis): ScopeRegistry {
  const registry: ScopeRegistry = {
    entries: [],
    inert: new Map(),
    observer: new view.MutationObserver(() => {
      if (Registries.get(document) === registry) scheduleInertUpdate(document, registry);
    }),
    isObserving: false,
    frame: null,
    onFocus: (event) => {
      const top = topFocusScope(document);
      if (top && !canHoldFocus(top, event.target as Node | null)) top.recover();
    },
    onKeydown: (event) => topFocusScope(document)?.onKeydown(event),
  };
  document.addEventListener('focusin', registry.onFocus);
  document.addEventListener('keydown', registry.onKeydown);
  return registry;
}

/** Registers a mounted scope with one document's trap and modal-background lifecycle. */
export function registerFocusScope(entry: FocusScopeEntry): () => void {
  const document = entry.node()?.ownerDocument;
  const view = document?.defaultView;
  if (!document || !view) return () => undefined;
  const registry = Registries.get(document) ?? createRegistry(document, view);
  Registries.set(document, registry);

  // Children mount first. Insert the parent before any already-mounted logical child.
  const descendant = registry.entries.findIndex((candidate) => isScopeDescendant(candidate, entry));
  if (descendant < 0) registry.entries.push(entry);
  else registry.entries.splice(descendant, 0, entry);
  updateInert(document, registry);

  return () => {
    if (Registries.get(document) !== registry) return;
    // An ancestor teardown owns all nested portals. Their later hooks must not revive this stack.
    for (let index = registry.entries.length - 1; index >= 0; index -= 1) {
      const candidate = registry.entries[index];
      if (candidate && isScopeDescendant(candidate, entry)) registry.entries.splice(index, 1);
    }
    updateInert(document, registry);
    if (registry.entries.length > 0) return;
    if (registry.frame !== null) view.cancelAnimationFrame(registry.frame);
    document.removeEventListener('focusin', registry.onFocus);
    document.removeEventListener('keydown', registry.onKeydown);
    Registries.delete(document);
  };
}

/** Registers a portal's content as part of the scope it was rendered from, so a modal keeps it reachable. */
export function registerScopePortal(parent: FocusScopeEntry, node: HTMLElement): () => void {
  return registerFocusScope({
    parent,
    node: () => node,
    isTrapped: () => false,
    isModal: () => false,
    recover: () => undefined,
    onKeydown: () => undefined,
    captureReturnFocus: () => undefined,
  });
}

/** Refreshes modal attributes after reactive trap/modal options change. */
export function refreshFocusScope(entry: FocusScopeEntry): void {
  const document = entry.node()?.ownerDocument;
  const registry = document && Registries.get(document);
  if (document && registry) updateInert(document, registry);
}

/** Checks whether this scope still owns a mounted registry entry. */
export function isFocusScopeRegistered(entry: FocusScopeEntry): boolean {
  const document = entry.node()?.ownerDocument;
  return document ? Registries.get(document)?.entries.includes(entry) === true : false;
}
