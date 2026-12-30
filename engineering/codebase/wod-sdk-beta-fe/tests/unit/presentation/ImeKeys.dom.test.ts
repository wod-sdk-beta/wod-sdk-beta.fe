import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { DismissableLayer } from '@src/foundation/primitives';
import { AudioWaveformPreview } from '@src/presentation/display/audioWaveformPreview';
import { JsonEditor, JsonEditorMode } from '@src/presentation/forms';
import { ColorArea } from '@src/presentation/forms/colorArea';
import { ColorSliderInput } from '@src/presentation/forms/colorSliderInput';
import { ColorWheelInput } from '@src/presentation/forms/colorWheelInput';
import { KnobInput } from '@src/presentation/forms/knobInput';
import { PointInput } from '@src/presentation/forms/pointInput';
import { RangeSliderInput } from '@src/presentation/forms/rangeSliderInput';
import CellEditor from '@src/presentation/forms/dataGridEditor/CellEditor.vue';
import {
  CommandPaletteModal,
  CommandPaletteModalContent,
  CommandPaletteModalInput,
  CommandPaletteModalItem,
  CommandPaletteModalList,
} from '@src/presentation/overlays';
import { settle } from '../../support/Async';

/* The key that confirms an IME conversion: Safari sends it after the composition, with the IME's key code alone. */

const SafariConfirm = { keyCode: 229 } as KeyboardEventInit;

async function press(target: Element, key: string, init?: KeyboardEventInit): Promise<void> {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
  await settle();
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

describe('CellEditor', () => {
  it('keeps the edit on the Escape that drops a conversion', async () => {
    const onCancel = vi.fn();
    const wrapper = mount(CellEditor, { props: { modelValue: 'かな', label: 'Name', onCancel } });

    await press(wrapper.get('input').element, 'Escape', SafariConfirm);
    expect(onCancel).not.toHaveBeenCalled();
    await press(wrapper.get('input').element, 'Escape');
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe('JsonEditor text view', () => {
  it('keeps the typed text on the Escape that drops a conversion', async () => {
    const wrapper = mount(JsonEditor, { props: { defaultValue: {}, defaultMode: JsonEditorMode.Text } });
    const box = wrapper.get('textarea');
    await box.setValue('{"a":"かな"}');

    await press(box.element, 'Escape', SafariConfirm);
    expect(box.element.value).toBe('{"a":"かな"}');
    await press(box.element, 'Escape');
    expect(box.element.value).toBe('{}');
  });
});

describe('CommandPaletteModalInput', () => {
  it('picks no item on the Enter that confirms a conversion', async () => {
    const onSelect = vi.fn();
    mount(CommandPaletteModal, {
      props: { defaultOpen: true },
      slots: {
        default: () =>
          h(CommandPaletteModalContent, null, () => [
            h(CommandPaletteModalInput),
            h(CommandPaletteModalList, null, () =>
              h(CommandPaletteModalItem, { value: 'かな', onSelect }, () => 'かな'),
            ),
          ]),
      },
      attachTo: document.body,
    });
    await settle();
    const input = document.querySelector('input[role=combobox]')!;

    await press(input, 'Enter', SafariConfirm);
    expect(onSelect).not.toHaveBeenCalled();
    await press(input, 'Enter');
    expect(onSelect).toHaveBeenCalledOnce();
  });
});

describe('DismissableLayer', () => {
  it('stays on the Escape that drops a conversion', async () => {
    const onEscape = vi.fn();
    mount(DismissableLayer, { props: { onEscape }, slots: { default: () => h('input') }, attachTo: document.body });
    await settle();
    const input = document.querySelector('input')!;

    await press(input, 'Escape', SafariConfirm);
    expect(onEscape).not.toHaveBeenCalled();
    await press(input, 'Escape');
    expect(onEscape).toHaveBeenCalledOnce();
  });
});

/** The controls an arrow moves, each with the event that tells of the move. */
const arrowControls: ReadonlyArray<readonly [string, Component, Record<string, unknown>, string]> = [
  ['KnobInput', KnobInput as Component, { defaultValue: 0.5 }, 'update:modelValue'],
  ['ColorSliderInput', ColorSliderInput as Component, { defaultValue: 100 }, 'update:modelValue'],
  ['ColorWheelInput', ColorWheelInput as Component, { defaultValue: 100 }, 'update:modelValue'],
  ['ColorArea', ColorArea as Component, { defaultSaturation: 0.5 }, 'update:saturation'],
  ['RangeSliderInput', RangeSliderInput as Component, { defaultValue: [20, 60] }, 'update:modelValue'],
  ['PointInput', PointInput as Component, {}, 'update:modelValue'],
  ['AudioWaveformPreview', AudioWaveformPreview as Component, { peaks: [1, 1], onSeek: () => {} }, 'seek'],
];

describe.each(arrowControls)('%s', (_name, component, props, event) => {
  it('stays put on the arrow of a conversion', async () => {
    const wrapper = mount(component, { props, attachTo: document.body });
    await settle();
    const slider = document.querySelector('[role=slider]')!;

    await press(slider, 'ArrowRight', SafariConfirm);
    expect(wrapper.emitted(event)).toBeUndefined();
    await press(slider, 'ArrowRight');
    expect(wrapper.emitted(event)).toHaveLength(1);
  });
});
