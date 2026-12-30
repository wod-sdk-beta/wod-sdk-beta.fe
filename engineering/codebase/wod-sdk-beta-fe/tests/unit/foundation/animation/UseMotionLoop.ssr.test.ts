import { createSSRApp, h, shallowRef } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it, vi } from 'vitest';
import { useMotionLoop } from '@src/foundation/animation';

describe('useMotionLoop — server render', () => {
  it('runs nothing and warns of nothing', async () => {
    const warn = vi.fn();
    const app = createSSRApp({
      setup() {
        useMotionLoop(shallowRef<Element | null>(null), { keyframes: [{ opacity: 0 }], durationMs: 100 });
        return () => h('div');
      },
    });
    app.config.warnHandler = warn;

    await expect(renderToString(app)).resolves.toBe('<div></div>');
    expect(warn).not.toHaveBeenCalled();
  });
});
