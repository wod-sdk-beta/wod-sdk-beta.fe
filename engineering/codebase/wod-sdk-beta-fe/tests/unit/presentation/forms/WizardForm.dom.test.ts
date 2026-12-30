import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { WizardForm, WizardFormFooter, WizardFormStep, WizardFormSteps } from '@src/presentation/forms';
import { settle } from '../../../support/Async';

interface Options {
  readonly props?: Record<string, unknown>;
  readonly validate?: () => boolean | Promise<boolean>;
  readonly hasStrip?: boolean;
}

function mountWizard({ props = {}, validate, hasStrip = true }: Options = {}): VueWrapper {
  return mount(WizardForm, {
    props,
    slots: {
      default: () => [
        hasStrip ? h(WizardFormSteps) : null,
        h(WizardFormStep, { id: 'account', label: 'Account', validate }, () => 'Account panel'),
        h(WizardFormStep, { id: 'plan', label: 'Plan', isOptional: true }, () => 'Plan panel'),
        h(WizardFormStep, { id: 'review', label: 'Review', isFinal: true }, () => 'Review panel'),
        h(WizardFormFooter),
      ],
    },
    attachTo: document.body,
  });
}

function button(wrapper: VueWrapper, text: string): HTMLButtonElement | undefined {
  return [...(wrapper.element as HTMLElement).querySelectorAll<HTMLButtonElement>('button')].find(
    (node) => node.textContent?.trim() === text,
  );
}

function tab(wrapper: VueWrapper, label: string): HTMLButtonElement {
  return [...(wrapper.element as HTMLElement).querySelectorAll<HTMLButtonElement>('[role=tab]')].find((node) =>
    node.textContent?.includes(label),
  )!;
}

function panelText(wrapper: VueWrapper): string {
  return wrapper.get('[role=tabpanel]').text();
}

describe('WizardForm', () => {
  it('offers no Back while `showPrev` is off', async () => {
    const wrapper = mount(WizardForm, {
      slots: {
        default: () => [
          h(WizardFormStep, { id: 'a' }),
          h(WizardFormStep, { id: 'b' }),
          h(WizardFormFooter, { showPrev: false }),
        ],
      },
      attachTo: document.body,
    });
    await settle();
    button(wrapper, 'Next')!.click();
    await settle();

    expect(button(wrapper, 'Back')).toBeUndefined();
  });

  it('walks forward and back, and re-opens only visited steps from the strip', async () => {
    const wrapper = mountWizard();
    await settle();
    expect(panelText(wrapper)).toBe('Account panel');
    expect(button(wrapper, 'Back')).toBeUndefined();
    expect(tab(wrapper, 'Review').getAttribute('aria-disabled')).toBe('true');

    button(wrapper, 'Next')!.click();
    await settle();
    expect(panelText(wrapper)).toBe('Plan panel');
    expect(tab(wrapper, 'Plan').getAttribute('aria-selected')).toBe('true');
    expect(tab(wrapper, 'Plan').textContent).toContain('(optional)');

    tab(wrapper, 'Review').click();
    await settle();
    expect(panelText(wrapper)).toBe('Plan panel');

    button(wrapper, 'Back')!.click();
    await settle();
    expect(panelText(wrapper)).toBe('Account panel');
    tab(wrapper, 'Plan').click();
    await settle();
    expect(panelText(wrapper)).toBe('Plan panel');
    expect(wrapper.emitted('update:currentStep')).toEqual([['plan'], ['account'], ['plan']]);
  });

  it('holds the step while its validator declines, and shows the pending state while it runs', async () => {
    let release!: (ok: boolean) => void;
    const validate = vi.fn(() => new Promise<boolean>((resolve) => (release = resolve)));
    const wrapper = mountWizard({ validate });
    await settle();
    const next = button(wrapper, 'Next')!;
    next.focus();
    next.click();
    await settle();
    // Not `disabled`, which would drop the keyboard; the text stays as the name.
    expect([next.getAttribute('aria-disabled'), next.getAttribute('aria-busy'), next.disabled]).toEqual([
      'true',
      'true',
      false,
    ]);
    expect(next.textContent).toContain('…');
    expect(next.textContent).toContain('Next');
    next.click();
    expect(validate).toHaveBeenCalledTimes(1);
    release(false);
    await settle();
    expect(document.activeElement).toBe(next);
    expect(next.getAttribute('aria-disabled')).toBeNull();
    expect(panelText(wrapper)).toBe('Account panel');
    button(wrapper, 'Next')!.click();
    await settle();
    release(true);
    await settle();
    expect(panelText(wrapper)).toBe('Plan panel');
    expect(validate).toHaveBeenCalledTimes(2);
  });

  it('awaits the completion handler on the final step', async () => {
    let finish!: () => void;
    const onComplete = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const wrapper = mountWizard({ props: { onComplete, defaultCurrentStep: 'review' } });
    await settle();
    const submit = button(wrapper, 'Finish')!;
    submit.click();
    await settle();
    submit.click();
    button(wrapper, 'Back')!.click();
    await settle();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(panelText(wrapper)).toBe('Review panel');
    expect(submit.getAttribute('aria-disabled')).toBe('true');
    finish();
    await settle();
    expect(submit.getAttribute('aria-disabled')).toBeNull();
  });

  it('only requests a step change while controlled', async () => {
    const wrapper = mountWizard({ props: { currentStep: 'account' } });
    await settle();
    button(wrapper, 'Next')!.click();
    await settle();
    expect(wrapper.emitted('update:currentStep')).toEqual([['plan']]);
    expect(panelText(wrapper)).toBe('Account panel');
    await wrapper.setProps({ currentStep: 'plan' });
    await settle();
    expect(panelText(wrapper)).toBe('Plan panel');
  });

  it('drops Back and step jumps when going back is off', async () => {
    const wrapper = mountWizard({ props: { canGoBack: false, defaultCurrentStep: 'plan' } });
    await settle();
    expect(button(wrapper, 'Back')).toBeUndefined();
    tab(wrapper, 'Account').click();
    await settle();
    expect(panelText(wrapper)).toBe('Plan panel');
  });

  it('names each panel by its tab, with one tab stop and arrow keys along the strip', async () => {
    const wrapper = mountWizard();
    await settle();
    const panel = wrapper.get('[role=tabpanel]').element;
    const account = tab(wrapper, 'Account');
    expect(panel.getAttribute('aria-labelledby')).toBe(account.id);
    expect(account.getAttribute('aria-controls')).toBe(panel.id);
    expect(document.getElementById(account.id)).toBe(account);
    expect([...wrapper.element.querySelectorAll('[role=tab]')].map((node) => node.getAttribute('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
    ]);
    account.focus();
    account.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(tab(wrapper, 'Plan'));
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(tab(wrapper, 'Review'));
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(account);
  });

  it('keeps two wizards in one app from sharing ids, and leaves a strip-less panel unnamed', async () => {
    const wizard = (): ReturnType<typeof h> =>
      h(WizardForm, null, () => [h(WizardFormSteps), h(WizardFormStep, { id: 'account', label: 'Account' })]);
    const pair = mount({ render: () => h('div', [wizard(), wizard()]) }, { attachTo: document.body });
    await settle();
    const ids = [...pair.element.querySelectorAll('[role=tab]')].map((node) => node.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    const bare = mountWizard({ hasStrip: false });
    await settle();
    expect(bare.get('[role=tabpanel]').attributes('aria-labelledby')).toBeUndefined();
  });

  it('returns from the strip to every step the reader has been on, the one it opened on included', async () => {
    const wrapper = mountWizard({ props: { defaultCurrentStep: 'plan' } });
    await settle();
    button(wrapper, 'Next')!.click();
    await settle();
    expect(panelText(wrapper)).toBe('Review panel');
    tab(wrapper, 'Plan').click();
    await settle();
    expect(panelText(wrapper)).toBe('Plan panel');
  });

  it('counts no step as visited that its owner declined to open', async () => {
    const wrapper = mountWizard({ props: { currentStep: 'account' } });
    await settle();
    button(wrapper, 'Next')!.click();
    await settle();
    expect(tab(wrapper, 'Plan').getAttribute('aria-disabled')).toBe('true');
  });

  it('forgets a step under the id it had before', async () => {
    const wrapper = mount(
      (props: { id: string }) =>
        h(WizardForm, null, () => [h(WizardFormSteps), h(WizardFormStep, { id: props.id }, () => props.id)]),
      { props: { id: 'a' } },
    );
    await settle();
    await wrapper.setProps({ id: 'b' });
    await settle();
    expect(wrapper.findAll('[role=tab]').map((node) => node.text())).toEqual(['1 b']);
    expect(wrapper.get('[role=tabpanel]').text()).toBe('b');
  });

  it('puts a step that appears later in its place, and stays on the one the reader is on', async () => {
    const wrapper = mount(
      (props: { extra: ReadonlyArray<string> }) =>
        h(WizardForm, null, () => [
          h(WizardFormSteps),
          props.extra.includes('first') ? h(WizardFormStep, { key: 'first', id: 'first' }, () => 'first') : null,
          h(WizardFormStep, { key: 'a', id: 'a' }, () => 'a'),
          props.extra.includes('middle') ? h(WizardFormStep, { key: 'middle', id: 'middle' }, () => 'middle') : null,
          h(WizardFormStep, { key: 'b', id: 'b' }, () => 'b'),
          h(WizardFormFooter),
        ]),
      { props: { extra: [] as ReadonlyArray<string> }, attachTo: document.body },
    );
    const tabs = (): ReadonlyArray<string> => wrapper.findAll('[role=tab]').map((node) => node.text().slice(2));
    await settle();
    await wrapper.setProps({ extra: ['first', 'middle'] });
    await settle();
    expect(tabs()).toEqual(['first', 'a', 'middle', 'b']);
    expect(wrapper.get('[role=tabpanel]').text()).toBe('a');
    button(wrapper as unknown as VueWrapper, 'Next')!.click();
    await settle();
    expect(wrapper.get('[role=tabpanel]').text()).toBe('middle');
  });

  it('completes on the last step when none is marked final', async () => {
    const onComplete = vi.fn();
    const wrapper = mount(WizardForm, {
      props: { onComplete },
      slots: { default: () => [h(WizardFormStep, { id: 'a' }), h(WizardFormStep, { id: 'b' }), h(WizardFormFooter)] },
      attachTo: document.body,
    });
    await settle();
    button(wrapper, 'Next')!.click();
    await settle();
    expect(onComplete).not.toHaveBeenCalled();
    button(wrapper, 'Finish')!.click();
    await settle();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('stays where its owner moved it while a check ran', async () => {
    let release!: (ok: boolean) => void;
    const validate = (): Promise<boolean> => new Promise((resolve) => (release = resolve));
    const wrapper = mountWizard({ validate, props: { currentStep: 'account' } });
    await settle();
    button(wrapper, 'Next')!.click();
    await settle();
    await wrapper.setProps({ currentStep: 'plan' });
    release(true);
    await settle();
    expect(wrapper.emitted('update:currentStep')).toBeUndefined();
    expect(panelText(wrapper)).toBe('Plan panel');
  });

  it.each<[string, Record<string, unknown>, Options['validate']]>([
    ['a check', {}, () => Promise.reject(new Error('offline'))],
    [
      'the completion handler',
      { defaultCurrentStep: 'review', onComplete: () => Promise.reject(new Error('offline')) },
      undefined,
    ],
  ])('hands an error of %s to the app, and stays usable on its step', async (_name, props, validate) => {
    const errorHandler = vi.fn();
    const wrapper = mount(WizardForm, {
      props,
      slots: {
        default: () => [
          h(WizardFormStep, { id: 'account', validate }, () => 'Account panel'),
          h(WizardFormStep, { id: 'review' }, () => 'Review panel'),
          h(WizardFormFooter),
        ],
      },
      global: { config: { errorHandler } },
      attachTo: document.body,
    });
    await settle();
    const panel = panelText(wrapper);
    const next = wrapper.findAll('button').at(-1)!;
    await next.trigger('click');
    await settle();
    expect(errorHandler.mock.calls.map(([error]) => (error as Error).message)).toEqual(['offline']);
    expect(panelText(wrapper)).toBe(panel);
    expect(next.attributes('aria-disabled')).toBeUndefined();
  });

  it('keeps the keyboard when Back leaves on the first step', async () => {
    const wrapper = mountWizard({ props: { defaultCurrentStep: 'plan' } });
    await settle();
    const back = button(wrapper, 'Back')!;
    back.focus();
    back.click();
    await settle();
    expect(document.activeElement).toBe(button(wrapper, 'Next'));
  });

  it('speaks the language of the page', async () => {
    const messages = { 'WizardFormFooter.nextLabel': 'Weiter', 'WizardFormSteps.steps': 'Schritte' };
    const wrapper = mount({
      render: () =>
        h(LocaleProvider, { messages }, () =>
          h(WizardForm, null, () => [
            h(WizardFormSteps),
            h(WizardFormStep, { id: 'a' }, () => 'a'),
            h(WizardFormStep, { id: 'b' }, () => 'b'),
            h(WizardFormFooter),
          ]),
        ),
    });
    await settle();
    expect(wrapper.findAll('button').at(-1)!.text()).toBe('Weiter');
    expect(wrapper.get('[role=tablist]').attributes('aria-label')).toBe('Schritte');
  });
});
