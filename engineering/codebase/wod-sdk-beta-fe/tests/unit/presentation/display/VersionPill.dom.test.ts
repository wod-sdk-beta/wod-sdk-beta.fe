import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { VersionPill } from '@src/presentation/display';
import { VersionPillExtensions } from '@src/presentation/display/versionPill/VersionPillExtensions';

function pill(props: Record<string, unknown>): VueWrapper {
  return mount(VersionPill, { props: { version: '0.15.4', ...props } });
}

describe('VersionPill', () => {
  it('shows a numbered release with a v prefix', () => {
    expect(pill({}).text()).toBe('v0.15.4');
  });

  it('drops build metadata', () => {
    expect(pill({ version: '0.15.4+abc1234' }).text()).toBe('v0.15.4');
  });

  it('shows a named build as it is', () => {
    expect(pill({ version: 'dev' }).text()).toBe('dev');
  });

  it.each(['0.15.4', '0.15.4+def5678', 'v0.15.4', ' 0.15.4 '])('stays a plain span while %s is running', (running) => {
    const wrapper = pill({ version: '0.15.4+abc1234', runningVersion: running });
    expect(wrapper.element.tagName).toBe('SPAN');
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.attributes('data-stale')).toBeUndefined();
  });

  it('stays a plain span without a running version', () => {
    expect(pill({ runningVersion: null }).element.tagName).toBe('SPAN');
  });

  it('becomes a stale button naming the running version', () => {
    const wrapper = pill({ runningVersion: '0.15.5+abc' });
    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('data-stale')).toBeDefined();
    expect(wrapper.text()).toBe('v0.15.5');
    expect(wrapper.attributes('title')).toContain('0.15.5');
    expect(wrapper.attributes('title')).toContain('0.15.4');
  });

  it('names the stale button with both versions', () => {
    const name = pill({ runningVersion: '0.15.5' }).attributes('aria-label') ?? '';
    expect(name).toContain('v0.15.5');
    expect(name).toContain('v0.15.4');
  });

  it('emits reload on click', async () => {
    const wrapper = pill({ runningVersion: '0.15.5' });
    await wrapper.trigger('click');
    expect(wrapper.emitted('reload')).toHaveLength(1);
  });

  it('carries its hook and exposes its element in either form', async () => {
    const wrapper = mount(VersionPill, { props: { version: '0.15.4' } });
    expect(wrapper.attributes('data-version-pill')).toBeDefined();
    expect(wrapper.vm.el).toBe(wrapper.element);

    await wrapper.setProps({ runningVersion: '0.15.5' });
    expect(wrapper.attributes('data-version-pill')).toBeDefined();
    expect(wrapper.vm.el?.tagName).toBe('BUTTON');
  });

  it('substitutes the label template', () => {
    expect(pill({ label: 'Build {version}' }).attributes('title')).toBe('Build v0.15.4');
  });

  it('substitutes the update label template', () => {
    const wrapper = pill({ runningVersion: '0.15.5', updateLabel: '{running} replaces {version}' });
    expect(wrapper.attributes('title')).toBe('v0.15.5 replaces v0.15.4');
    expect(wrapper.attributes('aria-label')).toBe('v0.15.5 replaces v0.15.4');
  });
});

describe('VersionPillExtensions.isStale', () => {
  it('reads null, undefined and empty as not stale', () => {
    expect(VersionPillExtensions.isStale('0.15.4', null)).toBe(false);
    expect(VersionPillExtensions.isStale('0.15.4', undefined)).toBe(false);
    expect(VersionPillExtensions.isStale('0.15.4', '')).toBe(false);
    expect(VersionPillExtensions.isStale('0.15.4', '  ')).toBe(false);
  });

  it('offers no reload from a version it does not know', () => {
    expect(VersionPillExtensions.isStale('', '0.15.5')).toBe(false);
  });

  it('compares releases only', () => {
    expect(VersionPillExtensions.isStale('0.15.4', 'v0.15.4+x')).toBe(false);
    expect(VersionPillExtensions.isStale('0.15.4', '0.15.5')).toBe(true);
    expect(VersionPillExtensions.isStale('dev', '0.15.5')).toBe(true);
  });
});
