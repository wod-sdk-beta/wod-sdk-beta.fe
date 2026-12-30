import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Severity } from '@src/foundation/styles';
import Toast from '@src/presentation/feedback/toast/Toast.vue';
import { ToastSurface } from '@src/presentation/feedback/toast';
import { normalizeColor } from '../../../support/CssColors';
import '@src/index.css';

/*
 * A glass toast paints the menu glass, and the glass styles set no border colour: a severity keeps its own accent
 * border, the neutral card takes the theme's `--glass-edge`. A style that set the colour itself would out-rank the
 * accent through the surface attribute variant (`data-[toast-surface=glass]:`).
 */

// Forced colours replace borders with system colours by design, so there is nothing to compare.
const isForcedColors = matchMedia('(forced-colors: active)').matches;

/* A theme edge no severity accent resembles, so a card painted with it cannot pass for an accent. */
const Edge = 'rgb(255, 0, 0)';

let root: HTMLElement;
const wrappers: Array<VueWrapper> = [];

beforeEach(() => {
  root = document.createElement('main');
  root.style.setProperty('--glass-edge', Edge);
  document.body.append(root);
});

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  root.remove();
  document.body.innerHTML = '';
});

/** Mounts a toast card with `props` under the root and returns its element. */
function card(props: Record<string, unknown>): HTMLElement {
  const wrapper = mount(() => h('div', { style: 'width: 360px' }, h(Toast, { title: 'Saved', ...props })), {
    attachTo: root,
  });
  wrappers.push(wrapper);
  return wrapper.get<HTMLElement>('[role="status"]').element;
}

/** The computed colour of `node`'s top border. */
const borderOf = (node: HTMLElement): string => normalizeColor(getComputedStyle(node).borderTopColor);

/** The computed top border colour a plain element takes from `className`, read in this engine. */
function reference(className: string): string {
  const node = document.createElement('div');
  node.className = className;
  root.append(node);
  const colour = borderOf(node);
  node.remove();
  return colour;
}

describe.skipIf(isForcedColors)('a glass toast keeps its severity accent', () => {
  it('computes the destructive accent border, not the glass edge', () => {
    const glass = card({ surface: ToastSurface.Glass, severity: Severity.Danger });
    expect(glass.getAttribute('data-toast-surface')).toBe('glass');
    expect(getComputedStyle(glass).borderTopWidth).toBe('1px');
    expect(borderOf(glass)).toBe(reference('border border-destructive/40'));
    expect(borderOf(glass)).not.toBe(normalizeColor(Edge));
  });

  it.each([Severity.Info, Severity.Success, Severity.Warning, Severity.Danger])(
    'draws the same %s accent on glass as on the solid card',
    (severity) => {
      const solid = card({ surface: ToastSurface.Solid, severity });
      const glass = card({ surface: ToastSurface.Glass, severity });
      expect(borderOf(glass)).toBe(borderOf(solid));
      expect(borderOf(glass)).not.toBe(normalizeColor(Edge));
    },
  );

  it('takes the theme edge on the neutral card', () => {
    const glass = card({ surface: ToastSurface.Glass });
    expect(borderOf(glass)).toBe(normalizeColor(Edge));
  });
});
