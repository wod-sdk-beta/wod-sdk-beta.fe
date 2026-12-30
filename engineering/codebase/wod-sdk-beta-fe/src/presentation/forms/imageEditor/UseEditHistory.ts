import { computed, watch, type ComputedRef, type Ref } from 'vue';
import { ImageEditRecipeExtensions, type ImageEditRecipe } from '../../../domain/imageEditing';
import { createSnapshotHistory, useHistoryVersion, type HistoryPhase } from '../../../foundation/history';

/** Defines the undo history of one edit recipe. */
export interface EditHistory {
  readonly canUndo: ComputedRef<boolean>;
  readonly canRedo: ComputedRef<boolean>;

  /** Records an edit and requests it; the recipe on screen records nothing. */
  commit: (next: ImageEditRecipe) => void;

  /** Requests the recipe one step away; `false` while the recipe on screen is not the history's own. */
  travel: (direction: HistoryPhase) => boolean;

  /** Starts over from a recipe, with nothing to undo. */
  restart: (from: ImageEditRecipe) => void;

  /** Forgets every step. */
  clear: () => void;
}

/** Whether two recipes hold the same edits. */
export const isSameRecipe = (left: ImageEditRecipe, right: ImageEditRecipe): boolean =>
  JSON.stringify(left) === JSON.stringify(right);

/**
 * Keeps the undo history of a recipe its owner holds; a recipe set from outside restarts it.
 * @param value - The recipe on screen.
 * @param request - Asks the owner for another recipe.
 */
export function useEditHistory(
  value: Readonly<Ref<ImageEditRecipe>>,
  request: (next: ImageEditRecipe) => void,
): EditHistory {
  const history = createSnapshotHistory(ImageEditRecipeExtensions.copy(value.value), { maxEntries: 50 });
  const version = useHistoryVersion(history);
  const isCurrent = (): boolean => isSameRecipe(history.present, value.value);

  function restart(from: ImageEditRecipe): void {
    history.record(ImageEditRecipeExtensions.copy(from));
    history.clear();
  }

  watch(
    value,
    (next) => {
      if (!isSameRecipe(next, history.present)) restart(next);
    },
    { flush: 'sync', deep: true },
  );

  return {
    canUndo: computed(() => {
      void version.value;
      return history.canUndo && isCurrent();
    }),
    canRedo: computed(() => {
      void version.value;
      return history.canRedo && isCurrent();
    }),
    commit(next) {
      if (isSameRecipe(next, value.value)) return;
      if (!isCurrent()) restart(value.value);
      history.record(ImageEditRecipeExtensions.copy(next));
      request(next);
    },
    travel(direction) {
      if (!isCurrent()) return false;
      history[direction]();
      request(ImageEditRecipeExtensions.copy(history.present));
      return true;
    },
    restart,
    clear: () => history.clear(),
  };
}
