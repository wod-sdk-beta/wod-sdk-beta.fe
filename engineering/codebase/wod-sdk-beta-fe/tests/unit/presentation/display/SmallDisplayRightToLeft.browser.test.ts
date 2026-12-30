import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type VNodeChild } from 'vue';
import {
  CodeText,
  CodeTextVariant,
  KeyboardShortcutText,
  MetaInlineText,
  QuoteText,
  Tag,
} from '@src/presentation/display';
import '@src/index.css';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

/** Mounts content in a 480px right-to-left box and returns a reader of its boxes. */
function mountMirrored(content: () => VNodeChild): (selector: string) => DOMRect {
  const mirrored = mount(
    { render: () => h('div', { dir: 'rtl', style: { width: '480px' } }, [content()]) },
    { attachTo: document.body },
  );
  wrapper = mirrored;
  return (selector) => mirrored.get(selector).element.getBoundingClientRect();
}

describe('small display in a right-to-left page', () => {
  it('sends the actions of a meta line to the far end of the row', () => {
    const box = mountMirrored(() =>
      h(MetaInlineText, { 'data-row': '' }, { default: () => 'Today', actions: () => h('button', 'Edit') }),
    );
    expect(box('button').left - box('[data-row]').left).toBeLessThan(1);
  });

  it('draws the rule of a quote on the side the reading starts', () => {
    mountMirrored(() => h(QuoteText, () => 'Said'));
    const quote = getComputedStyle(wrapper!.get('blockquote').element);
    expect([quote.borderRightWidth, quote.borderLeftWidth]).toEqual(['4px', '0px']);
    expect([quote.paddingRight, quote.paddingLeft]).toEqual(['16px', '0px']);
  });

  it('pulls the close button of a tag toward the end edge', () => {
    mountMirrored(() => h(Tag, { onClose: () => {} }, () => 'vue'));
    const close = getComputedStyle(wrapper!.get('button').element);
    expect([close.marginLeft, close.marginRight]).toEqual(['-4px', '0px']);
  });

  it('keeps code and shortcuts left to right', () => {
    const box = mountMirrored(() => [
      h(KeyboardShortcutText, { keys: ['Ctrl', 'K'] }),
      h(CodeText, { variant: CodeTextVariant.Block }, () => 'pnpm build'),
    ]);
    const [first, last] = wrapper!.findAll('kbd').map((key) => key.element.getBoundingClientRect());
    expect(first!.left).toBeLessThan(last!.left);

    const range = document.createRange();
    range.selectNodeContents(wrapper!.get('code').element);
    expect(range.getBoundingClientRect().left - box('code').left).toBeLessThan(20);
  });
});
