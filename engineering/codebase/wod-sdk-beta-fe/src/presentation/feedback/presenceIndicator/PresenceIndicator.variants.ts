import { CornerPosition, Severity, Size } from '../../../foundation/styles';
import { StatusToneClass } from '../../display/status/StatusToneClass';
import { PresenceStatus } from './PresenceStatus';

/** Contains the dot fill of each status. */
export const PresenceStatusClass: Readonly<Record<PresenceStatus, string>> = {
  [PresenceStatus.Online]: StatusToneClass[Severity.Success],
  [PresenceStatus.Idle]: StatusToneClass[Severity.Warning],
  [PresenceStatus.Busy]: StatusToneClass[Severity.Danger],
  [PresenceStatus.Offline]: StatusToneClass[Severity.Neutral],
  [PresenceStatus.Invisible]: 'bg-transparent border border-muted-foreground',
};

/** Contains the dot diameter of each step. */
export const PresenceSizeClass: Readonly<Record<Exclude<Size, typeof Size.Xl>, string>> = {
  [Size.Xs]: 'h-1.5 w-1.5',
  [Size.Sm]: 'h-2 w-2',
  [Size.Md]: 'h-2.5 w-2.5',
  [Size.Lg]: 'h-3 w-3',
};

/** Contains the corner each position places the dot in. */
export const PresencePositionClass: Readonly<Record<CornerPosition, string>> = {
  [CornerPosition.TopEnd]: 'absolute top-0 end-0',
  [CornerPosition.TopStart]: 'absolute top-0 start-0',
  [CornerPosition.BottomEnd]: 'absolute bottom-0 end-0',
  [CornerPosition.BottomStart]: 'absolute bottom-0 start-0',
};
