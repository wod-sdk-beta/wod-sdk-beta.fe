import { watch, type WatchSource } from 'vue';

/** Defines what `useKeptFocus` watches and where focus may return. */
export interface KeptFocusOptions {
  /** The rows whose update may move or remove the focused element. */
  readonly rows: WatchSource<unknown>;

  /** Returns the element whose content keeps its focus. */
  readonly root: () => HTMLElement | null | undefined;

  /** Returns where focus goes, best first, once the focused element itself is gone. Default nowhere. */
  readonly fallbacks?: (focused: Element) => ReadonlyArray<HTMLElement | null>;
}

/** Puts focus back after an update of `rows` moved or removed the element that held it, which drops it to the page. */
export function useKeptFocus({ rows, root, fallbacks }: KeptFocusOptions): void {
  let candidates: ReadonlyArray<HTMLElement | null> = [];

  watch(
    rows,
    () => {
      const node = root();
      const focused = node?.ownerDocument.activeElement;
      candidates = focused && node.contains(focused) ? [focused as HTMLElement, ...(fallbacks?.(focused) ?? [])] : [];
    },
    { flush: 'pre' },
  );

  watch(
    rows,
    () => {
      const target = candidates.find((candidate) => candidate?.isConnected);
      candidates = [];
      const page = target?.ownerDocument;
      if (page && page.activeElement === page.body) target.focus({ preventScroll: true });
    },
    { flush: 'post' },
  );
}
