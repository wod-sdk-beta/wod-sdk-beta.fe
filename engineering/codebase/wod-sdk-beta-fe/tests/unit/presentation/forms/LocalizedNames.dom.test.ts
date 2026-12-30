import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, type Component } from 'vue';
import { Star } from 'lucide-vue-next';
import { LocaleProvider } from '@src/foundation/i18n';
import { IconPicker, JsonEditor, KnobInput, PasswordInput } from '@src/presentation/forms';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
});

/** Mounts `node` under a locale provider carrying `messages`. */
function localized(messages: Record<string, string>, node: () => ReturnType<typeof h>): VueWrapper {
  const wrapper = mount(defineComponent({ render: () => h(LocaleProvider, { messages }, node) }));
  wrappers.push(wrapper);
  return wrapper;
}

describe('localized fallback names', () => {
  it('names an unlabelled knob from the locale instead of the component name', () => {
    const plain = localized({}, () => h(KnobInput as Component));
    expect(plain.get('[role=slider]').attributes('aria-label')).toBe('Knob');
    const german = localized({ 'KnobInput.label': 'Drehregler' }, () => h(KnobInput as Component));
    expect(german.get('[role=slider]').attributes('aria-label')).toBe('Drehregler');
  });

  it('names an unlabelled icon grid from the locale', () => {
    const icons = { star: Star };
    const plain = localized({}, () => h(IconPicker as Component, { icons }));
    expect(plain.get('[role=group]').attributes('aria-label')).toBe('Icons');
    const german = localized({ 'IconPicker.icons': 'Symbole' }, () => h(IconPicker as Component, { icons }));
    expect(german.get('[role=group]').attributes('aria-label')).toBe('Symbole');
  });

  it('words the icon search from the locale, with the prop winning', () => {
    const search = (messages: Record<string, string>, props: Record<string, unknown> = {}) =>
      localized(messages, () => h(IconPicker as Component, { icons: { star: Star }, ...props }))
        .get('input[type=search]')
        .attributes('placeholder');
    const german = { 'IconPicker.searchPlaceholder': 'Symbole suchen…' };

    expect(search({})).toBe('Search icons…');
    expect(search(german)).toBe('Symbole suchen…');
    expect(search(german, { searchPlaceholder: 'Find an icon' })).toBe('Find an icon');
  });

  it('names the password visibility toggle from the locale, with props winning', async () => {
    const plain = localized({}, () => h(PasswordInput as Component));
    const toggle = plain.get('button');
    expect(toggle.attributes('aria-label')).toBe('Show password');
    expect(toggle.attributes('aria-pressed')).toBe('false');
    await toggle.trigger('click');
    expect(toggle.attributes('aria-label')).toBe('Hide password');
    expect(plain.get('input').attributes('type')).toBe('text');

    const uzbek = localized(
      { 'PasswordInput.revealLabel': 'Parolni ko‘rsatish', 'PasswordInput.concealLabel': 'Parolni yashirish' },
      () => h(PasswordInput as Component),
    );
    expect(uzbek.get('button').attributes('aria-label')).toBe('Parolni ko‘rsatish');
    await uzbek.get('button').trigger('click');
    expect(uzbek.get('button').attributes('aria-label')).toBe('Parolni yashirish');

    const russian = localized({ 'PasswordInput.revealLabel': 'Parolni ko‘rsatish' }, () =>
      h(PasswordInput as Component, { revealLabel: 'Показать пароль', concealLabel: 'Скрыть пароль' }),
    );
    expect(russian.get('button').attributes('aria-label')).toBe('Показать пароль');
    await russian.get('button').trigger('click');
    expect(russian.get('button').attributes('aria-label')).toBe('Скрыть пароль');
  });

  it('names JSON tree toggles from the locale', () => {
    const german = localized(
      { 'JsonEditorTreeNode.collapse': 'Einklappen', 'JsonEditorTreeNode.expand': 'Ausklappen' },
      () => h(JsonEditor as Component, { defaultValue: { nested: { a: 1 } }, defaultMode: 'tree' }),
    );
    const labels = german.findAll('[role=treeitem] button').map((node) => node.attributes('aria-label'));
    expect(labels.some((label) => label === 'Einklappen' || label === 'Ausklappen')).toBe(true);
    expect(labels).not.toContain('Collapse');
    expect(labels).not.toContain('Expand');
  });
});
