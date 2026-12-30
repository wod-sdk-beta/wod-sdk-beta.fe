import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Pagination } from '@src/presentation/nav';

function mountRow(props: Record<string, unknown> = {}): VueWrapper {
  return mount(Pagination, { props: { pageCount: 10, page: 5, ...props } });
}

function rowOf(wrapper: VueWrapper): ReadonlyArray<string> {
  return Array.from((wrapper.element as HTMLElement).children, (child) => child.textContent!.trim()).filter(
    (text) => text !== '',
  );
}

describe('Pagination', () => {
  it('shows the ends, the neighbours and a mark for each gap', () => {
    const wrapper = mountRow();
    expect(rowOf(wrapper)).toEqual(['1', '…', '4', '5', '6', '…', '10']);
    expect(wrapper.get('[aria-current="page"]').text()).toBe('5');
  });

  it('bounds an impossible page and count', () => {
    expect(rowOf(mountRow({ pageCount: 3, page: 9 }))).toEqual(['1', '2', '3']);
    expect(rowOf(mountRow({ pageCount: 0, page: Number.NaN }))).toEqual(['1']);
  });

  it('reports a different page only', async () => {
    const wrapper = mountRow({ page: 1 });
    await wrapper.get('[aria-current="page"]').trigger('click');
    expect(wrapper.emitted('update:page')).toBeUndefined();
    await wrapper.get('[aria-label="Next page"]').trigger('click');
    await wrapper.get('[aria-label="Last page"]').trigger('click');
    expect(wrapper.emitted('update:page')).toEqual([[2], [10]]);
  });

  it('drops the first-page and last-page buttons on request', () => {
    expect(mountRow().find('[aria-label="First page"]').exists()).toBe(true);
    const wrapper = mountRow({ showFirstLast: false });
    expect(wrapper.find('[aria-label="First page"]').exists()).toBe(false);
    expect(wrapper.find('[aria-label="Last page"]').exists()).toBe(false);
    expect(wrapper.find('[aria-label="Previous page"]').exists()).toBe(true);
  });
});
