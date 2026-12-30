/* Provides semantic z-index tiers — the single source of truth for stacking order. */

/** Contains the semantic z-index tiers; matching `z-{name}` utilities ship via @theme. */
export const Layer = {
  /** Slightly elevates over siblings — badges, sticky list items, in-grid overlays. */
  Raised: 10,
  /** Pins widgets inside a section — panels, inline overlays. */
  Docked: 20,
  /** Anchors a page-level sticky header or footer. */
  Sticky: 30,
  /** Hosts system banners — cookie notice, status banner, persistent Fab. */
  Banner: 40,
  /** Dims the page behind a modal — backdrop / scrim layer. */
  Overlay: 60,
  /** Hosts modal / dialog / drawer / sheet content above its backdrop. */
  Modal: 70,
  /** Hosts popovers and menus on the modal tier, so of a dialog and a panel the one opened last is on top. */
  Popover: 70,
  /** Hosts toasts, snackbars, undo bars — survives above modals. */
  Toast: 90,
  /** Hosts tooltips and live-cursors — highest functional layer. */
  Tooltip: 100,
} as const;
