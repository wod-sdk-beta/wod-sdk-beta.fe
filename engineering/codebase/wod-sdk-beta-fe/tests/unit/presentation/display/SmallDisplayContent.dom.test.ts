import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { Check } from 'lucide-vue-next';
import { h, type Component } from 'vue';
import { Shape, Size } from '@src/foundation/styles';
import {
  AnnotationBadge,
  CellsGlyph,
  CodeText,
  ColorSwatchPreview,
  CountBadge,
  DotsGlyph,
  EyebrowText,
  FrameGlyph,
  Heading,
  HorizontalBarsGlyph,
  KbdText,
  KeyboardShortcutText,
  LabelText,
  LegendText,
  MarkText,
  MetricBadge,
  NotificationIndicator,
  QuoteText,
  RadiusGlyph,
  Status,
  Text,
  VerticalBarsGlyph,
} from '@src/presentation/display';

/** Returns the text outside every `aria-hidden` part, which is what names a control without `aria-label`. */
function spokenText(root: Element): string {
  const copy = root.cloneNode(true) as Element;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
  return copy.textContent?.trim() ?? '';
}

describe('text components', () => {
  it.each<[string, Component, string]>([
    ['CodeText', CodeText, 'CODE'],
    ['KbdText', KbdText, 'KBD'],
    ['LabelText', LabelText, 'LABEL'],
    ['LegendText', LegendText, 'LEGEND'],
    ['MarkText', MarkText, 'MARK'],
    ['QuoteText', QuoteText, 'BLOCKQUOTE'],
    ['Heading', Heading, 'H2'],
    ['EyebrowText', EyebrowText, 'H3'],
    ['Text', Text, 'P'],
  ])('%s renders its own native element', (_name, component, tag) => {
    expect(mount(component, { slots: { default: () => 'x' } }).element.tagName).toBe(tag);
  });

  it.each<[string, Component]>([
    ['Heading', Heading],
    ['EyebrowText', EyebrowText],
  ])('%s takes its outline level from `level`', (_name, component) => {
    expect(mount(component, { props: { level: 5 }, slots: { default: () => 'x' } }).element.tagName).toBe('H5');
  });

  it('colors Text by its `tone`, the default foreground without one', () => {
    expect(mount(Text).classes()).toContain('text-foreground');
    expect(mount(Text, { props: { tone: 'muted' } }).classes()).toContain('text-muted-foreground');
  });

  it('renders Text as the element given to `as`', () => {
    expect(mount(Text, { props: { as: 'time' }, slots: { default: () => 'x' } }).element.tagName).toBe('TIME');
  });
});

describe('LabelText', () => {
  it('points at its control and hides the required mark from assistive technology', async () => {
    const wrapper = mount(LabelText, { props: { for: 'name' }, slots: { default: () => 'Name' } });
    expect(wrapper.attributes('for')).toBe('name');
    expect(wrapper.text()).toBe('Name');

    await wrapper.setProps({ isRequired: true });
    expect(wrapper.text()).toContain('*');
    expect(spokenText(wrapper.element)).toBe('Name');
  });
});

describe('KeyboardShortcutText', () => {
  it('draws one key per entry with a connector between them that is not read', () => {
    const wrapper = mount(KeyboardShortcutText, { props: { keys: ['Ctrl', 'Shift', 'P'] } });

    expect(wrapper.findAll('kbd').map((key) => key.text())).toEqual(['Ctrl', 'Shift', 'P']);
    expect(wrapper.text()).toBe('Ctrl+Shift+P');
    expect(spokenText(wrapper.element)).toBe('CtrlShiftP');
  });
});

describe('AnnotationBadge', () => {
  it('names a bare pin by its number', () => {
    expect(spokenText(mount(AnnotationBadge, { props: { index: 3 } }).element)).toBe('3');
  });

  it('names a marker by its words alone', () => {
    const wrapper = mount(AnnotationBadge, { props: { index: 3 }, slots: { default: () => 'quoted' } });

    expect(wrapper.text()).toContain('3');
    expect(spokenText(wrapper.element)).toBe('quoted');
  });
});

describe('ColorSwatchPreview button', () => {
  it('is named by its color until the caller names it', () => {
    const onClick = vi.fn();
    const plain = mount(ColorSwatchPreview, { props: { color: '#7c3aed' }, attrs: { onClick } });
    const named = mount(ColorSwatchPreview, {
      props: { color: '#7c3aed' },
      attrs: { onClick, 'aria-label': 'Violet' },
    });

    expect(spokenText(plain.element)).toBe('#7c3aed');
    expect(plain.attributes('aria-label')).toBeUndefined();
    expect(named.attributes('aria-label')).toBe('Violet');
  });

  it('is named by its title when the caller gives one', () => {
    const spoken = (title: string): string =>
      spokenText(
        mount(ColorSwatchPreview, { props: { color: '#ff0000' }, attrs: { onClick: vi.fn(), title } }).element,
      );

    expect([spoken('Brand red'), spoken('')]).toEqual(['Brand red', '#ff0000']);
  });

  it('says whether it is selected only where the caller tracks a selection', () => {
    const onClick = vi.fn();
    const pressed = (isSelected?: boolean) =>
      mount(ColorSwatchPreview, { props: { isSelected }, attrs: { onClick } }).attributes('aria-pressed');

    expect([pressed(true), pressed(false), pressed()]).toEqual(['true', 'false', undefined]);
  });

  it('keeps a static swatch out of the accessibility tree’s controls', () => {
    const wrapper = mount(ColorSwatchPreview, { props: { isSelected: true } });

    expect(wrapper.element.tagName).toBe('DIV');
    expect(wrapper.attributes('aria-pressed')).toBeUndefined();
  });
});

describe('CountBadge', () => {
  it('caps a high count and keeps the cap itself', () => {
    expect(mount(CountBadge, { props: { value: 99 } }).text()).toBe('99');
    expect(mount(CountBadge, { props: { value: 100 } }).text()).toBe('99+');
    expect(mount(CountBadge, { props: { value: 10, max: 9 } }).text()).toBe('9+');
  });

  it('hides a zero count until `showZero` asks for it', async () => {
    const wrapper = mount(CountBadge, { props: { value: 0 } });
    expect(wrapper.text()).toBe('');
    expect(wrapper.vm.el).toBeNull();

    await wrapper.setProps({ showZero: true });
    expect(wrapper.text()).toBe('0');
    expect(wrapper.vm.el).toBeInstanceOf(HTMLElement);
  });
});

describe('MetricBadge', () => {
  it.each([
    [Size.Xs, '10'],
    [Size.Sm, '12'],
    [Size.Md, '14'],
  ] as const)('draws the icon prop at the %s step', (size, pixels) => {
    const wrapper = mount(MetricBadge, { props: { label: 'CPU', value: 42, icon: Check, size } });

    expect(wrapper.get('svg').attributes('width')).toBe(pixels);
    expect(wrapper.text()).toBe('CPU42');
  });

  it('takes each slot over its prop', () => {
    const wrapper = mount(MetricBadge, {
      props: { label: 'CPU', value: 42, icon: Check },
      slots: { icon: () => h('em', 'i'), label: () => 'Load', value: () => 'high' },
    });

    expect(wrapper.text()).toBe('iLoadhigh');
    expect(wrapper.find('svg').exists()).toBe(false);
  });
});

describe('Status and NotificationIndicator', () => {
  it('adds the pulse beside the dot only when asked', async () => {
    const wrapper = mount(Status, { slots: { default: () => 'Online' } });
    const dots = () => wrapper.get('span > span').element.children.length;
    expect(wrapper.text()).toBe('Online');
    expect(dots()).toBe(1);

    await wrapper.setProps({ hasPulse: true });
    expect(dots()).toBe(2);
  });

  it('keeps the unread dot out of the accessibility tree', () => {
    expect(mount(NotificationIndicator).attributes('aria-hidden')).toBe('true');
  });
});

describe('glyphs', () => {
  it.each<[string, Component, string, number]>([
    ['CellsGlyph', CellsGlyph, 'rect', 3],
    ['DotsGlyph', DotsGlyph, 'circle', 3],
    ['HorizontalBarsGlyph', HorizontalBarsGlyph, 'rect', 3],
    ['VerticalBarsGlyph', VerticalBarsGlyph, 'rect', 3],
    ['FrameGlyph', FrameGlyph, 'rect', 2],
    ['RadiusGlyph', RadiusGlyph, 'circle', 2],
  ])(
    '%s draws its parts at the given pixel size, hidden from assistive technology',
    (_name, component, part, count) => {
      const props = { size: 32, cornerRx: 1, frameRx: 1, pupilRoundness: 0.5, extent: 0.5 };
      const own = Object.fromEntries(
        Object.entries(props).filter(([key]) => key in ((component as { props?: object }).props ?? {})),
      );
      const svg = mount(component, { props: own });

      expect([svg.attributes('width'), svg.attributes('height')]).toEqual(['32', '32']);
      expect(svg.attributes('aria-hidden')).toBe('true');
      expect(svg.findAll(part)).toHaveLength(count);
    },
  );

  it('draws the frame glyph’s pupil alone, larger, with `isDot`', () => {
    const wrapper = mount(FrameGlyph, { props: { frameRx: 0, pupilRoundness: 0.5, isDot: true } });

    expect(wrapper.findAll('rect')).toHaveLength(1);
    expect(wrapper.get('rect').attributes()).toMatchObject({ width: '12', rx: '6' });
  });

  it.each([
    [0, '2'],
    [0.5, '5'],
    [1, '10'],
  ])('scales the radius glyph’s disc for an extent of %s, never to nothing', (extent, radius) => {
    expect(mount(RadiusGlyph, { props: { extent } }).findAll('circle')[1]!.attributes('r')).toBe(radius);
  });
});

describe('shared shapes', () => {
  it('draws a circle swatch round and a square one with corners', () => {
    const shape = (value: typeof Shape.Circle | typeof Shape.Square) =>
      mount(ColorSwatchPreview, { props: { shape: value } }).classes();

    expect(shape(Shape.Circle)).toContain('rounded-full');
    expect(shape(Shape.Square)).not.toContain('rounded-full');
  });
});
