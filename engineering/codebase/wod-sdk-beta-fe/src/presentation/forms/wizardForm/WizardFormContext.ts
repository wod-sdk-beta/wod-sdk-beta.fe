import { inject, type InjectionKey } from 'vue';

/** Defines one step of a wizard. */
export interface StepInfo {
  readonly id: string;

  /** The text of the step's tab; the id without one. */
  readonly label?: string | number;

  readonly isOptional?: boolean;

  /** Whether Next completes the wizard here. The last step does so without it. */
  readonly isFinal?: boolean;
}

/** Defines the check run before a step is left; `false` keeps the reader on it. */
export type StepValidator = () => boolean | Promise<boolean>;

/** Defines what a wizard shares with its strip, steps and footer. A live-getter object: never destructure it. */
export interface WizardFormContextValue {
  readonly steps: ReadonlyArray<StepInfo>;
  readonly currentIndex: number;
  readonly currentStep: StepInfo | undefined;
  readonly goTo: (idOrIndex: string | number) => void;
  readonly next: () => Promise<void>;
  readonly back: () => void;
  readonly canGoBack: boolean;

  /** The ids of the steps the reader has been on. */
  readonly visited: ReadonlySet<string>;

  /** Adds or replaces a step; its node gives it its place among the others. */
  readonly registerStep: (info: StepInfo, getNode?: () => Node | null | undefined) => void;
  readonly unregisterStep: (id: string) => void;
  readonly registerValidator: (id: string, validator: StepValidator) => void;
  readonly unregisterValidator: (id: string) => void;

  /** Whether a validator or the completion handler runs. */
  readonly isPending: boolean;

  /** The prefix of the wizard's tab and panel ids, so two wizards never share one. */
  readonly idBase: string;

  /** Whether a `WizardFormSteps` strip is mounted, whose tabs name the panels. */
  readonly hasStrip: boolean;

  /** Registers a mounted strip, and returns its release. */
  readonly registerStrip: () => () => void;
}

/** Defines the elements of a step that refer to each other by id. */
export const WizardFormPart = {
  /** Refers to the step's tab in the strip. */
  Tab: 'tab',
  /** Refers to the step's panel. */
  Panel: 'panel',
} as const;

export type WizardFormPart = (typeof WizardFormPart)[keyof typeof WizardFormPart];

/** Builds the id of a step's tab or panel. */
export function wizardPartId(idBase: string, part: WizardFormPart, stepId: string): string {
  return `${idBase}-${part}-${stepId}`;
}

export const WizardFormKey: InjectionKey<WizardFormContextValue> = Symbol('wod.wizard');

/** Returns the surrounding wizard; throws outside a `WizardForm`. */
export function useWizard(): WizardFormContextValue {
  const context = inject(WizardFormKey, null);
  if (!context) throw new Error('useWizard must be used inside <WizardForm>');
  return context;
}
