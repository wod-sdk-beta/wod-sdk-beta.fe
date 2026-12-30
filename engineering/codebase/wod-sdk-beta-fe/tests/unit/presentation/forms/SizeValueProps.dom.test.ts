import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, type Component } from 'vue';
import {
  CodeEditor,
  ControlGroupField,
  DataGridEditor,
  ImageCropEditor,
  JsonEditor,
  MarkdownEditor,
} from '@src/presentation/forms';

/* A CSS length prop is a `SizeValue`: a number is pixels, a string passes through. */

afterEach(() => vi.restoreAllMocks());

describe.each([
  ['CodeEditor', CodeEditor],
  ['JsonEditor', JsonEditor],
  ['MarkdownEditor', MarkdownEditor],
] as const)('%s minHeight', (_name, component) => {
  it.each([
    [200, '200px'],
    ['20rem', '20rem'],
  ])('reads %s as %s', (minHeight, height) => {
    const wrapper = mount(component as Component, { props: { minHeight } });

    expect(wrapper.html()).toContain(`min-height: ${height};`);
  });
});

describe('ControlGroupField labelWidth', () => {
  it.each([
    [96, '96px'],
    ['6rem', '6rem'],
  ])('reads %s as %s', (labelWidth, width) => {
    const wrapper = mount(ControlGroupField, {
      props: { label: 'Size', labelWidth },
      slots: { default: () => h('input') },
    });

    expect(wrapper.get('span').attributes('style')).toContain(width);
  });
});

describe('DataGridEditor column width', () => {
  it('reads a number as pixels and leaves an unsized column alone', () => {
    const accessor = (row: unknown) => String(row);
    const columns = [
      { key: 'a', header: 'A', accessor, width: 120 },
      { key: 'b', header: 'B', accessor, width: '30%' },
      { key: 'c', header: 'C', accessor },
    ];
    const wrapper = mount(DataGridEditor as unknown as Component, { props: { columns, rows: ['x'], getKey: String } });

    expect(wrapper.findAll('th').map((cell) => cell.element.style.width)).toEqual(['120px', '30%', '']);
  });
});

describe('ImageCropEditor maxHeight', () => {
  it('reads a number as pixels, before the image loads and once its ratio caps the width', async () => {
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(800);
    vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(400);
    const wrapper = mount(ImageCropEditor, { props: { src: '/photo.png', alt: 'Photo', maxHeight: 300 } });
    const style = () => wrapper.get('img').attributes('style');
    expect(style()).toContain('max-height: 300px');

    await wrapper.get('img').trigger('load');

    expect(style()).toContain('calc(300px * 2)');
  });
});
