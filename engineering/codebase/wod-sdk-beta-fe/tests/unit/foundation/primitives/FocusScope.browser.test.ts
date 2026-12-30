import { nativeTab } from '../../../BrowserKeyboard';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref, Teleport } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { FocusScope } from '@src/foundation/primitives/focusScope';

const wrappers: Array<VueWrapper> = [];
const hosts: Array<HTMLElement> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  for (const host of hosts.splice(0)) host.remove();
});
function host(): HTMLDivElement {
  const node = document.createElement('div');
  document.body.append(node);
  hosts.push(node);
  return node;
}
function button(text: string): HTMLButtonElement {
  const node = document.createElement('button');
  node.textContent = text;
  host().append(node);
  return node;
}
function byText(text: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll('button')).find((node) => node.textContent === text);
  if (!found) throw new Error(`Missing test control: ${text}`);
  return found;
}
function render(component: ReturnType<typeof defineComponent>): VueWrapper {
  const wrapper = mount(component, { attachTo: host() });
  wrappers.push(wrapper);
  return wrapper;
}

describe('FocusScope browser contract', () => {
  it('makes modal background inert, traps Tab and restores the opening control', async () => {
    const opener = button('open modal');
    const preexisting = host();
    preexisting.setAttribute('inert', 'already');
    opener.focus();
    const wrapper = render(
      defineComponent({
        setup: () => () =>
          h(FocusScope, { isTrapped: true, isModal: true, canLoop: true }, () => [
            h('button', 'first'),
            h('button', 'last'),
          ]),
      }),
    );
    await nextTick();
    expect(document.activeElement).toBe(byText('first'));
    expect(opener.closest('[inert]')).not.toBeNull();
    opener.focus();
    expect(document.activeElement).toBe(byText('first'));
    byText('last').focus();
    await nativeTab();
    expect(document.activeElement).toBe(byText('first'));
    await nativeTab({ shift: true });
    expect(document.activeElement).toBe(byText('last'));
    wrapper.unmount();
    wrappers.splice(wrappers.indexOf(wrapper), 1);
    expect(opener.closest('[inert]')).toBeNull();
    expect(preexisting.getAttribute('inert')).toBe('already');
    expect(document.activeElement).toBe(opener);
  });

  it('lets Tab reach an editor, a summary and the checked radio of a group', async () => {
    render(
      defineComponent({
        setup: () => () =>
          h(FocusScope, { isTrapped: true, isModal: true, canLoop: true }, () => [
            h('button', { id: 'button' }, 'first'),
            h('div', { id: 'editor', contenteditable: 'true' }, 'Notes'),
            h('div', { id: 'plain', contenteditable: '' }, 'Notes'),
            h('details', [h('summary', { id: 'summary' }, 'More'), 'Details']),
            ...['one', 'two'].map((value) =>
              h('input', { id: value, type: 'radio', name: 'pick', value, checked: value === 'one' }),
            ),
          ]),
      }),
    );
    await nextTick();
    const walk = async (shift: boolean): Promise<Array<string | undefined>> => {
      const seen: Array<string | undefined> = [];
      for (let step = 0; step < 5; step += 1) {
        await nativeTab({ shift });
        seen.push(document.activeElement?.id);
      }
      return seen;
    };
    expect(await walk(false)).toEqual(['editor', 'plain', 'summary', 'one', 'button']);
    expect(await walk(true)).toEqual(['one', 'summary', 'plain', 'editor', 'button']);
  });

  it('leaves a nonmodal scope and background available', async () => {
    const outside = button('outside nonmodal');
    const wrapper = render(
      defineComponent({ setup: () => () => h(FocusScope, {}, () => h('button', 'nonmodal action')) }),
    );
    await nextTick();
    expect(outside.closest('[inert]')).toBeNull();
    outside.focus();
    expect(document.activeElement).toBe(outside);
    wrapper.unmount();
    wrappers.splice(wrappers.indexOf(wrapper), 1);
    expect(document.activeElement).toBe(outside);
  });

  it('keeps a nonmodal nested portal inside its parent modal focus boundary', async () => {
    render(
      defineComponent({
        setup: () => () =>
          h(FocusScope, { isTrapped: true, isModal: true, canLoop: true }, () => [
            h('button', 'parent first'),
            h(
              Teleport,
              { to: 'body' },
              h(FocusScope, {}, () => h('button', 'portal child')),
            ),
          ]),
      }),
    );
    await nextTick();
    const child = byText('portal child');
    expect(child.closest('[inert]')).toBeNull();
    child.focus();
    expect(document.activeElement).toBe(child);
    await nativeTab();
    expect(document.activeElement).toBe(byText('parent first'));
  });

  it('gives the initially nested modal priority and restores its parent trigger on close', async () => {
    const innerOpen = ref(false);
    const outerOpen = ref(true);
    const opener = button('outer opener');
    opener.focus();
    render(
      defineComponent({
        setup: () => () =>
          outerOpen.value
            ? h(FocusScope, { isTrapped: true, isModal: true, canLoop: true }, () => [
                h(
                  'button',
                  {
                    onClick: () => {
                      innerOpen.value = true;
                    },
                  },
                  'inner opener',
                ),
                innerOpen.value
                  ? h(
                      Teleport,
                      { to: 'body' },
                      h(FocusScope, { isTrapped: true, isModal: true, canLoop: true }, () =>
                        h('button', 'inner action'),
                      ),
                    )
                  : null,
              ])
            : null,
      }),
    );
    await nextTick();
    byText('inner opener').click();
    await nextTick();
    expect(document.activeElement).toBe(byText('inner action'));
    expect(byText('inner opener').closest('[inert]')).not.toBeNull();
    innerOpen.value = false;
    await nextTick();
    expect(document.activeElement).toBe(byText('inner opener'));
    expect(byText('inner opener').closest('[inert]')).toBeNull();
    outerOpen.value = false;
    await nextTick();
    expect(document.activeElement).toBe(opener);
  });

  it('restores the original opener when a parent closes with a nested modal still mounted', async () => {
    const opened = ref(false);
    const opener = button('close whole tree opener');
    opener.focus();
    render(
      defineComponent({
        setup: () => () =>
          opened.value
            ? h(FocusScope, { isTrapped: true, isModal: true }, () => [
                h('button', 'outer tree action'),
                h(
                  Teleport,
                  { to: 'body' },
                  h(FocusScope, { isTrapped: true, isModal: true }, () => h('button', 'inner tree action')),
                ),
              ])
            : null,
      }),
    );
    opened.value = true;
    await nextTick();
    expect(document.activeElement).toBe(byText('inner tree action'));
    opened.value = false;
    await nextTick();
    expect(document.activeElement).toBe(opener);
    expect(opener.closest('[inert]')).toBeNull();
  });

  it('isolates late background nodes and restores their previous attributes on close', async () => {
    const wrapper = render(
      defineComponent({
        setup: () => () => h(FocusScope, { isModal: true, isTrapped: true }, () => h('button', 'active modal')),
      }),
    );
    await nextTick();
    const late = host();
    late.textContent = 'late background';
    await vi.waitFor(() => expect(late.hasAttribute('inert')).toBe(true));
    wrapper.unmount();
    wrappers.splice(wrappers.indexOf(wrapper), 1);
    expect(late.hasAttribute('inert')).toBe(false);
  });

  it('isolates and restores focus in the owning iframe document', async () => {
    const frame = document.createElement('iframe');
    // Wait for the final document before focusing; a new iframe starts with a transient document.
    await new Promise<void>((resolve) => {
      frame.addEventListener('load', () => resolve(), { once: true });
      frame.srcdoc = '<!doctype html><html><body></body></html>';
      host().append(frame);
    });
    const ownedDocument = frame.contentDocument;
    if (!ownedDocument) throw new Error('Missing iframe document');
    const opener = ownedDocument.createElement('button');
    opener.textContent = 'iframe opener';
    ownedDocument.body.append(opener);
    frame.contentWindow?.focus();
    opener.focus();
    expect(ownedDocument.activeElement).toBe(opener);
    const target = ownedDocument.createElement('div');
    ownedDocument.body.append(target);
    const wrapper = mount(
      defineComponent({
        setup: () => () => h(FocusScope, { isModal: true, isTrapped: true }, () => h('button', 'iframe action')),
      }),
      { attachTo: target },
    );
    wrappers.push(wrapper);
    await nextTick();
    expect(opener.hasAttribute('inert')).toBe(true);
    expect(ownedDocument.activeElement?.textContent).toBe('iframe action');
    expect(frame.closest('[inert]')).toBeNull();
    wrapper.unmount();
    wrappers.splice(wrappers.indexOf(wrapper), 1);
    expect(opener.hasAttribute('inert')).toBe(false);
    expect(ownedDocument.activeElement).toBe(opener);
  });

  it('skips hidden, disabled and negative-tabindex controls', async () => {
    render(
      defineComponent({
        setup: () => () =>
          h(FocusScope, { isTrapped: true, isModal: true }, () => [
            h('button', { style: { visibility: 'hidden' } }, 'invisible'),
            h('fieldset', { disabled: true }, h('button', 'fieldset disabled')),
            h('button', { tabindex: -2 }, 'negative tab index'),
            h('button', 'eligible'),
          ]),
      }),
    );
    await nextTick();
    expect(document.activeElement).toBe(byText('eligible'));
  });
});
