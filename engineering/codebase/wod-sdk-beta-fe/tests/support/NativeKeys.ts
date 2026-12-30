import { userEvent } from 'vitest/browser';

/* What keys do in this browser, tried once on plain elements: it differs by platform and by Playwright's driver. */

/** Presses one key in a plain input of a form; returns its value, and whether promises ran before the submit. */
async function tryKey(type: string, value: string, key: string): Promise<{ value: string; ranPromises: boolean }> {
  const form = document.createElement('form');
  const input = Object.assign(document.createElement('input'), { type, value });
  let isResolved = false;
  let ranPromises = false;
  input.addEventListener('keydown', () => queueMicrotask(() => (isResolved = true)));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    ranPromises = isResolved;
  });
  form.append(input);
  document.body.append(form);
  input.focus();
  await userEvent.keyboard(key);
  form.remove();
  return { value: input.value, ranPromises };
}

/** Whether keys edit a native date or time field: WebKit on Linux ignores every key in one. */
export const canTypeDates = (await tryKey('date', '2026-02-15', '{ArrowUp}')).value !== '2026-02-15';

/** Whether promises run between a key and its submit, as they do for a reader; not for Playwright's Firefox keys. */
export const canAnswerEnter = (await tryKey('text', 'x', '{Enter}')).ranPromises;
