/* Provides the one gap scale of the layout primitives. */

/** Defines the space between laid-out children, as a step of Tailwind's spacing scale; one step is 0.25rem. */
export const Gap = {
  /** Refers to no space. */
  Step0: '0',
  /** Refers to 0.25rem (4px). */
  Step1: '1',
  /** Refers to 0.5rem (8px). */
  Step2: '2',
  /** Refers to 0.75rem (12px). */
  Step3: '3',
  /** Refers to 1rem (16px), the default of most layouts. */
  Step4: '4',
  /** Refers to 1.25rem (20px). */
  Step5: '5',
  /** Refers to 1.5rem (24px). */
  Step6: '6',
  /** Refers to 2rem (32px). */
  Step8: '8',
  /** Refers to 2.5rem (40px). */
  Step10: '10',
  /** Refers to 3rem (48px). */
  Step12: '12',
} as const;

export type Gap = (typeof Gap)[keyof typeof Gap];

/** Contains the gap class of each step, written out in full for Tailwind. */
export const GapClass: Record<Gap, string> = {
  [Gap.Step0]: 'gap-0',
  [Gap.Step1]: 'gap-1',
  [Gap.Step2]: 'gap-2',
  [Gap.Step3]: 'gap-3',
  [Gap.Step4]: 'gap-4',
  [Gap.Step5]: 'gap-5',
  [Gap.Step6]: 'gap-6',
  [Gap.Step8]: 'gap-8',
  [Gap.Step10]: 'gap-10',
  [Gap.Step12]: 'gap-12',
};
