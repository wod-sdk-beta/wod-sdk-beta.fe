import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, type Component } from 'vue';
import {
  SelectPicker,
  SelectPickerContent,
  SelectPickerItem,
  SelectPickerTrigger,
  SelectPickerValue,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const rows = Array.from({ length: 250 }, (_, index) => `Row ${String(index).padStart(3, '0')}`);

/** A searchable select over 250 rows, opened; returns the errors Vue reported while it ran. */
async function openSelect(): Promise<Array<string>> {
  const errors: Array<string> = [];
  mount(
    {
      render: () =>
        h(SelectPicker as Component, null, () => [
          h(SelectPickerTrigger, { 'aria-label': 'Row' }, () => h(SelectPickerValue)),
          h(SelectPickerContent, { isSearchable: true }, () =>
            rows.map((label) => h(SelectPickerItem, { key: label, value: label, label })),
          ),
        ]),
    },
    {
      attachTo: document.body,
      global: { config: { errorHandler: (error) => errors.push(String((error as Error)?.message ?? error)) } },
    },
  );
  document.querySelector<HTMLElement>('[aria-label=Row]')!.click();
  await settle();
  return errors;
}

async function search(text: string): Promise<void> {
  const input = document.querySelector<HTMLInputElement>('input[type=search]')!;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
}

const options = (): Array<HTMLElement> => [...document.querySelectorAll<HTMLElement>('[role=option]')];

describe('ListboxPicker active row while a search hides rows', () => {
  it('moves to the first remaining row when the search hides 240 leading rows, the active one included', async () => {
    const errors = await openSelect();
    expect(options()).toHaveLength(250);
    expect(options()[0]!.hasAttribute('data-active')).toBe(true);

    await search('Row 24');

    expect(errors).toEqual([]);
    expect(options().map((option) => option.textContent?.trim())).toEqual(
      Array.from({ length: 10 }, (_, index) => `Row 24${index}`),
    );
    const active = options().filter((option) => option.hasAttribute('data-active'));
    expect(active.map((option) => option.textContent?.trim())).toEqual(['Row 240']);
    expect(document.querySelector('[role=listbox]')!.getAttribute('aria-activedescendant')).toBe(active[0]!.id);
  });

  it('hides every row without an error and finds an active row again when the search widens', async () => {
    const errors = await openSelect();
    await search('no such row');
    expect(errors).toEqual([]);
    expect(options().map((option) => option.textContent?.trim())).toEqual(['No results']);

    await search('Row 1');
    expect(errors).toEqual([]);
    expect(options()).toHaveLength(100);
    const active = options().filter((option) => option.hasAttribute('data-active'));
    expect(active.map((option) => option.textContent?.trim())).toEqual(['Row 100']);
  });
});
