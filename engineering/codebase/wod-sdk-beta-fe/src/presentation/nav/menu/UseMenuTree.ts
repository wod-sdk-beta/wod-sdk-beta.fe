import { inject, onScopeDispose, provide } from 'vue';
import { MenuSubKey, MenuTreeKey, type MenuSubContextValue, type MenuTreeContextValue } from './MenuContext';

/** Defines what a menu surface gives its tree. */
export interface MenuTreeOptions {
  readonly surface: () => HTMLElement | null;
  readonly anchor: () => HTMLElement | null;

  /** Closes this surface alone. */
  readonly close: () => void;
}

/** Defines a menu surface's place in its tree. */
export interface MenuTreePlace {
  /** The tree the surface belongs to: its own when it is a root. */
  readonly tree: MenuTreeContextValue;

  /** The submenu this surface is, or null for a root menu. */
  readonly submenu: MenuSubContextValue | null;
}

/** Joins the enclosing menu tree inside a `MenuSub`, and roots a new one anywhere else. */
export function useMenuTree(options: MenuTreeOptions): MenuTreePlace {
  const parentTree = inject(MenuTreeKey, null);
  const enclosingSub = inject(MenuSubKey, null);
  const submenu = parentTree === null ? null : enclosingSub;
  // Below this surface only another `MenuSub` marks a submenu.
  provide(MenuSubKey, null);

  const tree = submenu && parentTree ? parentTree : createTree(options);
  if (!submenu) provide(MenuTreeKey, tree);
  onScopeDispose(tree.registerSurface(options.surface));

  return { tree, submenu };
}

function createTree(root: MenuTreeOptions): MenuTreeContextValue {
  const surfaces = new Set<() => HTMLElement | null>();
  return {
    closeTree: root.close,
    contains: (node) =>
      node !== null &&
      (root.anchor()?.contains(node) === true || [...surfaces].some((surface) => surface()?.contains(node))),
    registerSurface: (surface) => {
      surfaces.add(surface);
      return () => surfaces.delete(surface);
    },
  };
}
