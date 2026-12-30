import { toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';

/** The lock of one document and the styles to restore. */
interface ScrollLock {
  count: number;
  readonly body: HTMLElement;
  readonly overflow: string;
  readonly paddingRight: string;
}

/** The held lock of each document. */
const Locks = new WeakMap<Document, ScrollLock>();

/**
 * Stops the body scroll while any owner is active, padding for the scrollbar; the last one restores.
 *
 * @param target The document, so a portal into a frame locks its own.
 */
export function useScrollLock(
  isEnabled: MaybeRefOrGetter<boolean> = true,
  target: MaybeRefOrGetter<Document | null | undefined> = () => (typeof document === 'undefined' ? null : document),
): void {
  watchPostEffect((onCleanup) => {
    const owner = toValue(target);
    if (!toValue(isEnabled) || !owner?.body || !owner.defaultView) return;
    let lock = Locks.get(owner);
    if (!lock) {
      const body = owner.body;
      const view = owner.defaultView;
      lock = { count: 0, body, overflow: body.style.overflow, paddingRight: body.style.paddingRight };
      Locks.set(owner, lock);
      const scrollbarWidth = Math.max(0, view.innerWidth - owner.documentElement.clientWidth);
      body.style.overflow = 'hidden';
      if (scrollbarWidth > 0) {
        const padding = Number.parseFloat(view.getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = `${padding + scrollbarWidth}px`;
      }
    }
    lock.count += 1;
    const lease = lock;
    onCleanup(() => {
      lease.count -= 1;
      if (lease.count !== 0) return;
      lease.body.style.overflow = lease.overflow;
      lease.body.style.paddingRight = lease.paddingRight;
      Locks.delete(owner);
    });
  });
}
