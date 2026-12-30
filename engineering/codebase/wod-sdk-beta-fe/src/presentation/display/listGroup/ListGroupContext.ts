import { inject, type InjectionKey } from 'vue';
import { ListGroupMarker } from './ListGroup.variants';

/** Defines the marker a list shares with its rows. */
export interface ListGroupContextValue {
  /** The list's marker; a live getter. */
  readonly marker: ListGroupMarker;
}

export const ListGroupKey: InjectionKey<ListGroupContextValue> = Symbol('wod.list');

/** Reads the surrounding list; a row stands alone too, so outside one the marker reads as `none`. */
export function useListContext(): ListGroupContextValue {
  return inject(ListGroupKey, { marker: ListGroupMarker.None });
}
