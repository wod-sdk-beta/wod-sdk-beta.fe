import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, it, vi } from 'vitest';
import { useAbortableResource } from '@src/foundation/async';
import { ResultExtensions } from '@src/foundation/results';

it('sends no request on a server, and renders what the client renders before its first answer', async () => {
  const load = vi.fn(async (source: number) => ResultExtensions.ok(`row ${source}`));
  const app = createSSRApp(
    defineComponent({
      setup() {
        const { value, failure, isPending } = useAbortableResource(() => 1, load);
        return () => h('p', `${value.value} ${failure.value} ${isPending.value}`);
      },
    }),
  );

  expect(await renderToString(app)).toBe('<p>null null true</p>');
  expect(load).not.toHaveBeenCalled();
});
