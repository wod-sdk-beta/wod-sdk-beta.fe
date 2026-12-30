import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { Breakpoint, TailwindBreakpoints } from '@src/foundation/device';
import { Align, Axis, CornerPosition, Density, FloatingCorner, Orientation, Size, Tone } from '@src/foundation/styles';
import {
  BadgeOverlay,
  DataTable,
  DescriptionGroup,
  Heading,
  InertPill,
  Text,
  Timeline,
  TimelineItem,
} from '@src/presentation/display';
import { PresenceIndicator, ProgressBar } from '@src/presentation/feedback';
import { Menu, MenuItem } from '@src/presentation/nav/menu';

const wrappers: Array<VueWrapper> = [];

beforeEach(() => {
  // happy-dom lays nothing out, so FocusScope would treat every row as hidden and focus nothing.
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('the shared value sets', () => {
  it('adds both axes to an orientation', () => {
    expect(Object.values(Axis)).toEqual([...Object.values(Orientation), 'both']);
  });

  it('names corners by the inline side, and a floating corner keeps the four', () => {
    expect(Object.values(CornerPosition)).toEqual(['top-end', 'top-start', 'bottom-end', 'bottom-start']);
    expect(Object.values(FloatingCorner)).toEqual(expect.arrayContaining(Object.values(CornerPosition)));
  });

  it('gives every breakpoint name a width', () => {
    expect(Object.keys(TailwindBreakpoints)).toEqual(Object.values(Breakpoint));
  });
});

describe('the smallest steps', () => {
  it('draws the xs progress track thinner than the sm one', () => {
    const wrapper = mount(ProgressBar, { props: { size: Size.Xs, value: 40 } });
    expect(wrapper.classes()).toContain('h-0.5');
    expect(wrapper.classes()).not.toContain('h-2');
  });

  it('draws the xs pill with its own height, padding and leading size', () => {
    const wrapper = mount(InertPill, {
      props: { size: Size.Xs },
      slots: { default: 'x', leading: () => h('svg') },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['h-4', 'px-1.5', 'gap-0.5', 'text-xs']));
    expect(wrapper.get('[data-pill-leading]').classes()).toContain('[&>svg]:size-2.5');
  });
});

describe('corners mirrored in right-to-left', () => {
  it('pins a badge to the top end by default and pulls it outward on either direction', () => {
    const wrapper = mount(BadgeOverlay, { slots: { default: 'a', badge: 'b' } });
    expect(wrapper.get('span').classes()).toEqual(
      expect.arrayContaining(['top-0', 'end-0', 'ltr:translate-x-1/2', 'rtl:-translate-x-1/2']),
    );
  });

  it('places the presence dot by the start side', () => {
    const wrapper = mount(PresenceIndicator, { props: { position: CornerPosition.BottomStart } });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['bottom-0', 'start-0']));
  });
});

describe('alignment by start and end', () => {
  it('aligns a heading and a text with logical classes', () => {
    const heading = mount(Heading, { props: { align: Align.End }, slots: { default: 'x' } });
    const text = mount(Text, { props: { align: Align.Start }, slots: { default: 'x' } });
    expect(heading.classes()).toContain('text-end');
    expect(text.classes()).toContain('text-start');
  });

  it('aligns a table column to its end', () => {
    const wrapper = mount(DataTable, {
      props: {
        columns: [{ key: 'age', header: 'Age', accessor: () => 1, align: Align.End }],
        data: [{ id: 1 }],
      },
    });
    expect(wrapper.get('th').classes()).toContain('text-end');
    expect(wrapper.get('td').classes()).toContain('text-end');
  });

  it('turns the timeline rail to the end side', () => {
    const wrapper = mount(Timeline, {
      props: { side: Align.End },
      slots: { default: () => h(TimelineItem, { tone: Tone.Danger }, () => 'x') },
    });
    expect(wrapper.classes()).toContain('items-end');
    expect(wrapper.get('li').attributes('data-tone')).toBe('danger');
    expect(wrapper.get('li > div:last-child').classes()).toEqual(expect.arrayContaining(['order-first', 'text-end']));
  });
});

describe('the shared density', () => {
  it.each([
    [Density.Compact, 'gap-y-1'],
    [Density.Comfortable, 'gap-y-2'],
    [Density.Spacious, 'gap-y-3'],
  ] as const)('spaces description rows for %s', (density, gap) => {
    const wrapper = mount(DescriptionGroup, { props: { density, items: [{ label: 'a', value: 'b' }] } });
    expect(wrapper.classes()).toContain(gap);
  });
});

describe('a menu row tone', () => {
  it('keeps the danger tone on a disabled row and dims it', async () => {
    const anchor = document.createElement('button');
    document.body.append(anchor);
    const wrapper = mount(Menu, {
      props: { open: true, anchor },
      slots: {
        default: () => [
          h(MenuItem, { tone: Tone.Danger, isDisabled: true }, () => 'Delete'),
          h(MenuItem, null, () => 'Rename'),
        ],
      },
      attachTo: document.body,
    });
    wrappers.push(wrapper);
    for (let tick = 0; tick < 4; tick += 1) await nextTick();
    const [remove, rename] = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    expect(remove!.className).toContain('text-destructive-soft-foreground');
    expect(remove!.className).toContain('opacity-50');
    expect(rename!.className).toContain('text-popover-foreground');
    expect(rename!.className).not.toContain('opacity-50 ');
    expect(rename!.classList.contains('opacity-50')).toBe(false);
  });
});
