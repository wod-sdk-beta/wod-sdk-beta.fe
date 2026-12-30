import { describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { LocaleProvider } from '@src/foundation/i18n';
import {
  AvatarGroup,
  ChatBubbleCard,
  ChatStatus,
  CommentThreadGroup,
  CommentThreadGroupItem,
  MessageGroup,
  MessageGroupSeparator,
  NotificationCenterGroup,
  NotificationCenterGroupItem,
  ReactionBar,
  ThreadView,
  type MessageGroupHandle,
} from '@src/presentation/display';
import { Avatar } from '@src/presentation/display/avatar';
import { cn } from '@src/foundation/styles';
import { AvatarAutoColorClass } from '@src/presentation/display/avatar/Avatar.variants';
import { settle } from '../../../support/Async';
import { stubMediaQueries } from '../../../support/Viewport';

const reply = (author: string) => h(CommentThreadGroupItem, { author, key: author }, () => 'Reply body');

describe('ThreadView reply count', () => {
  it('words the count with the provider messages and formats the number', () => {
    const wrapper = mount(LocaleProvider, {
      props: {
        locale: 'de-DE',
        messages: { 'ThreadView.replies': '{count} Antworten', 'ThreadView.reply': '{count} Antwort' },
      },
      slots: { default: () => h(ThreadView, null, { default: () => Array.from({ length: 1200 }, () => h('p')) }) },
    });
    expect(wrapper.text()).toContain('1.200 Antworten');
  });

  it('words one reply and none with their own messages', () => {
    const messages = { 'ThreadView.reply': '{count} Antwort', 'ThreadView.noReplies': 'Keine Antworten' };
    const one = mount(LocaleProvider, {
      props: { messages },
      slots: { default: () => h(ThreadView, null, { default: () => [h('p')] }) },
    });
    const none = mount(LocaleProvider, { props: { messages }, slots: { default: () => h(ThreadView) } });
    expect(one.text()).toContain('1 Antwort');
    expect(none.text()).toContain('Keine Antworten');
  });
});

describe('a once listener counts as a listener', () => {
  it('shows the ThreadView close button for @close.once', () => {
    const wrapper = mount(ThreadView, { attrs: { onCloseOnce: () => {} } });
    expect(wrapper.find('button[aria-label="Close thread"]').exists()).toBe(true);
  });

  it('shows the ReactionBar add button for @add.once', () => {
    const wrapper = mount(ReactionBar, { props: { reactions: [] }, attrs: { onAddOnce: () => {} } });
    expect(wrapper.find('button[aria-label="Add reaction"]').exists()).toBe(true);
  });
});

describe('the flags of the conversation parts', () => {
  it('hides the close and add buttons behind their flags, though the listeners are bound', () => {
    const thread = mount(ThreadView, { props: { showCloseButton: false }, attrs: { onClose: () => {} } });
    expect(thread.find('button[aria-label="Close thread"]').exists()).toBe(false);
    const bar = mount(ReactionBar, { props: { reactions: [], showAddButton: false }, attrs: { onAdd: () => {} } });
    expect(bar.find('button').exists()).toBe(false);
  });

  it('follows the newest content only while `canStickToBottom`', () => {
    const scrollTo = vi.spyOn(HTMLElement.prototype, 'scrollTo').mockImplementation(() => {});
    mount(MessageGroup, { props: { canStickToBottom: false } }).unmount();
    expect(scrollTo).not.toHaveBeenCalled();
    mount(MessageGroup).unmount();
    expect(scrollTo).toHaveBeenCalled();
    scrollTo.mockRestore();
  });

  it('draws the jump button for a reader who scrolled away only while `showJumpToBottom`', async () => {
    const wrapper = mount(MessageGroup, { props: { showJumpToBottom: false } });
    const log = wrapper.get<HTMLElement>('[role="log"]');
    Object.defineProperty(log.element, 'scrollHeight', { value: 500 });
    await log.trigger('scroll');
    expect(wrapper.find('button[aria-label="Jump to latest"]').exists()).toBe(false);
    await wrapper.setProps({ showJumpToBottom: true });
    expect(wrapper.find('button[aria-label="Jump to latest"]').exists()).toBe(true);
    wrapper.unmount();
  });
});

describe('Avatar ring', () => {
  it('rings the tile in `ringTone`, and draws none without it', () => {
    expect(mount(Avatar, { props: { ringTone: 'primary' } }).classes()).toContain('ring-primary');
    expect(mount(Avatar).classes()).not.toContain('ring-2');
  });
});

describe('the notification center slots', () => {
  it('draws `actions` in the header and `emptyContent` in place of the placeholder', () => {
    const wrapper = mount(NotificationCenterGroup, {
      slots: { actions: () => 'Host action', emptyContent: () => 'Nothing yet' },
    });
    expect(wrapper.get('header').text()).toContain('Host action');
    expect(wrapper.text()).toContain('Nothing yet');
    expect(wrapper.text()).not.toContain('all caught up');
  });
});

describe('the comment thread is a nested list', () => {
  function thread(replies = () => [reply('Bo'), reply('Cy')]) {
    return mount(CommentThreadGroup, {
      slots: { default: () => h(CommentThreadGroupItem, { author: 'Ada' }, { default: () => 'Body', replies }) },
      attachTo: document.body,
    });
  }

  it('uses list and listitem roles, never tree roles', () => {
    const wrapper = thread();
    expect(wrapper.attributes('role')).toBe('list');
    expect(wrapper.findAll('[role="listitem"]')).toHaveLength(3);
    expect(wrapper.findAll('[role="list"]')).toHaveLength(2);
    expect(wrapper.find('[role="tree"], [role="treeitem"], [role="group"]').exists()).toBe(false);
  });

  it('states the open replies on the controls that fold them', async () => {
    const wrapper = thread();
    const rail = wrapper.get('button[aria-label="Collapse replies"]');
    const target = rail.attributes('aria-controls')!;
    expect(rail.attributes('aria-expanded')).toBe('true');
    expect(wrapper.get(`[id="${target}"]`).attributes('role')).toBe('list');
    await settle();
    await rail.trigger('click');
    expect(wrapper.get('button[aria-label="Expand replies"]').attributes('aria-expanded')).toBe('false');
    expect(wrapper.text()).toContain('Show 2 replies');
  });

  it('words the folded replies by the plural rule of the locale', async () => {
    const wrapper = mount(LocaleProvider, {
      props: {
        locale: 'ru',
        messages: {
          'CommentThreadGroupItem.showReply': 'Показать {count} ответ',
          'CommentThreadGroupItem.showReplies': 'Показать ответы: {count}',
        },
      },
      slots: {
        default: () =>
          h(
            CommentThreadGroupItem,
            { author: 'Ada', defaultCollapsed: true },
            { replies: () => Array.from({ length: 21 }, (_, index) => reply(`r${index}`)) },
          ),
      },
    });
    expect(wrapper.text()).toContain('Показать 21 ответ');
  });

  it('calls the replies slot once for each render', async () => {
    const replies = vi.fn(() => [reply('Bo'), reply('Cy')]);
    const wrapper = thread(replies);
    expect(replies).toHaveBeenCalledTimes(1);
    await settle();
    await wrapper.get('button[aria-label="Collapse replies"]').trigger('click');
    await nextTick();
    expect(replies).toHaveBeenCalledTimes(2);
  });
});

describe('AvatarGroup overlap', () => {
  it('pulls each following avatar back by a CSS length, on the inline start', () => {
    const wrapper = mount(AvatarGroup, {
      props: { overlap: 12 },
      slots: { default: () => [h(Avatar, { name: 'Ada' }), h(Avatar, { name: 'Bo' })] },
    });
    const items = wrapper.element.children as HTMLCollectionOf<HTMLElement>;
    expect(items[0]!.style.marginInlineStart).toBe('');
    expect(items[1]!.style.marginInlineStart).toBe('calc(-1 * 12px)');
  });
});

describe('AvatarGroup count', () => {
  const people = ['Ada', 'Bo', 'Cy', 'Di'].map((name) => () => h(Avatar, { name }));

  it('draws `maxVisible` avatars and counts the rest', () => {
    const wrapper = mount(AvatarGroup, {
      props: { maxVisible: 2 },
      slots: { default: () => people.map((person) => person()) },
    });
    expect(wrapper.findAll('[role="img"]').map((tile) => tile.attributes('aria-label'))).toEqual([
      'Ada',
      'Bo',
      '2 more',
    ]);
  });

  it('takes `maxVisible` as a rounded count, zero included', () => {
    const tiles = (maxVisible: number) =>
      mount(AvatarGroup, { props: { maxVisible }, slots: { default: () => people.map((person) => person()) } })
        .findAll('[role="img"]')
        .map((tile) => tile.attributes('aria-label'));
    expect(tiles(0)).toEqual(['4 more']);
    expect(tiles(-1)).toEqual(['4 more']);
    expect(tiles(2.6)).toEqual(['Ada', 'Bo', 'Cy', '1 more']);
  });

  it('pulls the count tile back like any other', () => {
    const wrapper = mount(AvatarGroup, {
      props: { maxVisible: 1 },
      slots: { default: () => people.map((person) => person()) },
    });
    const tile = wrapper.get('[aria-label="3 more"]').element as HTMLElement;
    expect(tile.style.marginInlineStart).toBe('calc(-1 * 0.5rem)');
  });
});

describe('Avatar image', () => {
  it('falls back to the initials for an address no image may load', () => {
    const wrapper = mount(Avatar, { props: { name: 'Ada Lovelace', src: 'javascript:alert(1)' } });
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.text()).toBe('AL');
    expect(wrapper.attributes()).toMatchObject({ role: 'img', 'aria-label': 'Ada Lovelace' });
  });
});

describe('Avatar auto colour', () => {
  it('sets the hue of the name, which a caller style can override', () => {
    const tinted = mount(Avatar, { props: { name: 'Ada Lovelace', canAutoColor: true } }).element as HTMLElement;
    const overridden = mount(Avatar, {
      props: { name: 'Ada Lovelace', canAutoColor: true },
      attrs: { style: '--avatar-hue: 1' },
    }).element as HTMLElement;
    expect(tinted.style.getPropertyValue('--avatar-hue')).not.toBe('');
    expect(overridden.style.getPropertyValue('--avatar-hue')).toBe('1');
  });

  it('sets no hue when a tone or a gradient owns the colour', () => {
    for (const props of [{ tone: 'primary' as const }, { background: 'gradient' as const }]) {
      const tile = mount(Avatar, { props: { name: 'Ada', canAutoColor: true, ...props } }).element as HTMLElement;
      expect(tile.style.getPropertyValue('--avatar-hue')).toBe('');
    }
  });

  it('keeps the type size beside the arbitrary text colour', () => {
    expect(cn('text-base', AvatarAutoColorClass).split(' ')).toContain('text-base');
  });
});

describe('ChatBubbleCard', () => {
  const card = (props: Record<string, unknown>) => mount(ChatBubbleCard, { props, slots: { default: () => 'Hi' } });

  it('shows the delivery state on the end side only, unless asked', () => {
    const label = '[aria-label="Status: read"]';
    expect(card({ side: 'end', status: ChatStatus.Read }).find(label).exists()).toBe(true);
    expect(card({ status: ChatStatus.Read }).find(label).exists()).toBe(false);
    expect(card({ status: ChatStatus.Read, canShowStatusOnStart: true }).find(label).exists()).toBe(true);
  });

  it('draws a system row without author or meta', () => {
    const wrapper = card({ tone: 'system', author: 'Ada', timestamp: '9:42' });
    expect(wrapper.text()).toBe('Hi');
    expect(wrapper.classes()).toContain('justify-center');
  });
});

describe('MessageGroup', () => {
  it('offers no jump button at the bottom and drops the header band without its slot', () => {
    const wrapper = mount(MessageGroup, { slots: { default: () => h('p', 'one') } });
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.find('[role="log"]').text()).toBe('one');
  });

  it('jumps at once for a reader who asked for less motion', () => {
    const scrollTo = vi.spyOn(Element.prototype, 'scrollTo').mockImplementation(() => undefined);
    const behaviorOf = () => {
      const wrapper = mount(MessageGroup, { slots: { default: () => h('p', 'one') } });
      (wrapper.vm as unknown as MessageGroupHandle).scrollToBottom('smooth');
      return (scrollTo.mock.lastCall as unknown as [ScrollToOptions])[0].behavior;
    };
    expect(behaviorOf()).toBe('smooth');
    stubMediaQueries((query) => query.includes('prefers-reduced-motion'));
    expect(behaviorOf()).toBe('auto');
  });

  it('separates two days, with the label slot over the prop', () => {
    const plain = mount(MessageGroupSeparator, { props: { label: 'Today' } });
    const rich = mount(MessageGroupSeparator, { props: { label: 'Today' }, slots: { label: () => 'Now' } });
    /* The role hides the text from assistive technology, so the label names the separator as well. */
    expect(plain.attributes()).toMatchObject({ role: 'separator', 'aria-label': 'Today' });
    expect(plain.text()).toBe('Today');
    expect(rich.text()).toBe('Now');
  });
});

describe('a selectable notification row', () => {
  function mountRow() {
    return mount(NotificationCenterGroupItem, {
      props: { title: 'Invite' },
      attrs: { onSelect: () => {} },
      slots: { actions: () => h('button', { type: 'button' }, 'Accept') },
      attachTo: document.body,
    });
  }

  it('puts its own button beside the actions, named by the title and described by the rest', () => {
    const wrapper = mount(NotificationCenterGroupItem, {
      props: { title: 'Invite', description: 'Ada shared a plan', timestamp: '5m', isUnread: true },
      attrs: { onSelect: () => {}, onDismiss: () => {}, onDelete: () => {} },
      slots: { actions: () => h('button', { type: 'button' }, 'Accept') },
      attachTo: document.body,
    });
    expect(wrapper.find('button button, [role=button]').exists()).toBe(false);
    const action = wrapper.findAll('button')[0]!;
    const text = (attribute: string) =>
      action
        .attributes(attribute)!
        .split(' ')
        .map((id) => document.getElementById(id)!.textContent!.trim());
    expect(text('aria-labelledby')).toEqual(['Invite']);
    expect(text('aria-describedby')).toEqual(['Unread', '5m', 'Ada shared a plan']);
    expect(wrapper.attributes('tabindex')).toBeUndefined();
  });

  it('is described by nothing when it holds only a title', () => {
    const wrapper = mount(NotificationCenterGroupItem, { props: { title: 'Invite' }, attrs: { onSelect: () => {} } });
    expect(wrapper.get('button').attributes('aria-describedby')).toBeUndefined();
  });

  it('is selected by a click on its text, not by one on an action inside it', async () => {
    const wrapper = mountRow();
    await wrapper.get('.mt-1\\.5 button').trigger('click');
    expect(wrapper.emitted('select')).toBeUndefined();
    await wrapper.get('.truncate').trigger('click');
    expect(wrapper.emitted('select')).toHaveLength(1);
  });

  it('is left alone by a click the caller prevented', async () => {
    const wrapper = mount(NotificationCenterGroupItem, {
      props: { title: 'Invite' },
      attrs: { onSelect: () => {}, onClick: (event: MouseEvent) => event.preventDefault() },
    });
    await wrapper.get('button').trigger('click');
    expect(wrapper.emitted('select')).toBeUndefined();
  });
});

describe('the notification count', () => {
  it('caps a number at 99+ and keeps a zero', () => {
    expect(
      mount(NotificationCenterGroup, { props: { count: 250 } })
        .get('header')
        .text(),
    ).toContain('99+');
    expect(
      mount(NotificationCenterGroup, { props: { count: 0 } })
        .get('header')
        .text(),
    ).toContain('0');
  });

  it('draws a text count and a count slot as they are', () => {
    const text = mount(NotificationCenterGroup, { props: { count: 'new' } });
    const slot = mount(NotificationCenterGroup, { props: { count: 250 }, slots: { count: () => 'many' } });
    expect(text.get('header').text()).toContain('new');
    expect(slot.get('header').text()).toContain('many');
  });

  it('draws the row icon prop, which the icon slot wins over', () => {
    const Glyph = () => h('svg', { 'data-glyph': '' });
    const prop = mount(NotificationCenterGroupItem, { props: { icon: Glyph, title: 'Built' } });
    const slot = mount(NotificationCenterGroupItem, {
      props: { icon: Glyph, title: 'Built' },
      slots: { icon: () => h('i', 'A') },
    });
    expect(prop.find('[data-glyph]').exists()).toBe(true);
    expect(slot.find('[data-glyph]').exists()).toBe(false);
    expect(slot.find('i').exists()).toBe(true);
  });
});
