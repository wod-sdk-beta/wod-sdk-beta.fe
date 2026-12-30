import { nextTick, watch, type Ref } from 'vue';
import { KeyExtensions } from '../../../foundation/dom';

/** The list item a return focuses when the activating control is gone: the one marked selected or current. */
const SelectedItemSelector =
  '[aria-current]:not([aria-current="false"]), [aria-selected="true"], [aria-pressed="true"], [data-selected]';

/** The controls a click in the list may have activated. */
const ActivatorSelector = 'a[href], button, input, select, textarea, summary, [tabindex]';

/** How long an activation in the list names the activator of a detail that opens after it (ms). */
const ActivatorWindowMs = 1000;

/** The detail's focus target on open: an explicit marker first, then its first heading. */
const HeadingSelectors = ['[data-list-detail-heading]', 'h1, h2, h3, h4, h5, h6'] as const;

/** Matches the `overflow-y` values that make an element a scroller. */
const ScrollerRegex = /(auto|scroll|overlay)/;

/** Defines one scroller's offsets, taken before the panes swap. */
interface ScrollMark {
  readonly element: Element;
  readonly top: number;
  readonly left: number;
}

/** Defines the last control the reader activated in the list. */
interface Activation {
  readonly target: Element;
  readonly at: number;
}

/** Defines what the pane swap reads. */
export interface UseListDetailFocusOptions {
  /** Whether the detail is open. */
  readonly isDetailOpen: () => boolean;

  /** The layout's root. */
  readonly root: Readonly<Ref<HTMLElement | null>>;

  /** The list pane. */
  readonly list: Readonly<Ref<HTMLElement | null>>;

  /** The detail pane. */
  readonly detail: Readonly<Ref<HTMLElement | null>>;
}

/** Defines the listeners the list pane binds in the capture phase. */
export interface ListDetailFocus {
  /** Records the control a click or a tap activated. */
  readonly rememberClick: (event: Event) => void;

  /** Records the control Enter or Space activated. */
  readonly rememberKey: (event: KeyboardEvent) => void;
}

function isHidden(element: Element): boolean {
  return getComputedStyle(element).display === 'none';
}

/** Returns the nearest ancestor that scrolls vertically, or the document's scroller. */
function scrollParent(element: Element): Element {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (ScrollerRegex.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** Reads the offsets of every scroller in the list and of the one around the layout. */
function captureScroll(root: Element, list: Element): ReadonlyArray<ScrollMark> {
  // A right-to-left scroller counts its sideways offset below zero.
  const scrolled = [list, ...list.querySelectorAll('*')].filter((node) => node.scrollTop > 0 || node.scrollLeft !== 0);
  return [scrollParent(root), ...scrolled].map((element) => ({
    element,
    top: element.scrollTop,
    left: element.scrollLeft,
  }));
}

function restoreScroll(marks: ReadonlyArray<ScrollMark>): void {
  for (const { element, top, left } of marks) {
    if (!element.isConnected) continue;
    element.scrollTop = top;
    element.scrollLeft = left;
  }
}

function focusWithoutScroll(element: HTMLElement): void {
  if (!element.hasAttribute('tabindex') && element.tabIndex < 0) element.setAttribute('tabindex', '-1');
  element.focus({ preventScroll: true });
}

/** Brings the layout's top edge into view when the swap left it above the scroller's visible area. */
function revealTop(root: HTMLElement): void {
  const outer = scrollParent(root);
  const visibleTop = outer === document.scrollingElement ? 0 : outer.getBoundingClientRect().top;
  if (root.getBoundingClientRect().top < visibleTop) root.scrollIntoView({ block: 'start' });
}

/** Moves focus and keeps the list's scroll while one pane replaces the other; side by side it moves nothing. */
export function useListDetailFocus({ isDetailOpen, root, list, detail }: UseListDetailFocusOptions): ListDetailFocus {
  let activator: Element | null = null;
  let scrollMarks: ReadonlyArray<ScrollMark> = [];
  /* Outranks focus: WebKit never focuses a clicked button, and an iOS tap leaves focus where it was. */
  let lastActivation: Activation | null = null;

  function remember(target: EventTarget | null): void {
    const control = (target as Element | null)?.closest?.(ActivatorSelector);
    lastActivation = control ? { target: control, at: performance.now() } : null;
  }

  /** Takes the control that opened the detail: the last activation while it is fresh, else the focused one. */
  function takeActivator(pane: Element): Element | null {
    const activation = lastActivation;
    lastActivation = null;
    if (activation && performance.now() - activation.at <= ActivatorWindowMs) return activation.target;
    const focused = document.activeElement;
    return focused && focused !== pane && pane.contains(focused) ? focused : null;
  }

  function focusDetail(pane: HTMLElement): void {
    const heading = HeadingSelectors.map((selector) => pane.querySelector<HTMLElement>(selector)).find(Boolean);
    focusWithoutScroll(heading ?? pane);
  }

  function focusList(pane: HTMLElement): void {
    const remembered = activator?.isConnected && pane.contains(activator) ? (activator as HTMLElement) : null;
    focusWithoutScroll(remembered ?? pane.querySelector<HTMLElement>(SelectedItemSelector) ?? pane);
  }

  async function showDetail(layout: HTMLElement, listPane: HTMLElement, detailPane: HTMLElement): Promise<void> {
    if (!isHidden(detailPane)) return;
    activator = takeActivator(listPane);
    scrollMarks = captureScroll(layout, listPane);
    await nextTick();
    if (!isHidden(listPane)) return;
    activator ??= listPane.querySelector(SelectedItemSelector);
    revealTop(layout);
    focusDetail(detailPane);
  }

  async function showList(listPane: HTMLElement): Promise<void> {
    if (!isHidden(listPane)) return;
    await nextTick();
    if (isHidden(listPane)) return;
    restoreScroll(scrollMarks);
    focusList(listPane);
    scrollMarks = [];
    activator = null;
  }

  /* Pre-flush: the outgoing pane is still laid out, the only moment its scroll offsets and focus can be read. */
  watch(isDetailOpen, async (isOpen) => {
    if (!root.value || !list.value || !detail.value) return;
    if (isOpen) await showDetail(root.value, list.value, detail.value);
    else await showList(list.value);
  });

  return {
    rememberClick: (event) => remember(event.target),
    rememberKey: (event) => {
      if (KeyExtensions.isActivation(event)) remember(event.target);
    },
  };
}
