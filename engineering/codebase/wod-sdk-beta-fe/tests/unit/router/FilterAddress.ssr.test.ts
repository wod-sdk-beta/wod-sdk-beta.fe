import { createSSRApp, h, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it, vi } from 'vitest';
import { useTextFilterAddress } from '@src/router/hooks';

describe('filters in the address — server render', () => {
  it('reads and writes nothing where there is no window', async () => {
    const warn = vi.fn();
    const search = ref('fair');
    const app = createSSRApp({
      setup() {
        useTextFilterAddress({ q: { state: search, unset: '' } });
        return () => h('div', search.value);
      },
    });
    app.config.warnHandler = warn;

    await expect(renderToString(app)).resolves.toBe('<div>fair</div>');
    expect(warn).not.toHaveBeenCalled();
  });
});
