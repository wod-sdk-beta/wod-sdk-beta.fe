import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { nextTick, type Component } from 'vue';
import type { PickerOption } from '@src/presentation/forms';
import { TransferPicker } from '@src/presentation/forms/transferPicker';

const options: ReadonlyArray<PickerOption<string>> = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Bravo', description: 'Second' },
  { value: 'c', label: 'Charlie', isDisabled: true },
  { value: 'd', label: 'Delta' },
  { value: 'e', label: 'Echo' },
];

function mountTransfer(props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(TransferPicker as unknown as Component, {
    props: { options, defaultValue: ['d'], ...props },
    attachTo: document.body,
  });
  return wrapper;
}

function panel(wrapper: VueWrapper, side: 'source' | 'target'): HTMLElement {
  return wrapper.get(`section[data-side=${side}]`).element as HTMLElement;
}

/** The option labels a list shows, skipping its empty-state row. */
function labels(wrapper: VueWrapper, side: 'source' | 'target'): Array<string> {
  return [...panel(wrapper, side).querySelectorAll('[role=option]')].flatMap((node) => {
    const label = node.querySelector('[data-option-text]')?.textContent?.trim();
    return label ? [label] : [];
  });
}

async function check(wrapper: VueWrapper, side: 'source' | 'target', label: string): Promise<void> {
  const option = [...panel(wrapper, side).querySelectorAll<HTMLElement>('[role=option]')].find((node) =>
    node.textContent?.includes(label),
  )!;
  option.click();
  await nextTick();
}

function moveButton(wrapper: VueWrapper, name: string): HTMLButtonElement {
  return wrapper.get<HTMLButtonElement>(`button[aria-label="${name}"]`).element;
}

async function press(wrapper: VueWrapper, name: string): Promise<void> {
  moveButton(wrapper, name).click();
  await nextTick();
}

function lastKeys(wrapper: VueWrapper): unknown {
  return wrapper.emitted('update:modelValue')?.at(-1)?.[0];
}

describe('TransferPicker', () => {
  it('lists what is left and what is picked, then moves the checked options across', async () => {
    const wrapper = mountTransfer();
    expect(labels(wrapper, 'source')).toEqual(['Alpha', 'Bravo', 'Charlie', 'Echo']);
    expect(labels(wrapper, 'target')).toEqual(['Delta']);
    const sourceList = panel(wrapper, 'source').querySelector('[role=listbox]')!;
    expect(document.getElementById(sourceList.getAttribute('aria-labelledby')!)?.textContent).toBe('Available');
    expect(moveButton(wrapper, 'Add checked').disabled).toBe(true);
    await check(wrapper, 'source', 'Bravo');
    await check(wrapper, 'source', 'Alpha');
    expect(panel(wrapper, 'source').textContent).toContain('2/4');
    await press(wrapper, 'Add checked');
    expect(lastKeys(wrapper)).toEqual(['d', 'a', 'b']);
    expect(labels(wrapper, 'source')).toEqual(['Charlie', 'Echo']);
    expect(labels(wrapper, 'target')).toEqual(['Delta', 'Alpha', 'Bravo']);
    expect(panel(wrapper, 'source').textContent).toContain('0/2');
  });

  it('moves every enabled option, and removes checked ones', async () => {
    const wrapper = mountTransfer();
    await press(wrapper, 'Add all');
    expect(lastKeys(wrapper)).toEqual(['d', 'a', 'b', 'e']);
    expect(labels(wrapper, 'source')).toEqual(['Charlie']);
    expect(moveButton(wrapper, 'Add all').disabled).toBe(true);
    await check(wrapper, 'target', 'Delta');
    await press(wrapper, 'Remove checked');
    expect(lastKeys(wrapper)).toEqual(['a', 'b', 'e']);
    await press(wrapper, 'Remove all');
    expect(lastKeys(wrapper)).toEqual([]);
  });

  it('keeps the focus on a move button that runs out, and disables it once the focus leaves', async () => {
    const wrapper = mountTransfer();
    const addAll = moveButton(wrapper, 'Add all');
    addAll.focus();
    await press(wrapper, 'Add all');
    expect(document.activeElement).toBe(addAll);
    expect(addAll.disabled).toBe(false);
    expect(addAll.getAttribute('aria-disabled')).toBe('true');
    await press(wrapper, 'Add all');
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);

    moveButton(wrapper, 'Remove all').focus();
    await nextTick();
    expect(addAll.disabled).toBe(true);
  });

  it('filters each list and moves only what the filter shows', async () => {
    const wrapper = mountTransfer({ isSearchable: true });
    await wrapper.get('section[data-side=source] input[type=search]').setValue('r');
    expect(labels(wrapper, 'source')).toEqual(['Bravo', 'Charlie']);
    await press(wrapper, 'Add all');
    expect(lastKeys(wrapper)).toEqual(['d', 'b']);
    await wrapper.get('section[data-side=source] input[type=search]').setValue('zzz');
    expect(panel(wrapper, 'source').textContent).toContain('No matches');
  });

  it('moves one option on double-click, ships hidden inputs and locks while disabled', async () => {
    const wrapper = mountTransfer({ name: 'members' });
    const echo = [...panel(wrapper, 'source').querySelectorAll<HTMLElement>('[role=option]')].find((node) =>
      node.textContent?.includes('Echo'),
    )!;
    echo.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await nextTick();
    expect(lastKeys(wrapper)).toEqual(['d', 'e']);
    expect(wrapper.findAll('input[type=hidden][name=members]').map((input) => input.attributes('value'))).toEqual([
      'd',
      'e',
    ]);
    const locked = mountTransfer({ isDisabled: true });
    expect(
      ['Add checked', 'Add all', 'Remove checked', 'Remove all'].every((name) => moveButton(locked, name).disabled),
    ).toBe(true);
  });

  it('submits object values as the caller writes them', async () => {
    const teams = [{ id: 1 }, { id: 2 }].map((value) => ({ value, label: `Team ${value.id}` }));
    const wrapper = mountTransfer({
      options: teams,
      defaultValue: [teams[1]!.value],
      serializeValue: (team: { id: number }) => String(team.id),
      name: 'team',
    });
    await press(wrapper, 'Add all');
    expect(wrapper.findAll('input[name=team]').map((input) => input.attributes('value'))).toEqual(['2', '1']);
  });
});
