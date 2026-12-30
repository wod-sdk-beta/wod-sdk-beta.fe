import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { KnobButton, KnobTone, KnobTrackTone, type KnobButtonProps } from '@src/presentation/actions';
import { FormControlKey, type FormControlContextValue } from '@src/foundation/primitives';
import { Align, CoarseHitArea } from '@src/foundation/styles';

function mountKnob(props: Partial<KnobButtonProps> = {}, attrs: Record<string, unknown> = {}) {
  return mount(KnobButton, {
    props: { knobSide: Align.Start, ...props },
    attrs,
    slots: { default: () => 'Next run 2 h', knob: () => h('svg', { 'data-icon': '' }) },
    attachTo: document.body,
  });
}

describe('KnobButton', () => {
  it('rests the knob at the start or the end of its track, with the words on the other side', () => {
    const start = mountKnob();
    expect(start.attributes('data-knob-side')).toBe(Align.Start);
    expect(start.get('[data-knob]').classes()).toContain('start-[3px]');
    expect(start.get('[data-knob-words]').classes()).toContain('ps-[46px]');

    const end = mountKnob({ knobSide: Align.End });
    expect(end.attributes('data-knob-side')).toBe(Align.End);
    expect(end.get('[data-knob]').classes()).toContain('start-[calc(100%-37px)]');
    expect(end.get('[data-knob-words]').classes()).toContain('pe-[46px]');
  });

  it('is a native button the keyboard reaches and activates, and emits its press', async () => {
    const wrapper = mountKnob();
    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.attributes('tabindex')).toBeUndefined();
    (wrapper.element as HTMLButtonElement).focus();
    expect(document.activeElement).toBe(wrapper.element);

    // Enter and Space reach a native button as a click.
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toHaveLength(1);
  });

  it('blocks the press while disabled and marks the control so', async () => {
    const wrapper = mountKnob({ isDisabled: true });
    expect(wrapper.attributes('disabled')).toBeDefined();
    expect(wrapper.attributes('data-disabled')).toBe('');
    expect(mountKnob().attributes('data-disabled')).toBeUndefined();
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toBeUndefined();
  });

  it('spins the knob in place of its icon and says busy while loading, keeping the focus', async () => {
    const wrapper = mountKnob({ isLoading: true });
    expect(wrapper.attributes('aria-busy')).toBe('true');
    expect(wrapper.attributes('aria-disabled')).toBe('true');
    expect(wrapper.find('[data-knob-spinner]').exists()).toBe(true);
    expect(wrapper.find('[data-knob] [data-icon]').exists()).toBe(false);
    expect(wrapper.attributes('disabled')).toBeUndefined();
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toBeUndefined();

    const idle = mountKnob();
    expect(idle.attributes('aria-busy')).toBeUndefined();
    expect(idle.attributes('aria-disabled')).toBeUndefined();
    expect(idle.find('[data-knob] [data-icon]').exists()).toBe(true);
  });

  it('is no button while read-only: no tab stop, no type, no press', async () => {
    const wrapper = mountKnob({ isReadOnly: true });
    expect(wrapper.element.tagName).toBe('DIV');
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.attributes('type')).toBeUndefined();
    expect(wrapper.attributes('disabled')).toBeUndefined();
    expect(wrapper.attributes('tabindex')).toBeUndefined();
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toBeUndefined();
  });

  it('takes its 44px target under a coarse pointer from the shared hit area, over a 42px track', () => {
    const classes = mountKnob().classes();
    expect(classes).toEqual(expect.arrayContaining(CoarseHitArea.After.split(' ')));
    expect(classes).toEqual(expect.arrayContaining(['relative', 'h-[42px]']));
  });

  it('names the track and knob tones it draws', () => {
    for (const knobTone of Object.values(KnobTone)) {
      const wrapper = mountKnob({ tone: KnobTrackTone.On, knobTone });
      expect(wrapper.attributes('data-track-tone')).toBe(KnobTrackTone.On);
      expect(wrapper.get('[data-knob]').attributes('data-knob-tone')).toBe(knobTone);
    }
    const rest = mountKnob();
    expect(rest.attributes('data-track-tone')).toBe(KnobTrackTone.Neutral);
    expect(rest.get('[data-knob]').attributes('data-knob-tone')).toBe(KnobTone.Outline);
  });

  it('describes a control a label names by its words, after the caller description', () => {
    const wrapper = mountKnob({}, { 'aria-label': 'Collect now', 'aria-describedby': 'hint' });
    const words = wrapper.get('[data-knob-words]').attributes('id');
    expect(words).toBeTruthy();
    expect(wrapper.attributes('aria-describedby')).toBe(`hint ${words}`);
    expect(mountKnob().attributes('aria-describedby')).toBeUndefined();

    const labelled = mountKnob({}, { 'aria-labelledby': 'heading' });
    expect(labelled.attributes('aria-describedby')).toBe(labelled.get('[data-knob-words]').attributes('id'));
  });

  it('keeps its name while read-only: a named track is a group, a bare one stays plain text', () => {
    expect(mountKnob({ isReadOnly: true }, { 'aria-label': 'Collection' }).attributes('role')).toBe('group');
    expect(mountKnob({ isReadOnly: true }, { 'aria-labelledby': 'heading' }).attributes('role')).toBe('group');
    expect(mountKnob({ isReadOnly: true }).attributes('role')).toBeUndefined();
    expect(mountKnob({}, { 'aria-label': 'Collection' }).attributes('role')).toBeUndefined();
  });

  it('follows the disabled state of an enclosing field unless it sets its own', () => {
    const field = { isDisabled: true } as FormControlContextValue;
    const inField = (props: Partial<KnobButtonProps>) =>
      mount(KnobButton, {
        props: { knobSide: Align.Start, ...props },
        global: { provide: { [FormControlKey as symbol]: field } },
      });
    expect(inField({}).attributes('disabled')).toBeDefined();
    expect(inField({}).attributes('data-disabled')).toBe('');
    expect(inField({ isDisabled: false }).attributes('disabled')).toBeUndefined();
  });

  it('merges the caller class over its own and exposes the element', () => {
    const wrapper = mountKnob({}, { class: 'w-auto' });
    expect(wrapper.classes()).toContain('w-auto');
    expect(wrapper.classes()).not.toContain('w-full');
    expect((wrapper.vm as unknown as { el: HTMLElement | null }).el).toBe(wrapper.element);
  });
});
