import { inject, type InjectionKey } from 'vue';

/** Defines the selection and expansion a tree shares with its branches and leaves. */
export interface TreeViewerContextValue {
  /** The selected leaf value, or `null`; a live getter. */
  readonly selectedValue: string | null;

  /** Selects a leaf. */
  readonly setSelectedValue: (value: string) => void;

  /** The expanded branch values; a live getter. */
  readonly expanded: ReadonlySet<string>;

  /** Expands or collapses one branch. */
  readonly toggleExpanded: (value: string) => void;
}

export const TreeViewerKey: InjectionKey<TreeViewerContextValue> = Symbol('wod.tree');

/** Reads the surrounding tree and throws outside one. */
export function useTreeContext(): TreeViewerContextValue {
  const context = inject(TreeViewerKey, null);
  if (!context) throw new Error('TreeViewer.* must be used inside <TreeViewer>');
  return context;
}

/** Defines the nesting depth, 1-based, a branch shares with its rows. */
export interface TreeViewerLevelValue {
  readonly level: number;
}

export const TreeViewerLevelKey: InjectionKey<TreeViewerLevelValue> = Symbol('wod.tree.level');

/** Reads the level holder, not the number, so a nested level stays live; the root level is 1. */
export function useTreeLevel(): TreeViewerLevelValue {
  return inject(TreeViewerLevelKey, { level: 1 });
}
