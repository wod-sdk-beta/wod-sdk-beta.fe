import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { ColorSwatchPreview, DotsIndicator, NotificationIndicator, Status } from '@src/presentation/display';
import { PresenceIndicator, PresenceStatus, StatusIndicator } from '@src/presentation/feedback';
import '@src/index.css';

const isForcedColors = matchMedia('(forced-colors: active)').matches;

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

/** Returns the fill a system color paints, as the browser computes it. */
function systemFill(color: string): string {
  const probe = document.createElement('div');
  probe.style.cssText = `background: ${color}`;
  document.body.append(probe);
  const fill = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return fill;
}

/** Returns the fill of the element the selector finds. */
function fillOf(selector: string): string {
  return getComputedStyle(wrapper!.get(selector).element).backgroundColor;
}

describe.skipIf(!isForcedColors)('marks drawn by a fill alone under forced colors', () => {
  it('draws the dot of a status', () => {
    wrapper = mount(Status, { slots: { default: () => 'Online' }, attachTo: document.body });
    expect(fillOf('span > span > span')).toBe(systemFill('CanvasText'));
  });

  it('draws the dot of a two-line status', () => {
    wrapper = mount(StatusIndicator, { props: { label: 'Online' }, attachTo: document.body });
    expect(fillOf('div > span > span')).toBe(systemFill('CanvasText'));
  });

  it.each([PresenceStatus.Online, PresenceStatus.Idle, PresenceStatus.Busy, PresenceStatus.Offline])(
    'draws the %s presence dot',
    (status) => {
      wrapper = mount(PresenceIndicator, { props: { status }, attachTo: document.body });
      expect(getComputedStyle(wrapper.element as Element).backgroundColor).toBe(systemFill('CanvasText'));
    },
  );

  it('draws the unread dot', () => {
    wrapper = mount(NotificationIndicator, { attachTo: document.body });
    expect(getComputedStyle(wrapper.element as Element).backgroundColor).toBe(systemFill('Highlight'));
  });

  it('draws the dots of a position', () => {
    wrapper = mount(DotsIndicator, { props: { count: 3, index: 1 }, attachTo: document.body });
    expect(fillOf('[data-active]')).toBe(systemFill('CanvasText'));
  });

  it('keeps the color of a swatch', () => {
    wrapper = mount(ColorSwatchPreview, { props: { color: 'rgb(124, 58, 237)' }, attachTo: document.body });
    expect(getComputedStyle(wrapper.element as Element).boxShadow).toContain('rgb(124, 58, 237)');
  });
});
