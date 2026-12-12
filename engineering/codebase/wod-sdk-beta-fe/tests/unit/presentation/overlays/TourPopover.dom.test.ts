import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref, shallowRef } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Popover, PopoverContent, PopoverTrigger, TourPopover, type TourPopoverStep } from '@src/presentation/overlays';

const wrappers: VueWrapper[] = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.innerHTML = '';
});

const steps: readonly TourPopoverStep[] = [
  { target: '#anchor', title: 'First', body: 'Body one.' },
  { target: '#anchor', title: 'Second' },
];

function addAnchor(): HTMLElement {
  const anchor = document.body.appendChild(document.createElement('button'));
  anchor.id = 'anchor';
  anchor.getBoundingClientRect = () => ({ top: 100, left: 200, width: 40, height: 20 }) as DOMRect;
  return anchor;
}

async function frames(count = 1): Promise<void> {
  for (let index = 0; index < count; index++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await nextTick();
  }
}

function openTour(props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount({ render: () => h(TourPopover, { steps, defaultOpen: true, ...props }) });
  wrappers.push(wrapper);
  return wrapper;
}

const panel = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-tour-popover]');
const buttonNamed = (name: string): HTMLButtonElement | undefined =>
  [...document.body.querySelectorAll('button')].find((button) => button.textContent?.trim() === name);

describe('TourPopover — scroll and resize', () => {
  it('scrolls the target into view and takes focus once per step, not on every scroll or resize', async () => {
    const anchor = addAnchor();
    const scrollIntoView = vi.fn();
    anchor.scrollIntoView = scrollIntoView;
    const bystander = document.body.appendChild(document.createElement('input'));
    openTour();
    await frames(3);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(panel());

    bystander.focus();
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('scroll'));
    await frames(3);

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(bystander);
  });

  it('keeps the spotlight on the target while the page scrolls or resizes', async () => {
    const anchor = addAnchor();
    openTour();
    await frames(3);
    const highlight = (): HTMLElement => document.body.querySelector<HTMLElement>('[class*="border-primary"]')!;
    expect(highlight().style.top).toBe('92px');

    anchor.getBoundingClientRect = () => ({ top: 60, left: 200, width: 40, height: 20 }) as DOMRect;
    window.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(highlight().style.top).toBe('52px');
  });

  it('scrolls the new target into view when the step changes', async () => {
    const anchor = addAnchor();
    const scrollIntoView = vi.fn();
    anchor.scrollIntoView = scrollIntoView;
    openTour();
    await frames(3);
    buttonNamed('Next')!.click();
    await frames(3);
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });
});

describe('TourPopover — steps re-rendered by the parent', () => {
  it('does not scroll or take focus again when a re-render hands over an equal fresh steps array', async () => {
    const anchor = addAnchor();
    const scrollIntoView = vi.fn();
    anchor.scrollIntoView = scrollIntoView;
    const bystander = document.body.appendChild(document.createElement('input'));
    const current = shallowRef<readonly TourPopoverStep[]>(steps);
    const wrapper = mount({ render: () => h(TourPopover, { steps: current.value, defaultOpen: true }) });
    wrappers.push(wrapper);
    await frames(3);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    bystander.focus();

    current.value = steps.map((entry) => ({ ...entry }));
    await frames(3);

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(bystander);
  });

  it('reads the new target after a re-render changed it at the same index', async () => {
    const first = addAnchor();
    const second = document.body.appendChild(document.createElement('button'));
    second.id = 'second';
    second.getBoundingClientRect = () => ({ top: 300, left: 10, width: 40, height: 20 }) as DOMRect;
    const current = shallowRef<readonly TourPopoverStep[]>([{ target: '#anchor', title: 'One' }]);
    wrappers.push(mount({ render: () => h(TourPopover, { steps: current.value, defaultOpen: true }) }));
    await frames(3);
    const highlight = (): HTMLElement => document.body.querySelector<HTMLElement>('[class*="border-primary"]')!;
    expect(highlight().style.top).toBe('92px');

    current.value = [{ target: '#second', title: 'One' }];
    await frames(3);
    window.dispatchEvent(new Event('resize'));
    await nextTick();
    expect(highlight().style.top).toBe('292px');
    expect(first.isConnected).toBe(true);
  });
});

describe('TourPopover — target that never resolves', () => {
  it('shows the panel centred, without a spotlight, once the target is given up on', async () => {
    openTour({ steps: [{ target: '#missing', title: 'Lost', body: 'No target.' }] });
    await frames(16);

    expect(panel()).not.toBeNull();
    expect(panel()!.textContent).toContain('Lost');
    expect(panel()!.style.left).toBe(`${(window.innerWidth - 288) / 2}px`);
    expect(document.body.querySelector('[class*="bg-shade-55"]')).toBeNull();
  });

  it('keeps the panel, centred and without a spotlight, when the target is removed after the step settled', async () => {
    const anchor = addAnchor();
    openTour();
    await frames(3);
    expect(document.body.querySelector('[class*="bg-shade-55"]')).not.toBeNull();

    anchor.remove();
    window.dispatchEvent(new Event('scroll'));
    await nextTick();

    expect(panel()).not.toBeNull();
    expect(panel()!.style.left).toBe(`${(window.innerWidth - 288) / 2}px`);
    expect(document.body.querySelector('[class*="bg-shade-55"]')).toBeNull();
  });

  it('does not hold Next behind a task whose target is missing', async () => {
    openTour({ steps: [{ target: '#missing', title: 'Lost', completeOn: 'target-click' as const }] });
    await frames(16);
    expect(buttonNamed('Done')!.disabled).toBe(false);
  });
});

describe('TourPopover — Escape', () => {
  it('closes the tour and emits skip when it is the top layer', async () => {
    addAnchor();
    const onSkip = vi.fn();
    openTour({ onSkip });
    await frames(3);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();

    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('leaves the tour open while Escape closes a popover opened on top of it', async () => {
    addAnchor();
    const onSkip = vi.fn();
    openTour({ onSkip });
    await frames(3);
    const open = ref(false);
    wrappers.push(
      mount(
        {
          render: () =>
            h(Popover, { open: open.value, 'onUpdate:open': (value: boolean) => (open.value = value) }, () => [
              h(PopoverTrigger, null, () => 'More'),
              h(PopoverContent, null, () => 'Popover body'),
            ]),
        },
        { attachTo: document.body },
      ),
    );
    open.value = true;
    await frames(2);
    expect(document.body.textContent).toContain('Popover body');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await frames(1);

    expect(open.value).toBe(false);
    expect(onSkip).not.toHaveBeenCalled();
    expect(panel()).not.toBeNull();
  });
});

describe('TourPopover — labels', () => {
  it('speaks English by default', async () => {
    addAnchor();
    openTour();
    await frames(3);
    expect(buttonNamed('Skip')).toBeDefined();
    expect(buttonNamed('Next')).toBeDefined();
    expect(document.body.querySelector('[role=status]')?.textContent).toBe('Step 1 of 2: First');
    buttonNamed('Next')!.click();
    await frames(2);
    expect(buttonNamed('Back')).toBeDefined();
    expect(buttonNamed('Done')).toBeDefined();
  });

  it('takes every label as a prop', async () => {
    addAnchor();
    openTour({
      nextLabel: 'Weiter',
      doneLabel: 'Fertig',
      skipLabel: 'Überspringen',
      backLabel: 'Zurück',
      stepLabel: 'Schritt {current} von {total}: {title}',
    });
    await frames(3);
    expect(buttonNamed('Weiter')).toBeDefined();
    expect(buttonNamed('Überspringen')).toBeDefined();
    expect(document.body.querySelector('[role=status]')?.textContent).toBe('Schritt 1 von 2: First');
    buttonNamed('Weiter')!.click();
    await frames(2);
    expect(buttonNamed('Zurück')).toBeDefined();
    expect(buttonNamed('Fertig')).toBeDefined();
  });
});

describe('TourPopover — styling', () => {
  it('styles the scrim, highlight and panel with named tokens and no stylesheet classes', async () => {
    addAnchor();
    openTour();
    await frames(3);

    const scrim = document.body.querySelector<HTMLElement>('[class*="bg-shade-55"]');
    expect(scrim?.className).toContain('fixed');
    expect(scrim?.className).toContain('z-overlay');
    expect(document.body.querySelector('[class*="border-primary"]')?.className).toContain('z-overlay');
    expect(panel()!.className).toContain('z-popover');
    expect(document.body.innerHTML).not.toMatch(/tour-popover-/);
  });
});
