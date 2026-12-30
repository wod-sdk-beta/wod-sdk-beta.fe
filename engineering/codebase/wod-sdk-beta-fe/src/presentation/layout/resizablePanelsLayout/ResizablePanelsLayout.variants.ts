import { Orientation } from '../../../foundation/styles';

/** Contains the direction the panes run in, by the axis of the split. */
export const PanelsDirectionClass: Record<Orientation, string> = {
  [Orientation.Horizontal]: 'flex-row',
  [Orientation.Vertical]: 'flex-col',
};
