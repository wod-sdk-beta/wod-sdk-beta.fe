import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import Group from '@src/presentation/display/stepperGroup/StepperGroup.vue';
import Step from '@src/presentation/display/stepperGroup/StepperGroupStep.vue';
import List from '@src/presentation/display/stepperGroup/StepperGroupList.vue';
import Panel from '@src/presentation/display/stepperGroup/StepperGroupPanel.vue';
import { TabsGroup, TabsGroupPanel } from '@src/presentation/display';
import { settle } from '../../../support/Async';
describe('step registration', () => {
  it('updates a renamed step in place and releases exactly its own registration', async () => {
    const value = ref('first');
    const visible = ref(true);
    const wrapper = mount({
      setup: () => () =>
        h(
          Group,
          { modelValue: value.value },
          {
            default: () =>
              h(List, null, {
                default: () => [
                  visible.value && h(Step, { value: value.value }, () => 'First'),
                  h(Step, { value: 'second', description: 0 }, () => 'Second'),
                ],
              }),
          },
        ),
    });
    await nextTick();
    value.value = 'renamed';
    await nextTick();
    expect(wrapper.findAll('[role="tab"]')[0]!.attributes('data-status')).toBe('active');
    expect(wrapper.findAll('[role="tab"]')[0]!.text()).toContain('1');
    expect(wrapper.findAll('[role="tab"]')[1]!.text()).toContain('0');
    visible.value = false;
    await nextTick();
    expect(wrapper.get('[role="tab"]').text()).toContain('1');
  });
});

describe('step order and state', () => {
  const mountSteps = (values: () => ReadonlyArray<string>, active: string) =>
    mount(
      defineComponent({
        setup: () => () =>
          h(Group, { modelValue: active }, () =>
            h(List, null, () => values().map((value) => h(Step, { key: value, value }, () => value))),
          ),
      }),
      { attachTo: document.body },
    );

  it('numbers a step that joins later by its place, not by its arrival', async () => {
    const hasBilling = ref(false);
    const wrapper = mountSteps(() => ['account', ...(hasBilling.value ? ['billing'] : []), 'review'], 'review');
    await settle();
    hasBilling.value = true;
    await settle();
    const steps = wrapper.findAll('[role="tab"]');
    expect(steps.map((step) => step.attributes('data-status'))).toEqual(['complete', 'complete', 'active']);
    expect(steps[2]!.text()).toContain('3');
    expect(wrapper.findAll('[role="tab"] + span')).toHaveLength(2);
  });

  it('numbers steps by their new places after a reorder, also of steps a component of the caller draws', async () => {
    const values = ref(['account', 'billing', 'review']);
    const Steps = defineComponent({
      setup: () => () => values.value.map((value) => h(Step, { key: value, value }, () => value)),
    });
    const wrapper = mount(
      { render: () => h(Group, { modelValue: 'review' }, () => h(List, null, () => h(Steps))) },
      { attachTo: document.body },
    );
    await settle();
    values.value = ['review', 'account', 'billing'];
    await settle();
    const steps = wrapper.findAll('[role="tab"]');
    expect(steps.map((step) => step.text())).toEqual(['1review', '2account', '3billing']);
    expect(steps.map((step) => step.attributes('data-status'))).toEqual(['active', 'pending', 'pending']);
    expect(steps.map((step) => step.element.nextElementSibling !== null)).toEqual([true, true, false]);
  });

  it('says which steps are completed', async () => {
    const wrapper = mountSteps(() => ['a', 'b', 'c'], 'b');
    await settle();
    expect(wrapper.findAll('[role="tab"]').map((step) => step.text().includes('Completed'))).toEqual([
      true,
      false,
      false,
    ]);
  });
});

describe('step panel', () => {
  function mountStepper() {
    return mount(Group, {
      props: { defaultValue: 'b' },
      slots: {
        default: () => [
          h(List, null, () => ['a', 'b', 'c'].map((value) => h(Step, { value }, () => value))),
          h(Panel, { value: 'b', class: 'body' }, () => 'Body B'),
        ],
      },
      attachTo: document.body,
    });
  }

  it('makes the active step the Tab stop', async () => {
    const wrapper = mountStepper();
    await settle();
    expect(wrapper.findAll('[role="tab"]').map((tab) => tab.attributes('tabindex'))).toEqual(['-1', '0', '-1']);
  });

  it('is the tab panel of its step and shows its focus', async () => {
    const wrapper = mountStepper();
    await settle();
    const step = wrapper.findAll('[role="tab"]')[1]!;
    const panel = wrapper.get('[role="tabpanel"]');
    expect(panel.attributes('aria-labelledby')).toBe(step.attributes('id'));
    expect(step.attributes('aria-controls')).toBe(panel.attributes('id'));
    expect(step.attributes('aria-current')).toBe('step');
    expect(panel.attributes('tabindex')).toBe('0');
    expect(panel.classes()).toEqual(expect.arrayContaining(['body', 'focus-visible:ring-2']));
  });

  it('stays the panel of its step with tabs standing between it and the stepper', async () => {
    const wrapper = mount(Group, {
      props: { defaultValue: 'a' },
      slots: {
        default: () => [
          h(List, null, () => h(Step, { value: 'a' }, () => 'a')),
          h(TabsGroup, { defaultValue: 'x' }, () =>
            h(TabsGroupPanel, { value: 'x' }, () => h(Panel, { value: 'a' }, () => 'Body A')),
          ),
        ],
      },
      attachTo: document.body,
    });
    await settle();
    const step = wrapper.get('[role="tab"]');
    const panel = wrapper.find(`[role="tabpanel"][aria-labelledby="${step.attributes('id')}"]`);
    expect(panel.exists()).toBe(true);
    expect(panel.text()).toBe('Body A');
    expect(panel.attributes('id')).toBe(step.attributes('aria-controls'));
  });

  it("takes a caller's tabindex and keeps the id its step names", async () => {
    const wrapper = mount(Group, {
      props: { defaultValue: 'a' },
      slots: {
        default: () => [
          h(List, null, () => h(Step, { value: 'a' }, () => 'a')),
          h(Panel, { value: 'a', id: 'mine', tabindex: '-1' }, () => 'Body A'),
        ],
      },
    });
    await settle();
    const panel = wrapper.get('[role="tabpanel"]');
    expect(panel.attributes('tabindex')).toBe('-1');
    expect(panel.attributes('id')).toBe(wrapper.get('[role="tab"]').attributes('aria-controls'));
  });
});

describe('late attributes', () => {
  it('reach the root and the step list when first bound after mount', async () => {
    const root = ref<Record<string, unknown>>({});
    const list = ref<Record<string, unknown>>({});
    const wrapper = mount(
      defineComponent({ setup: () => () => h(Group, root.value, () => h(List, list.value, () => [])) }),
    );
    await settle();
    root.value = { 'data-x': '1' };
    list.value = { 'data-y': '2' };
    await settle();
    expect(wrapper.get('[data-orientation]').attributes('data-x')).toBe('1');
    expect(wrapper.get('[role="tablist"]').attributes('data-y')).toBe('2');
  });
});
