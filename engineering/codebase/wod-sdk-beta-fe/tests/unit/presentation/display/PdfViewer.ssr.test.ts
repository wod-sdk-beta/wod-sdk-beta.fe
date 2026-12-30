import { expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { PdfViewer } from '@src/presentation/display';

it('PdfViewer keeps a relative address relative on the server, which cannot know the page origin', async () => {
  const html = await renderToString(createSSRApp({ render: () => h(PdfViewer, { src: '/guide.pdf' }) }));
  expect(html).toContain('src="/guide.pdf#page=1&amp;zoom=100"');
});
