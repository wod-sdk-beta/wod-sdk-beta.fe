import { StepStatus } from '../../display/stepperGroup/StepperGroupContext';

/** Contains the marker's fill and border for each step status. */
export const ProgressStepMarkerClass: Readonly<Record<StepStatus, string>> = {
  [StepStatus.Complete]: 'bg-primary text-primary-foreground',
  [StepStatus.Active]: 'border-2 border-primary text-primary-soft-foreground',
  [StepStatus.Pending]: 'border border-border text-muted-foreground',
};
