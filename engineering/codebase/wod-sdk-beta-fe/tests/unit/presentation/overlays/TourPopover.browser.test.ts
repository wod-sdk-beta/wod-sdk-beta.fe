import { afterEach, describe, expect, it } from 'vitest';
import { h, ref } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Layer, Side } from '@src/foundation/styles';
import { TourPopover } from '@src/presentation/overlays';
import '@src/index.css';

/*
 * Real layout and real smooth scrolling: a tour pointed at an element far down a tall page scrolls it into view
 * once, then lets the reader scroll away and keep focus where they put it.
 */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  window.scrollTo(0, 0);
});

const panel = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-tour-popover]');
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function buildPage(): { readonly input: HTMLInputElement; readonly target: HTMLButtonElement } {
  const input = document.body.appendChild(document.createElement('input'));
  document.body.appendChild(Object.assign(document.createElement('div'), { style: 'height: 3000px' }));
  const target = document.body.appendChild(document.createElement('button'));
  target.id = 'far-target';
  target.textContent = 'Far target';
  document.body.appendChild(Object.assign(document.createElement('div'), { style: 'height: 400px' }));
  return { input, target };
}

function openTour(): void {
  wrapper = mount({
    render: () =>
      h(TourPopover, {
        steps: [{ target: '#far-target', title: 'Far', description: 'Down here.' }],
        defaultOpen: true,
      }),
  });
}

describe('TourPopover in a real browser', () => {
  it('scrolls to the target once, then lets the reader scroll away and keep focus', async () => {
    const { input } = buildPage();
    openTour();
    await expect.poll(() => window.scrollY, { timeout: 4000 }).toBeGreaterThan(1000);
    await expect.poll(panel).not.toBeNull();
    await sleep(700);

    input.focus();
    window.scrollTo({ top: 0, behavior: 'instant' });
    await sleep(900);

    expect(window.scrollY).toBe(0);
    expect(document.activeElement).toBe(input);
  });

  it('draws the scrim and highlight under the panel from the layer tokens', async () => {
    buildPage();
    openTour();
    await expect.poll(panel).not.toBeNull();
    await sleep(700);

    const scrim = document.querySelector<HTMLElement>('[class*="bg-shade-55"]')!;
    const highlight = document.querySelector<HTMLElement>('[class*="border-primary"]')!;
    expect(getComputedStyle(scrim).position).toBe('fixed');
    expect(getComputedStyle(scrim).zIndex).toBe('60');
    expect(getComputedStyle(highlight).zIndex).toBe('60');
    expect(getComputedStyle(highlight).pointerEvents).toBe('none');
    expect(getComputedStyle(panel()!).zIndex).toBe(String(Layer.Popover));
    expect(Layer.Popover).toBeGreaterThan(Layer.Overlay);
    expect(getComputedStyle(panel()!).position).toBe('fixed');
  });

  it('lets an exit longer than a quarter second finish before the panel leaves', async () => {
    buildPage();
    const isOpen = ref(true);
    wrapper = mount({
      render: () => h(TourPopover, { steps: [{ target: '#far-target', title: 'Far' }], open: isOpen.value }),
    });
    await expect.poll(panel).not.toBeNull();
    await sleep(700);
    panel()!.style.setProperty('--animate-pop-out', 'pop-out 600ms ease-out');

    isOpen.value = false;
    await sleep(350);
    expect(panel()).not.toBeNull();
    await expect.poll(panel).toBeNull();
  });

  it('keeps the panel on screen beside a target that fills the viewport', async () => {
    const target = document.body.appendChild(document.createElement('div'));
    target.id = 'wide-target';
    target.style.cssText = 'position: fixed; inset: 0';
    wrapper = mount({
      render: () =>
        h(TourPopover, { steps: [{ target: '#wide-target', title: 'All of it', side: Side.Right }], open: true }),
    });
    await expect.poll(panel).not.toBeNull();
    await sleep(300);

    const box = panel()!.getBoundingClientRect();
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(window.innerWidth);
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
  });

  it('draws its buttons at the panel size, not at the size of a page button', async () => {
    buildPage();
    openTour();
    await expect.poll(panel).not.toBeNull();
    await sleep(300);

    const style = (name: string): CSSStyleDeclaration =>
      getComputedStyle([...panel()!.querySelectorAll('button')].find((node) => node.textContent?.trim() === name)!);
    expect(style('Done').height).toBe('28px');
    expect(style('Done').paddingLeft).toBe('10px');
    expect(style('Done').fontSize).toBe('12px');
    expect(style('Done').fontWeight).toBe('600');
    expect(style('Skip').paddingLeft).toBe('0px');
    expect(style('Skip').fontWeight).toBe('400');
    expect(style('Skip').backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });
});
