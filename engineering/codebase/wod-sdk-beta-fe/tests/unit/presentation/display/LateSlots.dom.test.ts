import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref, type Component } from 'vue';
import {
  ChatBubbleCard,
  CommentThreadGroupItem,
  FeatureCard,
  NotificationCenterGroupItem,
  OnboardingChecklistCardTask,
  StatCard,
  StepperGroup,
  StepperGroupStep,
  ThreadView,
  TimelineItem,
} from '@src/presentation/display';

const Step = defineComponent({
  inheritAttrs: false,
  setup:
    (_props, { attrs, slots }) =>
    () =>
      h(StepperGroup, () => h(StepperGroupStep, { value: 'a', ...attrs }, slots)),
});

/* A parent's `<template v-if #name>` adds the slot after mount; the part around it must follow. */
const cases: ReadonlyArray<readonly [string, Component, string, Record<string, unknown>]> = [
  ['StepperGroupStep', Step, 'description', {}],
  ['OnboardingChecklistCardTask', OnboardingChecklistCardTask, 'description', { label: 'One' }],
  ['OnboardingChecklistCardTask', OnboardingChecklistCardTask, 'actions', { label: 'One' }],
  ['ThreadView', ThreadView, 'subtitle', {}],
  ['ChatBubbleCard', ChatBubbleCard, 'author', {}],
  ['ChatBubbleCard', ChatBubbleCard, 'timestamp', {}],
  ['CommentThreadGroupItem', CommentThreadGroupItem, 'timestamp', { author: 'Ada' }],
  ['StatCard', StatCard, 'helper', { label: 'Errors', value: 2 }],
  ['FeatureCard', FeatureCard, 'description', { title: 'Fast' }],
  ['TimelineItem', TimelineItem, 'preview', {}],
  ['NotificationCenterGroupItem', NotificationCenterGroupItem, 'actions', { title: 'Built' }],
];

describe('a slot that comes and goes after mount', () => {
  it.each(cases)('is drawn and dropped by %s (%#)', async (_name, component, slot, props) => {
    const isFilled = ref(false);
    const wrapper = mount(
      defineComponent({ setup: () => () => h(component, props, isFilled.value ? { [slot]: () => 'Late part' } : {}) }),
    );
    const empty = wrapper.html();
    isFilled.value = true;
    await nextTick();
    expect(wrapper.text()).toContain('Late part');
    isFilled.value = false;
    await nextTick();
    expect(wrapper.html()).toBe(empty);
  });
});
