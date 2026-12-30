import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { describe, expect, it } from 'vitest';
import { Button, ButtonGroup } from '@src/presentation/actions';
import '@src/index.css';

/* An attached row is one control: it rounds its two outer ends, whichever way the page reads. */

describe('ButtonGroup reading direction', () => {
  it.each(['ltr', 'rtl'])('rounds the outer ends and joins the inner ones on a %s page', (dir) => {
    const wrapper = mount(
      () => h('div', { dir }, [h(ButtonGroup, () => ['One', 'Two', 'Three'].map((label) => h(Button, () => label)))]),
      { attachTo: document.body },
    );
    const buttons = wrapper.findAll('button').map((button) => button.element);
    const byPosition = [...buttons].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    const corners = byPosition.map((button) => {
      const style = getComputedStyle(button);
      return [style.borderTopLeftRadius !== '0px', style.borderTopRightRadius !== '0px'];
    });
    expect(corners).toEqual([
      [true, false],
      [false, false],
      [false, true],
    ]);
    const [left, middle] = byPosition.map((button) => button.getBoundingClientRect());
    expect(left!.right - middle!.left).toBeCloseTo(1, 1);
    wrapper.unmount();
  });
});
