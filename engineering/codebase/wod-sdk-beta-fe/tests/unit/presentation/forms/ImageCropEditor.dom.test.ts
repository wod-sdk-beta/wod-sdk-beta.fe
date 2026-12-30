import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { Field, ImageCropEditor } from '@src/presentation/forms';
import { CropExtensions, CropHandle } from '@src/presentation/forms/imageCropEditor/CropExtensions';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

/** Mounts the editor over an 800 × 600 image rendered at 400 × 300 from (10, 20) — two natural px per px. */
async function mountEditor(props: Record<string, unknown> = {}): Promise<VueWrapper> {
  const wrapper = mount(ImageCropEditor, {
    props: { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', ...props },
    attachTo: document.body,
  });
  wrappers.push(wrapper);
  const image = wrapper.get('img').element as HTMLImageElement;
  Object.defineProperty(image, 'naturalWidth', { configurable: true, value: 800 });
  Object.defineProperty(image, 'naturalHeight', { configurable: true, value: 600 });
  image.getBoundingClientRect = () => ({ left: 10, top: 20, width: 400, height: 300 }) as DOMRect;
  image.dispatchEvent(new Event('load'));
  await nextTick();
  return wrapper;
}

function box(wrapper: VueWrapper): HTMLElement {
  return wrapper.get('[data-crop-box]').element as HTMLElement;
}

function pointer(target: Element, type: string, clientX: number, clientY: number): void {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 5, button: 0, clientX, clientY }),
  );
}

async function key(wrapper: VueWrapper, init: KeyboardEventInit): Promise<void> {
  box(wrapper).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
  await nextTick();
}

function lastCrop(wrapper: VueWrapper): unknown {
  return wrapper.emitted('update:modelValue')?.at(-1)?.[0];
}

describe('CropExtensions', () => {
  const image = { width: 200, height: 100 };
  const rect = { x: 40, y: 20, width: 80, height: 40 };

  it('centres the largest crop of a ratio, else the middle 80 percent', () => {
    expect(CropExtensions.initial(image, 1)).toEqual({ x: 50, y: 0, width: 100, height: 100 });
    expect(CropExtensions.initial(image)).toEqual({ x: 20, y: 10, width: 160, height: 80 });
  });

  it('keeps a moved crop inside the image, one wider than the image at its edge', () => {
    expect(CropExtensions.moved(rect, 500, -500, image)).toEqual({ ...rect, x: 120, y: 0 });
    expect(CropExtensions.moved({ ...rect, width: 300 }, 5, 0, image).x).toBe(0);
  });

  it('resizes against the opposite side, no smaller than the minimum side', () => {
    const limits = { image, minSide: 16 };
    expect(CropExtensions.resized(rect, CropHandle.NorthWest, { x: 0, y: 0 }, limits)).toEqual({
      x: 0,
      y: 0,
      width: 120,
      height: 60,
    });
    expect(CropExtensions.resized(rect, CropHandle.East, { x: 41, y: 0 }, limits).width).toBe(16);
  });

  it('rounds by the edges, so a crop at the far edge stays inside the image', () => {
    expect(CropExtensions.rounded({ x: 80.5, y: 10.5, width: 119.5, height: 89.5 })).toEqual({
      x: 81,
      y: 11,
      width: 119,
      height: 89,
    });
    expect(CropExtensions.rounded({ x: 0.4, y: 0.4, width: 20, height: 20 })).toMatchObject({ width: 20, height: 20 });
  });

  it('fits a crop of another image into this one', () => {
    expect(CropExtensions.fitted({ x: 500, y: 40, width: 300, height: 40 }, image)).toEqual({
      x: 0,
      y: 40,
      width: 200,
      height: 40,
    });
  });
});

describe('ImageCropEditor', () => {
  it('frames 80% of the image by default and moves the crop by keyboard', async () => {
    const wrapper = await mountEditor();
    const style = box(wrapper).style;
    expect([style.left, style.top, style.width, style.height]).toEqual(['10%', '10%', '80%', '80%']);
    expect(box(wrapper).getAttribute('aria-label')).toBe('Crop area');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await key(wrapper, { key: 'ArrowRight' });
    expect(lastCrop(wrapper)).toEqual({ x: 82, y: 60, width: 640, height: 480 });
    await key(wrapper, { key: 'ArrowDown', shiftKey: true });
    expect(lastCrop(wrapper)).toEqual({ x: 82, y: 80, width: 640, height: 480 });
    expect(wrapper.get('[aria-live]').text()).toBe('640 × 480 at 82, 80');
    await key(wrapper, { key: 'ArrowLeft', altKey: true });
    expect(lastCrop(wrapper)).toEqual({ x: 82, y: 80, width: 638, height: 480 });
  });

  it('keeps a locked ratio from its centered default through a corner drag', async () => {
    const wrapper = await mountEditor({ ratio: 1 });
    expect(wrapper.findAll('[data-handle]').map((handle) => handle.attributes('data-handle'))).toEqual([
      'nw',
      'ne',
      'sw',
      'se',
    ]);
    const corner = wrapper.get('[data-handle=se]').element;
    pointer(corner, 'pointerdown', 360, 320);
    pointer(corner, 'pointermove', 310, 250);
    await nextTick();
    expect(wrapper.attributes('data-dragging')).toBe('');
    pointer(corner, 'pointerup', 310, 250);
    await nextTick();
    expect(lastCrop(wrapper)).toEqual({ x: 100, y: 0, width: 500, height: 500 });
    expect(wrapper.attributes('data-dragging')).toBeUndefined();
  });

  it('drags the whole crop but never past the image edge', async () => {
    const wrapper = await mountEditor();
    pointer(box(wrapper), 'pointerdown', 210, 170);
    pointer(box(wrapper), 'pointermove', 400, 400);
    pointer(box(wrapper), 'pointerup', 400, 400);
    await nextTick();
    expect(lastCrop(wrapper)).toEqual({ x: 160, y: 120, width: 640, height: 480 });
  });

  it('shows a read-only crop without handles and ignores keys', async () => {
    const wrapper = await mountEditor({ isReadOnly: true, defaultValue: { x: 0, y: 0, width: 400, height: 300 } });
    expect(wrapper.findAll('[data-handle]')).toHaveLength(0);
    expect(box(wrapper).style.width).toBe('50%');
    await key(wrapper, { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('reports nothing for a press that moved nothing, or a key at the edge', async () => {
    const wrapper = await mountEditor();
    pointer(box(wrapper), 'pointerdown', 210, 170);
    pointer(box(wrapper), 'pointerup', 210, 170);
    pointer(wrapper.get('[data-handle=se]').element, 'pointerdown', 368, 292);
    pointer(box(wrapper), 'pointerup', 368, 292);
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    const edge = await mountEditor({ defaultValue: { x: 0, y: 0, width: 100, height: 100 } });
    await key(edge, { key: 'ArrowLeft' });
    expect(edge.emitted('update:modelValue')).toBeUndefined();
    expect(edge.get('[aria-live]').text()).toBe('');
  });

  it('moves a corner by the travel of the pointer, wherever on the handle it was pressed', async () => {
    const wrapper = await mountEditor({ defaultValue: { x: 0, y: 0, width: 400, height: 300 } });
    const corner = wrapper.get('[data-handle=se]').element;
    pointer(corner, 'pointerdown', 214, 173);
    pointer(corner, 'pointermove', 224, 183);
    pointer(corner, 'pointerup', 224, 183);
    await nextTick();
    expect(lastCrop(wrapper)).toEqual({ x: 0, y: 0, width: 420, height: 320 });
  });

  it('takes the focus on a press, so the arrows go on from the drag', async () => {
    const wrapper = await mountEditor();
    pointer(box(wrapper), 'pointerdown', 210, 170);
    expect(document.activeElement).toBe(box(wrapper));
  });

  it('drops a drag it was locked in, and drags again once unlocked', async () => {
    const wrapper = await mountEditor();
    pointer(wrapper.get('[data-handle=se]').element, 'pointerdown', 370, 290);
    await wrapper.setProps({ isDisabled: true });
    pointer(box(wrapper), 'pointermove', 300, 200);
    pointer(box(wrapper), 'lostpointercapture', 300, 200);
    await wrapper.setProps({ isDisabled: false });
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.attributes('data-dragging')).toBeUndefined();

    pointer(box(wrapper), 'pointerdown', 210, 170);
    pointer(box(wrapper), 'pointermove', 400, 400);
    pointer(box(wrapper), 'pointerup', 400, 400);
    await nextTick();
    expect(lastCrop(wrapper)).toEqual({ x: 160, y: 120, width: 640, height: 480 });
  });

  it('frames an image the browser had loaded before the editor could listen', async () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(800);
    vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(600);
    const wrapper = mount(ImageCropEditor, { props: { src: '/cached.png' } });
    wrappers.push(wrapper);
    await nextTick();
    expect(box(wrapper).style.width).toBe('80%');
  });

  it('hides the crop until another image loads, then fits it in', async () => {
    const wrapper = await mountEditor({ defaultValue: { x: 600, y: 0, width: 200, height: 300 } });
    await wrapper.setProps({ src: '/smaller.png' });
    expect(box(wrapper).style.display).toBe('none');
    const image = wrapper.get('img').element;
    Object.defineProperty(image, 'naturalWidth', { configurable: true, value: 400 });
    Object.defineProperty(image, 'naturalHeight', { configurable: true, value: 300 });
    await wrapper.get('img').trigger('load');
    expect([box(wrapper).style.left, box(wrapper).style.width]).toEqual(['50%', '50%']);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('describes a read-only crop as read only, in place of its keys', async () => {
    const host = mount(
      { render: () => h(Field, { label: 'Photo', isReadOnly: true }, () => h(ImageCropEditor, { src: '/a.png' })) },
      { attachTo: document.body },
    );
    wrappers.push(host);
    const described = (node: Element): string =>
      (node.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent?.trim())
        .join(' ');
    expect(described(host.get('[data-crop-box]').element)).toBe('Read only');
    expect(described(host.get('[role=group][id]').element)).toContain('Read only');
  });
});
