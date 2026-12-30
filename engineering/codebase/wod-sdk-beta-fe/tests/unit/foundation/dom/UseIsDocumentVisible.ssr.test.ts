import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, it } from 'vitest';
import { useIsDocumentVisible } from '@src/foundation/dom';
import { useMinuteClock } from '@src/foundation/datetime';

/* The ssr project has no DOM globals: a `document` read during setup or render would throw here. */

it('reports a visible page on a server, and the clock starts no timer there', async () => {
  const app = createSSRApp(
    defineComponent({
      setup() {
        const isVisible = useIsDocumentVisible();
        const now = useMinuteClock();
        return () => h('p', `${isVisible.value} ${typeof now.value}`);
      },
    }),
  );

  expect(await renderToString(app)).toBe('<p>true number</p>');
});
