import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { DiffView, DiffViewer } from '@src/presentation/display';

/** The rows of a column as `state: text`, a dot where the other side has no counterpart. */
function rowsOf(column: Element): Array<string> {
  return [...column.children].map((row) => {
    const state = row.getAttribute('data-state');
    return state ? `${state}: ${row.lastElementChild!.textContent!.trim()}` : '·';
  });
}

const splitColumns = (wrapper: VueWrapper): Array<Element> => [...wrapper.get('.grid').element.children];

const texts = { before: 'one\ntwo\nthree', after: 'one\n2\nthree\nfour' };

describe('DiffViewer', () => {
  it('sets the two texts side by side, a changed line against its replacement', () => {
    const [before, after] = splitColumns(mount(DiffViewer, { props: texts })).map(rowsOf);
    expect(before).toEqual(['unchanged: one', 'removed: two', 'unchanged: three', '·']);
    expect(after).toEqual(['unchanged: one', 'added: 2', 'unchanged: three', 'added: four']);
  });

  it('writes one column with a sign and both line numbers in the unified view', () => {
    const wrapper = mount(DiffViewer, { props: { ...texts, view: DiffView.Unified, showStats: false } });
    const rows = wrapper.findAll('[data-state]').map((row) => row.findAll('span').map((cell) => cell.text()));
    expect(rows).toEqual([
      ['1', '1', '', 'one'],
      ['2', '', '−', 'two'],
      ['', '2', '+', '2'],
      ['3', '3', '', 'three'],
      ['', '4', '+', 'four'],
    ]);
  });

  it('counts the changes beside its labels, and drops the header without stats', async () => {
    const wrapper = mount(DiffViewer, {
      props: { ...texts, beforeLabel: 'v1' },
      slots: { afterLabel: () => 'v2 (draft)' },
    });
    expect(wrapper.text()).toContain('v1 →');
    expect(wrapper.text()).toContain('v2 (draft)');
    expect(wrapper.text()).toContain('+2');
    expect(wrapper.text()).toContain('−1');
    await wrapper.setProps({ showStats: false });
    expect(wrapper.text()).not.toContain('v1');
  });
});
