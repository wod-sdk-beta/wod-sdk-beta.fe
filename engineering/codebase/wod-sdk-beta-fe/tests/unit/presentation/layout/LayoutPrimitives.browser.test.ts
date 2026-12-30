import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type VNode } from 'vue';
import { page } from 'vitest/browser';
import {
  AppShell,
  AppShellFooter,
  AppShellMain,
  AspectRatioLayout,
  ContainerLayout,
  SpacerLayout,
  SurfaceLayout,
} from '@src/presentation/layout';
import '@src/index.css';

/* The boxes the small layouts draw, measured. */

let wrapper: VueWrapper | null = null;

beforeEach(async () => {
  await page.viewport(1400, 800);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function show(render: () => VNode): void {
  wrapper = mount({ render }, { attachTo: document.body });
}

const box = (selector: string): DOMRect => document.querySelector(selector)!.getBoundingClientRect();

describe('small layouts', () => {
  it('ContainerLayout centres its content under a max width', () => {
    show(() => h('div', { style: 'width: 1300px' }, [h(ContainerLayout, { id: 'box', size: 'md' }, () => 'Page')]));
    const outer = document.querySelector('#box')!.parentElement!.getBoundingClientRect();
    expect(box('#box').width).toBeLessThan(outer.width);
    expect(box('#box').left - outer.left).toBeCloseTo(outer.right - box('#box').right);
  });

  it('AspectRatioLayout keeps the ratio at any width', () => {
    show(() => h('div', { style: 'width: 320px' }, [h(AspectRatioLayout, { id: 'box', ratio: 16 / 9 })]));
    expect(box('#box').height).toBeCloseTo(180);
  });

  it('SpacerLayout takes the free space, or holds a fixed one', () => {
    show(() =>
      h('div', { style: 'display: flex; width: 300px' }, [
        h('i', { style: 'width: 50px' }),
        h(SpacerLayout, { id: 'free' }),
        h(SpacerLayout, { id: 'fixed', size: 40 }),
        h('i', { style: 'width: 50px' }),
      ]),
    );
    expect(box('#free').width).toBe(160);
    expect(box('#fixed').width).toBe(40);
  });

  it('SurfaceLayout puts its surface on the child it is given', () => {
    show(() => h(SurfaceLayout, { asChild: true, padding: 'md' }, () => h('section', { id: 'box' }, 'Card')));
    expect(wrapper!.element.id).toBe('box');
    expect(getComputedStyle(document.querySelector('#box')!).paddingTop).not.toBe('0px');
  });

  it('AppShellFooter closes the shell under its main region', () => {
    show(() => h(AppShell, null, () => [h(AppShellMain, null, () => 'Page'), h(AppShellFooter, null, () => '2026')]));
    expect(box('footer').top).toBeCloseTo(box('main').bottom);
    expect(box('footer').bottom).toBeCloseTo(window.innerHeight);
  });
});
