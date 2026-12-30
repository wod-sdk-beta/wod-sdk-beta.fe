import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { Alert, Banner } from '@src/presentation/feedback';
import { canEmulateCoarsePointer, useCoarsePointer, useFinePointer } from '../../../support/CoarsePointer';
import { reachOf } from '../../../support/TouchReach';
import '@src/index.css';

/* The close button of an alert and a banner: it keeps its box, and a finger's tap reaches 44px around it. */

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function closeButton(component: Component): HTMLButtonElement {
  wrapper = mount(
    { render: () => h('div', { style: 'width: 360px; padding: 48px 8px' }, [h(component, { onClose: () => {} })]) },
    { attachTo: document.body },
  );
  return document.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!;
}

const sizeOf = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect();
  return [Math.round(rect.width), Math.round(rect.height)];
};

const Buttons: ReadonlyArray<[string, Component, number]> = [
  ['Alert', Alert, 24],
  ['Banner', Banner, 28],
];

describe('close button under a fine pointer', () => {
  it.each(Buttons)('%s keeps its box', (_name, component, box) => {
    expect(sizeOf(closeButton(component))).toEqual([box, box]);
  });
});

describe.skipIf(!canEmulateCoarsePointer)('close button under a coarse pointer', () => {
  beforeEach(async () => {
    await useCoarsePointer();
  });
  afterEach(async () => {
    await useFinePointer();
  });

  it.each(Buttons)('%s reaches 44 x 44px around the same box', (_name, component, box) => {
    const button = closeButton(component);
    expect(sizeOf(button)).toEqual([box, box]);
    const reach = reachOf(button);
    expect(reach.width).toBeGreaterThanOrEqual(43.5);
    expect(reach.height).toBeGreaterThanOrEqual(43.5);
  });
});
