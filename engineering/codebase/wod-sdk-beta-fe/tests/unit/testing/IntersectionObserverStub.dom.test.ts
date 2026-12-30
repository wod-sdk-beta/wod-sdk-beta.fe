import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { observeIntersection, useIntersectionObserver } from '@src/foundation/observers';
import { stubIntersectionObserver, type IntersectionObserverStub } from '@src/testing';

let stub: IntersectionObserverStub | undefined;
afterEach(() => stub?.restore());

describe('stubIntersectionObserver', () => {
  it('reports only when fired, and counts the observers still watching', () => {
    stub = stubIntersectionObserver();
    const seen = vi.fn<(isIntersecting: boolean) => void>();
    const target = document.createElement('div');
    const dispose = observeIntersection(target, (entry) => seen(entry.isIntersecting));

    expect([stub.watching(), seen.mock.calls]).toEqual([1, []]);
    stub.fire();
    stub.fire(false);
    expect(seen.mock.calls).toEqual([[true], [false]]);

    dispose();
    stub.fire();
    expect([stub.watching(), seen.mock.calls.length]).toEqual([0, 2]);
  });

  it('hands the composable its own observer, and follows its targets', async () => {
    stub = stubIntersectionObserver();
    const first = document.createElement('div');
    const second = document.createElement('div');
    const targets = ref<Array<Element>>([first]);
    const seen: Array<Element> = [];
    const scope = effectScope();
    scope.run(() => useIntersectionObserver(targets, (entry) => seen.push(entry.target)));
    await nextTick();
    stub.fire();

    targets.value = [second];
    await nextTick();
    stub.fire();

    expect(seen).toEqual([first, second]);
    scope.stop();
    expect(stub.watching()).toBe(0);
  });

  it('puts the platform observer back', () => {
    const platform = globalThis.IntersectionObserver;
    stub = stubIntersectionObserver();
    expect(globalThis.IntersectionObserver).not.toBe(platform);

    stub.restore();

    expect(globalThis.IntersectionObserver).toBe(platform);
  });
});
