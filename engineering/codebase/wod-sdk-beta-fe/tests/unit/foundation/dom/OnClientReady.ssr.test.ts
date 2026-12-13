import { createSSRApp, defineComponent, effectScope, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it, vi } from 'vitest';
import { onClientReady } from '@src/foundation/dom';

describe('onClientReady on the server', () => {
  it('never runs fn when window is absent, and never throws', () => {
    expect(typeof window).toBe('undefined');
    const ready = vi.fn();
    const scope = effectScope();
    expect(() => scope.run(() => onClientReady(ready))).not.toThrow();
    scope.stop();
    expect(ready).not.toHaveBeenCalled();
  });

  it('never runs fn while a component renders to a string', async () => {
    const ready = vi.fn();
    const app = createSSRApp(
      defineComponent({
        setup() {
          onClientReady(ready);
          return () => h('span', 'server');
        },
      }),
    );
    expect(await renderToString(app)).toBe('<span>server</span>');
    expect(ready).not.toHaveBeenCalled();
  });
});
