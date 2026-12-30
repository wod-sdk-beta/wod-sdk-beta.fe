import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { ImagePreview } from '@src/presentation/display';

describe('ImagePreview', () => {
  it('swaps to the fallback when the source fails, tells the caller, and retries a new source', async () => {
    const onError = vi.fn();
    const wrapper = mount(ImagePreview, {
      attrs: { src: '/a.png', alt: 'Cover', class: 'rounded', onError },
      slots: { fallback: '<span>No image</span>' },
    });
    const image = wrapper.get('img');
    expect(image.attributes('alt')).toBe('Cover');
    expect(image.classes()).toEqual(expect.arrayContaining(['block', 'max-w-full', 'rounded']));
    await image.trigger('error');
    expect(onError).toHaveBeenCalledOnce();
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.text()).toBe('No image');
    await wrapper.setProps({ src: '/b.png' } as Record<string, unknown>);
    expect(wrapper.get('img').attributes('src')).toBe('/b.png');
    await wrapper.get('img').trigger('error');
    await wrapper.setProps({ srcset: '/b-wide.png 2x' } as Record<string, unknown>);
    expect(wrapper.find('img').exists()).toBe(true);
  });

  it('keeps a script source out of the markup and marks an image without `alt` decorative', () => {
    const wrapper = mount(ImagePreview, { attrs: { src: 'javascript:alert(1)' } });
    expect(wrapper.get('img').attributes('src')).toBeUndefined();
    expect(wrapper.get('img').attributes('alt')).toBe('');
  });
});
