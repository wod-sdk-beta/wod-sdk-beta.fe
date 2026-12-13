import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { QueryClient, useQueryClient } from '@tanstack/vue-query';
import { QueryProvider } from '@src/query';

describe('query ownership', () => {
  it('unmounts the same client that was provided and mounted', async () => {
    const original = new QueryClient();
    const replacement = new QueryClient();
    const mountOriginal = vi.spyOn(original, 'mount');
    const unmountOriginal = vi.spyOn(original, 'unmount');
    const unmountReplacement = vi.spyOn(replacement, 'unmount');
    let injected!: QueryClient;
    const Child = defineComponent({
      setup() {
        injected = useQueryClient();
        return () => null;
      },
    });
    const wrapper = mount(QueryProvider, { props: { client: original }, slots: { default: () => h(Child) } });
    expect(mountOriginal).toHaveBeenCalledOnce();
    await wrapper.setProps({ client: replacement });
    expect(injected).toBe(original);
    wrapper.unmount();
    expect(unmountOriginal).toHaveBeenCalledOnce();
    expect(unmountReplacement).not.toHaveBeenCalled();
    original.clear();
    replacement.clear();
  });
});
