import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, shallowRef, type Component } from 'vue';
import { Info, Rocket } from 'lucide-vue-next';
import { SeverityIcons } from '@src/foundation/icons';
import { Severity } from '@src/foundation/styles';
import {
  Alert,
  Banner,
  Callout,
  DataRegion,
  LiveCursorIndicator,
  LoadingState,
  StatusIndicator,
  Toast,
  TrendIndicator,
  TypingIndicator,
  UndoBar,
} from '@src/presentation/feedback';
import { settle } from '../../../support/Async';

/* The controls and slots of the notice components: what a listener, a slot, an icon and a severity put on screen. */

const button = (name: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);

const buttonByText = (text: string) =>
  [...document.querySelectorAll('button')].find((node) => node.textContent?.trim() === text);

function attach(component: unknown, options: Record<string, unknown> = {}) {
  return mount(component as Component, { attachTo: document.body, ...options });
}

describe('a control shows for any listener form', () => {
  it.each([
    ['Alert', Alert],
    ['Banner', Banner],
  ])('%s shows its close button for `@close.once`', async (_name, component) => {
    const onClose = vi.fn();
    attach(component, { attrs: { onCloseOnce: onClose } });
    await settle();
    button('Dismiss')!.click();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('UndoBar shows Undo for `@undo.once`', async () => {
    const onUndo = vi.fn();
    attach(UndoBar, { props: { open: true, message: 'Removed' }, attrs: { onUndoOnce: onUndo } });
    await settle();
    buttonByText('Undo')!.click();
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it('DataRegion shows Retry for `@retry.once`', async () => {
    const onRetry = vi.fn();
    attach(DataRegion, { props: { error: 'Boom' }, attrs: { onRetryOnce: onRetry } });
    await settle();
    buttonByText('Retry')!.click();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it.each([
    ['Alert', Alert],
    ['Banner', Banner],
  ])('%s has no button without a listener and gains one when it is bound', async (_name, component) => {
    const listening = shallowRef(false);
    const Host = defineComponent({
      setup: () => () => h(component as Component, listening.value ? { onClose: () => undefined } : {}),
    });
    attach(Host);
    await settle();
    expect(button('Dismiss')).toBeNull();
    listening.value = true;
    await settle();
    expect(button('Dismiss')).not.toBeNull();
  });

  it.each([
    ['Toast', 'onClose', Toast, 'Dismiss'],
    ['Toast', 'onDelete', Toast, 'Delete notification'],
    ['Alert', 'onClose', Alert, 'Dismiss'],
    ['Banner', 'onClose', Banner, 'Dismiss'],
  ])('%s draws and drops the `%s` button when only the listener changes', async (_name, key, component, label) => {
    const listening = shallowRef(false);
    // The key stays on the vnode either way, as `v-on="{ close: canClose ? close : undefined }"` compiles.
    const Host = defineComponent({
      setup: () => () =>
        h(component as Component, { title: 'Saved', [key]: listening.value ? () => undefined : undefined }),
    });
    attach(Host);
    await settle();
    expect(button(label)).toBeNull();
    listening.value = true;
    await settle();
    expect(button(label)).not.toBeNull();
    listening.value = false;
    await settle();
    expect(button(label)).toBeNull();
  });
});

describe('Toast events', () => {
  it('emits close, delete and update:pinned, and draws only the controls with a listener', async () => {
    const bare = attach(Toast, { props: { title: 'Saved' } });
    expect(bare.findAll('button')).toHaveLength(0);
    bare.unmount();

    const wrapper = attach(Toast, {
      props: { title: 'Saved', pinned: false },
      attrs: { onClose: () => undefined, onDelete: () => undefined },
    });
    await settle();
    button('Pin notification')!.click();
    button('Delete notification')!.click();
    button('Dismiss')!.click();
    expect(wrapper.emitted('update:pinned')).toEqual([[true]]);
    expect(wrapper.emitted('delete')).toHaveLength(1);
    expect(wrapper.emitted('close')).toHaveLength(1);
  });
});

describe('Toast details', () => {
  const card = (props: Record<string, unknown> = {}) =>
    attach(Toast, { props: { title: 'Failed', ...props }, slots: { details: () => 'Row 14' } });

  it('opens and closes by itself without an owner, reporting each change', async () => {
    const wrapper = card();
    await settle();
    const toggle = wrapper.get('[aria-expanded]');
    await toggle.trigger('click');
    expect(toggle.attributes('aria-expanded')).toBe('true');
    expect(wrapper.text()).toContain('Row 14');
    await settle();
    await toggle.trigger('click');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(wrapper.emitted('update:detailsOpen')).toEqual([[true], [false]]);
  });

  it('only asks its owner while controlled, and starts closed once the owner lets go', async () => {
    const wrapper = card({ detailsOpen: false });
    await settle();
    const toggle = wrapper.get('[aria-expanded]');
    await toggle.trigger('click');
    expect(wrapper.emitted('update:detailsOpen')).toEqual([[true]]);
    expect(toggle.attributes('aria-expanded')).toBe('false');
    await wrapper.setProps({ detailsOpen: undefined });
    expect(toggle.attributes('aria-expanded')).toBe('false');
  });
});

describe('a slot that arrives after the first render', () => {
  it.each([
    ['Alert', 'actions', Alert],
    ['Alert', 'title', Alert],
    ['Banner', 'actions', Banner],
    ['Callout', 'title', Callout],
    ['LoadingState', 'description', LoadingState],
    ['StatusIndicator', 'description', StatusIndicator],
    ['TrendIndicator', 'label', TrendIndicator],
    ['TypingIndicator', 'who', TypingIndicator],
    ['LiveCursorIndicator', 'name', LiveCursorIndicator],
  ])('%s renders its late `%s` slot', async (_name, slot, component) => {
    const isFilled = shallowRef(false);
    const Host = defineComponent({
      setup: () => () =>
        h(component as Component, { value: 1, x: 0, y: 0 }, isFilled.value ? { [slot]: () => 'Arrived late' } : {}),
    });
    const wrapper = attach(Host);
    await settle();
    expect(wrapper.text()).not.toContain('Arrived late');
    isFilled.value = true;
    await settle();
    expect(wrapper.text()).toContain('Arrived late');
  });
});

describe('the leading glyph', () => {
  const Notices: ReadonlyArray<[string, Component]> = [
    ['Alert', Alert],
    ['Banner', Banner],
    ['Callout', Callout],
    ['Toast', Toast],
  ];

  /** The drawn paths of an icon, which tell two glyphs apart. */
  const shape = (icon: Component) => mount(icon).element.innerHTML;

  it.each(Notices)('%s draws an `icon` component, not its text', (_name, component) => {
    const wrapper = attach(component, { props: { icon: Rocket, title: 'Launch' } });
    expect(wrapper.text()).toBe('Launch');
    expect(wrapper.get('svg').element.innerHTML).toBe(shape(Rocket));
  });

  it.each(Notices.slice(0, 3))('%s shows the severity glyph only with `showSeverityIcon`', (_name, component) => {
    const plain = attach(component, { props: { severity: Severity.Warning, title: 'Disk' } });
    expect(plain.find('svg').exists()).toBe(false);
    const marked = attach(component, { props: { severity: Severity.Warning, showSeverityIcon: true } });
    expect(marked.get('svg').element.innerHTML).toBe(shape(SeverityIcons[Severity.Warning]!));
  });

  it.each(Notices.slice(0, 3))('%s gives a default severity the info glyph and neutral none', (_name, component) => {
    const plain = attach(component, { props: { showSeverityIcon: true } });
    expect(plain.get('svg').element.innerHTML).toBe(shape(Info));
    const neutral = attach(component, { props: { severity: Severity.Neutral, showSeverityIcon: true } });
    expect(neutral.find('svg').exists()).toBe(false);
  });

  it.each(Notices.slice(0, 3))('%s prefers its own `icon` to the severity glyph', (_name, component) => {
    const wrapper = attach(component, { props: { icon: Rocket, showSeverityIcon: true } });
    expect(wrapper.findAll('svg')).toHaveLength(1);
    expect(wrapper.get('svg').element.innerHTML).toBe(shape(Rocket));
  });
});
