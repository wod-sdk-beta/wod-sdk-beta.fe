import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref, useTemplateRef } from 'vue';
import { useStepFocus } from '@src/foundation/dom';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
});

const Step = { Details: 'details', Code: 'code', Done: 'done' } as const;
type Step = (typeof Step)[keyof typeof Step];

/** A two-step form whose last step has no heading. */
function mountFlow() {
  const step = ref<Step>(Step.Details);
  const note = ref('');
  const wrapper = mount(
    defineComponent({
      setup() {
        const details = useTemplateRef<HTMLHeadingElement>('details');
        const code = useTemplateRef<HTMLHeadingElement>('code');
        useStepFocus(step, (current) =>
          current === Step.Done ? null : current === Step.Code ? code.value : details.value,
        );
        return () =>
          h('div', [
            h('button', { type: 'button' }, note.value),
            step.value === Step.Details ? h('h2', { ref: 'details', tabindex: '-1' }, 'Details') : null,
            step.value === Step.Code ? h('h2', { ref: 'code', tabindex: '-1' }, 'Code') : null,
          ]);
      },
    }),
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  return { wrapper, step, note, button: () => wrapper.get('button').element as HTMLButtonElement };
}

describe('useStepFocus', () => {
  it('takes no focus on the first render', () => {
    const { wrapper } = mountFlow();
    expect(wrapper.element.contains(document.activeElement)).toBe(false);
  });

  it('focuses the heading of the step it moves to, once that step has rendered, and back again', async () => {
    const { wrapper, step } = mountFlow();
    step.value = Step.Code;
    await nextTick();
    expect(document.activeElement).toBe(wrapper.get('h2').element);
    expect(document.activeElement?.textContent).toBe('Code');

    step.value = Step.Details;
    await nextTick();
    expect(document.activeElement?.textContent).toBe('Details');
  });

  it('leaves focus alone on a re-render of the same step, and on a step without a heading', async () => {
    const { step, note, button } = mountFlow();
    button().focus();
    note.value = 'Refused';
    await nextTick();
    expect(document.activeElement).toBe(button());

    step.value = Step.Done;
    await nextTick();
    expect(document.activeElement).toBe(button());
  });
});
