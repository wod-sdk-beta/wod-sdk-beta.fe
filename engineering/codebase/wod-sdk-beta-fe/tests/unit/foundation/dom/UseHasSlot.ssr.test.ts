import { expect, it } from 'vitest';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { useHasSlot } from '@src/foundation/dom';

const Probe = defineComponent({
  setup() {
    const hasNote = useHasSlot('note');
    return () => h('p', String(hasNote.value));
  },
});

it('reads the filled slot on the server', async () => {
  const render = (slots: Record<string, () => string>) =>
    renderToString(createSSRApp({ render: () => h(Probe, null, slots) }));
  expect(await render({ note: () => 'text' })).toBe('<p>true</p>');
  expect(await render({})).toBe('<p>false</p>');
});
