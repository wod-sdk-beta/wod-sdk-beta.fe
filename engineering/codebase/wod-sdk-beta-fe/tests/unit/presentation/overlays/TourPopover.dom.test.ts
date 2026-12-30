import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref, shallowRef } from 'vue';
import { mount } from '@vue/test-utils';
import { Side } from '@src/foundation/styles';
import { Popover, PopoverContent, PopoverTrigger, TourPopover, type TourPopoverStep } from '@src/presentation/overlays';

const steps: ReadonlyArray<TourPopoverStep> = [
  { target: '#anchor', title: 'First', description: 'Body one.' },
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

function openTour(props: Record<string, unknown> = {}): void {
  mount({ render: () => h(TourPopover, { steps, defaultOpen: true, ...props }) });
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
    const current = shallowRef<ReadonlyArray<TourPopoverStep>>(steps);
    mount({ render: () => h(TourPopover, { steps: current.value, defaultOpen: true }) });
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
    const current = shallowRef<ReadonlyArray<TourPopoverStep>>([{ target: '#anchor', title: 'One' }]);
    mount({ render: () => h(TourPopover, { steps: current.value, defaultOpen: true }) });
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
    openTour({ steps: [{ target: '#missing', title: 'Lost', description: 'No target.' }] });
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
    const onComplete = vi.fn();
    openTour({ steps: [{ target: '#missing', title: 'Lost', isCompletedByTargetClick: true }], onComplete });
    await frames(16);
    expect(buttonNamed('Done')!.disabled).toBe(false);

    buttonNamed('Done')!.click();
    await nextTick();
    expect(onComplete).toHaveBeenCalledTimes(1);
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
    mount(
      {
        render: () =>
          h(Popover, { open: open.value, 'onUpdate:open': (value: boolean) => (open.value = value) }, () => [
            h(PopoverTrigger, null, () => 'More'),
            h(PopoverContent, null, () => 'Popover body'),
          ]),
      },
      { attachTo: document.body },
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

describe('TourPopover — exit', () => {
  it('leaves the document within a few frames of closing when nothing animates', async () => {
    addAnchor();
    openTour();
    await frames(3);

    buttonNamed('Skip')!.click();
    await frames(5);

    expect(panel()).toBeNull();
    expect(document.body.querySelector('[class*="bg-shade-55"]')).toBeNull();
    expect(document.body.querySelector('[role=status]')).toBeNull();
  });
});

describe('TourPopover — rich steps', () => {
  it('hands the step to the description slot, which describes the panel', async () => {
    addAnchor();
    mount({
      render: () =>
        h(
          TourPopover,
          { steps, defaultOpen: true },
          {
            description: ({ step, index }: { step: TourPopoverStep; index: number }) =>
              h('a', { href: '#help' }, `${index}: read about ${step.title}`),
          },
        ),
    });
    await frames(3);

    const describedBy = panel()!.getAttribute('aria-describedby')!;
    expect(document.getElementById(describedBy)!.querySelector('a')!.textContent).toBe('0: read about First');
    expect(panel()!.textContent).not.toContain('Body one.');

    buttonNamed('Next')!.click();
    await frames(3);
    expect(panel()!.textContent).toContain('1: read about Second');
  });
});

describe('TourPopover — plain steps', () => {
  it('describes the panel with the plain text of the step', async () => {
    addAnchor();
    openTour();
    await frames(3);

    const describedBy = panel()!.getAttribute('aria-describedby')!;
    expect(document.getElementById(describedBy)!.textContent!.trim()).toBe('Body one.');
  });

  it('sits on the side of the target that the step names', async () => {
    addAnchor();
    openTour({ steps: [{ target: '#anchor', title: 'Beside', side: Side.Right }] });
    await frames(3);

    // The anchor ends at x 240, and the panel keeps 12px from it.
    expect(panel()!.style.left).toBe('252px');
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
      prevLabel: 'Zurück',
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

describe('TourPopover — attributes', () => {
  it('puts the caller class and attributes on the panel, beside its own', async () => {
    addAnchor();
    openTour({ class: 'w-96 tour-wide', 'data-testid': 'intro-tour', 'aria-describedby': 'own-help' });
    await frames(3);

    expect(panel()!.getAttribute('data-testid')).toBe('intro-tour');
    expect(panel()!.classList).toContain('tour-wide');
    // The caller's width replaces the panel's: the classes merge, they do not pile up.
    expect(panel()!.classList).toContain('w-96');
    expect(panel()!.classList).not.toContain('w-72');
    expect(panel()!.getAttribute('role')).toBe('dialog');
    expect(panel()!.getAttribute('aria-describedby')).toBe('own-help');
    expect(document.querySelectorAll('[data-testid=intro-tour]')).toHaveLength(1);
  });
});

describe('TourPopover — open state', () => {
  /*
   * `open` is an optional boolean, and Vue reads an absent one as `false` unless its default is `undefined`.
   * Only a mount that passes no `open` at all shows that: the tour would then never open.
   */
  it('opens through `defaultOpen` with no `open` passed', async () => {
    addAnchor();
    openTour();
    await frames(3);
    expect(panel()!.textContent).toContain('First');
  });

  it('stays closed when neither `open` nor `defaultOpen` is passed', async () => {
    addAnchor();
    mount({ render: () => h(TourPopover, { steps }) });
    await frames(3);
    expect(panel()).toBeNull();
  });

  it('opens on a controlled `open`', async () => {
    addAnchor();
    mount({ render: () => h(TourPopover, { steps, open: true }) });
    await frames(3);
    expect(panel()!.textContent).toContain('First');
  });
});

describe('TourPopover — tasks', () => {
  it('holds Done until the reader clicks the target', async () => {
    const anchor = addAnchor();
    openTour({
      steps: [{ target: '#anchor', title: 'Choose', isCompletedByTargetClick: true, taskHint: 'Choose this control.' }],
    });
    await frames();
    expect(buttonNamed('Done')!.disabled).toBe(true);

    anchor.click();
    await nextTick();
    expect(buttonNamed('Done')!.disabled).toBe(false);
  });

  it('finds a task target that mounts after the tour opens', async () => {
    openTour({ steps: [{ target: '#late-target', title: 'Delayed', isCompletedByTargetClick: true }] });
    await frames();
    const target = document.body.appendChild(document.createElement('button'));
    target.id = 'late-target';
    await frames(2);
    expect(panel()!.textContent).toContain('Delayed');

    target.click();
    await nextTick();
    expect(buttonNamed('Done')!.disabled).toBe(false);
  });

  it('moves focus through a task and restores it when closing without an animation event', async () => {
    const opener = document.body.appendChild(document.createElement('button'));
    opener.focus();
    const anchor = addAnchor();
    const open = ref(true);
    mount({
      render: () =>
        h(TourPopover, {
          steps: [{ target: '#anchor', title: 'Task', isCompletedByTargetClick: true }],
          open: open.value,
          'onUpdate:open': (value: boolean) => (open.value = value),
        }),
    });
    await frames();
    expect(document.activeElement).toBe(anchor);

    anchor.click();
    await nextTick();
    const done = buttonNamed('Done')!;
    expect(document.activeElement).toBe(done);

    done.click();
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(opener);
    await vi.waitFor(() => expect(panel()).toBeNull());
  });
});

describe('TourPopover — narrow viewport', () => {
  it('clamps the panel inside a 320px viewport', async () => {
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(320);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(640);
    addAnchor().getBoundingClientRect = () =>
      ({ top: 100, left: 290, right: 310, bottom: 120, width: 20, height: 20 }) as DOMRect;
    openTour();
    await frames();
    expect(panel()!.style.left).toBe('20px');
  });
});
