import { computed, onScopeDispose, shallowRef, type ComputedRef, type ShallowRef } from 'vue';
import { AriaAttribute, dataAttr, KeyExtensions } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { useRootAttrs } from '../../../foundation/styles';
import { menuItemVariants, type MenuItemTone } from './Menu.variants';
import { MenuSubOpenReason, useMenuContext } from './MenuContext';
import { MenuExtensions } from './MenuExtensions';

/** Defines what sets one kind of menu row apart from the others. */
export interface MenuRowOptions {
  /** The row's id. Default a generated one. */
  readonly id?: string;

  /** The submenu this row opens, held open while the pointer rests on the row. */
  readonly submenuId?: string;

  readonly tone: () => MenuItemTone | undefined;
  readonly isDisabled: () => boolean | undefined;

  /** Whether activation follows a link, which the browser or a router does on the click itself. */
  readonly isLink?: () => boolean;

  /** Whether the menu tree closes after an activation. Default false. */
  readonly canCloseOnSelect?: () => boolean;

  /** Acts on Enter, Space or a click. */
  readonly activate: (reason: MenuSubOpenReason) => void;
}

/** Defines the listeners of a menu row, bound with `v-on` after the caller's own. */
export interface MenuRowHandlers {
  readonly click: (event: MouseEvent) => void;
  readonly keydown: (event: KeyboardEvent) => void;
  readonly pointermove: (event: PointerEvent) => void;
  readonly pointerleave: (event: PointerEvent) => void;
}

/** Defines the bindings of a menu row. */
export interface MenuRow {
  /** The row element; the row binds it as its template ref. */
  readonly el: ShallowRef<HTMLElement | null>;

  /** The row recipe merged with the caller's `class`. */
  readonly classes: ComputedRef<string>;

  /** The disabled state and the caller's attributes. */
  readonly attributes: ComputedRef<Record<string, unknown>>;

  readonly handlers: MenuRowHandlers;

  /** Activates the row, unless it is disabled or its menu is closing. */
  readonly activate: (reason: MenuSubOpenReason) => void;
}

/** Joins a row to its menu: the arrow walk, the shared highlight, activation and the close after it. */
export function useMenuRow(options: MenuRowOptions): MenuRow {
  const menu = useMenuContext();
  const id = options.id ?? useId();
  const el = shallowRef<HTMLElement | null>(null);
  const isDisabled = computed(() => options.isDisabled() === true);

  const { classes, rest } = useRootAttrs(() =>
    menuItemVariants({
      tone: options.tone(),
      isDisabled: isDisabled.value,
      hasSubmenu: options.submenuId !== undefined,
    }),
  );

  const attributes = computed(() => ({
    [AriaAttribute.Disabled]: isDisabled.value || undefined,
    'data-disabled': dataAttr(isDisabled.value),
    ...rest.value,
  }));

  onScopeDispose(menu.registerItem({ id, el: () => el.value, isDisabled: () => isDisabled.value }));

  function activate(reason: MenuSubOpenReason): void {
    if (isDisabled.value || !menu.isOpen.value) return;
    options.activate(reason);
    if (options.canCloseOnSelect?.()) menu.close();
  }

  function click(event: MouseEvent): void {
    // The row stays mounted while the menu's exit plays; a second click must not follow the link again.
    if (!menu.isOpen.value) event.preventDefault();
    // A router link prevents the browser's navigation to make its own; that click still counts.
    if (event.defaultPrevented && !options.isLink?.()) return;
    activate(MenuSubOpenReason.Pointer);
  }

  function keydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || isDisabled.value) return;
    if (menu.navigate(id, event) || !KeyExtensions.isActivation(event)) return;
    event.preventDefault();
    if (options.isLink?.()) el.value?.click();
    else activate(MenuSubOpenReason.Keyboard);
  }

  function pointermove(event: PointerEvent): void {
    if (!MenuExtensions.isMousePointer(event)) return;
    menu.hoverItem(options.submenuId ?? null);
    if (isDisabled.value) menu.focusSurface();
    else MenuExtensions.focusRow(el.value);
  }

  function pointerleave(event: PointerEvent): void {
    if (MenuExtensions.isMousePointer(event)) menu.focusSurface();
  }

  return { el, classes, attributes, handlers: { click, keydown, pointermove, pointerleave }, activate };
}
