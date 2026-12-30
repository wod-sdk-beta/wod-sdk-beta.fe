// The launch options of every Chromium a test or a script of this package starts.

/*
 * A Chromium that plays sound or video registers as a macOS media player, even headless, and takes the media keys from
 * the developer. Chromium obeys only the last `--disable-features`, and Playwright's own comes before `args`: the names
 * after the first two are Playwright 1.62's, so that this one adds to them and drops none.
 */
export const chromiumLaunch = {
  args: [
    `--disable-features=${[
      'MediaSessionService',
      'HardwareMediaKeyHandling',
      'AvoidUnnecessaryBeforeUnloadCheckSync',
      'BoundaryEventDispatchTracksNodeRemoval',
      'DestroyProfileOnBrowserClose',
      'DialMediaRouteProvider',
      'GlobalMediaControls',
      'HttpsUpgrades',
      'LensOverlay',
      'MediaRouter',
      'PaintHolding',
      'ThirdPartyStoragePartitioning',
      'BlockOriginHeaderModificationOnRedirect',
      'Translate',
      'AutoDeElevate',
      'OptimizationHints',
      'msForceBrowserSignIn',
      'msEdgeUpdateLaunchServicesPreferredVersion',
    ].join(',')}`,
  ],
};
