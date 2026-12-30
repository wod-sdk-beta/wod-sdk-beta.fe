import { Size, type ControlSize } from '../../../foundation/styles';
import { TypingTone } from './TypingTone';

/** Contains the dot diameter of each step. */
export const TypingSizeClass: Readonly<Record<ControlSize, string>> = {
  [Size.Sm]: 'h-1 w-1',
  [Size.Md]: 'h-1.5 w-1.5',
  [Size.Lg]: 'h-2 w-2',
};

/** Contains the dot fill of each tone. */
export const TypingToneClass: Readonly<Record<TypingTone, string>> = {
  [TypingTone.Muted]: 'bg-muted-foreground',
  [TypingTone.Primary]: 'bg-primary',
  [TypingTone.Foreground]: 'bg-foreground',
};
