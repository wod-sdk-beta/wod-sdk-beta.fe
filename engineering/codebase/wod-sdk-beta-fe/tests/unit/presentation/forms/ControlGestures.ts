import { nextTick } from 'vue';
import { settle } from '../../../support/Async';

/* Tries on a control every way a reader changes a value, and reads what the control then submits. What a browser keeps
   from an element is kept from it here: a disabled one gets no event, and no text reaches a native `readonly` field. */

/** Selects the parts a reader can press, focus or type into. */
const PartSelector =
  'button, input:not([type=hidden]), textarea, select, label, canvas, td, [tabindex], [role=option], [role=button]';

/** Contains the presses that move, pick, type, erase or record in some control. */
const KeyPresses: ReadonlyArray<KeyboardEventInit> = [
  ...['Enter', ' ', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'PageUp', 'End', 'Home', 'Delete', '7'].map(
    (key) => ({ key }),
  ),
  { key: 'j', code: 'KeyJ', ctrlKey: true },
];

/** Contains the input types whose value a native `readonly` does not protect. */
const UnprotectedTypes: ReadonlySet<string> = new Set(['checkbox', 'radio', 'range', 'color', 'file']);

/** The parts of one kind a pass tries: a month has 42 equal days. */
const PartsPerKind = 6;

/** The parts of one kind in one container that get every key: its equal parts share one key handler. */
const KeyedPerKind = 2;

/** Selects what holds parts of its own, so a panel that opens has its keys tried again. */
const ContainerSelector = '[role=grid], [role=listbox], [role=menu], [role=dialog], [role=group], form';

/** The passes a panel inside an opened panel needs. */
const PassCount = 3;

type Part = HTMLElement & { readonly disabled?: boolean };

const cancelable = { bubbles: true, cancelable: true } as const;

/** Whether the browser counts an element as disabled: by its own attribute, or a fieldset's. */
function isDisabled(part: Part): boolean {
  return part.disabled === true || (part.disabled === false && part.closest('fieldset[disabled]') !== null);
}

async function send(part: Part, event: Event, data: Record<string, unknown> = {}): Promise<void> {
  if (!part.isConnected || isDisabled(part)) return;
  for (const [name, value] of Object.entries(data)) Object.defineProperty(event, name, { value });
  part.dispatchEvent(event);
  await nextTick();
}

/** Clicks a part. A cancelled click gives a radio group its choice back, which happy-dom leaves empty. */
function click(part: Part): void {
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[type=radio]:checked')];
  let isCancelled = false;
  const watchClick = (event: Event): void => void (isCancelled ||= event.defaultPrevented);
  window.addEventListener('click', watchClick);
  part.click();
  window.removeEventListener('click', watchClick);
  if (isCancelled) for (const radio of radios) radio.checked = true;
}

/** Drags across a part, then clicks it once and twice. */
async function press(part: Part): Promise<void> {
  const at = (x: number, y: number) => ({ ...cancelable, pointerId: 1, buttons: 1, clientX: x, clientY: y });
  await send(part, new PointerEvent('pointerdown', at(20, 20)));
  await send(part, new PointerEvent('pointermove', at(70, 60)));
  await send(part, new PointerEvent('pointerup', at(70, 60)));
  if (!part.isConnected || isDisabled(part)) return;
  part.focus();
  click(part);
  await nextTick();
  await send(part, new MouseEvent('dblclick', cancelable));
}

/** Pastes text and drops a file. */
async function transfer(part: Part, text: string): Promise<void> {
  const data = { files: [new File(['x'], 'a.txt')], items: [], types: ['Files'], getData: () => text };
  await send(part, new Event('paste', cancelable), { clipboardData: data });
  await send(part, new Event('drop', cancelable), { dataTransfer: data });
}

/** Puts a new value into a native field the way its type takes one; `false` when the browser keeps it out. */
function fill(part: Part, text: string): boolean {
  if (isDisabled(part)) return false;
  if (part instanceof HTMLSelectElement) {
    part.value = part.options[part.options.length - 1]?.value ?? '';
    return true;
  }
  if (part instanceof HTMLTextAreaElement) {
    if (!part.readOnly) part.value = text;
    return !part.readOnly;
  }
  if (!(part instanceof HTMLInputElement) || (part.readOnly && !UnprotectedTypes.has(part.type))) return false;
  if (part.type === 'checkbox' || part.type === 'radio') return false; // The click covers it.
  if (part.type === 'file') {
    /* Files arrive through the dialog alone, which a prevented click keeps shut. */
    if (!part.dispatchEvent(new MouseEvent('click', cancelable))) return false;
    Object.defineProperty(part, 'files', { configurable: true, value: [new File(['x'], 'a.txt')] });
  } else {
    part.value = part.type === 'color' ? '#00ff00' : text;
  }
  return true;
}

/** Types into a field, picks the last choice of a select or hands a file input a file, then leaves it. */
async function type(part: Part, text: string): Promise<void> {
  if (!fill(part, text)) return;
  await send(part, new InputEvent('input', { ...cancelable, inputType: 'insertText', data: text }));
  await send(part, new Event('change', cancelable));
  await send(part, new KeyboardEvent('keydown', { ...cancelable, key: 'Enter' }));
  await send(part, new FocusEvent('blur'));
  await send(part, new FocusEvent('focusout', cancelable));
}

/** Presses each key on a part, and types into an editor that a key opened inside it. */
async function pressKeys(part: Part, text: string): Promise<void> {
  for (const init of KeyPresses) {
    await send(part, new KeyboardEvent('keydown', { ...cancelable, ...init }));
    await send(part, new KeyboardEvent('keyup', { ...cancelable, ...init }));
    const editor = document.activeElement;
    if (editor instanceof HTMLInputElement && editor !== part && part.contains(editor)) await type(editor, text);
  }
}

const kindOf = (part: Element): string => `${part.tagName} ${part.getAttribute('role')} ${part.getAttribute('type')}`;

/** Returns the parts not tried yet, a few of each kind. */
function untried(tried: ReadonlySet<Element>): ReadonlyArray<Part> {
  const counts = new Map<string, number>();
  return [...document.querySelectorAll<Part>(PartSelector)].filter((part) => {
    if (tried.has(part)) return false;
    const kind = kindOf(part);
    const count = (counts.get(kind) ?? 0) + 1;
    counts.set(kind, count);
    return count <= PartsPerKind;
  });
}

/** Counts the parts that got the keys, by container and kind, and says whether this one still does. */
function takesKeys(part: Part, keyed: Map<Element, Map<string, number>>): boolean {
  const container = part.parentElement?.closest(ContainerSelector) ?? document.body;
  const kinds = keyed.get(container) ?? new Map<string, number>();
  keyed.set(container, kinds);
  const count = (kinds.get(kindOf(part)) ?? 0) + 1;
  kinds.set(kindOf(part), count);
  return count <= KeyedPerKind;
}

/** Tries every part on the page, and again the parts of each panel that opens; `text` is what gets typed and pasted. */
export async function tryEveryPath(text: string): Promise<void> {
  const tried = new Set<Element>();
  const keyed = new Map<Element, Map<string, number>>();
  for (let pass = 0; pass < PassCount; pass += 1) {
    await settle();
    for (const part of untried(tried)) {
      tried.add(part);
      await press(part);
      await transfer(part, text);
      await type(part, text);
      if (takesKeys(part, keyed)) await pressKeys(part, text);
    }
  }
  await settle();
}

/** Defines one name and value a form submits; a file counts by its name. */
export type SubmittedEntry = readonly [name: string, value: string];

/** Returns what a browser submits: happy-dom also sends disabled fields, and those another `form` id gives away. */
export function submittedEntries(form: HTMLFormElement): ReadonlyArray<SubmittedEntry> {
  const fields = form.querySelectorAll<HTMLInputElement>('input[name], textarea[name], select[name]');
  return [...fields].flatMap((field): ReadonlyArray<SubmittedEntry> => {
    const owner = field.getAttribute('form');
    if (owner === '' || (owner !== null && owner !== form.id)) return [];
    if (isDisabled(field) || (['checkbox', 'radio'].includes(field.type) && !field.checked)) return [];
    if (field.type === 'file') return [...(field.files ?? [])].map((file) => [field.name, file.name]);
    return [[field.name, field.value]];
  });
}
