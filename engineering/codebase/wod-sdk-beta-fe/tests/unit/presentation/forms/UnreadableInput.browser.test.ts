import { afterEach, describe, expect, it } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, shallowRef, type Component, type ShallowRef } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { ExactNumber } from '@src/foundation/numbers';
import {
  CurrencyInput,
  DataGridEditor,
  DataGridEditorCellType,
  DateInput,
  DateTimeInput,
  ExactNumberInput,
  GradientPicker,
  NumberInput,
  PercentInput,
  TimeInput,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';
import { canAnswerEnter, canTypeDates } from '../../../support/NativeKeys';
import '@src/index.css';

/* What a browser cannot read (`badInput`) exists only behind real keys: a script cannot put it in a field. */

let wrapper: VueWrapper | undefined;
/* Left first: Firefox keeps its message over the page, and takes the clicks there, when a field goes with the focus. */
function unmount(): void {
  (document.activeElement as HTMLElement | null)?.blur();
  wrapper?.unmount();
}
afterEach(unmount);

const form = (): HTMLFormElement => wrapper!.element as HTMLFormElement;
const field = (): HTMLInputElement => form().querySelector('input:not([type=hidden])')!;
const sent = (): Array<unknown> => new FormData(form()).getAll('held');
const isMarked = (): boolean => field().getAttribute('aria-invalid') === 'true';
const isBad = (): boolean => field().validity.badInput;

async function press(...keys: ReadonlyArray<string>): Promise<void> {
  for (const key of keys) {
    await userEvent.keyboard(key);
    await settle();
  }
}

/** Selects the text and types over it. */
async function retype(...keys: ReadonlyArray<string>): Promise<void> {
  field().focus();
  field().select();
  await press(...keys);
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Leaves the field, and waits for what its owner made of the value. */
async function leave(): Promise<void> {
  field().blur();
  await wait(5);
  await settle();
}

interface Held<T> {
  readonly model: ShallowRef<T | null>;

  /** The values the control asked its owner to hold. */
  readonly asked: Array<T | null>;

  /** The texts the control reported as no value. */
  readonly reported: Array<string>;

  /** How often the form was submitted, with what it sent. */
  readonly submits: Array<Array<unknown>>;

  /** Renders the owner again, with nothing new for the control. */
  readonly render: () => Promise<void>;
}

/** What an owner does with a value it is asked to hold: it takes it, unless a test says otherwise. */
type Owner<T> = (next: T | null, model: ShallowRef<T | null>) => void;

/** Mounts a control in a form, over a model its owner keeps. */
async function hold<T>(
  component: Component,
  value: T | null,
  props: Record<string, unknown> = {},
  owner: Owner<T> = (next, model) => (model.value = next),
  formProps: Record<string, unknown> = {},
): Promise<Held<T>> {
  const model: ShallowRef<T | null> = shallowRef(value);
  const turn = shallowRef(0);
  const [asked, reported, submits]: [Array<T | null>, Array<string>, Array<Array<unknown>>] = [[], [], []];
  const hasInvalid = ((component as { emits?: ReadonlyArray<string> }).emits ?? []).includes('invalid');
  const onSubmit = (event: Event): void => {
    event.preventDefault();
    submits.push(sent());
  };
  wrapper = mount(
    {
      render: () =>
        h('form', { onSubmit, ...formProps }, [
          h(component, {
            name: 'held',
            title: `turn ${turn.value}`,
            modelValue: model.value,
            'onUpdate:modelValue': (next: T | null) => {
              asked.push(next);
              owner(next, model);
            },
            ...(hasInvalid && { onInvalid: (text: string) => reported.push(text) }),
            ...props,
          }),
          h('button', 'Save'),
        ]),
    },
    { attachTo: document.body },
  );
  await settle();
  field().focus();
  const render = async (): Promise<void> => {
    turn.value += 1;
    await settle();
    expect(field().title).toBe(`turn ${turn.value}`);
  };
  return { model, asked, reported, submits, render };
}

/** Clicks the form's button, which takes the focus where the browser gives buttons any; `delay` holds the press. */
async function save(delay = 0): Promise<void> {
  await userEvent.click(form().querySelector(':scope > button')!, { delay });
  await settle();
}

/** Sends the form by Enter, or by a click where no answer can come between that key and its submit. */
const sendForm = (): Promise<void> => (canAnswerEnter ? press('{Enter}') : save());

type DatePart = 'year' | 'month' | 'day';

/** Finds the segment of each part of a full date: their order depends on the browser's language. */
async function findParts(asked: Array<unknown>): Promise<Record<DatePart, number>> {
  const parts = { year: 0, month: 0, day: 0 };
  for (let place = 0; place < 3; place += 1) {
    const [year, month, day] = field().value.slice(0, 10).split('-');
    await press('{ArrowUp}');
    const now = field().value.slice(0, 10).split('-');
    await press('{ArrowDown}', '{ArrowRight}');
    if (now[0] !== year) parts.year = place;
    else if (now[1] !== month) parts.month = place;
    else if (now[2] !== day) parts.day = place;
  }
  await leave();
  field().focus();
  asked.length = 0;
  return parts;
}

/** Types over one segment, from whatever segment the keyboard is in. */
async function typeAt(place: number, ...keys: ReadonlyArray<string>): Promise<void> {
  await press('{ArrowLeft}', '{ArrowLeft}', '{ArrowLeft}', ...Array<string>(place).fill('{ArrowRight}'), ...keys);
}

/** Types a 31st into February; returns the last date the browser read, as Firefox waits for the second digit. */
async function typeImpossible(day: number): Promise<string> {
  await typeAt(day, '3');
  const read = field().value;
  expect(['2026-02-03', '2026-02-15']).toContain(read);
  await press('1');
  expect(isBad()).toBe(true);
  return read;
}

/** Clears every segment of a date. */
async function clearParts(): Promise<void> {
  await typeAt(0, '{Backspace}', '{ArrowRight}', '{Backspace}', '{ArrowRight}', '{Backspace}');
}

const february = Temporal.PlainDate.from('2026-02-15');
const texts = (values: ReadonlyArray<unknown>): Array<string> => values.map(String);

/* WebKit on Linux ignores every key in the field, so nothing half typed can be on screen. */
it.skipIf(canTypeDates)('keeps and sends the held date in a native field that takes no keys', async () => {
  const { model, asked, reported, submits } = await hold(DateInput, february, { isNative: true });
  await press('{Backspace}', '3', '1', '{Enter}');
  expect([field().value, isBad(), isMarked()]).toEqual(['2026-02-15', false, false]);
  expect([String(model.value), asked, reported, submits]).toEqual(['2026-02-15', [], [], [['2026-02-15']]]);
});

describe.skipIf(!canTypeDates)('a native date the browser cannot read', () => {
  const native = { isNative: true };

  it('changes nothing while it is half typed, and takes the date typed next', async () => {
    const { model, asked, reported, render } = await hold(DateInput, february, native);
    const { day } = await findParts(asked);
    await typeAt(day, '{Backspace}');
    expect([asked, isMarked(), isBad()]).toEqual([[], false, true]);
    await render();
    expect(isBad(), 'a render wrote into the field').toBe(true);

    await typeAt(day, '2');
    await render();
    await press('8');
    expect([String(model.value), sent()]).toEqual(['2026-02-28', ['2026-02-28']]);
    await leave();
    expect([texts(asked).at(-1), isMarked(), reported]).toEqual(['2026-02-28', false, []]);
  });

  it('keeps the last date it read under the 31st of February, which stays on screen, marked and reported once', async () => {
    const { model, asked, reported } = await hold(DateInput, february, native);
    const { day } = await findParts(asked);
    const read = await typeImpossible(day);
    const commits = read === '2026-02-15' ? [] : [read];
    expect(texts(asked)).toEqual(commits);

    await leave();
    expect(texts(asked)).toEqual(commits);
    expect([String(model.value), isBad(), isMarked(), reported]).toEqual([read, true, true, ['']]);

    field().focus();
    await leave();
    expect([texts(asked), isMarked(), reported], 'a visit changed something').toEqual([commits, true, ['']]);

    field().focus();
    await typeAt(day, '1', '2');
    await leave();
    expect([String(model.value), isMarked(), reported]).toEqual(['2026-02-12', false, ['']]);
  });

  it('holds nothing once every segment was cleared by keyboard, and only as the reader leaves', async () => {
    const { model, asked, reported } = await hold(DateInput, february, native);
    await findParts(asked);
    await clearParts();
    expect([isBad(), String(model.value)]).toEqual([false, '2026-02-15']);
    await leave();
    expect([model.value, asked, isMarked(), reported]).toEqual([null, [null], false, []]);
  });

  it('loses its mark as it is cleared, and is empty then', async () => {
    const { model, asked } = await hold(DateInput, february, native);
    const { day } = await findParts(asked);
    await typeAt(day, '{Backspace}');
    await leave();
    expect([isMarked(), String(model.value)]).toEqual([true, '2026-02-15']);
    field().focus();
    await clearParts();
    expect([isBad(), isMarked()]).toEqual([false, false]);
    await leave();
    expect([isMarked(), model.value]).toEqual([false, null]);
  });

  it('is marked where it never held a date', async () => {
    const { asked, reported } = await hold(DateInput, null, native);
    await press('1');
    await leave();
    expect([isBad(), isMarked(), asked, reported]).toEqual([true, true, [], ['']]);
  });

  it.each<[string, Owner<Temporal.PlainDate>]>([
    ['refuses to hold none', (next, model) => next && (model.value = next)],
    ['takes every value', (next, model) => (model.value = next)],
  ])('reaches a good date through an impossible one, over an owner that %s', async (_name, owner) => {
    const { model, asked, reported } = await hold(DateInput, february, native, owner);
    const { day, month } = await findParts(asked);
    await typeAt(day, '3', '1');
    expect(isBad()).toBe(true);
    await typeAt(month, '1', '0');
    await leave();
    expect([field().value, String(model.value), isMarked(), reported]).toEqual(['2026-10-31', '2026-10-31', false, []]);
  });

  it('is typed to its end over an owner with a floor, whose answer shows as the reader leaves', async () => {
    const floor = Temporal.PlainDate.from('2026-01-01');
    const { model, asked } = await hold(DateInput, february, native, (next, held) => {
      held.value = next && Temporal.PlainDate.compare(next, floor) < 0 ? floor : next;
    });
    const { year, month } = await findParts(asked);
    await typeAt(year, '2', '0', '2', '7');
    expect([field().value, String(model.value)]).toEqual(['2027-02-15', '2027-02-15']);
    await typeAt(year, '1', '9', '9', '9');
    expect(field().value).toBe('1999-02-15');
    await typeAt(month, '0', '3');
    expect(field().value, 'the answer came between two segments').toBe('1999-03-15');
    await leave();
    expect([field().value, String(model.value)]).toEqual(['2026-01-01', '2026-01-01']);
  });

  it('keeps the text and its mark over an owner that answers later', async () => {
    const { model, asked } = await hold(DateInput, february, native, (next, held) => {
      setTimeout(() => (held.value = next), 60);
    });
    const { day } = await findParts(asked);
    await wait(80);
    asked.length = 0;
    const read = await typeImpossible(day);
    await leave();
    for (let turn = 0; turn < 4; turn += 1) {
      await wait(60);
      expect([isBad(), isMarked()], `answer ${turn}`).toEqual([true, true]);
    }
    expect(String(model.value)).toBe(read);
  });

  it.each([
    ['its default', february, '2026-02-15'],
    ['none', undefined, ''],
  ])('is dropped by a form reset to %s', async (_name, defaultValue, shown) => {
    wrapper = mount(
      { render: () => h('form', [h(DateInput, { name: 'held', isNative: true, defaultValue })]) },
      { attachTo: document.body },
    );
    await settle();
    field().focus();
    await press(defaultValue ? '{Backspace}' : '1');
    await leave();
    expect(isMarked()).toBe(true);
    form().reset();
    await settle();
    expect([field().value, isBad(), isMarked()]).toEqual([shown, false, false]);
  });

  it.each([
    ['its owner clears it', null, ''],
    ['its owner sets another date', Temporal.PlainDate.from('2026-12-24'), '2026-12-24'],
  ])('is dropped when %s', async (_name, next, shown) => {
    const { model, asked } = await hold(DateInput, february, native);
    const { day } = await findParts(asked);
    await typeAt(day, '{Backspace}');
    await leave();
    model.value = next;
    await settle();
    expect([field().value, isBad(), isMarked()]).toEqual([shown, false, false]);
  });

  it.each([true, false])(
    'gives way to the held date once the field locks, left before it or not: %s',
    async (isLeft) => {
      const isReadOnly = shallowRef(false);
      wrapper = mount(
        {
          render: () =>
            h('form', [h(DateInput, { isNative: true, modelValue: february, isReadOnly: isReadOnly.value })]),
        },
        { attachTo: document.body },
      );
      await settle();
      field().focus();
      await press('{Backspace}');
      if (isLeft) await leave();
      expect([isMarked(), isBad()]).toEqual([isLeft, true]);
      isReadOnly.value = true;
      await settle();
      expect([field().value, isBad(), isMarked()]).toEqual(['2026-02-15', false, false]);
    },
  );

  it('holds its form back, on a click and on Enter', async () => {
    const { submits, asked, model } = await hold(DateInput, february, native);
    const { day } = await findParts(asked);
    const read = await typeImpossible(day);
    await press('{Enter}');
    expect([submits, isMarked(), String(model.value)]).toEqual([[], true, read]);
    await leave();
    await save();
    expect(submits).toEqual([]);
  });

  it('sends the held date from a form that asked for no checks', async () => {
    const { submits, asked } = await hold(DateInput, february, native, undefined, { novalidate: true });
    const { day } = await findParts(asked);
    const read = await typeImpossible(day);
    await press('{Enter}');
    expect([submits, isMarked()]).toEqual([[[read]], true]);
  });

  it('sends the held date and time through the hidden input', async () => {
    const start = Temporal.PlainDateTime.from('2026-02-15T09:30');
    const { submits, model } = await hold(DateTimeInput, start, native, undefined, { novalidate: true });
    await press('{Backspace}');
    await save();
    expect([String(model.value), submits, isMarked()]).toEqual(['2026-02-15T09:30:00', [['2026-02-15T09:30']], true]);
  });

  /* Playwright's WebKit closes the page on the first key in a time field. */
  it.skipIf(server.browser === 'webkit')('keeps the held time', async () => {
    const { model, asked } = await hold(TimeInput, Temporal.PlainTime.from('09:30'), native);
    await press('{Backspace}');
    await leave();
    expect([String(model.value), asked, isMarked()]).toEqual(['09:30:00', [], true]);
  });
});

describe.each<[string, Component]>([
  ['NumberInput', NumberInput],
  ['CurrencyInput', CurrencyInput],
  ['PercentInput', PercentInput],
])('a number %s cannot read', (_name, component) => {
  it('changes nothing while it is half typed, and is held as the number it becomes', async () => {
    const { asked } = await hold<number>(component, 12);
    await retype('-');
    expect([asked, isBad(), isMarked()]).toEqual([[], true, false]);
    await press('5');
    expect([asked, sent()]).toEqual([[-5], ['-5']]);
    await retype('5', 'e');
    expect([asked, isBad()]).toEqual([[-5, 5], true]);
    await press('2');
    expect([asked, field().value]).toEqual([[-5, 5, 500], '5e2']);
  });

  it('keeps the last number it read under its mark, until the text reads as a number or is empty', async () => {
    const { model } = await hold<number>(component, 12);
    await retype('5', 'e');
    expect(model.value).toBe(5);
    await leave();
    expect([model.value, isMarked(), isBad()]).toEqual([5, true, true]);
    field().focus();
    await press('{End}', '1');
    expect([isMarked(), model.value]).toEqual([false, 50]);
    await leave();
    await retype('-');
    await leave();
    expect([isMarked(), model.value]).toEqual([true, 50]);
    field().focus();
    await press('{End}', '{Backspace}');
    await leave();
    expect([isMarked(), model.value]).toEqual([false, null]);
  });
});

describe('a NumberInput over an owner of its own mind', () => {
  const rounds: Owner<number> = (next, model) => (model.value = next === null ? null : Math.round(next));
  const cuts: Owner<number> = (next, model) => (model.value = next === null ? 0 : Math.trunc(next));
  const defaults: Owner<number> = (next, model) => (model.value = next ?? 1);
  const clamps: Owner<number> = (next, model) => (model.value = Math.min(10, Math.max(1, next ?? 1)));
  const zeroes: Owner<number> = (next, model) => (model.value = next ?? 0);
  const refuses: Owner<number> = (next, model) => next !== null && (model.value = next);

  it.each<[string, string, Owner<number>, string]>([
    ['cuts', '1200.50', cuts, '1200'],
    ['rounds', '2.45', rounds, '2'],
    ['defaults', '12.5', defaults, '12.5'],
    ['defaults', '-5', defaults, '-5'],
    ['defaults', '5e2', defaults, '5e2'],
    ['clamps', '2.5', clamps, '2.5'],
    ['clamps', '250', clamps, '10'],
    ['zeroes', '-5', zeroes, '-5'],
    ['refuses none', '-5', refuses, '-5'],
  ])('that %s takes %s key by key, and shows its answer once the reader is done', async (_name, text, owner, shown) => {
    const { render } = await hold<number>(NumberInput, 7, {}, owner);
    await retype(...text);
    await render();
    expect([field().value, isBad()]).toEqual([text, false]);
    await leave();
    expect([field().value, isMarked()]).toEqual([shown, false]);
  });

  it.each<[string, string, Owner<number>, string]>([
    ['cuts', '12.5', cuts, '12'],
    ['clamps', '99', clamps, '10'],
    ['defaults', '{Backspace}', defaults, '1'],
    ['refuses none', '5{Backspace}', refuses, '5'],
  ])(
    'that %s has its answer to %s sent, not the text, as it is known to answer at once',
    async (_n, text, owner, held) => {
      const { submits, model } = await hold<number>(NumberInput, 7, {}, owner);
      await retype(...(text.match(/\{\w+\}|./g) ?? []));
      await sendForm();
      expect([submits, String(model.value)]).toEqual([[[held]], held]);
    },
  );

  it('shows the 0 its owner holds for an empty field', async () => {
    const { model } = await hold<number>(NumberInput, 0, {}, zeroes);
    await retype('{Backspace}');
    expect(field().value).toBe('');
    await leave();
    expect([field().value, model.value]).toEqual(['0', 0]);
  });

  it('gives the number back in place of an emptied field, when none is refused', async () => {
    await hold<number>(NumberInput, 12, {}, refuses);
    await retype('{Backspace}');
    await leave();
    expect(field().value).toBe('12');
  });

  it('that answers later never writes over the text being typed, nor over the refused one', async () => {
    const { model } = await hold<number>(NumberInput, 12, {}, (next, held) => {
      setTimeout(() => (held.value = next), 60);
    });
    await retype('1', '2');
    await press('.');
    await wait(80);
    await press('5');
    await wait(80);
    expect([field().value, model.value]).toEqual(['12.5', 12.5]);
    await leave();
    await retype('5', 'e');
    await leave();
    for (let turn = 0; turn < 4; turn += 1) {
      await wait(60);
      expect([isBad(), isMarked()], `answer ${turn}`).toEqual([true, true]);
    }
    expect(model.value).toBe(5);
  });

  it.each([
    ['defaults', '', defaults, 1],
    ['cuts', '12.5', cuts, 12],
    ['clamps', '99', clamps, 10],
    ['refuses none', '', refuses, 7],
  ])('that %s marks an unreadable number over the next record as well', async (_name, text, owner, answer) => {
    const { model, submits } = await hold<number>(NumberInput, 7, {}, owner);
    await retype(...(text ? [...text] : ['{Backspace}']));
    await leave();
    expect([model.value, field().value]).toEqual([answer, String(answer)]);
    model.value = 3;
    await settle();
    await retype('5', 'e');
    await save();
    expect([submits, isMarked(), isBad(), model.value]).toEqual([[], true, true, 5]);
  });
});

describe('an owner that answers after the form was sent', () => {
  const late: Owner<never> = (next, model) => {
    setTimeout(() => (model.value = next), 150);
  };
  const seven = (ExactNumber.parse('7') as { value: ExactNumber }).value;

  describe.each<[string, () => Promise<void>]>([
    ['Enter', () => press('{Enter}')],
    ['a click', () => save()],
    ['a press held for a while', () => save(60)],
  ])('on %s', (_how, submit) => {
    it.each<[string, Component, unknown]>([
      ['NumberInput', NumberInput, 7],
      ['ExactNumberInput', ExactNumberInput, seven],
    ])('has the number typed into %s sent, not the one held before', async (_name, component, value) => {
      const { submits, model } = await hold(component, value, {}, late as Owner<unknown>);
      await retype('1', '2', '.', '5');
      await submit();
      expect(submits).toEqual([['12.5']]);
      await wait(300);
      expect([field().value, String(model.value), isMarked()]).toEqual(['12.5', '12.5', false]);
    });

    it.skipIf(!canTypeDates)('has the native date sent', async () => {
      const { submits, model } = await hold(DateInput, february, { isNative: true }, late as Owner<unknown>);
      await press('{ArrowUp}');
      const picked = field().value;
      await submit();
      expect([picked === '2026-02-15', submits]).toEqual([false, [[picked]]]);
      await wait(300);
      expect([field().value, String(model.value)]).toEqual([picked, picked]);
    });
  });
});

it('has the number typed sent, though the answer to its first digit comes while the button is pressed', async () => {
  const answers: Array<() => void> = [];
  const { submits, model } = await hold<number>(NumberInput, 7, {}, (next, held) => {
    answers.push(() => (held.value = next));
  });
  await retype('1', '2');
  const pressed = save(120);
  await wait(60);
  answers[0]!();
  await pressed;
  expect(submits).toEqual([['12']]);
  answers[1]!();
  await wait(20);
  expect([field().value, model.value]).toEqual(['12', 12]);
});

it('shows the number held, where an owner that answers late takes the first of two and declines the second', async () => {
  const { model } = await hold<number>(NumberInput, 7, {}, (next, held) => {
    setTimeout(() => next !== null && (held.value = next), 60);
  });
  await retype('5', '{Backspace}');
  await leave();
  await wait(120);
  expect([field().value, model.value]).toEqual(['5', 5]);
});

describe('a value from elsewhere shows at once in a field in use', () => {
  it.each<[string, number | null, string]>([
    ['a clear', null, ''],
    ['another number', 70, '70'],
  ])('%s, after the reader typed a number', async (_name, next, shown) => {
    const { model } = await hold<number>(NumberInput, 12);
    await retype('5', '5');
    model.value = next;
    await settle();
    expect([field().value, document.activeElement === field()]).toEqual([shown, true]);
    await press('{End}', '7');
    expect(model.value).toBe(Number(`${shown}7`));
  });

  it('a clear, after its owner declined an empty field', async () => {
    const { model } = await hold<number>(NumberInput, 12, {}, (next, held) => next !== null && (held.value = next));
    await retype('{Backspace}');
    await press('5');
    model.value = null;
    await settle();
    expect(field().value).toBe('');
  });

  it.skipIf(!canTypeDates)('another date, after the reader stepped a native one', async () => {
    const { model } = await hold(DateInput, february, { isNative: true });
    await press('{ArrowUp}');
    model.value = Temporal.PlainDate.from('2030-01-01');
    await settle();
    expect(field().value).toBe('2030-01-01');
  });

  it.each<[string, Owner<number>, number]>([
    ['a clamp', (next, model) => (model.value = next && Math.min(10, next)), 10],
    ['one that comes late', (next, model) => void setTimeout(() => (model.value = next), 60), 123],
  ])('but never the answer to what is typed: %s', async (_name, owner, held) => {
    const { model } = await hold<number>(NumberInput, 7, {}, owner);
    await retype('1', '2', '3');
    for (let turn = 0; turn < 3; turn += 1) {
      expect(field().value, `answer ${turn}`).toBe('123');
      await wait(40);
    }
    expect([field().value, model.value]).toEqual(['123', held]);
  });
});

describe('a NumberInput the browser cannot read', () => {
  it('steps from nothing, as the browser does', async () => {
    const { model } = await hold<number>(NumberInput, 12);
    await retype('-', '{ArrowUp}');
    /* Firefox steps no text it cannot read. */
    expect([
      [1, '1', false],
      [12, '', true],
    ]).toContainEqual([model.value, field().value, isBad()]);
    await retype('-');
    wrapper!.get<HTMLElement>('button[aria-label=Decrement]').element.click();
    await settle();
    expect([model.value, field().value, isMarked()]).toEqual([-1, '-1', false]);
  });

  it('shows the answer to a stepper button, also with the focus left in the field', async () => {
    await hold<number>(NumberInput, 10, {}, (next, model) => (model.value = Math.min(10, next ?? 1)));
    const up = wrapper!.get<HTMLElement>('button[aria-label=Increment]').element;
    await userEvent.click(up);
    await wait(40);
    expect(field().value).toBe('10');
    field().focus();
    up.click();
    await wait(5);
    expect([field().value, document.activeElement === field()]).toEqual(['10', true]);
  });

  it('is dropped by a form reset, by a number from outside and by a clear', async () => {
    const { model } = await hold<number>(NumberInput, 12);
    const spoil = async (): Promise<void> => {
      await retype('-');
      await leave();
      expect(isMarked()).toBe(true);
    };
    await spoil();
    model.value = 7;
    await settle();
    expect([field().value, isBad(), isMarked()]).toEqual(['7', false, false]);
    await spoil();
    form().reset();
    await settle();
    expect([field().value, isBad(), isMarked()]).toEqual(['12', false, false]);
    await spoil();
    model.value = null;
    await settle();
    expect([field().value, isBad(), isMarked()]).toEqual(['', false, false]);
  });

  it('holds its form back, and sends the held number from one that asked for no checks', async () => {
    const strict = await hold<number>(NumberInput, 12);
    await retype('5', 'e', '{Enter}');
    expect([strict.submits, isMarked(), strict.model.value]).toEqual([[], true, 5]);
    unmount();
    const loose = await hold<number>(NumberInput, 12, {}, undefined, { novalidate: true });
    await retype('5', 'e', '{Enter}');
    expect([loose.submits, isMarked()]).toEqual([[['5']], true]);
  });
});

describe.each<[string, Component, unknown, string]>([
  ['DateInput', DateInput, february, '2026-02-31'],
  ['TimeInput', TimeInput, Temporal.PlainTime.from('09:30'), '25:00'],
  ['DateTimeInput', DateTimeInput, Temporal.PlainDateTime.from('2026-02-15T09:30'), '2026-02-31 10:00'],
  ['ExactNumberInput', ExactNumberInput, (ExactNumber.parse('12.5') as { value: ExactNumber }).value, '1.'],
])('typed text %s refuses', (_name, component, value, text) => {
  it('stays over the held value, marked and reported once, and holds its form back', async () => {
    const { model, asked, reported, submits } = await hold(component, value);
    await retype(text);
    expect([asked, isMarked()]).toEqual([[], false]);
    await save();
    expect([field().value, isMarked(), asked, reported, submits]).toEqual([text, true, [], [text], []]);
    expect(model.value).toBe(value);
    field().focus();
    await press('{Enter}');
    await leave();
    expect([asked, reported, submits]).toEqual([[], [text], []]);
    expect(form().checkValidity()).toBe(false);
  });

  it('leaves the held value to a form that asked for no checks', async () => {
    const { submits } = await hold(component, value, {}, undefined, { novalidate: true });
    const [held] = sent();
    await retype(text);
    await save();
    expect([submits, isMarked()]).toEqual([[[held]], true]);
  });

  it('keeps its mark until it reads as a value or is empty', async () => {
    const { model } = await hold(component, value);
    await retype(text);
    await leave();
    field().focus();
    await press('{End}', 'x');
    expect(isMarked()).toBe(true);
    await retype('{Backspace}');
    expect([isMarked(), form().checkValidity()]).toEqual([false, true]);
    await leave();
    expect(model.value).toBeNull();
  });

  it('is not flashed away by an owner that answers later', async () => {
    const { asked } = await hold(component, value, {}, (next, model) => {
      setTimeout(() => (model.value = next), 60);
    });
    await retype(text);
    await leave();
    expect([field().value, isMarked()]).toEqual([text, true]);
    await wait(80);
    expect([field().value, isMarked(), asked]).toEqual([text, true, []]);
  });

  it.each([
    ['the owner clears the value', 'clear'],
    ['the form is reset', 'reset'],
  ])('goes when %s', async (_case, how) => {
    const { model } = await hold(component, value);
    await retype(text);
    await leave();
    if (how === 'clear') model.value = null;
    else form().reset();
    await settle();
    expect([field().value === text, isMarked(), form().checkValidity()]).toEqual([false, false, true]);
  });
});

it('sends the held value in the place of the refused text, among others of the same name', async () => {
  const days = ['2026-02-14', '2026-02-15', '2026-02-16'].map((day) => Temporal.PlainDate.from(day));
  wrapper = mount(
    {
      render: () =>
        h(
          'form',
          days.map((day) => h(DateInput, { name: 'held', defaultValue: day })),
        ),
    },
    { attachTo: document.body },
  );
  await settle();
  const middle = form().querySelectorAll('input')[1]!;
  middle.focus();
  middle.select();
  await press('2026-02-31');
  middle.blur();
  await settle();
  expect(sent()).toEqual(['2026-02-14', '2026-02-15', '2026-02-16']);
});

it('sends the held number in its own place, beside an empty field of the same name', async () => {
  const model = shallowRef<Array<number | null>>([null, 12, 7]);
  wrapper = mount(
    {
      render: () =>
        h(
          'form',
          { novalidate: true },
          model.value.map((value, at) =>
            h(NumberInput, {
              name: 'held',
              modelValue: value,
              'onUpdate:modelValue': (next: number | null) =>
                (model.value = model.value.map((held, index) => (index === at ? next : held))),
            }),
          ),
        ),
    },
    { attachTo: document.body },
  );
  await settle();
  const middle = form().querySelectorAll('input')[1]!;
  middle.focus();
  middle.select();
  await press('5', 'e');
  middle.blur();
  await settle();
  expect(sent()).toEqual(['', '5', '7']);
});

describe('an ExactNumberInput whose owner writes an equal number again', () => {
  const parse = (text: string): ExactNumber => (ExactNumber.parse(text) as { value: ExactNumber }).value;

  it('leaves alone what is typed, and what is refused', async () => {
    const { model } = await hold(ExactNumberInput, parse('12'));
    const poll = async (): Promise<void> => {
      model.value = parse('12');
      await settle();
    };
    await retype('1', '5');
    await poll();
    await press('.');
    await poll();
    await press('5');
    expect(field().value).toBe('15.5');
    await retype('1', '.');
    await leave();
    await poll();
    expect([field().value, isMarked()]).toEqual(['1.', true]);
  });
});

it('sends the held number once an ExactNumberInput knows its owner to answer at once, and to decline', async () => {
  const parse = (text: string): ExactNumber => (ExactNumber.parse(text) as { value: ExactNumber }).value;
  const { submits } = await hold(ExactNumberInput, parse('7'), {}, (next, model) => next && (model.value = next));
  await retype('8');
  await sendForm();
  await retype('{Backspace}');
  await sendForm();
  expect(submits).toEqual([['8'], ['8']]);
});

it.for([true, false])(
  'shows the held date as the kind of field changes, to a native one: %s',
  async (isNative, { skip }) => {
    skip(!isNative && !canTypeDates, 'no key spoils a native date here');
    const kind = shallowRef(!isNative);
    wrapper = mount(
      { render: () => h('form', [h(DateInput, { name: 'held', isNative: kind.value, modelValue: february })]) },
      { attachTo: document.body },
    );
    await settle();
    field().focus();
    if (isNative) field().select();
    await press(isNative ? 'abc' : '{Backspace}');
    await leave();
    expect(isMarked()).toBe(true);
    kind.value = isNative;
    await settle();
    expect([field().type, field().value, isMarked(), form().checkValidity()]).toEqual([
      isNative ? 'date' : 'text',
      '2026-02-15',
      false,
      true,
    ]);
  },
);

it('lets the reader pick the held date again over refused text', async () => {
  const { asked } = await hold(DateInput, february);
  await retype('2026-02-31');
  await userEvent.click(wrapper!.get('button[aria-label="Choose date"]').element);
  await settle();
  const picked = document.querySelector<HTMLElement>('[data-date="2026-02-15"]')!;
  await userEvent.click(picked);
  await settle();
  expect([field().value, isMarked(), asked]).toEqual(['2026-02-15', false, []]);
});

describe('a number box of a GradientPicker', () => {
  const box = (): HTMLInputElement => wrapper!.element.querySelector('input[type=number]')!;

  it('takes a number key by key, and waits while it is empty or half typed', async () => {
    const angles: Array<number> = [];
    wrapper = mount(
      { render: () => h(GradientPicker, { 'onUpdate:modelValue': ({ angle }) => angles.push(angle) }) },
      { attachTo: document.body },
    );
    await settle();
    box().focus();
    box().select();
    await press('1', '2', '.', '0', '5');
    expect([box().value, angles]).toEqual(['12.05', [1, 12, 12.05]]);
    box().select();
    await press('{Backspace}', '-');
    expect(angles).toHaveLength(3);
    box().blur();
    await settle();
    expect([box().value, box().validity.badInput]).toEqual(['12.05', false]);
  });
});

describe('a grid cell the browser cannot read', () => {
  /** Mounts a grid of two amounts and opens the first with a half-typed number in it. */
  async function openHalfTyped(): Promise<Array<ReadonlyArray<unknown>>> {
    const changes: Array<ReadonlyArray<unknown>> = [];
    const rows = [
      { id: 'a', amount: 12 },
      { id: 'b', amount: 7 },
    ];
    const amount = {
      key: 'amount',
      header: 'Amount',
      type: DataGridEditorCellType.Number,
      accessor: (row: { amount: number }) => row.amount,
    };
    wrapper = mount(
      {
        render: () =>
          h('div', [
            h(DataGridEditor as Component, {
              rows,
              columns: [amount],
              getKey: (row: { id: string }) => row.id,
              onRowChange: (...change: ReadonlyArray<unknown>) => changes.push(change.slice(1)),
            }),
            h('button', 'Next'),
          ]),
      },
      { attachTo: document.body },
    );
    await settle();
    await userEvent.click(wrapper.element.querySelector('td')!);
    await settle();
    await press('4', 'e');
    expect(isBad()).toBe(true);
    return changes;
  }

  it.each(['{Enter}', '{Tab}'])('stays open and marked on %s, and commits the number typed next', async (key) => {
    const changes = await openHalfTyped();
    await press(key);
    expect([changes, isMarked(), document.activeElement === field()]).toEqual([[], true, true]);
    expect(isBad(), 'the text was wiped').toBe(true);
    await press('{Backspace}');
    expect(isMarked()).toBe(false);
    await press('5', '{Enter}');
    expect(changes).toEqual([['amount', 45]]);
  });

  it('drops the edit once the reader leaves it', async () => {
    const changes = await openHalfTyped();
    await userEvent.click(wrapper!.element.querySelector('button')!);
    await settle();
    expect([changes, wrapper!.element.querySelector('td input')]).toEqual([[], null]);
    expect(wrapper!.element.querySelector('td')!.textContent).toBe('12');
  });
});
