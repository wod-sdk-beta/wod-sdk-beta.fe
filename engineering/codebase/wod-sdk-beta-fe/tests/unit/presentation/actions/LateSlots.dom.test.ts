import { mount } from '@vue/test-utils';
import { defineComponent, h, ref, type VNode } from 'vue';
import { describe, expect, it } from 'vitest';
import {
  BackToTopButton,
  CopyButton,
  SpeedDialGroup,
  SpeedDialGroupAction,
  SpeedDialGroupTrigger,
} from '@src/presentation/actions';
import { settle } from '../../../support/Async';

/* A slot is no reactive source: what a part derives from its presence must follow a slot that comes or goes later. */

/** Mounts `render` with a flag that adds the slot, off at first. */
async function lateSlot(render: (isFilled: boolean) => VNode) {
  const isFilled = ref(false);
  const wrapper = mount(defineComponent({ render: () => h('section', [render(isFilled.value)]) }), {
    attachTo: document.body,
  });
  await settle();
  const fill = async (value: boolean) => {
    isFilled.value = value;
    await settle();
  };
  return { wrapper, fill };
}

describe('content slots that come and go after mount', () => {
  it('BackToTopButton takes its name from the label while there is one', async () => {
    const { wrapper, fill } = await lateSlot((isFilled) =>
      h(BackToTopButton, { threshold: 0 }, isFilled ? { label: () => 'Top' } : {}),
    );
    const button = wrapper.get('button');
    const iconOnlyClasses = button.classes();
    expect(button.attributes('aria-label')).toBe('Back to top');

    await fill(true);
    expect(button.text()).toBe('Top');
    expect(button.attributes('aria-label')).toBeUndefined();
    expect(button.classes()).not.toEqual(iconOnlyClasses);

    await fill(false);
    expect(button.attributes('aria-label')).toBe('Back to top');
    expect(button.classes()).toEqual(iconOnlyClasses);
  });

  it('CopyButton takes its name from its content while there is some', async () => {
    const { wrapper, fill } = await lateSlot((isFilled) =>
      h(CopyButton, { text: 'x' }, isFilled ? { default: () => 'Copy link' } : {}),
    );
    const button = wrapper.get('button');
    expect(button.attributes('aria-label')).toBe('Copy');
    await fill(true);
    expect(button.attributes('aria-label')).toBeUndefined();
    await fill(false);
    expect(button.attributes('aria-label')).toBe('Copy');
  });

  it('SpeedDialGroupAction draws its label pill once the slot is there', async () => {
    const { wrapper, fill } = await lateSlot((isFilled) =>
      h(SpeedDialGroup, { defaultOpen: true }, () => [
        h(SpeedDialGroupTrigger),
        h(SpeedDialGroupAction, { 'aria-label': 'Edit' }, isFilled ? { tooltip: () => 'Edit it' } : {}),
      ]),
    );
    expect(wrapper.get('li').text()).toBe('');
    await fill(true);
    expect(wrapper.get('li').text()).toBe('Edit it');
  });
});
