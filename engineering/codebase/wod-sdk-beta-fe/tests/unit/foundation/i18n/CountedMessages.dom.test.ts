import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computed, defineComponent, h, nextTick, type VNode } from 'vue';
import { mount } from '@vue/test-utils';
import { Temporal } from 'temporal-polyfill';
import { createFeedbackBus, NoticeTone } from '@src/feedback';
import { LocaleProvider, resolveMessage, type LocaleContextValue, type Messages } from '@src/foundation/i18n';
import { RussianSdkMessages } from '@src/foundation/i18n/messages/RussianSdkMessages';
import {
  CommentThreadGroupItem,
  OnboardingChecklistCard,
  OnboardingChecklistCardTask,
  ThreadView,
} from '@src/presentation/display';
import { EventCalendarEventExtensions } from '@src/presentation/display/eventCalendarViewer/EventCalendarEventExtensions';
import EventCalendarViewer from '@src/presentation/display/eventCalendarViewer/EventCalendarViewer.vue';
import { CharacterCountCallout } from '@src/presentation/feedback';
import FeedbackToastHost from '@src/presentation/feedback/feedbackToastHost/FeedbackToastHost.vue';
import { ToastHost, toastHost } from '@src/presentation/feedback/toastHost';
import { MentionInput } from '@src/presentation/forms';
import { CronExtensions } from '@src/presentation/forms/cronInput/CronExtensions';
import { attach, overflowButton, resetToasts, settle, useFakeClock } from '../../presentation/feedback/ToastHarness';

/* A counted message takes the form its number asks for: in Russian one, a few and many; 21 reads as one. */

afterEach(resetToasts);

/** The text without the hard spaces a table holds a number to its noun with. */
const plain = (text: string | null | undefined): string => (text ?? '').replaceAll('\u00a0', ' ').trim();

/** Wraps a tree in the provider of a language; Russian with the SDK's own words by default. */
const inLanguage = (tree: () => VNode, locale = 'ru', messages: Messages = RussianSdkMessages) =>
  defineComponent({ render: () => h(LocaleProvider, { locale, messages }, tree) });

const english = (tree: () => VNode) => inLanguage(tree, 'en', {});

const replies = (count: number) => () =>
  Array.from({ length: count }, (_, index) => h(CommentThreadGroupItem, { key: index, author: 'Bo' }, () => 'Body'));

describe('the reply counts', () => {
  it.each([
    [1, '1 ответ'],
    [3, '3 ответа'],
    [5, '5 ответов'],
    [21, '21 ответ'],
  ])('words %i in a thread view', (count, text) => {
    const wrapper = mount(inLanguage(() => h(ThreadView, null, { default: replies(count) })));
    expect(plain(wrapper.text())).toContain(text);
  });

  it.each([
    [1, 'Показать 1 ответ'],
    [3, 'Показать 3 ответа'],
    [5, 'Показать 5 ответов'],
  ])('words %i folded under a comment', (count, text) => {
    const wrapper = mount(
      inLanguage(() =>
        h(CommentThreadGroupItem, { author: 'Ada', defaultCollapsed: true }, { replies: replies(count) }),
      ),
    );
    expect(plain(wrapper.text())).toContain(text);
  });
});

describe('the event counts', () => {
  const russian: LocaleContextValue = {
    locale: computed(() => 'ru'),
    t: (key, vars, fallback) => resolveMessage(RussianSdkMessages, key, vars, fallback),
  };

  it.each([
    [1, '1 событие'],
    [3, '3 события'],
    [5, '5 событий'],
  ])('words %i on a month day', (count, text) => {
    expect(plain(EventCalendarEventExtensions.countLabel(count, russian))).toBe(text);
  });

  it('words the count of a day of the year view', () => {
    const at = (time: string) => Temporal.ZonedDateTime.from(`2026-03-05T${time}[UTC]`);
    const events = ['09', '10', '11'].map((hour) => ({
      id: hour,
      label: hour,
      start: at(`${hour}:00Z`),
      end: at(`${hour}:30Z`),
    }));
    const wrapper = mount(inLanguage(() => h(EventCalendarViewer, { view: 'year', events, date: at('12:00Z') })));
    expect(plain(wrapper.get('[data-event-count]').element.closest('[title]')?.getAttribute('title'))).toBe(
      '3 события',
    );
  });
});

describe('the character counts', () => {
  const live = (value: number, render = inLanguage) =>
    plain(
      mount(render(() => h(CharacterCountCallout, { value, max: 100 })))
        .get('[aria-live]')
        .text(),
    );

  it.each([
    [99, 'Остался 1 символ'],
    [97, 'Осталось 3 символа'],
    [95, 'Осталось 5 символов'],
    [101, 'Лимит превышен на 1 символ'],
    [103, 'Лимит превышен на 3 символа'],
    [105, 'Лимит превышен на 5 символов'],
  ])('words the text of %i out of 100', (value, text) => {
    expect(live(value)).toBe(text);
  });

  it('writes one character in the singular in English', () => {
    expect(live(99, english)).toBe('1 character left');
    expect(live(101, english)).toBe('1 character over the limit');
  });

  it('keeps a product’s only message for every count', () => {
    const german = (tree: () => VNode) =>
      inLanguage(tree, 'de', { 'CharacterCountCallout.left': 'Noch {count} Zeichen' });
    expect([live(99, german), live(97, german)]).toEqual(['Noch 1 Zeichen', 'Noch 3 Zeichen']);
  });

  it.each(['en', 'ru'])('never shows a key a messages function has no %s text for', (locale) => {
    const resolver: Messages = (key, vars) => (key === 'CharacterCountCallout.left' ? `left ${vars?.count}` : key);
    const own = (tree: () => VNode) => inLanguage(tree, locale, resolver);
    expect([live(99, own), live(97, own), live(95, own)]).toEqual(['left 1', 'left 3', 'left 5']);
  });
});

describe('the suggestion count', () => {
  async function suggested(count: number, render = inLanguage): Promise<string> {
    const options = Array.from({ length: count }, (_, index) => ({ value: `${index}`, label: `Ann ${index}` }));
    const wrapper = mount(
      render(() => h(MentionInput, { options, 'aria-label': 'Comment' })),
      {
        attachTo: document.body,
      },
    );
    const field = wrapper.get('textarea').element;
    field.value = '@a';
    field.setSelectionRange(2, 2);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    const text = plain(wrapper.get('[aria-live]').text());
    wrapper.unmount();
    return text;
  }

  it.each([
    [1, '1 подсказка'],
    [3, '3 подсказки'],
    [5, '5 подсказок'],
  ])('words %i', async (count, text) => {
    expect(await suggested(count)).toBe(text);
  });

  it('writes one suggestion in the singular in English', async () => {
    expect(await suggested(1, english)).toBe('1 suggestion');
  });
});

describe('the task count', () => {
  async function progress(count: number, render = inLanguage): Promise<string> {
    const tasks = () =>
      Array.from({ length: count }, (_, index) =>
        h(OnboardingChecklistCardTask, { key: index, label: 'Step', isDone: false }),
      );
    const wrapper = mount(
      render(() => h(OnboardingChecklistCard, null, { default: tasks })),
      {
        attachTo: document.body,
      },
    );
    await nextTick();
    const text = plain(wrapper.text());
    wrapper.unmount();
    return text;
  }

  it.each([
    [1, 'Выполнено 0 из 1 задачи'],
    [3, 'Выполнено 0 из 3 задач'],
    [5, 'Выполнено 0 из 5 задач'],
  ])('words %i', async (count, text) => {
    expect(await progress(count)).toContain(text);
  });

  it('writes one task in the singular in English', async () => {
    expect(await progress(1, english)).toContain('0 of 1 task complete');
  });
});

describe('the toast counts', () => {
  async function overflow(hidden: number, render = inLanguage): Promise<string> {
    attach(render(() => h(ToastHost, { maxVisible: 1, defaultDurationMs: 60_000 })));
    for (let index = 0; index <= hidden; index += 1) toastHost.toast({ title: `Toast ${index}` });
    await settle();
    return plain(overflowButton()?.textContent);
  }

  it.each([
    [1, 'Показать ещё 1 уведомление'],
    [3, 'Показать ещё 3 уведомления'],
    [5, 'Показать ещё 5 уведомлений'],
  ])('words %i behind the stack', async (hidden, text) => {
    expect(await overflow(hidden)).toContain(text);
  });

  it('writes one hidden toast in the singular in English', async () => {
    expect((await overflow(1, english)).endsWith('Show 1 more notification')).toBe(true);
  });

  it('words a group of notices of one card', async () => {
    const bus = createFeedbackBus();
    attach(inLanguage(() => h(FeedbackToastHost, { bus })));
    const group = { key: 'runs', title: 'Runs' };
    for (const id of ['a', 'b', 'c']) bus.notify({ id, title: id, tone: NoticeTone.Success, group });
    await settle();
    expect(plain(document.querySelector('[data-toast-id]')?.textContent)).toContain('3 уведомления');
  });

  describe('as they are read aloud', () => {
    beforeEach(() => useFakeClock({ frames: true }));

    const said = () => plain(document.querySelector('[data-toast-announcer="polite"]')?.textContent);
    const speak = () => vi.advanceTimersByTimeAsync(200);
    const listen = async () => {
      attach(inLanguage(() => h(ToastHost, { defaultDurationMs: 60_000 })));
      await vi.advanceTimersByTimeAsync(0);
    };

    it('counts a burst of arrivals', async () => {
      await listen();
      for (const title of ['One', 'Two', 'Three', 'Four']) toastHost.toast({ title });
      await speak();
      expect(said()).toContain('4 новых уведомления');
    });

    it.each([
      ['Runs', 'Runs, 3 уведомления'],
      [undefined, '3 уведомления'],
    ])('counts a group that grew, titled %s', async (title, text) => {
      await listen();
      const id = toastHost.toast({ title, group: { count: 1, latest: { title: 'First' } } });
      await speak();
      toastHost.update(id, { group: { count: 3, latest: { title: 'Third' } } });
      await speak();
      expect(said()).toContain(text);
    });
  });
});

describe('the steps of a cron expression', () => {
  const russian: LocaleContextValue = {
    locale: computed(() => 'ru'),
    t: (key, vars, fallback) => resolveMessage(RussianSdkMessages, key, vars, fallback),
  };

  it.each([
    ['*/2 * * * *', 'Каждые 2 минуты'],
    ['*/5 * * * *', 'Каждые 5 минут'],
    ['*/21 * * * *', 'Каждую 21 минуту'],
    ['0 */2 * * *', 'Каждые 2 часа'],
    ['0 */5 * * *', 'Каждые 5 часов'],
    ['0 */21 * * *', 'Каждый 21 час'],
    ['0 0 */3 * *', 'день: каждые 3 дня'],
    ['0 0 */21 * *', 'день: каждый 21 день'],
    ['0 0 1 */3 *', 'месяц: каждые 3 месяца'],
    ['0 0 1 */5 *', 'месяц: каждые 5 месяцев'],
    ['0 0 * * */2', 'день недели: каждые 2 дня недели'],
    ['0 0 * * */5', 'день недели: каждые 5 дней недели'],
  ])('reads %s', (expression, text) => {
    expect(plain(CronExtensions.describe(expression, russian).text)).toContain(text);
  });
});
