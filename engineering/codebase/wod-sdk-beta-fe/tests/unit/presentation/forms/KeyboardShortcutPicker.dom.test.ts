import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { Field, KeyboardShortcutPicker } from '@src/presentation/forms';
import { settle } from '../../../support/Async';

function render(props: Record<string, unknown> = {}): VueWrapper {
  return mount(KeyboardShortcutPicker, { props, attachTo: document.body });
}

/** Presses a key anywhere on the page, and hands the event back. */
function press(key: string, modifiers: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
  document.body.dispatchEvent(event);
  return event;
}

const recorded = (wrapper: VueWrapper): unknown => wrapper.emitted('update:modelValue')?.at(-1)?.[0];

async function startRecording(wrapper: VueWrapper): Promise<void> {
  await wrapper.get('button').trigger('click');
  await settle();
}

describe('KeyboardShortcutPicker', () => {
  it.each<[string, string, KeyboardEventInit, ReadonlyArray<string>]>([
    ['a chord, modifiers first', 'k', { metaKey: true, shiftKey: true }, ['Meta', 'Shift', 'K']],
    [
      'every modifier in one order',
      'F2',
      { shiftKey: true, altKey: true, ctrlKey: true, metaKey: true },
      ['Meta', 'Control', 'Alt', 'Shift', 'F2'],
    ],
    ['the space bar by name', ' ', { ctrlKey: true }, ['Control', 'Space']],
    ['a named key alone', 'Enter', {}, ['Enter']],
    ['the letter Option writes a glyph for', '˚', { altKey: true, code: 'KeyK' }, ['Alt', 'K']],
    ['the letter Option starts an accent with', 'Dead', { altKey: true, code: 'KeyE' }, ['Alt', 'E']],
    ['the letter of a Cyrillic layout by its place', 'л', { ctrlKey: true, code: 'KeyK' }, ['Control', 'K']],
    ['the letter another Latin layout prints', 'a', { ctrlKey: true, code: 'KeyQ' }, ['Control', 'A']],
    ['a character with no place of its own', 'ы', {}, ['Ы']],
    ['nothing for Backspace', 'Backspace', {}, []],
  ])('records %s', async (_name, key, modifiers, keys) => {
    const wrapper = render({ defaultValue: ['A'] });
    await startRecording(wrapper);
    press(key, modifiers);
    await settle();
    expect(recorded(wrapper)).toEqual(keys);
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('false');
  });

  it('waits for the key a modifier leads to', async () => {
    const wrapper = render();
    await startRecording(wrapper);
    for (const key of ['Shift', 'Meta', 'AltGraph', 'CapsLock']) press(key);
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('true');
  });

  it('does not record the held key that started the recording', async () => {
    const wrapper = render();
    await startRecording(wrapper);
    press('Enter', { repeat: true });
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('keeps the shortcut on Escape and on a press outside', async () => {
    const wrapper = render({ defaultValue: ['A'] });
    await startRecording(wrapper);
    press('Escape');
    await settle();
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('false');
    await startRecording(wrapper);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await settle();
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('false');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('keeps the page shortcuts silent while it records, and leaves them alone after', async () => {
    const page = vi.fn();
    document.body.addEventListener('keydown', page);
    const wrapper = render();
    expect(press('k', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(page).toHaveBeenCalledTimes(1);
    await startRecording(wrapper);
    expect(press('k', { ctrlKey: true }).defaultPrevented).toBe(true);
    await settle();
    expect(page).toHaveBeenCalledTimes(1);
    press('k');
    expect(page).toHaveBeenCalledTimes(2);
    document.body.removeEventListener('keydown', page);
  });

  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])('neither starts nor goes on recording once %s', async (_name, lock) => {
    const locked = render(lock);
    (locked.get('button').element as HTMLButtonElement).click();
    await settle();
    expect(locked.get('button').attributes('aria-pressed')).toBe('false');

    const wrapper = render();
    await startRecording(wrapper);
    await wrapper.setProps(lock);
    press('k');
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('false');
  });

  it('submits its keys joined by a plus, and nothing while disabled', async () => {
    const form = mount({
      render: () =>
        h('form', [
          h(KeyboardShortcutPicker, { name: 'open', defaultValue: ['Meta', 'K'] }),
          h(KeyboardShortcutPicker, { name: 'off', defaultValue: ['Meta', 'K'], isDisabled: true }),
        ]),
    });
    await settle();
    expect([...new FormData(form.element as HTMLFormElement)]).toEqual([['open', 'Meta+K']]);
  });

  it('prints the caps of an Apple keyboard once it is in the browser, never on the server', async () => {
    const platform = vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    const props = { defaultValue: ['Meta', 'Control', 'K'] };
    expect(await renderToString(h(KeyboardShortcutPicker, props))).not.toContain('⌘');
    const wrapper = render(props);
    await settle();
    expect(wrapper.findAll('kbd').map((cap) => cap.text())).toContain('⌘');
    platform.mockRestore();
  });

  it('is named by its Field with the shortcut, and with the wait for one', async () => {
    const host = mount(
      {
        render: () =>
          h(Field, { label: 'Open search' }, () => h(KeyboardShortcutPicker, { defaultValue: ['Alt', 'K'] })),
      },
      { attachTo: document.body },
    );
    await settle();
    const button = host.get('button');
    const name = (): string =>
      button
        .attributes('aria-labelledby')!
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent?.trim())
        .join(' ');
    expect(name()).toMatch(/^Open search .*Alt.*K/);
    await button.trigger('click');
    await settle();
    expect(name()).toBe('Open search Press keys…');
    press('Backspace');
    await settle();
    expect(name()).toBe('Open search Click to record');
  });

  it('reports no shortcut that is the one it holds', async () => {
    const wrapper = render({ defaultValue: ['Control', 'K'] });
    await startRecording(wrapper);
    press('k', { ctrlKey: true });
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('false');
  });

  it('is marked invalid by its own prop or by the Field', async () => {
    expect(render({ isInvalid: true }).get('button').attributes('aria-invalid')).toBe('true');
    const host = mount({ render: () => h(Field, { label: 'Open', error: 'Taken' }, () => h(KeyboardShortcutPicker)) });
    await settle();
    expect(host.getComponent(KeyboardShortcutPicker).get('button').attributes('aria-invalid')).toBe('true');
  });
});
