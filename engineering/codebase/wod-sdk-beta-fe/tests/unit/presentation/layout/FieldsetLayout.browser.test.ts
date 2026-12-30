import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type VNode } from 'vue';
import { RadioField, RadioGroup } from '@src/presentation/forms';
import { FieldsetLayout } from '@src/presentation/layout';
import '@src/index.css';

/* The fieldset sets no margin of its own, so a parent's spacing reaches it. */

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

/** Returns the space between the fieldset and the button after it, in a column spaced by `space-y-3`. */
function gapBelow(group: VNode): number {
  wrapper = mount(
    { render: () => h('div', { class: 'space-y-3' }, [group, h('button', 'next')]) },
    { attachTo: document.body },
  );
  const fieldset = document.querySelector('fieldset')!.getBoundingClientRect();
  return document.querySelector('button')!.getBoundingClientRect().top - fieldset.bottom;
}

describe('FieldsetLayout spacing', () => {
  it('takes the gap a parent spaces its children by', () => {
    expect(gapBelow(h(FieldsetLayout, null, () => h('span', 'one')))).toBeCloseTo(12);
  });

  it('takes it under a RadioGroup too', () => {
    const group = h(RadioGroup, { name: 'a' }, () => h(RadioField, { value: '1', label: 'one' }));
    expect(gapBelow(group)).toBeCloseTo(12);
  });
});
