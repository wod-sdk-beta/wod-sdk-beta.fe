import { inject, type InjectionKey } from 'vue';
import type { FieldControl } from '../UseFieldControl';
import type { JsonPath } from './JsonEditorExtensions';

/** Defines what a `JsonEditor` hands its views. */
export interface JsonEditorContextValue {
  /** The editor's place in its `Field`; the view on show carries its id, name and description. */
  readonly control: FieldControl;

  /** Writes a value at a path and publishes the new document, unless the editor is locked. */
  readonly updateAt: (path: JsonPath, next: unknown) => void;
}

/** Keys the context a `JsonEditor` provides to its views. */
export const JsonEditorKey: InjectionKey<JsonEditorContextValue> = Symbol('wod.jsonEditor');

/** Reads the surrounding `JsonEditor`; throws outside one. */
export function useJsonEditorContext(): JsonEditorContextValue {
  const context = inject(JsonEditorKey, null);
  if (!context) throw new Error('The views of a JsonEditor must be used inside <JsonEditor>');
  return context;
}

/** Defines what the tree view hands its rows. A live-getter object: never destructure it. */
export interface JsonTreeContextValue {
  /** The id of the row that holds the tree's one tab stop. */
  readonly activeRow: string;

  /** Gives the tab stop to a row. */
  readonly setActiveRow: (id: string) => void;
}

/** Keys the context the tree view provides to its rows. */
export const JsonTreeKey: InjectionKey<JsonTreeContextValue> = Symbol('wod.jsonTree');

/** Reads the surrounding tree view; throws outside one. */
export function useJsonTreeContext(): JsonTreeContextValue {
  const context = inject(JsonTreeKey, null);
  if (!context) throw new Error('JsonEditorTreeNode must be used inside <JsonEditorTreeView>');
  return context;
}
