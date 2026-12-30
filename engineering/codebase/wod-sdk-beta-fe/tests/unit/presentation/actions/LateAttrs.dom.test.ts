import { mount } from '@vue/test-utils';
import { defineComponent, h, shallowRef, type Component, type VNode } from 'vue';
import { describe, expect, it } from 'vitest';
import {
  BackToTopButton,
  ButtonGroup,
  CopyButton,
  FabButton,
  KnobButton,
  RefreshButton,
  SpeedDialGroup,
  SpeedDialGroupAction,
  SpeedDialGroupTrigger,
  Toolbar,
  ToolbarButton,
  ToolbarLink,
  ToolbarSeparator,
} from '@src/presentation/actions';
import { Align } from '@src/foundation/styles';
import { settle } from '../../../support/Async';

/* A spread bag that starts empty: the attributes it gains later must reach the element, with `class` merged. */

type Bag = Record<string, unknown>;

/** Reads the bag inside the slot, as a compiled template does, so the render that draws the part tracks it. */
const inside = (root: Component, part: Component, bag: () => Bag, props: Bag = {}): VNode =>
  h(root, props, () => [h(part, bag(), () => 'x')]);

const Cases: ReadonlyArray<readonly [string, (bag: () => Bag) => VNode, string]> = [
  ['BackToTopButton', (bag) => h(BackToTopButton, { threshold: 0, ...bag() }), 'button'],
  ['ButtonGroup', (bag) => h(ButtonGroup, bag(), () => 'x'), '[role=group]'],
  ['CopyButton', (bag) => h(CopyButton, { text: 'x', ...bag() }), 'button'],
  ['FabButton', (bag) => h(FabButton, bag() as Record<'aria-label', string>, () => 'x'), 'button'],
  ['KnobButton', (bag) => h(KnobButton, { knobSide: Align.Start, ...bag() }), 'button'],
  ['RefreshButton', (bag) => h(RefreshButton, bag()), 'button'],
  ['SpeedDialGroup', (bag) => h(SpeedDialGroup, bag()), 'div'],
  ['SpeedDialGroupTrigger', (bag) => inside(SpeedDialGroup, SpeedDialGroupTrigger, bag), '[aria-haspopup=menu]'],
  [
    'SpeedDialGroupAction',
    (bag) => inside(SpeedDialGroup, SpeedDialGroupAction, bag, { defaultOpen: true }),
    '[role=menuitem]',
  ],
  ['ToolbarButton', (bag) => inside(Toolbar, ToolbarButton, bag), 'button'],
  ['ToolbarLink', (bag) => inside(Toolbar, ToolbarLink, bag), 'a'],
  ['ToolbarSeparator', (bag) => inside(Toolbar, ToolbarSeparator, bag), '[role=separator]'],
];

describe('attributes first bound after mount', () => {
  it.each(Cases)('%s takes them', async (_name, render, selector) => {
    const bag = shallowRef<Bag>({});
    const wrapper = mount(defineComponent({ render: () => h('section', [render(() => bag.value)]) }), {
      attachTo: document.body,
    });
    await settle();
    const element = () => wrapper.get('section').get(selector);
    expect(element().attributes('data-late')).toBeUndefined();

    bag.value = { 'data-late': 'yes', class: 'late-class' };
    await settle();
    expect(element().attributes('data-late')).toBe('yes');
    expect(element().classes()).toContain('late-class');
  });
});
