import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it, vi } from 'vitest';
import { ConnectionState } from '@src/foundation/net';
import { useHubClient } from '@src/foundation/net/signalr';

const built = vi.hoisted(() => vi.fn());

vi.mock('@microsoft/signalr', () => ({ LogLevel: { None: 6 }, HubConnectionBuilder: built }));

describe('useHubClient — server render', () => {
  it('opens no connection', async () => {
    const app = createSSRApp({
      setup() {
        const { state } = useHubClient('/hubs/news');
        return () => h('div', state.value);
      },
    });

    await expect(renderToString(app)).resolves.toBe(`<div>${ConnectionState.Connecting}</div>`);
    await vi.dynamicImportSettled();
    expect(built).not.toHaveBeenCalled();
  });
});
