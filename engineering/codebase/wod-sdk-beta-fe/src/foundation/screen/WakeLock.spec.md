# Wake lock lifetime contract

- A hold requests a screen lock only while its document is visible.
- Hiding the document releases a held lock; returning to visibility attempts reacquisition.
- A request completed after hiding or disposal is immediately released; a page that hid and came back meanwhile asks
  again once it settles.
- A platform `release` event clears the held state.
- Disposing a hold removes visibility and release listeners and stops reacquisition.
- `WakeLockHandle.subscribeRelease` returns its own listener disposer.
- `useWakeLock`, `useFullscreen` and `useOrientation` start through `onClientReady`: on mount inside a component, at once
  inside an `effectScope`, never on the server. Disposing the scope releases the lock and the change listeners.

Regression coverage: [runtime units](../../../tests/unit/foundation/browser/RuntimeLifetimes.test.ts).
