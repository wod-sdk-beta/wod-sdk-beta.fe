import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { SignatureInput } from '@src/presentation/forms';
import { SignatureExtensions } from '@src/presentation/forms/signatureInput/SignatureExtensions';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

const saved = 'data:image/png;base64,iVBORw0KGgo=';

function mountPad(props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(SignatureInput, { props: { penColor: 'navy', ...props }, attachTo: document.body });
  wrappers.push(wrapper);
  return sized(wrapper);
}

/** Gives the pad's canvas a 320 by 160 px box at the page's corner. */
function sized(wrapper: VueWrapper): VueWrapper {
  wrapper.get('canvas').element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 320, height: 160 }) as DOMRect;
  return wrapper;
}

/** Sends one pointer event to the pad. */
function pointer(wrapper: VueWrapper, type: string, x: number, y: number): void {
  wrapper
    .get('canvas')
    .element.dispatchEvent(
      new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, clientX: x, clientY: y }),
    );
}

/** Draws a stroke through the given points. */
async function stroke(wrapper: VueWrapper, ...points: ReadonlyArray<readonly [number, number]>): Promise<void> {
  const [first, ...others] = points;
  pointer(wrapper, 'pointerdown', first![0], first![1]);
  for (const [x, y] of others) pointer(wrapper, 'pointermove', x, y);
  const last = points[points.length - 1]!;
  pointer(wrapper, 'pointerup', last[0], last[1]);
  await nextTick();
}

function svgPaths(dataUrl: unknown): Array<string> {
  const svg = decodeURIComponent(String(dataUrl).replace('data:image/svg+xml;charset=utf-8,', ''));
  return [...svg.matchAll(/<path d="([^"]+)"\/>/g)].map((match) => match[1]!);
}

function lastValue(wrapper: VueWrapper): unknown {
  return wrapper.emitted('update:modelValue')?.at(-1)?.[0];
}

function button(wrapper: VueWrapper, text: string): HTMLButtonElement {
  return wrapper.findAll('button').find((node) => node.text() === text)!.element as HTMLButtonElement;
}

describe('SignatureInput', () => {
  it('exports strokes as SVG paths, then undoes and clears them', async () => {
    const wrapper = mountPad();
    expect(wrapper.get('canvas').attributes('aria-label')).toBe('Signature');
    expect(wrapper.text()).toContain('Not signed');
    await stroke(wrapper, [10, 10], [20, 15], [30, 12]);
    await stroke(wrapper, [50, 50]);
    const value = lastValue(wrapper);
    expect(String(value)).toMatch(/^data:image\/svg\+xml/);
    expect(decodeURIComponent(String(value))).toContain('stroke="navy"');
    expect(svgPaths(value)).toEqual(['M10 10 L20 15 L30 12', 'M50 50 L50 50']);
    expect(wrapper.text()).toContain('Signed');
    button(wrapper, 'Undo').click();
    await nextTick();
    expect(svgPaths(lastValue(wrapper))).toEqual(['M10 10 L20 15 L30 12']);
    button(wrapper, 'Clear').click();
    await nextTick();
    expect(lastValue(wrapper)).toBeNull();
    expect(button(wrapper, 'Undo').disabled).toBe(true);
    expect(button(wrapper, 'Clear').disabled).toBe(true);
  });

  it('shows a saved signature until the reader signs again', async () => {
    const wrapper = mountPad({ defaultValue: saved, name: 'signature' });
    expect(wrapper.get('img[data-saved]').attributes('src')).toBe(saved);
    expect(wrapper.get<HTMLInputElement>('input[name=signature]').element.value).toBe(saved);
    expect(button(wrapper, 'Undo').disabled).toBe(true);
    expect(button(wrapper, 'Clear').disabled).toBe(false);
    pointer(wrapper, 'pointerdown', 5, 5);
    await nextTick();
    expect(wrapper.find('img[data-saved]').exists()).toBe(false);
  });

  it('goes back to its default on a form reset, strokes and all', async () => {
    const host = mount(
      { render: () => h('form', [h(SignatureInput, { name: 'signature', penColor: 'navy' })]) },
      { attachTo: document.body },
    );
    wrappers.push(host);
    const pad = sized(host.findComponent(SignatureInput) as unknown as VueWrapper);
    await stroke(pad, [10, 10], [20, 15]);
    const input = host.get<HTMLInputElement>('input[name=signature]');
    expect(input.element.value).toMatch(/^data:image\/svg\+xml/);

    (host.element as HTMLFormElement).reset();
    await nextTick();
    await nextTick();
    expect(host.get<HTMLInputElement>('input[name=signature]').element.value).toBe('');
    expect(button(pad, 'Undo').disabled).toBe(true);
    expect(pad.text()).toContain('Not signed');

    await stroke(pad, [30, 30]);
    expect(svgPaths(lastValue(pad))).toEqual(['M30 30 L30 30']);
  });

  it('ignores the pen while read-only and localizes its name', async () => {
    const readOnly = mountPad({ defaultValue: saved, isReadOnly: true });
    await stroke(readOnly, [1, 1], [9, 9]);
    expect(readOnly.emitted('update:modelValue')).toBeUndefined();
    expect(button(readOnly, 'Clear').disabled).toBe(true);
    const localized = mount(
      defineComponent({
        render: () =>
          h(LocaleProvider, { messages: { 'SignatureInput.label': 'Unterschrift' } }, () => h(SignatureInput)),
      }),
    );
    wrappers.push(localized);
    expect(localized.get('canvas').attributes('aria-label')).toBe('Unterschrift');
  });
});

describe('SignatureInput ownership', () => {
  /** Mounts a pad whose owner takes every signature it reports. */
  function owned(): VueWrapper {
    const wrapper = mountPad({
      modelValue: null,
      'onUpdate:modelValue': (next: string | null) => wrapper.setProps({ modelValue: next }),
    });
    return wrapper;
  }

  it('keeps the strokes of a signature its owner takes, and drops them when the owner clears it', async () => {
    const wrapper = owned();
    await stroke(wrapper, [10, 10], [20, 15]);
    await stroke(wrapper, [50, 50]);
    expect(svgPaths(lastValue(wrapper))).toHaveLength(2);
    expect(wrapper.find('img[data-saved]').exists()).toBe(false);

    await wrapper.setProps({ modelValue: null });
    expect(wrapper.text()).toContain('Not signed');
    expect(button(wrapper, 'Undo').disabled).toBe(true);
    await stroke(wrapper, [30, 30]);
    expect(svgPaths(lastValue(wrapper))).toEqual(['M30 30 L30 30']);
  });

  it('shows a signature its owner puts in place of the drawn one', async () => {
    const wrapper = owned();
    await stroke(wrapper, [10, 10], [20, 15]);
    await wrapper.setProps({ modelValue: saved });
    expect(wrapper.get('img[data-saved]').attributes('src')).toBe(saved);
  });

  it('drops a stroke its owner declines', async () => {
    const wrapper = mountPad({ modelValue: null });
    await stroke(wrapper, [10, 10], [20, 15]);
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
    expect(wrapper.text()).toContain('Not signed');
  });

  it('drops the running stroke when it locks, and draws again once unlocked', async () => {
    const wrapper = mountPad();
    pointer(wrapper, 'pointerdown', 10, 10);
    await wrapper.setProps({ isDisabled: true });
    pointer(wrapper, 'pointermove', 20, 20);
    pointer(wrapper, 'pointerup', 20, 20);
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.text()).toContain('Not signed');
    await wrapper.setProps({ isDisabled: false });
    await stroke(wrapper, [5, 5]);
    expect(svgPaths(lastValue(wrapper))).toEqual(['M5 5 L5 5']);
  });

  it('ends the stroke of a pointer the browser takes away without a release', async () => {
    const wrapper = mountPad();
    pointer(wrapper, 'pointerdown', 10, 10);
    pointer(wrapper, 'lostpointercapture', 10, 10);
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
    await stroke(wrapper, [40, 40]);
    expect(svgPaths(lastValue(wrapper))).toHaveLength(2);
  });

  it('puts its own id on the pad, as every other control does', () => {
    const wrapper = mountPad({ id: 'sign' });
    expect(wrapper.get('canvas').attributes('id')).toBe('sign');
    expect(wrapper.attributes('id')).toBeUndefined();
  });
});

describe('SignatureExtensions.toSvg', () => {
  const svg = (box?: { width: number; height: number }): string =>
    decodeURIComponent(SignatureExtensions.toSvg([[{ x: 10.04, y: 20 }]], { color: 'navy', penWidth: 4 }, box));

  it('takes the size of the pad, and without one the size of the ink', () => {
    expect(svg({ width: 320, height: 160 })).toContain('viewBox="0 0 320 160"');
    expect(svg()).toContain('viewBox="0 0 15 24"');
    expect(svg()).toContain('<path d="M10 20 L10 20"/>');
  });
});
