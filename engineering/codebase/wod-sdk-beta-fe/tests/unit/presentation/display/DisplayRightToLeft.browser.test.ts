import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component, type VNodeChild } from 'vue';
import {
  AccordionGroup,
  AccordionGroupItem,
  AccordionGroupTrigger,
  ChatBubbleCard,
  CommentThreadGroup,
  CommentThreadGroupItem,
  DataTable,
  DiffViewer,
  FeatureCard,
  ListGroup,
  ListGroupItem,
  MessageGroup,
  NotificationCenterGroupItem,
  OnboardingChecklistCard,
  PricingCard,
  StepperGroup,
  StepperGroupList,
  StepperGroupStep,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TabsGroup,
  TabsGroupList,
  TabsGroupTab,
  TreeViewer,
  TreeViewerGroup,
  TreeViewerItem,
} from '@src/presentation/display';
import { Align } from '@src/foundation/styles';
import '@src/index.css';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Mounts content in a right-to-left box of a fixed size and returns a reader over it. */
function mountMirrored(content: () => VNodeChild): (selector: string) => HTMLElement {
  wrapper = mount(
    { render: () => h('div', { dir: 'rtl', style: { width: '640px', height: '240px' } }, [content()]) },
    { attachTo: document.body },
  );
  return (selector) => document.querySelector<HTMLElement>(`[dir=rtl] ${selector}`)!;
}

/** The empty space on each side of a box's own text. */
function textGaps(box: HTMLElement): { left: number; right: number } {
  const range = document.createRange();
  range.selectNodeContents(box);
  const text = range.getBoundingClientRect();
  const outer = box.getBoundingClientRect();
  return { left: text.left - outer.left, right: outer.right - text.right };
}

/** The distance from each side of a box to the same side of the box around it. */
function insets(inner: HTMLElement, outer: HTMLElement): { left: number; right: number } {
  const [a, b] = [inner.getBoundingClientRect(), outer.getBoundingClientRect()];
  return { left: a.left - b.left, right: b.right - a.right };
}

/** Expects the content to hug the right side, where a right-to-left line starts. */
function expectAtStart({ left, right }: { left: number; right: number }): void {
  expect(left).toBeGreaterThan(right);
}

describe('text starts at the right in a right-to-left page', () => {
  it('in table headers and cells, and a caller still moves a header', () => {
    const find = mountMirrored(() =>
      h(Table, { phoneLayout: 'scroll' }, () => [
        h(TableHead, () =>
          h(TableRow, () => [
            h(TableHeaderCell, () => 'Name'),
            h(TableHeaderCell, { class: 'text-end', 'data-end': '' }, () => 'Sum'),
          ]),
        ),
        h(TableBody, () => h(TableRow, () => [h(TableCell, () => 'Ada'), h(TableCell, () => '1')])),
      ]),
    );
    expectAtStart(textGaps(find('th')));
    expectAtStart(textGaps(find('td')));
    const { left, right } = textGaps(find('th[data-end]'));
    expect(left).toBeLessThan(right);
  });

  it('and ends at the left in an end-aligned column', () => {
    const columns = [
      { key: 'name', header: 'Name', accessor: () => 'Ada' },
      { key: 'sum', header: 'Sum', accessor: () => '1', align: Align.End },
    ];
    const find = mountMirrored(() => h(DataTable as Component, { columns, data: [{}], phoneLayout: 'scroll' }));
    expectAtStart(textGaps(find('td')));
    for (const cell of ['th:last-child', 'td:last-child']) {
      const { left, right } = textGaps(find(cell));
      expect(left).toBeLessThan(right);
    }
  });

  it('in an accordion header, a checklist header, a step and a selectable row', () => {
    const find = mountMirrored(() => [
      h(AccordionGroup, () => h(AccordionGroupItem, { value: 'a' }, () => h(AccordionGroupTrigger, () => 'Header'))),
      h(OnboardingChecklistCard, { title: 'Start' }),
      h(StepperGroup, () =>
        h(StepperGroupList, () => h(StepperGroupStep, { value: 'a', description: 'A longer line below' }, () => 'One')),
      ),
      h(ListGroup, () => h(ListGroupItem, { onSelect: () => {} }, () => 'Row')),
    ]);
    expectAtStart(textGaps(find('h3 button > span')));
    expectAtStart(textGaps(find('button .text-sm.font-medium')));
    expectAtStart(textGaps(find('[role=tab] .font-medium')));
    expectAtStart(textGaps(find('li button .flex-1')));
  });
});

describe('indents and rules follow the reading direction', () => {
  it('keeps list markers and tree levels on the right', () => {
    const find = mountMirrored(() => [
      h(ListGroup, { marker: 'disc' }, () => h('li', 'One')),
      h(TreeViewer, { defaultExpanded: ['src'] }, () =>
        h(TreeViewerGroup, { value: 'src', label: 'src' }, () => h(TreeViewerItem, { value: 'a' }, () => 'a')),
      ),
    ]);
    expect(insets(find('li'), find('ul'))).toEqual({ left: 0, right: 20 });
    const [branch, leaf] = [...document.querySelectorAll<HTMLElement>('[role=treeitem]')];
    const start = (row: HTMLElement): number => insets(row.firstElementChild as HTMLElement, row).right;
    expect(start(leaf!) - start(branch!)).toBe(16);
  });

  it('draws the vertical tab rule and the replies rule on the inline side', () => {
    const find = mountMirrored(() => [
      h(TabsGroup, { orientation: 'vertical', defaultValue: 'a' }, () =>
        h(TabsGroupList, () => h(TabsGroupTab, { value: 'a' }, () => 'A')),
      ),
      h(CommentThreadGroup, () =>
        h(CommentThreadGroupItem, { author: 'Ada' }, { replies: () => h(CommentThreadGroupItem, { author: 'Bo' }) }),
      ),
    ]);
    const list = getComputedStyle(find('[role=tablist]'));
    expect([list.borderLeftWidth, list.borderRightWidth]).toEqual(['1px', '0px']);
    const tab = getComputedStyle(find('[role=tab]'));
    expect([tab.borderLeftWidth, tab.borderRightWidth]).toEqual(['2px', '0px']);
    const replies = getComputedStyle(find('[role=list] [role=list]'));
    expect([replies.borderLeftWidth, replies.borderRightWidth]).toEqual(['0px', '1px']);
  });
});

describe('corner parts take the mirrored corner', () => {
  it('puts the tail of an incoming bubble on its own side', () => {
    const find = mountMirrored(() => h(ChatBubbleCard, () => 'Hi'));
    const bubble = getComputedStyle(find('[data-side] .inline-block'));
    expect(parseFloat(bubble.borderBottomRightRadius)).toBeLessThan(parseFloat(bubble.borderBottomLeftRadius));
  });

  it('puts the unread dot first and the close button last', () => {
    const find = mountMirrored(() =>
      h(NotificationCenterGroupItem, { title: 'Built', isUnread: true, onClose: () => {} }),
    );
    const row = find('[data-unread]');
    expectAtStart(insets(find('[data-unread] > [aria-hidden]'), row));
    const close = insets(find('[data-unread] > button'), row);
    expect(close.left).toBeLessThan(close.right);
  });

  it('puts the jump button, the step number and the tier badge on their inline side', async () => {
    const find = mountMirrored(() => [
      h('div', { style: { height: '120px' } }, [
        h(MessageGroup, () => h('div', { style: { height: '600px', flexShrink: 0 } })),
      ]),
      h(FeatureCard, { title: 'Install', step: 1 }),
      h(PricingCard, { title: 'Pro', price: '$9', features: [], isFeatured: true, 'data-tier': '' }),
    ]);
    await expect.poll(() => find('[role=log]').scrollTop).toBeGreaterThan(0);
    find('[role=log]').scrollTop = 0;
    await expect.poll(() => find('[aria-label="Jump to latest"]')).not.toBeNull();
    const jump = find('[aria-label="Jump to latest"]');
    const corner = insets(jump, jump.parentElement!);
    expect(corner.left).toBeLessThan(corner.right);
    const step = insets(find('[data-step]'), find('[data-step]').parentElement!);
    expect(step.left).toBeLessThan(step.right);
    expectAtStart(insets(find('[data-tier] > :first-child'), find('[data-tier]')));
  });
});

describe('a diff in a right-to-left page', () => {
  it('rules its line numbers on the side the text is on', () => {
    const find = mountMirrored(() => h(DiffViewer, { before: 'a', after: 'b' }));
    const number = getComputedStyle(find('[data-state] > span'));
    expect([number.borderLeftWidth, number.borderRightWidth]).toEqual(['1px', '0px']);
  });
});
