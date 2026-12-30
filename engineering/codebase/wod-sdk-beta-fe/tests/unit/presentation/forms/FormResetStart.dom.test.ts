import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref, type Component } from 'vue';
import { EmojiCatalog, type EmojiCatalogEntry } from '@src/domain/emoji';
import { memoryBroker } from '@src/foundation/storage';
import { EmojiPicker, EmojiPickerPopover } from '@src/presentation/forms/emojiPicker';
import { BuiltInFonts, FontPicker } from '@src/presentation/forms/fontPicker';
import { settle } from '../../../support/Async';

/* A native form reset asks a controlled picker for the value its model held at setup. */

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

/** Mounts `component` in a form under a model the test moves, and records what the component asks for. */
async function inForm<T>(component: Component, start: T, props: Record<string, unknown> = {}) {
  const model = ref(start);
  const asked: Array<T> = [];
  const wrapper = mount(
    defineComponent(
      () => () =>
        h('form', [
          h(component, {
            ...props,
            modelValue: model.value,
            'onUpdate:modelValue': (next: T) => {
              asked.push(next);
              model.value = next as typeof model.value;
            },
          }),
        ]),
    ),
    { attachTo: document.body },
  );
  await settle();
  const reset = async (): Promise<void> => {
    (wrapper.get('form').element as HTMLFormElement).reset();
    await settle();
  };
  const move = async (next: T): Promise<void> => {
    model.value = next as typeof model.value;
    await settle();
  };
  return { asked, reset, move, wrapper };
}

describe('FontPicker under a form reset', () => {
  const [first, , , started, , , picked] = BuiltInFonts.map((font) => font.family);

  it('asks for the font the model started with, not for the first of the fonts', async () => {
    const form = await inForm<string | undefined>(FontPicker as Component, started, { name: 'font' });
    await form.move(picked);
    await form.reset();

    expect(form.asked).toEqual([started]);
    expect(form.asked).not.toContain(first);
  });

  it('asks a controlled picker for the default its caller passed', async () => {
    const form = await inForm<string | undefined>(FontPicker as Component, started, { defaultValue: picked });
    await form.reset();

    expect(form.asked).toEqual([picked]);
  });

  it('asks for the default of an uncontrolled picker', async () => {
    const onUpdate = vi.fn();
    const props = { name: 'font', defaultValue: started, 'onUpdate:modelValue': onUpdate };
    const wrapper = mount({ render: () => h('form', [h(FontPicker, props)]) }, { attachTo: document.body });
    const form = wrapper.get('form').element as HTMLFormElement;
    await wrapper.get('button').trigger('click');
    await settle();
    document.querySelectorAll<HTMLElement>('[role=option]')[6]!.click();
    await settle();
    expect(new FormData(form).get('font')).toBe(picked);

    form.reset();
    await settle();

    expect(new FormData(form).get('font')).toBe(started);
    expect(onUpdate.mock.calls).toEqual([[picked], [started]]);
  });
});

describe('EmojiPicker under a form reset', () => {
  const [first, second] = [EmojiCatalog.all[0]!, EmojiCatalog.all[1]!];
  const props = { storage: memoryBroker() };

  it('asks for the emoji it started with', async () => {
    const form = await inForm<EmojiCatalogEntry | null>(EmojiPicker as Component, first, props);
    await form.move(second);
    await form.reset();

    expect(form.asked).toEqual([first]);
  });

  it('asks for none when it started with none, and for nothing while it stands there', async () => {
    const form = await inForm<EmojiCatalogEntry | null>(EmojiPicker as Component, null, props);
    await form.reset();
    expect(form.asked).toEqual([]);

    await form.move(second);
    await form.reset();
    expect(form.asked).toEqual([null]);
  });
});

describe('EmojiPickerPopover under a form reset', () => {
  const [first, second] = [EmojiCatalog.all[0]!, EmojiCatalog.all[1]!];
  const props = { storage: memoryBroker() };

  it('asks for the emoji it started with', async () => {
    const form = await inForm<EmojiCatalogEntry | null>(EmojiPickerPopover as Component, first, props);
    await form.move(second);
    await form.reset();

    expect(form.asked).toEqual([first]);
    expect(form.wrapper.get('button').text()).toBe(first.glyph);
  });

  it('asks for none when it started with none, and for nothing while it stands there', async () => {
    const form = await inForm<EmojiCatalogEntry | null>(EmojiPickerPopover as Component, null, props);
    await form.reset();
    expect(form.asked).toEqual([]);

    await form.move(second);
    await form.reset();
    expect(form.asked).toEqual([null]);
  });
});
