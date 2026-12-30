import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import RadioInput from '@src/presentation/forms/radioInput/RadioInput.vue';
import TextInput from '@src/presentation/forms/textInput/TextInput.vue';
import { nativeTab } from '../../../BrowserKeyboard';
import '@src/index.css';

// The boundary, the focus ring and the selected mark of a required control draw the tokens `Contrast.test.ts` holds to
// 3:1 on every surface, not the fills those tokens stand beside.

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

/** The colour a token computes to, as this engine writes it. */
function token(name: string): string {
  const probe = document.createElement('div');
  probe.style.color = `var(--color-${name})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

/** Mounts a control with its transitions off, so a state's colour reads at once. */
function mountControl(control: ReturnType<typeof h>): VueWrapper {
  const wrapper = mount(
    { render: () => h('div', [h('style', '* { transition: none !important }'), control]) },
    {
      attachTo: document.body,
    },
  );
  wrappers.push(wrapper);
  return wrapper;
}

describe('required control indicators', () => {
  it.each([
    ['at rest', false, 'input', 'ring'],
    ['while invalid', true, 'destructive-soft-foreground', 'destructive-soft-foreground'],
  ])('draws the border and the focus ring of a field on its tokens %s', async (_state, isInvalid, border, ring) => {
    const field = mountControl(h(TextInput, { isInvalid, 'aria-label': 'Name' })).get('input').element;
    expect(getComputedStyle(field).borderTopColor).toBe(token(border));
    await nativeTab();
    expect(document.activeElement).toBe(field);
    expect(getComputedStyle(field).boxShadow).toContain(`${token(ring)} 0px 0px 0px 2px`);
  });

  it('draws the selected radio on the contrasting primary', async () => {
    const mark = (isChecked: boolean): Element =>
      mountControl(h(RadioInput, { modelValue: isChecked, 'aria-label': 'Pick' })).get('[aria-hidden="true"]').element;
    expect(getComputedStyle(mark(false)).borderTopColor).toBe(token('input'));
    const selected = mark(true);
    expect(getComputedStyle(selected).borderTopColor).toBe(token('primary-soft-foreground'));
    expect(getComputedStyle(selected.firstElementChild!).backgroundColor).toBe(token('primary-soft-foreground'));
  });
});
