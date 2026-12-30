import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { LoadingOverlay } from '@src/presentation/feedback';
import { settle } from '../../../support/Async';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

function trigger(): HTMLButtonElement {
  const button = document.createElement('button');
  button.textContent = 'Save';
  document.body.append(button);
  button.focus();
  return button;
}

describe('LoadingOverlay', () => {
  it('holds keyboard focus while it covers the page, then hands it back', async () => {
    const save = trigger();
    const wrapper = mount(LoadingOverlay, { props: { isOpen: true, label: 'Saving…' }, attachTo: document.body });
    await settle();
    const status = document.querySelector<HTMLElement>('[role=status][tabindex="-1"]')!;
    expect(status.textContent).toContain('Saving…');
    expect(document.activeElement).toBe(status);
    status.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    await settle();
    expect(document.activeElement).not.toBe(save);
    await wrapper.setProps({ isOpen: false });
    await settle();
    status.dispatchEvent(new Event('animationend'));
    await vi.waitFor(() => expect(document.activeElement).toBe(save));
  });

  it('blurs what an inline scrim covers only with `isBlurred`', () => {
    const scrim = (isBlurred: boolean) => {
      const wrapper = mount(LoadingOverlay, { props: { isInline: true, isBlurred } });
      return wrapper.get('[role=status]').classes();
    };
    expect(scrim(true)).toContain('surface-blur-sm');
    expect(scrim(false)).not.toContain('surface-blur-sm');
  });

  it('leaves focus alone when it only covers a region', async () => {
    const save = trigger();
    mount(LoadingOverlay, { props: { isOpen: true, isInline: true }, attachTo: document.body });
    await settle();
    expect(document.activeElement).toBe(save);
    expect(document.querySelector('[role=status]')?.hasAttribute('tabindex')).toBe(false);
  });
});
