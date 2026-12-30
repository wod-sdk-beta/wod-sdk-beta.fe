import { mount } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { describe, expect, it } from 'vitest';
import { Severity } from '@src/foundation/styles';
import { Alert, Banner, Callout } from '@src/presentation/feedback';
import ToastProgress from '@src/presentation/feedback/toastHost/ToastProgress.vue';
import '@src/index.css';

/* The parts drawn at one end of a message follow the page: at the right on a left-to-right page, mirrored on rtl. */

/** Mounts a component on a page of one direction and returns the page element. */
function page(dir: string, component: Component, props: Record<string, unknown>): HTMLElement {
  const wrapper = mount(() => h('div', { dir, style: 'position: relative; width: 320px' }, [h(component, props)]), {
    attachTo: document.body,
  });
  return wrapper.element as HTMLElement;
}

describe('feedback on a right-to-left page', () => {
  it('draws the rule of a callout at its start', () => {
    const widthsOf = (dir: string) => {
      const style = getComputedStyle(page(dir, Callout, { title: 'Note', severity: Severity.Info }).firstElementChild!);
      return { left: style.borderLeftWidth, right: style.borderRightWidth };
    };
    expect(widthsOf('ltr')).toEqual({ left: '4px', right: '0px' });
    expect(widthsOf('rtl')).toEqual({ left: '0px', right: '4px' });
  });

  it.each<[string, Component]>([
    ['Alert', Alert],
    ['Banner', Banner],
  ])('pulls the dismiss button of an %s toward the end edge', (_name, component) => {
    const props = { title: 'Saved', onClose: () => undefined };
    const gapOf = (dir: string) => {
      const root = page(dir, component, props).firstElementChild!;
      const box = root.getBoundingClientRect();
      const button = root.querySelector('button')!.getBoundingClientRect();
      return dir === 'rtl' ? button.left - box.left : box.right - button.right;
    };
    expect(gapOf('rtl')).toBeCloseTo(gapOf('ltr'), 1);
  });

  it('drains a toast countdown toward the start', () => {
    const originOf = (dir: string) => {
      const fill = page(dir, ToastProgress, { durationMs: 5000, isPaused: true }).querySelector(
        '[data-toast-progress] > div',
      )!;
      return Number.parseFloat(getComputedStyle(fill).transformOrigin);
    };
    expect(originOf('ltr')).toBe(0);
    expect(originOf('rtl')).toBe(320);
  });
});
