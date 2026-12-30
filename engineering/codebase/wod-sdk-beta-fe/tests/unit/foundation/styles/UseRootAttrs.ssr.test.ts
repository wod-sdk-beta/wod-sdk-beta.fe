import { describe, expect, it } from 'vitest';
import { createSSRApp, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { AttrsBare, AttrsRoot, AttrsWrapper } from './UseRootAttrsCases';

/** Server-renders `component` with `attrs`. */
function render(component: Component, attrs: Record<string, unknown> = {}): Promise<string> {
  return renderToString(createSSRApp({ render: () => h(component, { ...attrs }) }));
}

describe('useRootAttrs — server render', () => {
  it('renders the merged class and the other attributes, without the owned keys or the listeners', async () => {
    const html = await render(AttrsRoot, { class: 'px-4', 'data-kept': '1', title: 'mine', onClick: () => undefined });
    expect(html).toBe('<div data-kept="1" class="text-sm px-4"></div>');
  });

  it('renders the base alone for an empty bag', async () => {
    expect(await render(AttrsRoot)).toBe('<div class="px-2 text-sm"></div>');
    expect(await render(AttrsBare)).toBe('<span class=""></span>');
  });

  it('renders the class on the wrapper and the rest on the inner control', async () => {
    const html = await render(AttrsWrapper, { class: 'mt-2', name: 'q' });
    expect(html).toBe('<label class="relative mt-2"><input name="q"></label>');
  });
});
