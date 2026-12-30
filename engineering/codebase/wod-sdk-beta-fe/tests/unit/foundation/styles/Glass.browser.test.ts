import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { cdp, page, server } from 'vitest/browser';
/* Brings the Playwright provider's typing of `cdp()` (its `send`) into the test's type graph. */
import type {} from '@vitest/browser-playwright';
import { surfaceVariants, SurfaceBlur, SurfaceStyle } from '@src/foundation/styles';
import { getTheme, themeToCss } from '@src/foundation/themes';
import { AppFrame, AppShell, AppShellHeader, AppShellMain, AppShellSidebar } from '@src/presentation/layout';
import { BottomNavMenu, BottomNavMenuItem, SidebarMenu, SidebarMenuItem } from '@src/presentation/nav';
import '@src/index.css';

// Forced colours replace fills with system colours and drop shadows by design, so there is nothing to compare.
// Nothing here takes focus: test files share the browser's focus, and a menu's focus trap would take it from them.
const isForcedColors = matchMedia('(forced-colors: active)').matches;

/* The three glass styles, read from the enum. */
const Chrome = SurfaceStyle.Glass;
const Side = SurfaceStyle.GlassSide;
const Menu = SurfaceStyle.GlassMenu;

const ocharo = getTheme('ocharo')!;
let style: HTMLStyleElement;
let root: HTMLElement;
let wrapper: VueWrapper | null = null;

beforeEach(() => {
  style = document.createElement('style');
  style.textContent = themeToCss(ocharo);
  document.head.append(style);
  root = document.createElement('main');
  document.body.append(root);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  root.remove();
  style.remove();
  document.body.innerHTML = '';
});

/** An element under the root with `className`, so it inherits whatever theme and mode the root carries. */
function surface(className: string): HTMLElement {
  const node = document.createElement('div');
  node.className = className;
  root.append(node);
  return node;
}

/** The computed value `property` takes for `declaration` in this engine, so comparisons ignore serialization. */
function reference(property: string, declaration: string): string {
  const node = document.createElement('div');
  node.setAttribute('style', declaration);
  root.append(node);
  const value = getComputedStyle(node).getPropertyValue(property);
  node.remove();
  return value;
}

const read = (node: HTMLElement, property: string): string => getComputedStyle(node).getPropertyValue(property);

/** The backdrop filter, read from the standard property or WebKit's prefixed one. */
const backdrop = (node: HTMLElement): string => read(node, 'backdrop-filter') || read(node, '-webkit-backdrop-filter');

/** A Tailwind `shadow-*` value as the browser computes it: the four empty ring and inset layers, then the shadow. */
const tailwindShadow = (value: string): string =>
  reference('box-shadow', `box-shadow: 0 0 #0000, 0 0 #0000, 0 0 #0000, 0 0 #0000, ${value}`);

const referenceBackdrop = (value: string): string =>
  reference('backdrop-filter', `backdrop-filter: ${value}`) ||
  reference('-webkit-backdrop-filter', `-webkit-backdrop-filter: ${value}`);

/** Mounts an in-flow glass phone bar beside a default one under the root; returns `[glass, solid]`. */
function bottomBars(): [HTMLElement, HTMLElement] {
  const bar = (variant: 'glass' | undefined) =>
    h(BottomNavMenu, { variant, isFixed: false, 'data-bar': variant ?? 'solid' }, () =>
      h(BottomNavMenuItem, { href: '#home' }, () => 'Home'),
    );
  wrapper = mount(() => h('div', [bar('glass'), bar(undefined)]), { attachTo: root });
  return [
    root.querySelector<HTMLElement>('[data-bar="glass"]')!,
    root.querySelector<HTMLElement>('[data-bar="solid"]')!,
  ];
}

describe.skipIf(isForcedColors)('glass strength without a theme that sets it', () => {
  it('keeps the SDK glass: the chrome at 75% card, 12px blur, no shadow', () => {
    const chrome = surface(`${Chrome} ${SurfaceBlur.Default} border border-glass-edge shadow-(--glass-shadow)`);
    expect(read(chrome, 'background-color')).toBe(
      reference('background-color', 'background-color: color-mix(in oklab, var(--color-card) 75%, transparent)'),
    );
    expect(backdrop(chrome)).toBe(referenceBackdrop('blur(12px) saturate(100%)'));
    expect(read(chrome, 'border-top-color')).toBe(reference('color', 'color: var(--color-border)'));
    expect(read(chrome, 'box-shadow')).toBe(tailwindShadow('0 0 #0000'));
  });

  it('keeps the glass surface variant at the 70% popover with a 12px blur and a medium shadow', () => {
    const panel = surface(surfaceVariants({ variant: 'glass' }));
    expect(read(panel, 'background-color')).toBe(
      reference('background-color', 'background-color: color-mix(in oklab, var(--color-popover) 70%, transparent)'),
    );
    expect(backdrop(panel)).toBe(referenceBackdrop('blur(12px) saturate(100%)'));
    expect(read(panel, 'box-shadow')).not.toBe('none');
  });

  it('keeps the SDK glass on the phone bar: the chrome at 75% card, the border edge, no shadow', () => {
    const [glass] = bottomBars();
    expect(read(glass, 'background-color')).toBe(
      reference('background-color', 'background-color: color-mix(in oklab, var(--color-card) 75%, transparent)'),
    );
    expect(backdrop(glass)).toBe(referenceBackdrop('blur(12px) saturate(100%)'));
    expect(read(glass, 'border-top-color')).toBe(reference('color', 'color: var(--color-border)'));
    expect(read(glass, 'box-shadow')).toBe(tailwindShadow('0 0 #0000'));
  });

  it('falls the side and menu strengths back to the SDK glass, the menu with a large shadow', () => {
    const side = surface(Side);
    const menu = surface(surfaceVariants({ variant: 'glassMenu' }));
    expect(read(side, 'background-color')).toBe(
      reference('background-color', 'background-color: color-mix(in oklab, var(--color-card) 75%, transparent)'),
    );
    expect(read(menu, 'background-color')).toBe(
      reference('background-color', 'background-color: color-mix(in oklab, var(--color-popover) 70%, transparent)'),
    );
    expect(read(menu, 'box-shadow')).toBe(
      tailwindShadow('0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'),
    );
  });
});

describe.skipIf(isForcedColors)('the glass styles draw no blur of their own', () => {
  const styles = [Chrome, Side, Menu];

  it.each(styles)('%s computes no backdrop filter without the blur axis', (style) => {
    expect(backdrop(surface(style))).toBe('none');
  });

  it.each(styles)('%s stays blur-free under a theme that sets a blur radius', (style) => {
    root.className = 'theme-ocharo';
    expect(backdrop(surface(style))).toBe('none');
  });

  it.each(styles)('%s draws the translucent fill without waiting on blur support', (style) => {
    const fill = read(surface(style), 'background-color');
    expect(fill).not.toBe(reference('background-color', 'background-color: var(--color-card)'));
    expect(fill).not.toBe(reference('background-color', 'background-color: var(--color-popover)'));
  });

  it.each(styles)('%s sets no border colour: the edge is `border-glass-edge`, so a state border wins', (style) => {
    root.className = 'theme-ocharo';
    const plain = read(surface('border'), 'border-top-color');
    expect(read(surface(`${style} border`), 'border-top-color')).toBe(plain);
    expect(read(surface(`${style} border-destructive`), 'border-top-color')).toBe(
      read(surface('border border-destructive'), 'border-top-color'),
    );
    expect(read(surface(`${style} border border-glass-edge`), 'border-top-color')).toBe(
      reference('color', `color: ${ocharo.glass!.light.edge}`),
    );
  });

  it.each(styles)('%s takes its edge colour from `border-glass-edge`, and the caller picks its sides', (style) => {
    const bare = surface(style);
    const sided = surface(`${style} border-r border-glass-edge`);
    expect(read(bare, 'border-right-width')).toBe('0px');
    expect(read(sided, 'border-right-width')).toBe('1px');
    expect(read(sided, 'border-left-width')).toBe('0px');
    expect(read(sided, 'border-right-color')).toBe(reference('color', 'color: var(--color-border)'));
  });

  it.each(styles)('%s reads the theme edge through `border-glass-edge`, a subtree beating the theme', (style) => {
    root.className = 'theme-ocharo';
    expect(read(surface(`${style} border border-glass-edge`), 'border-top-color')).toBe(
      reference('color', `color: ${ocharo.glass!.light.edge}`),
    );
    const wrapper = surface('');
    wrapper.style.setProperty('--glass-edge', 'rgb(255 0 0)');
    const inner = document.createElement('div');
    inner.className = `${style} border border-glass-edge`;
    wrapper.append(inner);
    expect(read(inner, 'border-top-color')).toBe(reference('color', 'color: rgb(255 0 0)'));
  });

  it('gives the glassSide and glassMenu variants the theme edge colour, as they did before', () => {
    root.className = 'theme-ocharo';
    const edge = reference('color', `color: ${ocharo.glass!.light.edge}`);
    expect(read(surface(`${surfaceVariants({ variant: 'glassSide' })} border-r`), 'border-right-color')).toBe(edge);
    expect(read(surface(surfaceVariants({ variant: 'glassMenu' })), 'border-top-color')).toBe(edge);
  });

  it('keeps today’s blur on every glass surface variant: 12px, saturation 100%', () => {
    const filter = referenceBackdrop('blur(12px) saturate(100%)');
    for (const variant of ['glass', 'glassOutline', 'glassSide', 'glassMenu'] as const) {
      expect(backdrop(surface(surfaceVariants({ variant }))), variant).toBe(filter);
    }
  });
});

describe.skipIf(isForcedColors)('the ocharo glass strength', () => {
  const modes = [
    ['light', ocharo.glass!.light],
    ['dark', ocharo.glass!.dark],
  ] as const;

  it.each(modes)('paints the approved %s chrome, the sidebar clear, the menu in the chrome fill', (mode, glass) => {
    root.className = mode === 'dark' ? 'theme-ocharo dark' : 'theme-ocharo';
    const chrome = surface(`${Chrome} ${SurfaceBlur.Default} border border-glass-edge shadow-(--glass-shadow)`);
    const side = surface(`${Side} ${SurfaceBlur.Default}`);
    const menu = surface(surfaceVariants({ variant: 'glassMenu' }));
    const card = surface(surfaceVariants({ variant: 'glass' }));

    expect(read(chrome, 'background-color')).toBe(reference('background-color', `background-color: ${glass.fill}`));
    expect(read(card, 'background-color')).toBe(reference('background-color', `background-color: ${glass.fill}`));
    expect(read(side, 'background-color')).toBe(reference('background-color', `background-color: ${glass.sideFill}`));
    /* No menu fill of its own: the menu keeps the chrome fill, as the platform block draws it. */
    expect(read(menu, 'background-color')).toBe(reference('background-color', `background-color: ${glass.fill}`));

    const filter = referenceBackdrop(`blur(${glass.blur}) saturate(100%)`);
    for (const node of [chrome, side, menu, card]) expect(backdrop(node)).toBe(filter);

    expect(read(chrome, 'border-top-color')).toBe(reference('color', `color: ${glass.edge}`));
    expect(read(chrome, 'box-shadow')).toBe(tailwindShadow(`${glass.shadow}, inset 0 1px 0 ${glass.highlight}`));
    /* No menu shadow of its own: the SDK's own large shadow draws the menu. */
    expect(read(menu, 'box-shadow')).toBe(
      tailwindShadow('0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'),
    );
  });

  it.each(modes)('paints the %s phone bar in the chrome glass, its shadow cast upward', (mode, glass) => {
    root.className = mode === 'dark' ? 'theme-ocharo dark' : 'theme-ocharo';
    const [bar, solid] = bottomBars();

    expect(read(bar, 'background-color')).toBe(reference('background-color', `background-color: ${glass.fill}`));
    expect(backdrop(bar)).toBe(referenceBackdrop(`blur(${glass.blur}) saturate(100%)`));
    expect(read(bar, 'border-top-width')).toBe('1px');
    expect(read(bar, 'border-top-color')).toBe(reference('color', `color: ${glass.edge}`));
    expect(glass.bottomShadow).toMatch(/^0 -\d+px /u);
    expect(read(bar, 'box-shadow')).toBe(tailwindShadow(`${glass.bottomShadow}, inset 0 1px 0 ${glass.highlight}`));

    /* The default stays the opaque page background with the plain border, no blur and no shadow. */
    expect(read(solid, 'background-color')).toBe(
      reference('background-color', 'background-color: var(--color-background)'),
    );
    expect(read(solid, 'border-top-color')).toBe(reference('color', 'color: var(--color-border)'));
    expect(backdrop(solid)).toBe('none');
    expect(read(solid, 'box-shadow')).toBe('none');
  });

  it('reaches the frame components that opt in', async () => {
    /* Wide enough that the sidebar is the rail, not the drawer. */
    await page.viewport(1280, 800);
    root.className = 'theme-ocharo';
    const glass = ocharo.glass!.light;
    wrapper = mount(
      () =>
        h(AppShell, null, () => [
          h(AppShellHeader, { variant: 'glass' }, () => 'Bar'),
          h(AppShellSidebar, { variant: 'glass' }, () => 'Nav'),
          h(AppShellMain, null, () => 'Page'),
        ]),
      { attachTo: root },
    );
    try {
      await expect.poll(() => root.querySelector('aside')).not.toBeNull();
      const header = root.querySelector<HTMLElement>('header')!;
      const sidebar = root.querySelector<HTMLElement>('aside')!;
      expect(read(header, 'background-color')).toBe(reference('background-color', `background-color: ${glass.fill}`));
      expect(read(header, 'border-bottom-color')).toBe(reference('color', `color: ${glass.edge}`));
      expect(backdrop(header)).toBe(referenceBackdrop(`blur(${glass.blur}) saturate(100%)`));
      expect(backdrop(sidebar)).toBe(referenceBackdrop(`blur(${glass.blur}) saturate(100%)`));
      expect(read(header, 'box-shadow')).toBe(tailwindShadow(`${glass.shadow}, inset 0 1px 0 ${glass.highlight}`));
      expect(read(sidebar, 'background-color')).toBe(
        reference('background-color', `background-color: ${glass.sideFill}`),
      );
      expect(read(sidebar, 'border-right-color')).toBe(reference('color', `color: ${glass.edge}`));
    } finally {
      await page.viewport(414, 896);
    }
  });
});

describe.skipIf(isForcedColors)('the app frame chrome', () => {
  it('blurs its bar and sidebar by the theme, as the glass frame always did', async () => {
    await page.viewport(1280, 800);
    root.className = 'theme-ocharo';
    wrapper = mount(AppFrame, {
      props: { version: '0.4.2' },
      slots: {
        brand: () => 'W',
        nav: () => h(SidebarMenu, null, () => h(SidebarMenuItem, { href: '#/one' }, () => 'One')),
        default: () => 'Page',
      },
      attachTo: root,
    });
    try {
      await expect.poll(() => root.querySelector('aside')).not.toBeNull();
      const filter = referenceBackdrop(`blur(${ocharo.glass!.light.blur}) saturate(100%)`);
      expect(backdrop(root.querySelector<HTMLElement>('[data-app-frame-bar]')!)).toBe(filter);
      expect(backdrop(root.querySelector<HTMLElement>('aside')!)).toBe(filter);
    } finally {
      await page.viewport(414, 896);
    }
  });
});

describe.skipIf(isForcedColors || server.browser !== 'chromium')('glass under reduced transparency', () => {
  beforeEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
  });

  afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
  });

  it('returns every material to its solid fill without a blur', () => {
    root.className = 'theme-ocharo';
    const chrome = surface(`${Chrome} ${SurfaceBlur.Default}`);
    const side = surface(`${Side} ${SurfaceBlur.Default}`);
    const menu = surface(`${Menu} ${SurfaceBlur.Default}`);
    expect(matchMedia('(prefers-reduced-transparency: reduce)').matches).toBe(true);
    for (const node of [chrome, side]) {
      expect(read(node, 'background-color')).toBe(reference('background-color', 'background-color: var(--color-card)'));
      expect(backdrop(node)).toBe('none');
    }
    expect(read(menu, 'background-color')).toBe(
      reference('background-color', 'background-color: var(--color-popover)'),
    );
    expect(backdrop(menu)).toBe('none');
  });

  it('returns the glass phone bar to the solid card without a blur', () => {
    root.className = 'theme-ocharo';
    const [bar] = bottomBars();
    expect(read(bar, 'background-color')).toBe(reference('background-color', 'background-color: var(--color-card)'));
    expect(backdrop(bar)).toBe('none');
  });
});
