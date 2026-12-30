import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useHotkeyMap, useHotkeys } from '@src/foundation/shortcuts';

const wrappers: Array<{ unmount(): void }> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.replaceChildren();
});

async function setup(run: () => void): Promise<void> {
  wrappers.push(
    mount(
      defineComponent({
        setup() {
          run();
          return () => h('div');
        },
      }),
    ),
  );
  await nextTick();
}

/** Dispatches one key press from `from` and reports whether a binding claimed it. */
function press(key: string, init: KeyboardEventInit = {}, from: EventTarget = window): boolean {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  from.dispatchEvent(event);
  return event.defaultPrevented;
}

function field(): HTMLInputElement {
  const input = document.createElement('input');
  document.body.append(input);
  return input;
}

describe('useHotkeys', () => {
  it('keeps its place among the listeners when its getters re-run with the same answer', async () => {
    const tick = shallowRef(0);
    const calls: Array<string> = [];
    await setup(() =>
      useHotkeys(
        () => (tick.value < 0 ? 'j' : 'k'),
        () => calls.push('hotkey'),
        { target: () => (tick.value < 0 ? null : document.body) },
      ),
    );
    const later = () => calls.push('later');
    document.body.addEventListener('keydown', later);
    tick.value = 1;
    await nextTick();
    press('k', {}, document.body);
    document.body.removeEventListener('keydown', later);
    expect(calls).toEqual(['hotkey', 'later']);
  });

  it('runs one handler for any of its chords and follows a change of chords', async () => {
    const chords = shallowRef(['ctrl+k', 'g']);
    const handler = vi.fn();
    await setup(() => useHotkeys(chords, handler));
    expect(press('k', { ctrlKey: true })).toBe(true);
    expect(press('g')).toBe(true);
    chords.value = ['x'];
    await nextTick();
    expect(press('g')).toBe(false);
    press('x');
    expect(handler).toHaveBeenCalledTimes(3);
  });

  it('leaves the Enter that confirms an IME conversion alone, the one Safari marks by its key code too', async () => {
    const handler = vi.fn();
    await setup(() => useHotkeys('enter', handler));
    press('Enter', { isComposing: true });
    press('Enter', { keyCode: 229 });
    expect(handler).not.toHaveBeenCalled();
    press('Enter');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('keeps a bare key out of a field, lets a Ctrl chord through and honours the switches', async () => {
    const enabled = shallowRef(true);
    const bare = vi.fn();
    const combo = vi.fn();
    await setup(() => {
      useHotkeys('g', bare, { isEnabled: enabled, preventDefault: false });
      useHotkeys('ctrl+k', combo, { isEnabled: enabled });
    });
    const input = field();
    press('g', {}, input);
    expect(bare).not.toHaveBeenCalled();
    expect(press('k', { ctrlKey: true }, input)).toBe(true);
    expect(press('g')).toBe(false);
    enabled.value = false;
    press('g');
    press('k', { ctrlKey: true });
    expect(bare).toHaveBeenCalledOnce();
    expect(combo).toHaveBeenCalledOnce();
  });
});

describe('useHotkeyMap', () => {
  it('runs the row that matches and leaves a disabled row, and one disabled in place, to the page', async () => {
    const save = vi.fn();
    const open = vi.fn();
    const map: Record<string, ((event: KeyboardEvent) => void) | false> = {
      'ctrl+s': save,
      'ctrl+o': open,
      'ctrl+p': false,
    };
    await setup(() => useHotkeyMap(map));
    expect(press('s', { ctrlKey: true })).toBe(true);
    expect(press('p', { ctrlKey: true })).toBe(false);
    map['ctrl+o'] = false;
    expect(press('o', { ctrlKey: true })).toBe(false);
    expect(save).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
  });
});
