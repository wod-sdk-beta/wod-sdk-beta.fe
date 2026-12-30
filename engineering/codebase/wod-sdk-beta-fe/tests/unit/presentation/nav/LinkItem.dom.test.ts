import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { LinkItem, LinkItemTone } from '@src/presentation/nav';

describe('LinkItem tone', () => {
  it.each([
    [undefined, 'text-primary-soft-foreground'],
    [LinkItemTone.Subtle, 'text-foreground'],
    [LinkItemTone.Muted, 'text-muted-foreground'],
    [LinkItemTone.Inherit, 'text-current'],
  ])('colors the link by the tone %s', (tone, color) => {
    const link = mount(LinkItem, { props: { tone }, attrs: { href: '/docs' }, slots: { default: () => 'Docs' } });
    expect(link.classes()).toContain(color);
  });
});
