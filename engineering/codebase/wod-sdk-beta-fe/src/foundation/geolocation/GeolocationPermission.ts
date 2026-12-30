import { queryPermission, type PermissionQueryState } from '../device/Permissions';

/** Reads the geolocation permission without prompting; `usePermissionState('geolocation')` follows changes. */
export function getGeolocationPermission(): Promise<PermissionQueryState> {
  return queryPermission('geolocation');
}
