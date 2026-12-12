import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import Avatar from '@src/presentation/display/avatar/Avatar.vue';

describe('Avatar takes presets only', () => {
  it('a raw size writes no inline box', () => {
    const wrapper = mount(Avatar, { props: { size: 48 as never, name: 'Ada Lovelace' } });
    try {
      const avatar = wrapper.get('span').element;
      expect(avatar.style.width).toBe('');
      expect(avatar.style.height).toBe('');
    } finally {
      wrapper.unmount();
    }
  });

  it('each step sets its box class', () => {
    const wrapper = mount(Avatar, { props: { size: '2xl', name: 'Ada Lovelace' } });
    try {
      const avatar = wrapper.get('span').element;
      expect(avatar.classList.contains('h-20')).toBe(true);
      expect(avatar.classList.contains('w-20')).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });
});
