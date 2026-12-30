import { inject, type InjectionKey } from 'vue';
import type { Orientation } from '../../../foundation/styles';

/** Defines a step's position relative to the active step. */
export const StepStatus = {
  /** Refers to a step ahead of the active one, not yet reached. */
  Pending: 'pending',
  /** Refers to the currently active step. */
  Active: 'active',
  /** Refers to a step behind the active one, already passed. */
  Complete: 'complete',
} as const;

export type StepStatus = (typeof StepStatus)[keyof typeof StepStatus];

/** Defines what a stepper root shares with its strip and steps; every read but the setters is live. */
export interface StepperGroupContextValue {
  /** The active step value. */
  readonly value: string;

  /** Selects a step. */
  readonly setValue: (value: string) => void;

  /** The layout axis. */
  readonly orientation: Orientation;

  /** The id prefix shared by every step and panel pair. */
  readonly baseId: string;

  /** The registered step values, in document order. */
  readonly steps: ReadonlyArray<string>;

  /** Adds a step, or updates the value it registered; `getNode` returns its element, which places a late step. */
  readonly registerStep: (token: symbol, value: string, getNode?: () => Element | null) => void;

  /** Removes a step. */
  readonly unregisterStep: (token: symbol) => void;

  /** Puts the steps back in document order, after some moved without mounting. */
  readonly orderSteps: () => void;
}

export const StepperGroupKey: InjectionKey<StepperGroupContextValue> = Symbol('wod.stepper');

/** Reads the surrounding stepper and throws outside one. */
export function useStepperContext(): StepperGroupContextValue {
  const context = inject(StepperGroupKey, null);
  if (!context) throw new Error('StepperGroup.* must be used inside <StepperGroup>');
  return context;
}
