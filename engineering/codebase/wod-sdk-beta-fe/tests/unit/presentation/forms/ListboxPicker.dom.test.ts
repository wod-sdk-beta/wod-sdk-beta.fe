import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, type Component } from 'vue';
import { ListboxPicker, ListboxPickerGroup, ListboxPickerItem } from '@src/presentation/forms/listboxPicker';
import { SelectPicker } from '@src/presentation/forms/selectPicker';
import { settle } from '../../../support/Async';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const names = Array.from({ length: 40 }, (_, index) => `Row ${index}`);

const list = (): HTMLElement => document.querySelector<HTMLElement>('[role=listbox]')!;
const activeText = (owner: Element = list()): string | undefined =>
  document.getElementById(owner.getAttribute('aria-activedescendant')!)?.textContent?.trim();

async function press(target: Element, key: string): Promise<void> {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
}

describe('ListboxPicker highlight', () => {
  /** Counts how often the content of a row is drawn. */
  function counting(): { draws: () => number; draw: (label: string) => string } {
    let count = 0;
    return {
      draws: () => count,
      draw: (label) => {
        count += 1;
        return label;
      },
    };
  }

  it('redraws the two rows a move touches, not the whole list', async () => {
    const counter = counting();
    mount(
      {
        render: () =>
          h(ListboxPicker as Component, { 'aria-label': 'Rows' }, () =>
            names.map((name) => h(ListboxPickerItem, { key: name, value: name }, () => counter.draw(name))),
          ),
      },
      { attachTo: document.body },
    );
    await settle();
    const before = counter.draws();
    await press(list(), 'ArrowDown');
    expect(activeText()).toBe('Row 1');
    expect(counter.draws() - before).toBeLessThanOrEqual(2);
  });

  it.each([false, true])('redraws only those rows inside a picker panel, searchable %s', async (isSearchable) => {
    const counter = counting();
    mount(SelectPicker as Component, {
      props: { 'aria-label': 'Rows', isSearchable, options: names.map((name) => ({ value: name, label: name })) },
      slots: { option: ({ option }: { option: { label: string } }) => counter.draw(option.label) },
      attachTo: document.body,
    });
    document.querySelector<HTMLElement>('button[role=combobox]')!.click();
    await settle();
    const target = isSearchable ? document.querySelector('[role=dialog] input')! : list();
    const draws: Array<number> = [];
    for (let move = 0; move < 4; move += 1) {
      const before = counter.draws();
      await press(target, 'ArrowDown');
      draws.push(counter.draws() - before);
    }
    expect(activeText(target)).toBe('Row 4');
    // The least one: the positioner may still place the opened panel during a move, which draws it whole.
    expect(Math.min(...draws)).toBeLessThanOrEqual(2);
  });

  it('points at nothing once its rows are gone', async () => {
    const shown = ref(true);
    mount(
      {
        render: () =>
          h(ListboxPicker as Component, { 'aria-label': 'Rows' }, () =>
            shown.value ? h(ListboxPickerItem, { value: 'a' }, () => 'Alpha') : [],
          ),
      },
      { attachTo: document.body },
    );
    await settle();
    expect(activeText()).toBe('Alpha');
    shown.value = false;
    await settle();
    expect(list().hasAttribute('aria-activedescendant')).toBe(false);
  });
});

describe('ListboxPicker values', () => {
  const showList = (props: Record<string, unknown>): VueWrapper =>
    mount(ListboxPicker as Component, {
      props: { 'aria-label': 'Letter', ...props },
      slots: {
        default: () => [
          h(ListboxPickerItem, { value: null }, () => 'Any'),
          h(ListboxPickerItem, { value: 'z', searchText: 'zeta' }, () => 'Last'),
        ],
      },
      attachTo: document.body,
    });

  it('marks the row whose value is `null` while nothing else is picked', async () => {
    const wrapper = showList({ modelValue: null });
    expect(wrapper.findAll('[role=option]').map((row) => row.attributes('aria-selected'))).toEqual(['true', 'false']);
    await wrapper.setProps({ modelValue: 'z' });
    expect(wrapper.findAll('[role=option]').map((row) => row.attributes('aria-selected'))).toEqual(['false', 'true']);
  });

  it('finds a row by its search text when one is given', async () => {
    showList({ defaultValue: null });
    await settle();
    await press(list(), 'z');
    expect(activeText()).toBe('Last');
  });
});

describe('ListboxPicker in a form', () => {
  const ids = [{ id: 7 }, { id: 9 }];
  const formOf = (props: Record<string, unknown>): HTMLFormElement =>
    mount({
      render: () =>
        h('form', [
          h(ListboxPicker as Component, { name: 'row', 'aria-label': 'Rows', ...props }, () =>
            ids.map((value) => h(ListboxPickerItem as Component, { value }, () => `Row ${value.id}`)),
          ),
        ]),
    }).element as HTMLFormElement;
  const serializeValue = (value: { id: number }): string => String(value.id);

  it('submits the picked value as the owner writes it, and an empty one with nothing picked', () => {
    expect(new FormData(formOf({ defaultValue: ids[1], serializeValue })).getAll('row')).toEqual(['9']);
    expect(new FormData(formOf({ serializeValue })).getAll('row')).toEqual(['']);
  });

  it('submits each value of a set', () => {
    const form = formOf({ isMultiple: true, defaultValue: ids, serializeValue });
    expect(new FormData(form).getAll('row')).toEqual(['7', '9']);
  });
});

describe('ListboxPickerGroup', () => {
  it('shows and names itself after a heading that arrives later', async () => {
    const hasHeading = ref(false);
    const Owner = defineComponent({
      setup: () => () =>
        h(ListboxPicker as Component, { 'aria-label': 'Letters' }, () =>
          h(ListboxPickerGroup, null, {
            default: () => h(ListboxPickerItem, { value: 'a' }, () => 'Alpha'),
            ...(hasHeading.value ? { label: () => 'Vowels' } : {}),
          }),
        ),
    });
    const wrapper = mount(Owner, { attachTo: document.body });
    expect(wrapper.get('[role=group]').attributes('aria-labelledby')).toBeUndefined();
    hasHeading.value = true;
    await settle();
    const group = wrapper.get('[role=group]');
    expect(document.getElementById(group.attributes('aria-labelledby')!)?.textContent).toBe('Vowels');
  });
});
