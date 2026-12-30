import { afterEach, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, nextTick, reactive, ref } from 'vue';
import { useEventListener } from '@src/foundation/dom/hooks/UseEventListener';
import { useScrollLock } from '@src/foundation/dom/hooks/UseScrollLock';
import { useDirectionChange } from '@src/foundation/dom/hooks/UseDirectionChange';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.restoreAllMocks();
  document.body.style.paddingRight = '';
  document.body.style.overflow = '';
});

it('adds scrollbar compensation to existing padding and restores nested locks', async () => {
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1000);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(980);
  document.body.style.paddingRight = '12px';
  const Lock = defineComponent({
    setup() {
      useScrollLock();
      return () => null;
    },
  });
  const first = mount(Lock);
  wrappers.push(first);
  const second = mount(Lock);
  wrappers.push(second);
  await nextTick();
  expect(document.body.style.paddingRight).toBe('32px');
  first.unmount();
  wrappers.splice(wrappers.indexOf(first), 1);
  expect(document.body.style.overflow).toBe('hidden');
  second.unmount();
  wrappers.splice(wrappers.indexOf(second), 1);
  expect(document.body.style.paddingRight).toBe('12px');
  expect(document.body.style.overflow).toBe('');
});

it('keeps a listener in line, and a spent `once` one spent, when its getters re-run with the same answer', async () => {
  const tick = ref(0);
  const calls: Array<string> = [];
  const once = vi.fn();
  const target = () => (tick.value < 0 ? null : document.body);
  const type = () => (tick.value < 0 ? 'keyup' : 'click');
  const wrapper = mount(
    defineComponent({
      setup() {
        useEventListener(
          type,
          () => calls.push('first'),
          target,
          () => ({ passive: tick.value >= 0 }),
        );
        useEventListener('click', once, target, () => ({ once: tick.value >= 0 }));
        return () => null;
      },
    }),
  );
  wrappers.push(wrapper);
  await nextTick();
  const second = () => calls.push('second');
  document.body.addEventListener('click', second);
  document.body.click();
  tick.value = 1;
  await nextTick();
  document.body.click();
  document.body.removeEventListener('click', second);
  expect(calls).toEqual(['first', 'second', 'first', 'second']);
  expect(once).toHaveBeenCalledOnce();
});

it('reports a direction flip that lands as the target getter re-runs with the same element', async () => {
  const tick = ref(0);
  const element = document.body.appendChild(document.createElement('div'));
  const flipped = vi.fn();
  const wrapper = mount(
    defineComponent({
      setup() {
        useDirectionChange(() => (tick.value < 0 ? null : element), flipped);
        return () => null;
      },
    }),
  );
  wrappers.push(wrapper);
  await nextTick();
  // The update is queued first, so it runs before the observer reports the flip.
  tick.value = 1;
  document.documentElement.style.direction = 'rtl';
  document.documentElement.setAttribute('dir', 'rtl');
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve));
  document.documentElement.removeAttribute('dir');
  document.documentElement.style.direction = '';
  element.remove();
  expect(flipped).toHaveBeenCalledOnce();
});

it('removes the original listener when a mutable capture option changes', async () => {
  const options = reactive({ capture: false });
  const listener = vi.fn();
  const wrapper = mount(
    defineComponent({
      setup() {
        useEventListener('click', listener, document.body, options);
        return () => null;
      },
    }),
  );
  wrappers.push(wrapper);
  await nextTick();
  options.capture = true;
  await nextTick();
  document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(listener).toHaveBeenCalledOnce();
  wrapper.unmount();
  wrappers.splice(wrappers.indexOf(wrapper), 1);
  document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(listener).toHaveBeenCalledOnce();
});
