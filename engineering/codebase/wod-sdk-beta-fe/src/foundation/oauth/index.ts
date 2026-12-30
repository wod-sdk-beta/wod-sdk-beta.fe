// Third-party sign-in scripts as composables; sessions are `auth`'s, not this folder's.

export {
  GoogleIdentityStatus,
  loadGoogleIdentity,
  useGoogleIdentity,
  provideGoogleIdentity,
  type GoogleButtonOptions,
  type GoogleCredentialResponse,
  type GoogleIdentityApi,
  type LoadGoogleIdentityOptions,
  type ProvideGoogleIdentityOptions,
} from './GoogleIdentity';
