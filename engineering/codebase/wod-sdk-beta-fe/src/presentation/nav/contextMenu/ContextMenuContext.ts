import { inject, type InjectionKey, type Ref } from 'vue';

/** Defines what `ContextMenu` shares with its trigger and content. */
export interface ContextMenuContextValue {
  readonly open: Readonly<Ref<boolean>>;

  /** Opens the menu at a viewport point of the trigger's document. */
  readonly openAt: (document: Document, x: number, y: number) => void;
  readonly close: () => void;

  /** The zero-size element at the gesture's point that the menu anchors to. */
  readonly anchor: Readonly<Ref<HTMLElement | null>>;

  /** The element focus returns to on close, taken before the gesture moves focus; a plain box, never rendered. */
  readonly restoreFocus: { current: HTMLElement | null };
}

export const contextMenuContextKey: InjectionKey<ContextMenuContextValue> = Symbol('wod.contextMenu');

export function useContextMenuContext(): ContextMenuContextValue {
  const context = inject(contextMenuContextKey, null);
  if (!context) throw new Error('ContextMenu.* must be used inside <ContextMenu>');
  return context;
}
