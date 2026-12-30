import { h, nextTick, shallowRef } from 'vue';
import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import NavigationProgress from '@src/router/adapters/vueRouter/navigationProgress/NavigationProgress.vue';
import ProgressProvider from '@src/router/ProgressProvider.vue';
import { createNavigationProgress } from '@src/router/hooks/UseNavigationProgress';
import { NavigationProgressMode } from '@src/router/NavigationProgressModes';

it('takes an attribute that arrives after mount', async () => {
  const progress = createNavigationProgress();
  const late = shallowRef<Record<string, string>>({});
  const finish = progress.begin();
  const wrapper = mount({
    setup: () => () =>
      h(ProgressProvider, { state: progress }, () =>
        h(NavigationProgress, { mode: NavigationProgressMode.Manual, ...late.value }),
      ),
  });
  try {
    const bar = () => wrapper.get('[role="progressbar"]');
    expect(bar().attributes('aria-label')).toBe('Loading');

    late.value = { 'data-testid': 'late', 'aria-label': 'Saving', class: 'opacity-50' };
    await nextTick();

    expect(bar().attributes('data-testid')).toBe('late');
    expect(bar().attributes('aria-label')).toBe('Saving');
    expect(bar().classes()).toContain('opacity-50');
  } finally {
    finish();
    wrapper.unmount();
  }
});
