import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FocusScopeEntry } from '@src/foundation/primitives/focusScope/FocusScopeContext';
import {
  canHoldFocus,
  registerFocusScope,
  registerScopePortal,
  scopeContains,
} from '@src/foundation/primitives/focusScope/FocusScopeRegistry';
import { PersistentPortalAttribute } from '@src/foundation/primitives/portal/PersistentPortal';

/* `dom` project (happy-dom): the registry's observer lifetime, frame batching and inert diff with fake entries. */

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

/** Builds a scope entry over `node`; `modal` decides whether it makes the background inert. */
function entry(node: HTMLElement, modal: boolean): FocusScopeEntry {
  return {
    parent: null,
    node: () => node,
    isTrapped: () => modal,
    isModal: () => modal,
    recover: () => undefined,
    onKeydown: () => undefined,
    captureReturnFocus: () => undefined,
  };
}

/** Appends a child to `body`, or to another parent. */
function add(parent: HTMLElement = document.body): HTMLElement {
  const element = document.createElement('div');
  parent.append(element);
  return element;
}

const isInert = (node: HTMLElement): boolean => node.hasAttribute('inert');

/** Counts `observe` and `disconnect` calls on every observer the document's window creates from now on. */
function spyObservers(): { observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> } {
  const observe = vi.fn();
  const disconnect = vi.fn();
  const Native = window.MutationObserver;
  vi.spyOn(window, 'MutationObserver').mockImplementation(function (this: unknown, callback: MutationCallback) {
    const real = new Native(callback);
    return {
      observe: (...args: Parameters<MutationObserver['observe']>) => {
        observe(...args);
        real.observe(...args);
      },
      disconnect: () => {
        disconnect();
        real.disconnect();
      },
      takeRecords: () => real.takeRecords(),
    } as MutationObserver;
  } as unknown as typeof MutationObserver);
  return { observe, disconnect };
}

describe('focus scope registry', () => {
  it('observes the body only while a modal entry exists', () => {
    const spy = spyObservers();
    const background = add();
    const dialog = add();
    const popover = add();

    const releasePopover = registerFocusScope(entry(popover, false));
    expect(spy.observe).not.toHaveBeenCalled();

    const releaseDialog = registerFocusScope(entry(dialog, true));
    expect(spy.observe).toHaveBeenCalledTimes(1);
    expect(background.hasAttribute('inert')).toBe(true);

    releaseDialog();
    expect(spy.disconnect).toHaveBeenCalled();
    expect(background.hasAttribute('inert')).toBe(false);
    releasePopover();
  });

  it('batches a burst of insertions into one frame and inerts only the new nodes', async () => {
    const frame = vi.spyOn(window, 'requestAnimationFrame');
    const dialog = add();
    const first = add();
    const release = registerFocusScope(entry(dialog, true));
    frame.mockClear();
    const firstInert = vi.spyOn(first, 'setAttribute');

    const late = [add(), add(), add()];
    await vi.waitFor(() => expect(late.every((node) => node.hasAttribute('inert'))).toBe(true));

    expect(frame).toHaveBeenCalledTimes(1);
    expect(firstInert).not.toHaveBeenCalled();
    expect(dialog.hasAttribute('inert')).toBe(false);
    release();
  });

  it('restores a prior inert attribute only when the scope closes', async () => {
    const dialog = add();
    const marked = add();
    marked.setAttribute('inert', 'already');
    const release = registerFocusScope(entry(dialog, true));
    expect(marked.getAttribute('inert')).toBe('');

    add();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(marked.getAttribute('inert')).toBe('');

    release();
    expect(marked.getAttribute('inert')).toBe('already');
  });

  it('keeps a portal rendered from the modal reachable, until it unmounts', () => {
    const dialog = add();
    const panel = add();
    const owner = entry(dialog, true);
    const release = registerFocusScope(owner);
    expect(isInert(panel)).toBe(true);

    const releasePortal = registerScopePortal(owner, panel);
    expect(isInert(panel)).toBe(false);
    expect(scopeContains(owner, panel)).toBe(true);

    releasePortal();
    expect(isInert(panel)).toBe(true);
    release();
    expect(isInert(panel)).toBe(false);
  });

  it("makes a modal's own portals inert under a second modal opened from it", () => {
    const outer = entry(add(), true);
    const panel = add();
    const releaseOuter = registerFocusScope(outer);
    const releasePortal = registerScopePortal(outer, panel);
    const inner = add();
    const releaseInner = registerFocusScope({ ...entry(inner, true), parent: outer });
    expect(isInert(panel)).toBe(true);
    expect(isInert(inner)).toBe(false);

    releaseInner();
    expect(isInert(panel)).toBe(false);
    releasePortal();
    releaseOuter();
  });

  it('never makes a persistent portal inert, only what is beside it', () => {
    const app = add();
    const page = add(app);
    const notice = add(app);
    notice.setAttribute(PersistentPortalAttribute, '');
    const action = add(notice);
    const modal = entry(add(), true);
    const release = registerFocusScope(modal);

    expect([app, page, notice].map(isInert)).toEqual([false, true, false]);
    expect(canHoldFocus(modal, action)).toBe(true);
    expect(canHoldFocus(modal, page)).toBe(false);
    expect(scopeContains(modal, action)).toBe(false);
    release();
  });
});
