import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, it, vi } from 'vitest';
import { useSystemStatus } from '@src/foundation/system';

it('sends no request on a server, and renders as pending', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const app = createSSRApp(
    defineComponent({
      setup() {
        const { status, failure, isPending } = useSystemStatus();
        return () => h('p', `${status.value} ${failure.value} ${isPending.value}`);
      },
    }),
  );

  expect(await renderToString(app)).toBe('<p>null null true</p>');
  expect(fetch).not.toHaveBeenCalled();
});
