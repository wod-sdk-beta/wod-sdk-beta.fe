import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { PdfViewer } from '@src/presentation/display';

const frameSrc = (wrapper: VueWrapper): string | undefined => wrapper.get('iframe').attributes('src');
const button = (wrapper: VueWrapper, name: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${name}"]`);

describe('PdfViewer', () => {
  it('turns pages between the first and the last, and tells the frame', async () => {
    const wrapper = mount(PdfViewer, { props: { src: '/guide.pdf#toc', pageCount: 2 } });
    expect(frameSrc(wrapper)).toBe('/guide.pdf#page=1&zoom=100');
    expect(button(wrapper, 'Previous page').element.disabled).toBe(true);
    await button(wrapper, 'Next page').trigger('click');
    expect(frameSrc(wrapper)).toBe('/guide.pdf#page=2&zoom=100');
    expect(wrapper.text()).toContain('2 / 2');
    expect(button(wrapper, 'Next page').element.disabled).toBe(true);
    await button(wrapper, 'Previous page').trigger('click');
    expect(wrapper.emitted('update:page')).toEqual([[2], [1]]);
  });

  it('loads a new frame for each page and zoom, since Chrome ignores a changed fragment', async () => {
    const wrapper = mount(PdfViewer, { props: { src: '/guide.pdf' } });
    const frames = [wrapper.get('iframe').element];
    for (const name of ['Next page', 'Zoom in']) {
      await button(wrapper, name).trigger('click');
      frames.push(wrapper.get('iframe').element);
    }
    expect(new Set(frames).size).toBe(3);
    await wrapper.setProps({ height: '50vh' });
    expect(wrapper.get('iframe').element).toBe(frames[2]);
  });

  it('reads a numeric height as pixels and a string as the CSS length it is', async () => {
    const wrapper = mount(PdfViewer, { props: { src: '/guide.pdf', height: 480 } });
    const height = (): string => wrapper.get<HTMLIFrameElement>('iframe').element.style.height;
    expect(height()).toBe('480px');
    await wrapper.setProps({ height: '50vh' });
    expect(height()).toBe('50vh');
  });

  it('steps the zoom through its levels from a value between two of them', async () => {
    const wrapper = mount(PdfViewer, { props: { src: '/guide.pdf', defaultZoom: 110 } });
    await button(wrapper, 'Zoom in').trigger('click');
    await button(wrapper, 'Zoom out').trigger('click');
    expect(wrapper.emitted('update:zoom')).toEqual([[125], [100]]);
    expect(frameSrc(wrapper)).toBe('/guide.pdf#page=1&zoom=100');
  });

  it('asks the owner of a controlled page and keeps the page it is given', async () => {
    const wrapper = mount(PdfViewer, { props: { src: '/guide.pdf', page: 3 } });
    await button(wrapper, 'Next page').trigger('click');
    expect(wrapper.emitted('update:page')).toEqual([[4]]);
    expect(frameSrc(wrapper)).toBe('/guide.pdf#page=3&zoom=100');
  });

  it('links the document itself, without the page hint, unless downloads are off', async () => {
    const wrapper = mount(PdfViewer, { props: { src: 'https://files.test/guide.pdf' } });
    expect(wrapper.get('a[download]').attributes('href')).toBe('https://files.test/guide.pdf');
    await wrapper.setProps({ canDownload: false });
    expect(wrapper.find('a').exists()).toBe(false);
  });
});
