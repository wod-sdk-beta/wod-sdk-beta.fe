import { describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useIsDocumentVisible } from '@src/foundation/dom';

/** Shows or hides the page. */
function show(state: DocumentVisibilityState): void {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('useIsDocumentVisible', () => {
  it('follows the page for every reader through one listener, which the last one removes', () => {
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    const first = effectScope();
    const second = effectScope();
    const one = first.run(() => useIsDocumentVisible())!;
    const two = second.run(() => useIsDocumentVisible())!;
    expect([one.value, two.value]).toEqual([true, true]);
    expect(added).toHaveBeenCalledTimes(1);

    show('hidden');
    expect([one.value, two.value]).toEqual([false, false]);

    first.stop();
    show('visible');
    expect([one.value, two.value]).toEqual([false, true]);
    expect(removed).not.toHaveBeenCalled();

    second.stop();
    expect(removed).toHaveBeenCalledExactlyOnceWith('visibilitychange', added.mock.calls[0]![1]);
  });

  it('reads a page that is already hidden when it starts', () => {
    show('hidden');
    const scope = effectScope();
    const isVisible = scope.run(() => useIsDocumentVisible())!;

    expect(isVisible.value).toBe(false);
    scope.stop();
  });
});
