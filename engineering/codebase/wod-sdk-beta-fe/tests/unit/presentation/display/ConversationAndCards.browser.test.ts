import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, type Ref } from 'vue';
import { userEvent } from 'vitest/browser';
import { Avatar } from '@src/presentation/display/avatar';
import { MessageGroup } from '@src/presentation/display/messageGroup';
import { Timeline, TimelineItem } from '@src/presentation/display/timeline';
import '@src/index.css';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Waits long enough for a resize observation and the scroll event that follows it. */
async function frames(): Promise<void> {
  for (let frame = 0; frame < 4; frame += 1) await new Promise((done) => requestAnimationFrame(done));
}

describe('MessageGroup sticky scroll', () => {
  /** A bubble that owns its height, as a streamed answer or a loading image does: the group never re-renders. */
  function chat(height: Ref<number>) {
    const Bubble = defineComponent({ setup: () => () => h('div', { style: { height: `${height.value}px` } }) });
    wrapper = mount(
      { render: () => h('div', { style: { height: '200px' } }, [h(MessageGroup, null, () => [h(Bubble)])]) },
      { attachTo: document.body },
    );
    return (wrapper.element as HTMLElement).querySelector<HTMLElement>('[role="log"]')!;
  }

  const gap = (log: HTMLElement) => log.scrollHeight - log.clientHeight - log.scrollTop;

  it('follows a bubble that grows on its own while the reader is at the bottom', async () => {
    const height = ref(400);
    const log = chat(height);
    await frames();
    expect(gap(log)).toBeLessThan(2);
    height.value = 900;
    await frames();
    expect(gap(log)).toBeLessThan(2);
  });

  it('leaves a reader who scrolled up where they are, and jumps to the latest on demand', async () => {
    const height = ref(600);
    const log = chat(height);
    await frames();
    log.scrollTop = 0;
    await frames();
    height.value = 900;
    await frames();
    expect(log.scrollTop).toBe(0);
    (wrapper!.element as HTMLElement).querySelector<HTMLElement>('button[aria-label="Jump to latest"]')!.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => gap(log)).toBeLessThan(2);
    /* The button is gone at the bottom, so the focus it held has moved to the viewport. */
    expect(document.activeElement).toBe(log);
  });
});

describe('Timeline connectors', () => {
  const shown = (row: Element) =>
    getComputedStyle(row.querySelector(':scope > div > [data-timeline-connector]')!).display !== 'none';

  it('hides the line under the last row only, and keeps the lines of a timeline nested in it', () => {
    const nested = () => h(Timeline, null, () => [h(TimelineItem, () => 'c'), h(TimelineItem, () => 'd')]);
    wrapper = mount(
      {
        render: () =>
          h(Timeline, null, () => [
            h(TimelineItem, null, { default: () => 'a', avatar: () => h('span', 'A') }),
            h(TimelineItem, null, { default: () => ['b', nested()] }),
          ]),
      },
      { attachTo: document.body },
    );
    const [first, last, innerFirst, innerLast] = [...document.querySelectorAll('li')];
    expect([first, last, innerFirst, innerLast].map((row) => shown(row!))).toEqual([true, false, true, false]);
  });
});

describe('Avatar auto colour', () => {
  const colours = (element: Element) => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.color];
  };

  it('paints a tile from the hue of the name, in both modes', () => {
    wrapper = mount(
      {
        render: () => [
          h(Avatar, { name: 'Ada Lovelace', canAutoColor: true }),
          h(Avatar, { name: 'Grace Hopper', canAutoColor: true }),
          h('div', { class: 'dark' }, [h(Avatar, { name: 'Ada Lovelace', canAutoColor: true })]),
        ],
      },
      { attachTo: document.body },
    );
    const [ada, grace, night] = [...document.querySelectorAll('[role="img"]')].map(colours);
    for (const colour of [...ada!, ...grace!, ...night!]) expect(colour).toMatch(/^oklch\(/);
    expect(grace).not.toEqual(ada);
    expect(night).not.toEqual(ada);
  });
});
