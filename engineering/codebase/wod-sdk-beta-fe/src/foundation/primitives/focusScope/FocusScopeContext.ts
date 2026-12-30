import type { InjectionKey } from 'vue';

/** Defines one branch of a document's focus scopes; its logical ownership survives Vue Teleport. */
export interface FocusScopeEntry {
  /** The scope this one was rendered from. */
  readonly parent: FocusScopeEntry | null;
  readonly node: () => HTMLElement | null;
  readonly isTrapped: () => boolean;
  readonly isModal: () => boolean;

  /** Takes focus back after it left the scope. */
  readonly recover: () => void;
  readonly onKeydown: (event: KeyboardEvent) => void;

  /** Remembers the control that holds focus, as the one to return to. */
  readonly captureReturnFocus: (document: Document) => void;
}

/** Defines what a focus scope hands to the scopes and portals rendered inside it. */
export interface FocusScopeContext {
  /** The scope's own branch, the parent of every scope inside it. */
  readonly entry: FocusScopeEntry;

  /** Counts a portal's content as part of the scope, so a modal keeps it reachable; returns the release. */
  readonly registerPortal: (node: HTMLElement) => () => void;
}

/** Carries logical focus ancestry across portalled descendants. */
export const FocusScopeKey: InjectionKey<FocusScopeContext> = Symbol('FocusScope');
