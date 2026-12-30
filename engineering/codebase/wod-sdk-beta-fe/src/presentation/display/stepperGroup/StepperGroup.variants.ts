import { StepStatus } from './StepperGroupContext';

/** Contains the classes of a step's number marker in each status. */
export const StepMarkerClass: Readonly<Record<StepStatus, string>> = {
  [StepStatus.Pending]: 'border-border text-muted-foreground',
  [StepStatus.Active]: 'border-primary bg-primary text-primary-foreground',
  [StepStatus.Complete]: 'border-primary bg-primary text-primary-foreground',
};
