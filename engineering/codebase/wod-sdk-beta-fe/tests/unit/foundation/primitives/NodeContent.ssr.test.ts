import { describe, expect, it } from 'vitest';
import { createSSRApp, h, type VNodeChild } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { NodeContent } from '@src/foundation/primitives';

describe('NodeContent — server render', () => {
  it.each<[string, VNodeChild, string]>([
    ['a vnode', h('b', 'x'), '<b>x</b>'],
    ['a string', 'a < b', 'a &lt; b'],
    ['nothing', undefined, '<!---->'],
  ])('renders %s', async (_, node, html) => {
    expect(await renderToString(createSSRApp({ render: () => h(NodeContent, { node }) }))).toBe(html);
  });
});
