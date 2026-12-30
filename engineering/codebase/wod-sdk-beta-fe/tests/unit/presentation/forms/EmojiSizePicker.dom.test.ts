import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { EmojiSizePicker, Field } from '@src/presentation/forms';
import { CenterEmojiSizeDisplays } from '@src/presentation/forms/emojiSizePicker/EmojiSizePicker.variants';
import { settle } from '../../../support/Async';

const glyph = '\u{1F600}';

describe('EmojiSizePicker', () => {
  it('presses the tile of its ratio, a rounded one included, and reports another', async () => {
    const wrapper = mount(EmojiSizePicker, { props: { glyph, modelValue: 0.3199 } });
    const tiles = wrapper.findAll('button');
    expect(tiles.map((tile) => tile.attributes('aria-pressed'))).toEqual(['false', 'false', 'true']);
    await tiles[2]!.trigger('click');
    await tiles[0]!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([[CenterEmojiSizeDisplays.sm.ratio]]);
  });

  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])('keeps its size while %s, by its own prop or by its Field', async (_name, lock) => {
    for (const [field, own] of [
      [lock, {}],
      [{}, lock],
    ]) {
      const host = mount({
        render: () => h(Field, { label: 'Size', ...field }, () => h(EmojiSizePicker, { glyph, ...own })),
      });
      await settle();
      for (const tile of host.findAll('button')) (tile.element as HTMLButtonElement).click();
      expect(host.getComponent(EmojiSizePicker).emitted('update:modelValue')).toBeUndefined();
    }
  });

  it('speaks the language of the page', () => {
    const messages = { 'EmojiSizePicker.sizeOption': 'Größe {size}', 'EmojiSizePicker.sm': 'klein' };
    const wrapper = mount({
      render: () => h(LocaleProvider, { messages }, () => h(EmojiSizePicker, { glyph })),
    });
    const tile = wrapper.get('button');
    expect(tile.attributes('title') ?? tile.attributes('aria-label')).toBe('Größe klein');
  });
});
