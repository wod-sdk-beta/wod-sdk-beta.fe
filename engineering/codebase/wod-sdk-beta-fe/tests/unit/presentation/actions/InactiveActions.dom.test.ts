import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router';
import Button from '@src/presentation/actions/button/Button.vue';
import { Primitive } from '@src/foundation/primitives/slot';

describe('inactive activation ownership', () => {
  it.each(['isDisabled', 'isLoading', 'isSkeleton'] as const)('blocks child actions during %s', async (state) => {
    const child = vi.fn();
    const caller = vi.fn();
    const wrapper = mount(Button, {
      props: { asChild: true, [state]: true },
      attrs: { onClick: caller },
      slots: { default: () => h('a', { href: '#destination', onClick: child, tabindex: 0 }, 'Open') },
    });
    const link = wrapper.get('a');
    expect(link.attributes('aria-disabled')).toBe('true');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(child).not.toHaveBeenCalled();
    expect(caller).not.toHaveBeenCalled();
    if (state === 'isDisabled') expect(link.attributes('tabindex')).toBe('-1');
  });

  it('prevents RouterLink navigation before its own click handler', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: {} },
        { path: '/target', component: {} },
      ],
    });
    await router.push('/');
    const wrapper = mount(Button, {
      props: { asChild: true, isLoading: true },
      global: { plugins: [router] },
      slots: { default: () => h(RouterLink, { to: '/target' }, () => 'Open') },
    });
    await wrapper.get('a').trigger('click');
    await nextTick();
    expect(router.currentRoute.value.path).toBe('/');
  });

  it('preserves enabled child-first cancellation', async () => {
    const caller = vi.fn();
    const child = vi.fn((event: Event) => event.preventDefault());
    const wrapper = mount(Button, {
      props: { asChild: true },
      attrs: { onClick: caller },
      slots: { default: () => h('a', { href: '#target', onClick: child }, 'Open') },
    });
    await wrapper.get('a').trigger('click');
    expect(child).toHaveBeenCalledTimes(1);
    expect(caller).not.toHaveBeenCalled();
  });

  it('blocks activation keys but keeps disabled roving-navigation keys available', async () => {
    const key = vi.fn();
    const wrapper = mount(Primitive, {
      props: { as: 'div' },
      attrs: { 'aria-disabled': true, onKeydown: key },
    });
    await wrapper.trigger('keydown', { key: 'Enter' });
    await wrapper.trigger('keydown', { key: ' ' });
    expect(key).not.toHaveBeenCalled();
    await wrapper.trigger('keydown', { key: 'ArrowDown' });
    expect(key).toHaveBeenCalledTimes(1);
  });

  it('cancels an armed long press when disabled', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const press = vi.fn();
    const wrapper = mount(Button, { attrs: { onLongPress: press }, slots: { default: 'Hold' } });
    await wrapper.get('button').trigger('pointerdown', { button: 0 });
    expect(wrapper.emitted('press-start')).toHaveLength(1);
    await wrapper.setProps({ isDisabled: true });
    vi.advanceTimersByTime(1000);
    expect(press).not.toHaveBeenCalled();
  });
  it('releases a pointer press on leave so a later gesture can start', async () => {
    const wrapper = mount(Button, { slots: { default: 'Press' } });
    await wrapper.get('button').trigger('pointerdown', { button: 0 });
    await wrapper.get('button').trigger('pointerleave');
    await wrapper.get('button').trigger('pointerdown', { button: 0 });
    await wrapper.get('button').trigger('pointerup');
    expect(wrapper.emitted('press-start')).toHaveLength(2);
    expect(wrapper.emitted('press-end')).toHaveLength(2);
  });
  it('ends a keyboard press when focus leaves before the key is released, so the next one can start', async () => {
    const wrapper = mount(Button, { slots: { default: 'Press' } });
    const button = wrapper.get('button');
    await button.trigger('keydown', { key: ' ' });
    await button.trigger('blur');
    expect(wrapper.emitted('press-end')).toHaveLength(1);
    await button.trigger('keydown', { key: ' ' });
    await button.trigger('keyup', { key: ' ' });
    expect(wrapper.emitted('press-start')).toHaveLength(2);
    expect(wrapper.emitted('press-end')).toHaveLength(2);
  });
  it('leaves a pointer press to its own release when focus moves meanwhile', async () => {
    const blurred = vi.fn();
    const wrapper = mount(Button, { attrs: { onBlur: blurred }, slots: { default: 'Press' } });
    await wrapper.get('button').trigger('pointerdown', { button: 0 });
    await wrapper.get('button').trigger('blur');
    expect(blurred).toHaveBeenCalledOnce();
    expect(wrapper.emitted('press-end')).toBeUndefined();
    await wrapper.get('button').trigger('pointerup');
    expect(wrapper.emitted('press-end')).toHaveLength(1);
  });
  it('ends an open press once when the button turns inactive under it', async () => {
    const wrapper = mount(Button, { slots: { default: 'Press' } });
    await wrapper.get('button').trigger('keydown', { key: 'Enter' });
    await wrapper.setProps({ isLoading: true });
    expect(wrapper.emitted('press-end')).toHaveLength(1);
    await wrapper.get('button').trigger('keyup', { key: 'Enter' });
    expect(wrapper.emitted('press-end')).toHaveLength(1);
  });
  it('ends a press whose release the caller cancels', async () => {
    const wrapper = mount(Button, {
      attrs: { onKeyup: (event: Event) => event.preventDefault() },
      slots: { default: 'Press' },
    });
    await wrapper.get('button').trigger('keydown', { key: ' ' });
    await wrapper.get('button').trigger('keyup', { key: ' ' });
    expect(wrapper.emitted('press-end')).toHaveLength(1);
  });
  it('ignores secondary pointer buttons and composing activation keys', async () => {
    const wrapper = mount(Button, { slots: { default: 'Press' } });
    await wrapper.get('button').trigger('pointerdown', { button: 2 });
    await wrapper.get('button').trigger('keydown', { key: 'Enter', isComposing: true });
    expect(wrapper.emitted('press-start')).toBeUndefined();
  });
});

describe('click throttle', () => {
  it('runs the first click of each `throttleMs` window and drops the rest', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const onClick = vi.fn();
    const wrapper = mount(Button, { props: { throttleMs: 200 }, attrs: { onClick }, slots: { default: () => 'Save' } });
    const clickAt = (atMs: number): boolean => {
      vi.setSystemTime(atMs);
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      wrapper.get('button').element.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const start = Date.now() + 1000;

    expect(clickAt(start)).toBe(false);
    expect(clickAt(start + 100)).toBe(true);
    expect(clickAt(start + 250)).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});
