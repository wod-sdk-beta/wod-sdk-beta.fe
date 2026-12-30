import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { ConnectionState } from '@src/foundation/net';
import { useHubClient, type HubClientOptions, type HubHandle } from '@src/foundation/net/signalr';

const hub = vi.hoisted(() => ({
  urls: [] as Array<string>,
  stopped: 0,
  handlers: [] as Array<Map<string, (...args: Array<unknown>) => void>>,
}));

vi.mock('@microsoft/signalr', () => ({
  LogLevel: { None: 6 },
  HubConnectionBuilder: class {
    withUrl(url: string) {
      hub.urls.push(url);
      return this;
    }
    configureLogging() {
      return this;
    }
    build() {
      const handlers = new Map<string, (...args: Array<unknown>) => void>();
      hub.handlers.push(handlers);
      return {
        on: (name: string, handler: () => void) => handlers.set(name, handler),
        onclose: () => undefined,
        start: () => Promise.resolve(),
        stop: async () => void hub.stopped++,
      };
    }
  },
}));

const wrappers: Array<VueWrapper> = [];
beforeEach(() => Object.assign(hub, { urls: [], stopped: 0, handlers: [] }));
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
});

async function settle() {
  await vi.dynamicImportSettled();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function hold(url: () => string | null, options: () => HubClientOptions = () => ({})) {
  let handle!: HubHandle;
  const wrapper = mount(
    defineComponent({
      setup() {
        handle = useHubClient(url, options);
        return () => h('div');
      },
    }),
  );
  wrappers.push(wrapper);
  return { handle, wrapper };
}

describe('useHubClient', () => {
  it('opens once mounted, tells its state, and closes with its component', async () => {
    const onStateChange = vi.fn();
    const { handle, wrapper } = hold(
      () => '/hubs/news',
      () => ({ onStateChange }),
    );
    expect(handle.state.value).toBe(ConnectionState.Connecting);
    await settle();
    expect(hub.urls).toEqual(['/hubs/news']);
    expect(handle.state.value).toBe(ConnectionState.Open);
    expect(onStateChange).toHaveBeenLastCalledWith(ConnectionState.Open);

    wrapper.unmount();
    wrappers.splice(wrappers.indexOf(wrapper), 1);
    expect(hub.stopped).toBe(1);
    expect(handle.state.value).toBe(ConnectionState.Closed);
  });

  it('holds back on a null url and follows a changed one', async () => {
    const url = ref<string | null>(null);
    const { handle } = hold(() => url.value);
    await settle();
    expect(hub.urls).toEqual([]);
    expect(handle.state.value).toBe(ConnectionState.Closed);

    url.value = '/hubs/a';
    await nextTick();
    await settle();
    url.value = '/hubs/b';
    await nextTick();
    await settle();
    expect(hub.urls).toEqual(['/hubs/a', '/hubs/b']);
    expect(hub.stopped).toBe(1);

    url.value = null;
    await nextTick();
    expect(hub.stopped).toBe(2);
    expect(handle.state.value).toBe(ConnectionState.Closed);
  });

  it('hands each message to the handler the options give at that moment', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const onNews = ref<(id: string) => void>(first);
    hold(
      () => '/hubs/news',
      () => ({ handlers: { news: onNews.value } }),
    );
    await settle();

    hub.handlers[0]!.get('news')!('a');
    onNews.value = second;
    hub.handlers[0]!.get('news')!('b');
    expect(first).toHaveBeenCalledExactlyOnceWith('a');
    expect(second).toHaveBeenCalledExactlyOnceWith('b');
    expect(hub.urls).toHaveLength(1);
  });

  it('closes early and for good when asked', async () => {
    const { handle } = hold(() => '/hubs/news');
    await settle();
    handle.close();
    expect(handle.state.value).toBe(ConnectionState.Closed);
    expect(hub.stopped).toBe(1);
  });
});
