import { describe, expect, it, onTestFinished } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, shallowRef } from 'vue';
import { Field, NodeEditor } from '@src/presentation/forms';
import { settle } from '../../../support/Async';

const nodes = [
  { id: 'a', x: 0, y: 0 },
  { id: 'b', x: 100, y: 100 },
];
const edges = [{ id: 'edge', source: 'a', target: 'b' }];

/** Mounts the editor inside a `Field`, with flags that a test may set later. */
async function mountEditor(own: Record<string, unknown> = {}, field: Record<string, unknown> = {}) {
  const flags = shallowRef({ own, field });
  const wrapper = mount(
    defineComponent({
      render: () =>
        h(Field, { label: 'Flow', ...flags.value.field }, () => h(NodeEditor, { nodes, edges, ...flags.value.own })),
    }),
    { attachTo: document.body },
  );
  /* happy-dom has no pointer capture. */
  Object.assign(HTMLElement.prototype, { setPointerCapture: () => {}, releasePointerCapture: () => {} });
  onTestFinished(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
    Reflect.deleteProperty(HTMLElement.prototype, 'releasePointerCapture');
  });
  await settle();
  return { wrapper, flags, editor: wrapper.getComponent(NodeEditor) as unknown as VueWrapper };
}

const pointer = (x: number, y: number) => ({ button: 0, clientX: x, clientY: y, pointerId: 1 });

/** The transform of the pan and zoom layer. */
const view = (editor: VueWrapper): string =>
  (editor.get('.origin-top-left').element as HTMLElement).style.transform.replace(/\s/g, '');

const locks: ReadonlyArray<[string, Record<string, unknown>, Record<string, unknown>]> = [
  ['its own isDisabled', { isDisabled: true }, {}],
  ['its own isReadOnly', { isReadOnly: true }, {}],
  ['a disabled Field', {}, { isDisabled: true }],
  ['a read-only Field', {}, { isReadOnly: true }],
];

describe('NodeEditor', () => {
  it('moves a node to the side the arrow points at, in a right-to-left page too', async () => {
    document.documentElement.dir = 'rtl';
    onTestFinished(() => document.documentElement.removeAttribute('dir'));
    const { editor } = await mountEditor();
    await editor.get('[data-node]').trigger('keydown', { key: 'ArrowRight' });
    await editor.get('button[aria-label="Move node left"]').trigger('click');
    const places = editor.emitted<[typeof nodes]>('update:nodes')!.map(([moved]) => moved[0]!.x);
    expect(places).toEqual([10, -10]);
    // The four arrows of the buttons keep their order too.
    expect(editor.get('button[aria-label="Move node left"]').element.closest('[dir=ltr]')).not.toBeNull();
  });

  it('follows the pointer that started the drag, and drops it once the browser takes that pointer away', async () => {
    const { editor } = await mountEditor();
    const [first, second] = editor.findAll('[data-node]');
    await first!.trigger('pointerdown', pointer(0, 0));
    await second!.trigger('pointerdown', { ...pointer(100, 100), pointerId: 2 });
    await second!.trigger('pointermove', { ...pointer(150, 150), pointerId: 2 });
    expect(editor.emitted('update:nodes')).toBeUndefined();
    await first!.trigger('pointermove', pointer(20, 0));
    expect(editor.emitted<[typeof nodes]>('update:nodes')).toHaveLength(1);
    // Test utils would send this one without letting it bubble, as browsers do.
    first!.element.dispatchEvent(new PointerEvent('lostpointercapture', { ...pointer(20, 0), bubbles: true }));
    await first!.trigger('pointermove', pointer(60, 0));
    expect(editor.emitted('update:nodes')).toHaveLength(1);
  });

  it('zooms by a wheel that turns, not by one that scrolls sideways', async () => {
    const { editor } = await mountEditor();
    await editor.trigger('wheel', { deltaX: 40, deltaY: 0 });
    expect(view(editor)).toContain('scale(1)');
    await editor.trigger('wheel', { deltaY: -40 });
    expect(view(editor)).toContain('scale(1.1)');
  });

  it('falls back to its own words for a label left undefined', async () => {
    const { editor } = await mountEditor({ labels: { zoomIn: undefined, zoomOut: 'Smaller' } });
    expect(editor.find('button[aria-label="Zoom in"]').exists()).toBe(true);
    expect(editor.find('button[aria-label="Smaller"]').exists()).toBe(true);
  });
});

describe('NodeEditor locks', () => {
  it.each(locks)('moves no node by arrow, button or drag under %s', async (_name, own, field) => {
    const { editor } = await mountEditor(own, field);
    const node = editor.get('[data-node]');

    await node.trigger('keydown', { key: 'ArrowRight' });
    for (const side of ['left', 'right', 'up', 'down']) {
      (editor.get(`button[aria-label="Move node ${side}"]`).element as HTMLButtonElement).click();
    }
    await node.trigger('pointerdown', pointer(0, 0));
    await node.trigger('pointermove', pointer(40, 20));
    await node.trigger('pointerup', pointer(40, 20));

    expect(editor.emitted('update:nodes')).toBeUndefined();
  });

  it.each(locks)('takes the move controls away under %s', async (_name, own, field) => {
    const { editor } = await mountEditor(own, field);
    const controls = [editor.get('select'), ...editor.findAll('button[aria-label^="Move node"]')];
    expect(controls).toHaveLength(5);
    for (const control of controls) expect((control.element as HTMLButtonElement).disabled).toBe(true);
  });

  it('drops a drag the lock interrupts', async () => {
    const { editor, flags } = await mountEditor();
    const node = editor.get('[data-node]');
    await node.trigger('pointerdown', pointer(0, 0));
    await node.trigger('pointermove', pointer(10, 0));
    expect(editor.emitted('update:nodes')).toHaveLength(1);
    flags.value = { own: { isReadOnly: true }, field: {} };
    await settle();
    await node.trigger('pointermove', pointer(40, 0));
    flags.value = { own: {}, field: {} };
    await settle();
    await node.trigger('pointermove', pointer(60, 0));
    expect(editor.emitted('update:nodes')).toHaveLength(1);
  });

  it.each(locks)('still pans and zooms under %s', async (_name, own, field) => {
    const { editor } = await mountEditor(own, field);
    await editor.get('button[aria-label="Zoom in"]').trigger('click');
    expect(view(editor)).toContain('scale(1.2)');
    await editor.trigger('pointerdown', pointer(0, 0));
    await editor.trigger('pointermove', pointer(30, 10));
    await editor.trigger('pointerup', pointer(30, 10));
    expect(view(editor)).toContain('translate(30px,10px)');
  });

  it('reports an edge while read-only, and none while disabled', async () => {
    const readOnly = (await mountEditor({ isReadOnly: true })).editor;
    await readOnly.get('g[role=button]').trigger('click');
    await readOnly.get('g[role=button]').trigger('keydown', { key: 'Enter' });
    expect(readOnly.emitted('edge-click')).toHaveLength(2);

    const disabled = (await mountEditor({ isDisabled: true })).editor;
    const edge = disabled.get('g[role=button]');
    await edge.trigger('click');
    await edge.trigger('keydown', { key: 'Enter' });
    expect(disabled.emitted('edge-click')).toBeUndefined();
    expect(edge.attributes()).toMatchObject({ tabindex: '-1', 'aria-disabled': 'true' });
    expect(disabled.get('[data-node]').attributes('tabindex')).toBe('-1');
  });

  it('describes the read-only state, and marks the disabled one', async () => {
    const readOnly = (await mountEditor({ isReadOnly: true })).editor;
    const hint = readOnly.element.getAttribute('aria-describedby')!;
    expect(document.getElementById(hint)?.textContent?.trim()).toBe('Read only');
    const disabled = (await mountEditor({ isDisabled: true })).editor;
    expect(disabled.attributes('aria-disabled')).toBe('true');
  });
});
