import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { CodeTextVariant } from '@src/presentation/display';
import SnippetText from '@src/presentation/display/snippetText/SnippetText.vue';

const command = 'curl -X POST https://example.test/api \\\n  -H "Content-Type: application/json" \\\n  -d \'{}\'';

describe('SnippetText whitespace', () => {
  it("keeps a block snippet's line breaks and indentation", () => {
    const wrapper = mount(SnippetText, { props: { text: command, variant: CodeTextVariant.Block } });

    const code = wrapper.get('code');
    expect(code.classes()).toContain('whitespace-pre');
    expect(code.element.textContent).toBe(command);
  });

  it('lets an inline snippet collapse whitespace like a text run', () => {
    const wrapper = mount(SnippetText, { props: { text: 'pnpm install' } });

    expect(wrapper.get('code').classes()).not.toContain('whitespace-pre');
  });
});

describe('SnippetText copy button', () => {
  const writeText = vi.fn<(text: string) => Promise<void>>();

  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    delete (navigator as unknown as Record<string, unknown>).clipboard;
  });

  it('copies the text and says so', async () => {
    const wrapper = mount(SnippetText, { props: { text: command } });
    const button = wrapper.get('button');
    expect(button.attributes('aria-label')).toBe('Copy');

    await button.trigger('click');
    await flushPromises();

    expect(writeText).toHaveBeenCalledWith(command);
    expect(button.attributes('aria-label')).toBe('Copied');
    expect(wrapper.get('[role="status"]').text()).toBe('Copied');
  });

  it('says so in the words of its own message', async () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(LocaleProvider, { messages: { 'SnippetText.copied': 'Kopiert' } }, () => h(SnippetText, { text: command })),
      }),
    );

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(wrapper.get('[role="status"]').text()).toBe('Kopiert');
  });

  it('says that a copy failed', async () => {
    writeText.mockRejectedValue(new Error('refused'));
    const wrapper = mount(SnippetText, { props: { text: command } });

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(wrapper.get('[role="status"]').text()).toBe('Copy failed');
  });
});
