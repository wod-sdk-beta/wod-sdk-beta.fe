import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { Popover, PopoverContent, PopoverTrigger } from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

beforeEach(() => {
  // happy-dom lays nothing out, so FocusScope would treat every control as hidden and focus nothing.
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

async function openFrom(content: Record<string, unknown>): Promise<HTMLButtonElement> {
  const wrapper = mount(Popover, {
    slots: {
      default: () => [
        h(PopoverTrigger, null, () => 'Open'),
        h(PopoverContent, content, () => h('button', { 'data-first': '' }, 'First')),
      ],
    },
    attachTo: document.body,
  });
  const trigger = wrapper.get('button').element;
  trigger.focus();
  trigger.click();
  await settle();
  expect(document.querySelector('[role=dialog]')).not.toBeNull();
  return trigger;
}

describe('PopoverContent focus', () => {
  it('moves focus to its first control when it opens', async () => {
    await openFrom({});
    expect(document.activeElement).toBe(document.querySelector('[data-first]'));
  });

  it('leaves focus on the trigger when canAutoFocus is false', async () => {
    const trigger = await openFrom({ canAutoFocus: false });
    expect(document.activeElement).toBe(trigger);
  });

  it('takes focus again when it reopens during its exit', async () => {
    const trigger = await openFrom({});
    trigger.focus();
    trigger.click();
    await nextTick();
    const panel = document.querySelector('[role=dialog]')!;
    expect(panel.getAttribute('data-state')).toBe('closed');
    trigger.click();
    await settle();
    expect(document.querySelector('[role=dialog]')).toBe(panel);
    expect(panel.getAttribute('data-state')).toBe('open');
    expect(panel.contains(document.activeElement)).toBe(true);
  });
});

describe('PopoverContent surface', () => {
  it('draws no surface, width or padding when bare', async () => {
    await openFrom({ isBare: true, class: 'mine' });
    const bare = document.querySelector('[role=dialog]')!.className;
    expect(bare).toContain('mine');
    for (const name of ['bg-popover', 'border', 'shadow-lg', 'w-72', 'p-4'])
      expect(bare.split(' ')).not.toContain(name);
  });

  it('lets a caller width replace its own', async () => {
    mount(Popover, {
      props: { defaultOpen: true },
      slots: { default: () => h(PopoverContent, { class: 'w-96' }) },
      attachTo: document.body,
    });
    await settle();
    const panel = document.querySelector('[role=dialog]')!;
    expect(panel.className.split(' ')).toContain('w-96');
    expect(panel.className.split(' ')).not.toContain('w-72');
  });
});
