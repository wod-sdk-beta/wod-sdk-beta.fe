import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { createApiClient } from '@src/foundation/http';
import { useSystemStatus, type SystemStatusResource, type UseSystemStatusOptions } from '@src/foundation/system';

const built = { service: 'console', status: 'ok', version: '1.4.2' };

/** A JSON answer of the status route. */
const answer = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Mounts a component that reads the status; returns what the hook gave it. */
function read(options?: UseSystemStatusOptions): { state: SystemStatusResource; text: () => string } {
  let state!: SystemStatusResource;
  const wrapper = mount(
    defineComponent({
      setup() {
        state = useSystemStatus(options);
        return () => h('p', state.status.value?.version ?? state.failure.value?.code ?? 'reading');
      },
    }),
  );
  return { state, text: () => wrapper.text() };
}

describe('useSystemStatus', () => {
  it("asks the endpoint's default route once, with a client of its own", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => answer({ data: built }));
    vi.stubGlobal('fetch', fetch);
    const { state, text } = read();
    expect(state.isPending.value).toBe(true);
    await flushPromises();

    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/system/status']);
    expect(state.status.value).toEqual(built);
    expect(state.failure.value).toBeNull();
    expect(state.isPending.value).toBe(false);
    expect(text()).toBe('1.4.2');
  });

  it('asks the path it is given through the client it is given, and reads again on reload', async () => {
    let version = '1.4.2';
    const fetch = vi.fn<typeof globalThis.fetch>(async () => answer({ ...built, version }));
    const client = createApiClient({ baseUrl: 'https://api.example.test', fetch });
    const { state, text } = read({ client, path: '/status' });
    await flushPromises();
    expect(text()).toBe('1.4.2');

    version = '1.4.3';
    await state.reload();
    await flushPromises();
    expect(text()).toBe('1.4.3');
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      'https://api.example.test/status',
      'https://api.example.test/status',
    ]);
  });

  it('reports a refused read and a wrong body as its failure, and keeps the last status', async () => {
    const answers = [answer(built), answer({ title: 'Down' }, 503), answer({ service: 'console' })];
    vi.stubGlobal('fetch', async () => answers.shift()!);
    const { state } = read();
    await flushPromises();

    await state.reload();
    expect(state.failure.value?.code).toBe('http');
    expect(state.failure.value?.status).toBe(503);
    expect(state.status.value).toEqual(built);

    await state.reload();
    expect(state.failure.value?.code).toBe('protocol');
    expect(state.status.value).toEqual(built);
  });
});
