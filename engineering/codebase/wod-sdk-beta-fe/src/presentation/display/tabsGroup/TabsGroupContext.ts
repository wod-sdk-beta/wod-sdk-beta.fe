import { inject, type InjectionKey } from 'vue';
import type { Orientation } from '../../../foundation/styles';

/** Defines when a focused tab activates. */
export const TabsGroupActivationMode = {
  /** Refers to activating a tab as soon as it is focused. */
  Automatic: 'automatic',
  /** Refers to requiring Enter or Space to activate a focused tab. */
  Manual: 'manual',
} as const;

export type TabsGroupActivationMode = (typeof TabsGroupActivationMode)[keyof typeof TabsGroupActivationMode];

/** Defines what a tabs root shares with its list, tabs and panels; every read but `setValue` is live. */
export interface TabsGroupContextValue {
  /** The active tab value. */
  readonly value: string;

  /** Selects a tab. */
  readonly setValue: (value: string) => void;

  /** The layout axis of the tablist. */
  readonly orientation: Orientation;

  /** Whether focus alone activates a tab. */
  readonly activationMode: TabsGroupActivationMode;

  /** The id prefix shared by every tab and panel pair. */
  readonly baseId: string;
}

/** @internal Matches the characters an ARIA id list splits on. */
const WhitespaceRegex = /\s/g;

/** Encodes the spaces of a value, which would break the id references that carry it. */
function idPart(value: string): string {
  return value.replace(WhitespaceRegex, (space) => `%${space.charCodeAt(0).toString(16)}`);
}

/** Returns the id of the tab, or step, of a value. */
export function tabIdOf(baseId: string, value: string): string {
  return `${baseId}-tab-${idPart(value)}`;
}

/** Returns the id of the panel of a value. */
export function panelIdOf(baseId: string, value: string): string {
  return `${baseId}-panel-${idPart(value)}`;
}

export const TabsGroupKey: InjectionKey<TabsGroupContextValue> = Symbol('wod.tabs');

/** Reads the surrounding tabs root and throws outside one. */
export function useTabsContext(): TabsGroupContextValue {
  const context = inject(TabsGroupKey, null);
  if (!context) throw new Error('TabsGroup.* must be used inside <TabsGroup>');
  return context;
}
