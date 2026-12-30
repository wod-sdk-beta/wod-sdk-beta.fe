# @wod-sdk-beta/fe migration

_Last updated: 2026-12-30_

Consumer-facing changes per published version, newest first. The package was `ui-vue` through `0.0.17` and `fe` in
the previous npm scope through `0.0.87`; `@wod-beta/fe` on npmjs held `0.0.88`; `@wod-sdk-beta/fe` on GitHub Packages
continues the same `0.0.y` sequence from `0.0.89`. React is parked and has a different public API; importing the Vue
package is not a symbol-for-symbol package swap.

## `0.0.121` — unreadable fields, settled request state, system status

Measured against `0.0.120`.

| Was (`0.0.120`) | Now |
| --- | --- |
| `useAbortableRequest` and `useAbortableResource` clear `failure` as `run()`, `reload()` or a changed source starts, so `v-if="failure"` / `v-else-if="value"` shows the answer from before the failure while the retry goes | `value` and `failure` change only when a run settles: a success sets `value` and clears `failure`, a failure sets `failure` and keeps `value`, an aborted or superseded run changes neither. A resource whose source changes drops the older source's `failure` at once and keeps `value`. `isPending` alone says a run goes. Keep `failure` before `value` in a template |
| `useAppLazyQuery().fetch()` clears `error` as it starts | `error` stays until that `fetch()` settles; a success or `reset()` clears it |
| Each app carries `integration/system/SystemApi.ts`, `domain/system/SystemStatus.ts` and `application/system/UseSystemStatus.ts` | `useSystemStatus()` from `@wod-sdk-beta/fe/foundation/system`, with `SystemStatus` and `decodeSystemStatus`. It returns `{ status, failure, isPending, reload }`, takes an optional `client` and `path` (`/api/system/status`), and reads the status bare or under `data`. `status` is kept through a later failure. An app's own facts stay on the object: widen the type to read one |
| `<CheckboxField name="x" />`, `<FilePicker accept="application/json" />`, `<TableHeaderCell scope="row" />` and the like fail `strictTemplates` with TS2353 | A component types the attributes and listeners of the element it hands them to: `name`, `value` and `form` on a choice control, `accept` and `capture` on a file input, `scope`, `colspan`, `rowspan`, `headers` and `abbr` on a cell, a link's, image's or media element's own, and `id`, `title`, `tabindex`, `role`, `lang`, `dir`, `hidden`, `aria-*` and the mouse, pointer, keyboard and focus events, with `change` and `input` on a control and the media events on a player. A `v-bind="{ … }"` written only to pass one can go; a rarer attribute or event, such as `draggable` or `@wheel`, still needs it where the component typed none before. A name the component owns stays refused, so its prop is the way in: `type`, `checked`, `disabled` (`isDisabled`), a picker's `value` (`modelValue`), a player's `autoplay` (`autoPlay`). `vue-tsc` still refuses `data-*` |
| `HStackLayout` and `VStackLayout` type none of `StackLayout`'s props, so `gap` or `align` fails `strictTemplates` | They type every `StackLayout` prop but `direction` |
| `FieldsetLayout`, and so `CheckboxGroup`, `RadioGroup` and `OptionTileGroupField`, sets `m-0`, which beats a parent's `space-y-*`: the block after it sits against it | No margin of its own, so a parent's spacing applies. Nothing reports it: drop a margin added to make up the gap |
| `DateInput`, `TimeInput` and `DateTimeInput` with `isNative`, `NumberInput`, `CurrencyInput` and `PercentInput` left unreadable (31 February, `-`, `5e`) kept what was half typed on the way, such as 3 February or 5, with no mark; a date cleared by keyboard stayed in the model | As the reader leaves the field or presses Enter it reads itself once more. Cleared, it gives `null`. Unreadable, its text stays under `aria-invalid`, the model keeps the last value it read, and a date or time field emits `invalid` with an empty text. `submitOn: 'change'`, a live `v-model` and a plain `novalidate` form see each readable value on the way |
| What an owner made of a value (a clamp, a rounding, a default for `null`, a refusal) was written into a native date field or a `NumberInput` while it was typed, or never: over a minimum date no year could be typed, and an emptied box over a held 0 stayed empty | It is written once the reader leaves the field, presses Enter or a stepper button; a clear, a new value or a reset shows at once. A declined value, of a typed, colour or exact number field too, gives way a task later instead of on the next tick until the owner has once answered at once, so that a form sends what was typed over an owner that answers late. A test that reads the clamped text right after typing blurs the field first, and one that reads a declined one waits with `setTimeout` |
| A form was submitted over refused text: a native one sent `2026-02-31` as typed, one of the form engine saved the older value and said nothing | The form is held back. A native one shows the message on the field; in one of the engine `handleSubmit` and `validate()` give `false`, `state.isValid` is `false`, and the bound `Field` shows "Enter a valid date" (`DateInput.invalidMessage`, `TimeInput.invalidMessage`, `DateTimeInput.invalidMessage`, `NumberInput.invalidMessage`, `ExactNumberInput.invalidMessage` in a locale table) and gets the focus. An `error` passed to the `Field` still wins, so an app's own message on `@invalid` can go or stay. A plain form with `novalidate` sends the held value |
| `invalid` fired on every blur of the same refused text, whose mark went with the next key | It fires once. The mark stays until the text reads as a value or is empty, and goes with a new value from the owner, a reset (the engine's too) and a lock |
| `onBlur` of a typed date, time or exact number field ran before the field committed, so `submitOn: 'blur'` saved the value from before | It runs after the commit |
| `12.5` could not be typed in the angle and position boxes of `GradientPicker` in Chrome, and an emptied box became 0 | An empty or half-typed box waits, and shows its number again once the reader leaves it |
| `DataGridEditor` committed the last readable number of a half-typed one, such as `45` for `45e` | Enter and Tab keep the cell open and `aria-invalid`; leaving it drops the edit, with no `row-change` |
| A file dropped on a `FilePicker` opened in place of the page | It is picked by `accept` and `multiple`, goes with the form of a named picker, and a locked one refuses it. A folder is skipped, by `FileUploadPicker` too, which reported it as a file. The `preview` text describes the button |
| The icon of a native date or time field stood right after the text in Chrome | At the field's end |
| The `value` attribute of a native date or time field followed the value | It stays as first rendered, since each write of it makes Firefox empty a half-typed date. A test reads `element.value` |

## `0.0.120` — aligned names, values and parameters

Measured against `0.0.119` (`bf4b042c`). Props, events, slots, types and values take one set of names, with no aliases:
an old name is gone. A count is written `repo: count` and counts product sites found by a scan of `.vue` templates,
unless the row says otherwise. A row with no count had no site found or was not scanned.

**Find your own sites first.** Before the re-pin, with a clone of this repository at the release to pin and
`pnpm install` run in its package folder, run from the product:

```sh
node <wod-sdk-beta.fe>/engineering/codebase/wod-sdk-beta-fe/scripts/check-usage.mjs apps/web/src
```

It lists every prop, event and slot that a component of this package is given and does not declare, as
`file:line Component prop|event|slot name`. It does not see dynamic names, spreads of a loop or slot variable,
`defineAsyncComponent`, a component whose import does not resolve or that the release no longer exports (the product's
type check reports that import), components of the domain packages, or anything that is not a prop, event or slot:
values, types, functions, options, CSS, locale keys and behaviour. `--help` prints the steps.

Contents: [Breaks nothing reports](#breaks-nothing-reports), then [Foundation](#foundation),
[App layers](#app-layers), [Actions](#actions), [Feedback](#feedback), [Layout](#layout), [Navigation](#navigation),
[Display](#display), [Forms](#forms), [Overlays](#overlays), [Behaviour changes](#behaviour-changes) and
[Removed](#removed).

### Breaks nothing reports

`vue-tsc` without `strictTemplates` passes each of these: the old name falls through to the DOM, renders nothing, is
never heard, or keeps a value that now means something else. Search the product for each one before the re-pin.

| Search for | Use |
| --- | --- |
| `<Text color="…">` (museums-gallery: 85, forever-pin: 41, vendor-renewals: 11, customer-promises: 10, pose-coach: 6, procedure-review: 5, file-watch: 4, wheelhouse: 1) | `tone` |
| `disabled`, `required`, `readonly`, `readOnly` on an SDK form control (documentation-checker: 2, forever-pin: 2, wheelhouse: 7, play: 1) | `isDisabled`, `isRequired`, `isReadOnly` |
| `state="invalid"` on a text, date, time, cron or colour control, `EditableInputInput` or a picker trigger (ocharo-platform: 2, transcript-forge: 2, sift: 1) | `is-invalid`, on the root for a `SelectPicker`, `MultiSelectPicker` or `ComboboxPicker` |
| `AppFrame` slots `#phone-nav`, `#nav-footer`, `#bar-start`, `#bar-end`, `#account-items` (ocharo-platform: 10, new-year-2027: 4, ocharo-marketing: 4, remi: 3, ocharo-studio: 2, scfd: 2, events: 1) | `#phoneNav`, `#navFooter`, `#barStart`, `#barEnd`, `#accountItems`. In Wheelhouse, also add `flex-wrap: nowrap` to `.wh-page-actions > div:last-child`: `PageHeader` actions now wrap |
| Other renamed slots: `TypedConfirmModal #confirm-icon` (wheelhouse: 1), `SpeedDialGroupTrigger #open-icon` / `#closed-icon`, `FilterSummary #filters-trigger` (ocharo-platform: 1, scfd: 1), `EventCalendarViewer #toolbar-extra`, `DiffViewer #leftLabel` / `#rightLabel`, `FileUploadPicker #hint`, `SwipeActionsLayout #left` / `#right`, `NotificationCenterGroup #headerActions` / `#emptyState` (ocharo-platform: 1), `VirtualScrollArea #empty`, `PricingCard #name` / `#tagline`, `OnboardingChecklistCardTask #action`, `CheckboxGroup` / `RadioGroup` `#legend` | `#confirmIcon`, `#openIcon` / `#closedIcon`, `#filtersTrigger`, `#toolbarExtra`, `#beforeLabel` / `#afterLabel`, `#helper`, `#start` / `#end`, `#actions` / `#emptyContent`, `#emptyContent`, `#title` / `#description`, `#actions`, `#label` |
| `AlertModalAction @action` (ocharo-marketing: 2, scfd: 2, vendor-renewals: 2, customer-promises: 1, events: 1, haven: 1, listing-shelf: 1, new-year-2027: 1, ocharo-studio: 1) | `@select` |
| Other renamed events: `NotificationCenterGroupItem` / `OnboardingChecklistCard` `@dismiss`, `PhotoPreviewGrid @open` (scfd: 1), `HeatmapCalendarGrid @select`, `ReactionPicker @select`, `ReportAction @failed`, `AppFrame @collapse`, `Toast @togglePin` | `@close`, `@select`, `@update:modelValue`, `@update:modelValue`, `ReportButton @error`, `@update:collapsed`, `@update:pinned` |
| Durations (each now ends in `Ms`): `Tooltip` / `HoverCard` `openDelay`, `closeDelay` and `Tooltip fadeDuration` (scfd: 38, ocharo-platform: 3, wheelhouse: 2, new-year-2027: 1, remi: 1, tnis: 1); `UndoBar duration` (ocharo-platform: 1, transcript-forge: 1); `Button longPressDelay`, `CopyButton resetAfter`, `ToastHost` / `FeedbackToastHost` `defaultDuration` (ocharo-studio: 1), `durations`, `priorityDurations`, `moveDuration`, `Carousel autoPlay`, `AnchorLayout transitionDuration`, `AnimatedNumberText duration`, `ScrollRevealGroup duration` / `delay` (museums-gallery: 3), `ConfettiOverlay lifetime`, `PillSelect hintOpenDelay` / `hintFadeDuration` (ocharo-platform: 2), `OnboardingChecklistCard dismissDelay`, `SwapTransition duration` / `fadeDuration`, `AnimatedLayout duration` | The same name with `Ms` (`openDelayMs`, `durationsMs`, `autoPlayMs`). `TypewriterText typeSpeed`, `deleteSpeed`, `pauseBetween` are `typeDelayMs`, `deleteDelayMs`, `pauseBetweenMs`; `MarqueeGroup speed` (seconds) is `durationMs` (milliseconds) |
| Booleans: `closeOnSelect` (menu rows, `CommandPaletteModalItem`), `AccountMenu isBusy` (identity: 1), `AppFrame account.isBusy` (scfd: 1), `ImageEditor isBusy` (ocharo-marketing: 1), `isCollapsedByDefault` (ocharo-studio: 1), `hasCloseButton`, `hasAddButton`, `hasJumpToBottom`, `MessageGroup isSticky`, `hasCheckMarker`, `hasStats`, `hasTooltip`, `hasCursor`, `hasLast`, `hasEmpty`, `hasCountdown`, `hasControls`, `PasswordInput hasToggle` (scfd: 1), `CronInput hasPreview`, `WizardFormFooter hasPrev`, `hasBlur`, `isValueShown`, `isMaxShown`, `MeterBar isLabelVisible` (customer-promises: 2, wheelhouse: 1), `isInverse`, `DataGridEditor isDense`, `SectionHeading isBordered` (museums-gallery: 2), `FrameLayout isBordered`, `Navbar sticky` / `bordered`, `ToggleGroup equalWidth` (pbn-studio: 5, forever-pin: 1, play: 1, whiteout: 1), `Toast isPinned`, `isLooping`, `match-width` (museums-gallery: 1, transcript-forge: 1), `native`, `wrap`, `divided`, `allows-duplicates`, `fill-input-on-select`, `bleed`, `loop` / `trapped` / `modal` (`FocusScope`), `resolveOnMount` (scfd: 1), `resetOnNavigate`, `AppLink end` / `AppNavLink end`, `ScrollViewport animate`, `AnimatedLayout reducedMotion` | `canCloseOnSelect`, `isLoading`, `isLoading`, `isLoading`, `defaultCollapsed`, `showCloseButton`, `showAddButton`, `showJumpToBottom`, `canStickToBottom`, `showCheckMarker`, `showStats`, `showTooltip`, `showCursor`, `showLast`, `showEmpty`, `showCountdown`, `showControls`, `showToggle`, `showPreview`, `showPrev`, `isBlurred`, `showValue`, `showMax`, `showLabel`, `isLowerBetter`, `isCompact`, `hasBorder`, `hasBorder`, `isSticky` / `hasBorder`, `hasEqualWidth`, `pinned`, `canLoop`, `hasTriggerWidth`, `isNative`, `canWrap`, `hasDivider`, `canAddDuplicates`, `canFillInputOnSelect`, `isFullBleed`, `canLoop` / `isTrapped` / `isModal`, `canResolveOnMount`, `canResetOnNavigate`, `isExact`, `isAnimated`, `isReducedMotion` |
| Booleans whose value inverts: `isSendButtonHidden`, `PasswordStrengthCallout isLabelHidden`, `hideBackdrop`, `hideFirstLast` (transcript-forge: 1), `canHideZero`, `DismissableLayer isEscapeDisabled` / `isOutsideClickDisabled` (remi: 1), `RouteAnnouncer skipInitial` | `showSendButton`, `showLabel` (default `true`), `:show-backdrop="false"`, `:show-first-last="false"`, `show-zero`, `canDismissOnEscape` / `canDismissOnOutsideClick` (default `true`), `canAnnounceInitial` |
| `Section py` (museums-gallery: 19) | `paddingY` |
| `DataTable rowKey` (haven: 4, config-checker: 1, file-watch: 1, pbn-studio: 1, procedure-review: 1, remi: 1, wheelhouse: 1), `DataGridEditor rowKey` | `getKey`. The old name is ignored: `DataTable` keys a row by its index, `DataGridEditor` by `String(row)` |
| `Table` / `DataTable` `containerClassName` (wheelhouse: 6, ocharo-marketing: 1, remi: 1), `wrapperClassName` on `CheckboxField`, `RadioField`, `SwitchField` (ocharo-platform: 3, wheelhouse: 3) | `containerClass`, `wrapperClass` |
| `CopyButton copiedAriaLabel` / `failedAriaLabel` (ocharo-platform: 12, wheelhouse: 8, museums-gallery: 2, identity: 1, tnis: 1), `Button loadingText` (forever-pin: 6, ocharo-platform: 1, surface-pattern: 1), `Button debounceMs`, `ReportAction failedText` | `copiedLabel` / `failedLabel`, `loadingLabel`, `throttleMs`, `ReportButton failedLabel` |
| `AppFrame crumbs` (ocharo-platform: 5, new-year-2027: 2, events: 1, remi: 1, scfd: 1), `CheckboxGroup` / `RadioGroup` `legend` (identity: 3, forever-pin: 2, transcript-forge: 1, wheelhouse: 1), `FileUploadPicker hint` (ocharo-platform: 2, pbn-studio: 2, transcript-forge: 1), `AccordionGroup type` (forever-pin: 2, tnis: 1, transcript-forge: 1) | `trail`, `label`, `helper`, `is-multiple` (drop `type="single"`) |
| `SelectPickerItem text` (scfd: 1, wheelhouse: 1), `SelectPicker keyEquals` / `serializeKey`, `TreeSelectPicker isPathShown`, `MultiSelectPickerTrigger maxVisibleTags`, `AvatarGroup max`, `OverflowGroup max`, `ToastHost max`, `DotsIndicator visibleCount` (new-year-2027: 1, scfd: 1), `Carousel slidesCount`, `DataTable loading-row-count`, `TagsInput max`, `EmojiPicker` / `EmojiPickerPopover` `rowsCount` | `searchText`, `isEqual` / `serializeValue`, `showPath`, `maxVisible`, `maxVisible`, `maxVisible`, `maxVisible`, `maxVisible`, `slideCount`, `skeleton-rows`, `maxTags`, `rowCount` |
| `LinkItem variant`, `TimelineItem status`, `Timeline align="right"`, `ListGroup spacing`, `Avatar ring` / `bgStyle`, `VideoPlayer aspectRatio` / `ImageCropEditor aspectRatio`, `IconPicker placeholder`, `PasswordInput autoComplete`, `LabelText html-for`, `EventCalendarViewer weekStart` / `HeatmapCalendarGrid weekStart`, `HeatmapCalendarGrid selected`, `PricingCard tagline` / `featured`, `PhotoPreviewItem.unavailable` passed untyped | `tone`, `tone`, `side="end"`, `density`, `ringTone` / `background`, `ratio`, `searchPlaceholder`, `autocomplete`, `for`, `weekStartsOn`, `modelValue`, `description` / `isFeatured`, `isUnavailable` |
| Removed props: `actions="…"` on `Alert`, `Banner`, `Toast`, `NotificationCenterGroupItem`; `NotificationIndicator position`; `MessageGroup isReversed`; `ReactionPicker isMoreHidden`; `<ToggleGroup item-role="tab">`; `ToggleInput tooltip` | The `actions` slot; wrap in `<BadgeOverlay position="top-end">`; nothing; `onMore` alone draws the button; `TabsGroup`; `title` |
| `state="destructive"` / `state="disabled"` on `MenuItem`, `MenuCheckboxItem`, `MenuRadioItem`, `MenuSubTrigger` (haven: 2, config-checker: 1, customer-promises: 1, epub-review: 1, forever-pin: 1, listing-shelf: 1, podcast-readiness: 1, training-seats: 1, transcript-forge: 1, vendor-renewals: 1, wheelhouse: 1); `ActionSheetAction isDestructive` | `tone="danger"` / `is-disabled`; a disabled row keeps its tone |
| Values that still type-check: `Table density="comfortable"`, `TwoColumnLayout asideWidth="w-64"`, `AvatarGroup overlap="-ml-2"` | `comfortable` is now the default step, the old relaxed one is `spacious`; `asideWidth` is a CSS length (default `16rem`); `overlap` is a length (default `0.5rem`) |
| Locale override keys, which follow the renamed props: `DiffViewer.leftLabel` / `.rightLabel`, `IconPicker.placeholder`, `ReportAction.*`, `Sparkline.ariaLabel`, `TourPopover.backLabel`, `VersionBadge.*`, `Comment.*`, `NotificationItem.*`, `WizardFormSteps.wizardformSteps`, `FontPicker.searchLabel` / `.fonts`, `Sheet.resize` / `.snapPosition` | `DiffViewer.beforeLabel` / `.afterLabel`, `IconPicker.searchPlaceholder`, `ReportButton.*` (`failedText` is `failedLabel`), `Sparkline.label`, `TourPopover.prevLabel`, `VersionPill.*`, `CommentThreadGroupItem.*`, `NotificationCenterGroupItem.*`, `WizardFormSteps.steps`, gone, `OverlayHandle.resize` / `.snapPosition` |
| Data attributes: `data-version-badge`, `data-busy`, `data-dense`, `data-last`, `TimelineItem data-status`, `DrawerContent data-side="left"` / `"right"`, `="true"` on a `DotsIndicator` dot's `data-active`, on `ResizableSeparator data-dragging` and on `data-loading` / `data-refreshing` / `data-stale`, `DataRegion data-state="first-load"` | `data-version-pill`, `data-loading`, `data-compact`, gone, `data-tone`, `data-side="start"` / `"end"`, the attribute present with an empty value, `data-state="firstLoad"` |
| CSS: `z-dropdown`, `--z-index-dropdown`, `z-hide`, `z-base`, `z-debug`, `--animate-shimmer`, an override of a physical class (`text-left`, `pl-*`, `border-l`, `right-*`) on an SDK root | `z-popover`; removed; the logical class (`text-start`, `ps-*`, `border-s`, `end-*`) |
| A feature-flag map read from JSON with `disabled: true`: it serves the caller's default and reports `providerError` | `isEnabled: false` |
| `FileUploadPicker name`, which submitted an empty file | Gone and ignored: submit the uploaded ids in hidden inputs |

### Foundation

| Was (`0.0.119`) | Now |
| --- | --- |
| `ColorMode` from `foundation/primitives`; `Key` and `isApplePlatform` from `foundation/shortcuts`; `PermissionQueryState` from `foundation/geolocation`; `StandardSchemaV1` from `forms-engine`; `SortDirection` from `presentation/display`; `Breakpoint` from `presentation/layout` | `foundation/styles`; `foundation/dom` and `foundation/device`; `foundation/device`; `foundation/validators`; `foundation/selection`; `foundation/device` |
| `PhoneCountries`, `PhoneCountry` from `presentation/forms`; `ImageEditRecipeExtensions`, `ImageEditFormat`, `ImageEditIssue`, `ImageEditRecipe`, `ImageEditCrop`, `ImageEditRotation`, `ImageEditBounds` from `presentation/forms` | `foundation/phone`; `domain/imageEditing` |
| `Gradient`, `GradientStop` from `presentation/forms` | `GradientPickerValue`, `GradientPickerStop` |
| `Orientation` from `foundation/primitives` (with `Both`), `ScrollAxis` | `Axis` from `foundation/styles` |
| `AppShellNavigation`, `NavbarOrientation`, `DividerLayoutOrientation`, `ControlGroupFieldOrientation` | `Orientation` |
| `Spinner`, `SpinnerProps`, `className` from `foundation/icons` | `SpinnerGlyph`, `SpinnerGlyphProps`, `class` |
| `SizePreset` | `Size` (`xs` to `xl`, no `'2xl'`) (tnis: 1, script) |
| `ButtonSize` (remi: 114, script), `CheckboxInputSize`, `ColorSwatchPreviewSize`, `CenterEmojiSize` `small` / `medium` / `large` | `Size` from `foundation/styles` (`sm`, `md`, `lg` for the emoji sizes) |
| `SelectPickerSize`, `InputSize.Sm` | `InputSize` is a type only; pass `Size.Sm` (remi: 1, tnis: 1, script) |
| `FabButtonSize`, `EmptyStateSize`, `StatCardSize`, `LinkItemSize`, `NavbarHeight`, `RangeSliderInputSize`, `EmojiPickerSize`, `RatingPickerSize`; `size: Size` on `RadioInput`, `SwitchInput`, `ChoiceCard` | `ControlSize` (`sm`, `md`, `lg`) |
| `MetricBadgeSize`, `NotificationIndicatorSize`, `StatusSize` | `CompactSize` (`xs`, `sm`, `md`) |
| `ModalSize`, `DrawerSize`; `SectionHeadingSize`, `TableRadius`, `SectionPaddingY`, `AppShellContentGutter` | `OverlaySize`; `Extract` and `Exclude` subsets of `HeadingSize`, `Radius` and `Padding` |
| `LabelText`, `TrendIndicator`, `MeterBar`, `TypingIndicator`, `PresenceIndicator`, `Tag`, `ProgressBar` `size` took all 5 steps; `PinInput size="xs"` / `"xl"`; `FilePicker size="xs"` / `"xl"` | Only the steps each one draws |
| `DescriptionGroupDensity` `sm` / `md` / `lg` (wheelhouse: 5, file-watch: 1) | `Density` `compact` / `comfortable` / `spacious` |
| `TableDensity` `compact` / `cozy` / `comfortable` / `roomy` (remi: 2 `Cozy`, forever-pin: 1 `roomy`) | `Density` `compact` / `comfortable` (default) / `spacious` / `spacious` |
| `ButtonShape` (remi: 34, scfd: 3, script), `TagShape`, `InertPillShape`, `AvatarShape`, `SwatchShape` | `Shape` from `foundation/styles` |
| `SurfaceTone`; `ToastSeverity`; `SpeedDialGroupPosition` | `Tone`; `Severity`; `FloatingCorner` |
| `variant="brand"` on `Tag`, `InertPill`, `CountBadge` (ocharo-platform: 8, haven: 5, transcript-forge: 5, forever-pin: 2, file-watch: 1, listing-shelf: 1, museums-gallery: 1) | `primary` |
| `tone="brand"` on `ProgressBar`, `ProgressCircleIndicator`, `SplashScreen`, `Spinner`, `Sparkline`, `AudioWaveformPreview`; `LoadingOverlay spinnerTone="brand"`; `Text color="brand"` | `primary` |
| `ProgressTone`; `SparklineTone`, `AudioWaveformPreviewTone` (`muted`) | `ColorTone`; `MarkTone` (`neutral`) |
| `ColorTone.X` | `Tone.X`; `ColorTone` stays as a type |
| `StatusTone`, `MetricBadgeTone`; `NotificationIndicatorTone`; `destructive` in all 3 (haven: 1 on `Status`) | `Severity`; `Tone`; `danger` |
| `TimelineStatus` `default` / `destructive`; `HeatmapCalendarGridTone`; `KnobInputTone` `brand` / `muted` | `Tone` `neutral` / `danger`; an `Extract` of `Severity`; `ColorTone` `primary` / `neutral` |
| `AvatarRing`; `TagVariant`; `FabButton variant="destructive"` | `AvatarTone`; `Tone`; `danger` |
| `TextWeight`, `HeadingWeight` | `FontWeight` |
| `HeadingAlign`, `TextAlign`, `DataTableColumnAlign`, `DataGridEditorColumnAlign`, `DataTableColumn.align`: `left` / `right` | `Align` and `TextAlign`: `start` / `end` |
| `ChatSide`; `TwoColumnLayout asideSide`, `SwitchField side` (museums-gallery: 4, wheelhouse: 1): `left` / `right` | `InlineSide`: `start` / `end` |
| `StickyLayoutSide`; `TourPopover` type `Placement`; `AnchorLayout` type `OverlayPosition` | An `Extract` of `Side`; `Side`; `AnchorLayoutPosition` |
| `CornerPosition` `TopRight`, `TopLeft`, `BottomRight`, `BottomLeft` (`top-right`) on `BadgeOverlay`, `PresenceIndicator` | `TopEnd`, `TopStart`, `BottomEnd`, `BottomStart` (`top-end`), mirrored in right-to-left |
| `GridGap`, `ElementTag`, `WeekStartsOn`, `PolymorphicPropsWithoutRef`, `EqualityFn` | `Gap`, `HtmlElement`, `Weekday`, `PolymorphicProps`, `EqualityComparer` |
| `ColorModeSystemValue`; `ThemeRadius` const | `ColorModePreference.System`; a type over `Radius`, pass `Radius.Sm` / `.Md` / `.Lg` |
| `layerStyle('Sticky')`, `LayerName` | `{ zIndex: Layer.Sticky }`, `keyof typeof Layer` |
| `SurfaceVariant` `glass-outline`, `glass-side`, `glass-menu`; `FlagErrorCode` `type-mismatch`, `provider-error`, `invalid-default`; screen codes `requires-gesture`, `requires-fullscreen`; `EmojiCategory` `smileys-people`, `animals-nature`, `food-drink`, `travel-places` | camelCase values (`glassOutline`, `typeMismatch`, `requiresGesture`, `smileysPeople`); CSS classes unchanged |
| `JsonFailureCode`, `NumberFailureCode`, `NumberRounding` values in PascalCase or kebab-case | camelCase values; member names unchanged |
| `useVirtualList getItemKey`; history `limit`; `useRecentItems max`; `PositionRequestOptions timeout` / `maximumAge` | `getKey`; `maxEntries`; `maxItems`; `timeoutMs` / `maximumAgeMs` |
| `animate` options `duration` / `delay`; `playFlip` / `useFlip` `duration`; `AnimationDefaults.duration`; `TransitionExtensions.duration`; `PressExtensions.longPressDelay`; `NumberTweenOptions.duration` | `durationMs` / `delayMs`; `durationMs`; `.durationMs`; `.durationMs`; `longPressDelayMs`; `durationMs` |
| `LeaderElectionOptions` `heartbeatInterval`, `timeout`, `claimWindow`; `UseTypeaheadOptions.timeout`; `UseRefreshOptions.minDuration`; `useRefresh().refreshing` | `heartbeatIntervalMs`, `timeoutMs`, `claimWindowMs`; `resetAfterMs`; `minDurationMs`; `isRefreshing` |
| `useDebounceHandler`; `useTypeahead().onKeyDown`; `RovingFocusContextValue.onItemKeyDown`; `useSort` / `toggleSort` `isMulti` | `useThrottleHandler`; `onKeydown`; `onItemKeydown`; `isMultiple` |
| `useClipboard` `resetAfter`, `copied`; `useShare` `sharing`, `copied`; `useGeolocation().locating` | `resetAfterMs`, `isCopied`; `isSharing`, `isCopied`; `isLocating` |
| `useFullscreen().supported`, `useOrientation().supported`, `supported` of socket and event-stream clients; `WakeLockHandle.released`, `WakeLockState.held`; `useAbortableResource().pending`; `SyncChannel.closed` | `isSupported`; `isReleased`, `isHeld`; `isPending`; `isClosed` |
| `enabled` of `useHotkeys`, `useHotkeyMap`, `useUndoShortcuts`, `useCommandShortcuts`, `useAutosave`, `useFlip`, `useTypeahead`, `Command` | `isEnabled` |
| `disabled` of `useDrag`, `useLongPress`, `useIntersectionObserver`, `useMutationObserver` | `isEnabled`, default `true`: `disabled: x` is `isEnabled: !x` |
| `StaticFlagDefinition.disabled` | `isEnabled`, inverted |
| `localStorageStorageBroker`, `sessionStorageStorageBroker`, `memoryStorageBroker()`; `readUploadErrorStatus` | `localStorageBroker`, `sessionStorageBroker`, `memoryBroker()`; `readErrorStatus` from `foundation/errors` |
| `useEscape` for something that opens (listing-shelf: 1, scfd: 1, script) | `useDismissableLayer({ node, isEnabled, onEscape })` from `foundation/primitives` |
| `AbsolutePositionPreset.TopRight`, `.TopLeft`, `.BottomRight`, `.BottomLeft`, `.Left`, `.Right`; `AbsoluteInsetOverrides.left` / `right` | `TopEnd`, `TopStart`, `BottomEnd`, `BottomStart`, `Start`, `End`; `start` / `end` |
| `AnchoredPositioner placement` typed by floating-ui | The SDK's `Placement`, same values |
| Options `secret` (config field and `ConfigField`), `inclusive` (`isBetween`, `overlaps`), `binary` / `space` (`formatBytes`), `ms` (`formatDuration`), `wordBoundary` (`truncate`) | `isSecret`, `isInclusive`, `isBinary` / `hasSpace`, `showMs`, `keepWords` |
| Options `fields` (`ProblemDetailsExtensions.text`, `ApiFailureExtensions.reason`), `applePlatform` (`parseChord`, `formatChord`, `formatChordString`, `commandShortcutLabel`, `useHotkeys`) | `showFields`, `isApplePlatform` |
| Options `grid` (`useAdaptiveWindow`), `horizontal` (`useVirtualList`), `legacyFallback` (clipboard writes, `useClipboard`), `withAlpha` (`formatHex`, `hsvToHex`), `reducedMotion` (`animate`, `useFlip`, `playFlip`) | `isGrid`, `isHorizontal`, `canUseLegacyCopy`, `hasAlpha`, `isReducedMotion` |
| A `Theme`, options objects and other interfaces had mutable members | Members are `readonly`: code that writes to one stops compiling |
| No shared helpers for these | New in `foundation`: `useMinuteClock`, `useToday`, `weekStartOf`, `formatDay`, `formatDaySpan`, `useIsDocumentVisible`, `useHasSlot`, `useStepFocus`, `useDismissableLayer`, `Portal isPersistent`, `useOpenState`, `openState`, `KeyExtensions`, `isRightToLeft`, `isThenable`, `combineSignals`, `useAbortableRequest`, `NumberExtensions`, `textStorageBroker`, `useMotionLoop`, `useRootAttrs`, `NodeContent`, `AssertExact`, `Gap`, `GapClass`, `PopMotion`, `FocusRing.Ring`, `HttpStatus`, `HttpMethod`, `formatTimecode`, `formatAge` and the other word formats, `HttpStatus.Ok` / `.MultipleChoices`, `createLoadedLanguage` and the language layer, `RussianSdkMessages` on the entry `foundation/i18n/messages/ru` and `UzbekSdkMessages` on `foundation/i18n/messages/uz`, so `import()` loads one language alone (every key the SDK asks for; drop a product's own copy of those words), `ColorExtensions`, `createHubClient` / `useHubClient` on `foundation/net/signalr` (optional peer `@microsoft/signalr@^10`), and the entry `./testing` (`createFakeFetch`, `problemResponse`, `pickOption`) |
| Unions and type-only names: `ScreenStatus`, `WakeLockStatus`, `PositionStatus`, `GeolocationState`, `ShareState`, `ClipboardPermissionMode`, `PermissionQueryState`, `AiBrand`, `ImageEditFormat`, `ImageEditIssue`, `LeaderRole`, `SyncTransport`, `FormControlChromeKind` | Also `const` objects of the same names; more value sets get objects (`ValidationCode`, `ApiResponseKind`, `ShareOutcome`, `RelativeNumeric`, `DateNameStyle`) |
| A product's own `numberLocaleOf`, which borrowed `ru-RU` for Uzbek | The SDK exports none: `formatNumber` and `useLocaleFormatters()` take Uzbek's separators themselves |

### App layers

| Was (`0.0.119`) | Now |
| --- | --- |
| `useAppQuery().loading` | `isFirstLoad` |
| `loading` of `useAppInfiniteQuery`, `useAppPaginatedQuery`, `useAppQueries` and its entries; `useAppLazyQuery().loading` | `isFirstLoad`; `isFetching` |
| `useAppMutation().loading`, `useOptimisticMutation().loading` (81 product files import the mutation hooks) | `isPending` |
| `useAppPaginatedQuery().isPlaceholder` (listing-shelf: 3, transcript-forge: 1, script) | `isPreviousData` |
| `refetchInterval` on `useAppQuery`, `useAppInfiniteQuery` | `refetchIntervalMs` |
| `createAppRouter` option `scrollRestoration` | `restoreScroll` |
| `useAppInfiniteQuery().fetchNextPage` typed `(...args: never[]) => unknown` | `() => unknown` |
| query `prefetchProps`, `PrefetchProps` | `prefetchQueryProps`, `PrefetchQueryProps`; the router's `prefetchProps` stays |
| `Breadcrumb` from `router` and from `reporting`; `RouterHistory` | `RouteBreadcrumb`, `ReportBreadcrumb`; `RouterHistoryMode` |
| `AuthProvider resolveOnMount`, `AppErrorBoundary resetOnNavigate`, `AppLink end`, `AppNavLink end`, `RouteAnnouncer skipInitial` | See [Breaks nothing reports](#breaks-nothing-reports) |
| `resolveSubmitFailure(error, mapSubmitError, mapFieldPath, isKnownField, fallbackMessage, resolveMessage)` | The same call without `fallbackMessage` |
| `HouseFieldState` from `forms-engine/house` | `FieldSlice` from `forms-engine` |
| `RecordedRequest.outcome: string` | `RequestOutcome` (`aborted`, `network`) |
| `renderWithQuery` | `mountWithQuery` |
| `installRoutePersistence` / `clearPersistedRoute(key)` on `localStorage` only | Option `broker`, `clearPersistedRoute(key, broker?)`; stored format unchanged |
| No way to add these | `useOptimisticMutation` takes `meta`; `useFilterAddress`, `useTextFilterAddress` on `router/hooks` (no vue-router needed) and, with `useRouteFilterAddress` / `useRouteTextFilterAddress`, on `router`; `ValidateOn`, `SubmitOn`, `ArrayOperationKind` on the forms engine; `isFetching` and `isRefreshing` on every `useAppQueries` entry; `isFirstLoad` and `isRefreshing` on `useAppInfiniteQuery` |

### Actions

| Was (`0.0.119`) | Now |
| --- | --- |
| `ButtonVariant.GlassSurface` = `'glass-surface'` | `'glassSurface'` |
| `ReportAction`, `ReportActionProps`, `ReportState` on `presentation/feedback` | `ReportButton`, `ReportButtonProps`, `ReportState` on `presentation/actions` |
| `CopyButton` slot `{ copied }` | `{ isCopied }`; `CopyButton` also emits `copied` |
| `SpeedDialGroupTrigger openIcon` / `closedIcon`, `SpeedDialGroupAction icon` as `VNodeChild` | `IconAdapter` (a component) |
| `SpeedDialGroupAction tooltip`, `BackToTopButton label` as `VNodeChild` | `string` and slot `#tooltip`; `string \| number` and slot `#label` |
| `SpeedDialGroup gap: number` (12) | `gap: Gap` (`Gap.Step3`) |
| `Toolbar.Button`, `Toolbar.LinkItem`, `Toolbar.Separator` | `ToolbarButton`, `ToolbarLink`, `ToolbarSeparator` |
| `SpeedDialGroup.Trigger`, `SpeedDialGroup.Action` | `SpeedDialGroupTrigger`, `SpeedDialGroupAction` |
| `LoadMoreButton`, `NewItemsButton` wrote fixed English | Keys `LoadMoreButton.label` / `.loaded` / `.loadedOfTotal` / `.allLoaded`, `NewItemsButton.label`; counts formatted |
| No way to add these | `Button icon` (the `leading` slot wins), `KnobButton`, `KnobTone`, `KnobTrackTone` (scfd's `readonly` is `isReadOnly`) |

### Feedback

| Was (`0.0.119`) | Now |
| --- | --- |
| `ToastOptions.duration`, `ToastPromiseOptions.duration` | `durationMs` |
| `DefaultToastDurations`, `DefaultToastPriorityDurations` | `DefaultToastDurationsMs`, `DefaultToastPriorityDurationsMs` |
| `ToastProps.onClose` / `onDelete` | Emits `close` / `delete`; `@close` and `@delete` bindings are unchanged |
| `icon?: string` on `Alert`, `Banner`, `Callout`, `Toast` | `icon?: IconAdapter`; put text in the `icon` slot |
| `ProgressStepsIndicator current` | `currentStep` |
| `ProgressBar size="xs"` drew `h-2` (whiteout: 2, play: 1); `InertPill size="xs"` drew no size (forever-pin: 1) | A 2px track; a 16px pill |
| `SkeletonStateText lastLineWidth: string` | `SizeValue`: a number is pixels |
| No way to add these | `FailureAlert`, `ToastNode`, `showSeverityIcon` on `Alert`, `Banner`, `Callout` |

### Layout

| Was (`0.0.119`) | Now |
| --- | --- |
| `AppFrameVariant.Glass`, `.Solid` | `NavbarVariant.Glass`, `.Solid`; the type `AppFrameVariant` stays |
| `AnchorLayoutTransition` values `fade-scale`, `fade-slide-up` / `down` / `left` / `right`; `focus-within` | `fadeScale`, `fadeSlideUp` / `Down` / `Left` / `Right`; `focusWithin` |
| `AnchorLayout position` `top-right`, `top-left`, `bottom-right`, `bottom-left`, `left`, `right` | `top-end`, `top-start`, `bottom-end`, `bottom-start`, `start`, `end`, mirrored in right-to-left. An old value that reaches it untyped pins nothing |
| `FrameLayout padding` `'0'`, `'2'`, `'3'`, `'4'`, `'6'`, `'8'`, default `'4'` | `none`, `sm`, `md`, `lg`, `xl`, `2xl`; default `Padding.Lg` |
| `InlineLayout wrap` (deprecated), `Section bleed` (deprecated) | `canWrap`, `isFullBleed` |
| `MasonryLayout gap`: CSS length, default `'1rem'` | `Gap` step, default `Gap.Step4` |
| `TwoColumnLayout asideWidth`: Tailwind class, default `'w-64'` | `SizeValue`, default `'16rem'` |
| `SwipeActionsLayout #left` / `#right` | `#start` / `#end`; right-to-left mirrors the sides and the drag |
| No way to add these | `InlineLayout justify`; every `Gap` step on `InlineLayout`, `ClusterLayout`, `TwoColumnLayout`, `StackLayout`; `GridColumns` object; `FitZoom`; `useScrollEdges`, `scrollEdgesOf`, `scrollEdgeMask`, `EdgeFadeSize`, `ScrollEdges` |

### Navigation

| Was (`0.0.119`) | Now |
| --- | --- |
| `MenuRadioItem`, `MenuCheckboxItem` `#indicator="{ checked }"` | `{ isChecked }` |
| `Pagination total` (haven: 1, listing-shelf: 1, ocharo-platform: 1, transcript-forge: 1) | `pageCount` |
| `LinkItemVariant` | `LinkItemTone`, same values |
| `placement` of `Menu` parts typed by floating-ui | The SDK's `Placement`, same values |
| No way to add these | `Menu initialFocus`, `MenuEdge`, `MenuSurfaceProps`, `NavItem variant="pill"`, `NavItemVariant`, `icon` on `NavItem`, `SidebarMenuItem`, `SidebarMenuGroup`, `BottomNavMenuItem`; `SidebarMenuSection #actions`; `Breadcrumb @navigate` (Wheelhouse `ScopeBar` can drop its copy) |

### Display

| Was (`0.0.119`) | Now |
| --- | --- |
| `<StepCard :step="1" title="Install">`; `StepCardProps` | `<FeatureCard :step="1" title="Install">` |
| `CountUpText :to` (from 0, 1500 ms), `canTriggerOnView`; `CountUpTextProps` (museums-gallery: 1) | `AnimatedNumberText :value :from="0" :duration-ms="1500"`, `can-trigger-on-view` (needs `from`); `AnimatedNumberTextProps` |
| `ActivityTimeline is-dense` with `ActivityItem timestamp="2h ago"` and `#avatar`; their props types | `Timeline is-compact` with `TimelineItem` and the slots `avatar`, `timestamp`, `preview`, `actions` |
| `Comment`, `CommentProps` | `CommentThreadGroupItem`, `CommentThreadGroupItemProps` |
| `DaySeparator`, `DaySeparatorProps` | `MessageGroupSeparator`, `MessageGroupSeparatorProps` |
| `NotificationItem`, `NotificationItemProps` | `NotificationCenterGroupItem`, `NotificationCenterGroupItemProps` |
| `NotificationCenterGroupItem icon` as a string | `IconAdapter`, or the `#icon` slot |
| `OnboardingChecklistCardTask action` prop | The `#actions` slot |
| `InfoRow`, `InfoRowLayout`, `InfoRowProps` | `DescriptionGroup :items`; put an icon in the `label` slot |
| `VersionBadge`, `VersionBadgeProps` | `VersionPill`, `VersionPillProps` |
| `SnippetTextVariant`; `AccordionGroupType` | `CodeTextVariant`; the boolean `isMultiple` |
| `TextColor`; `ListGroupSpacing` `tight` / `normal` / `loose` | `TextTone`, the same values on `tone`; `Density` `compact` / `comfortable` / `spacious` on `density` |
| `EventCalendarViewerEvent.title` | `label` |
| `DiffViewer left` / `right` | `before` / `after`, with `beforeLabel` / `afterLabel` |
| `PricingCard name` (forever-pin: 1, remi: 1) | `title` |
| `<CountBadge :can-hide-zero="false">`; `<AnnotationBadge tone="resolved">` | `<CountBadge show-zero>`; `<AnnotationBadge is-resolved>` |
| `TruncatedText #toggle="{ open }"` | `{ isOpen }` |
| `useCarouselContext().autoPlay`; `CarouselContextValue` `paused`, `loop`, `rotating` | `autoPlayMs`; `isPaused`, `canLoop`, `isRotating` |
| `ScrollRevealGroupEffect` `slide-up`, `slide-down`, `slide-left`, `slide-right`; `GradientTextDirection` `r`, `l`, `t`, `b`, `tr`, `br`, `tl`, `bl` | `slideUp`, `slideDown`, `slideLeft`, `slideRight`; `right`, `left`, `top`, `bottom`, `topRight`, `bottomRight`, `topLeft`, `bottomLeft` |
| `MarqueeGroup gap: number` (px, 48) | `gap: Gap` (`Gap.Step12`) |
| `DataTableColumn` `width` / `skeletonWidth`, `Text` / `Heading` `skeletonWidth`, `MediaCard panelHeight`, `PdfViewer height`: `string` | `SizeValue`: a number is pixels |
| `TabsGroupTab` was always a `<button>`; `ListGroupItem` took a leading glyph through its slot only | `asChild` renders a link as the tab (exposed `el` is `HTMLElement`); `icon` prop |
| No way to add these | `icon` on `FeatureCard` (and `step`), `InertPill`, `EmptyState`, `MetaInlineItem`, `MetricBadge`; `MetaInlineItem #leading`; a number in `InertPill detail`; `VersionPill` exposes `el`; `HeadingLevel` |

### Forms

| Was (`0.0.119`) | Now |
| --- | --- |
| `is-disabled` as a function on `DatePicker`, `DateRangePicker`, `CalendarPicker`, `RangeCalendarPicker` | `isDateDisabled`; `isDisabled` is a boolean |
| `FormField`, `FormFieldProps`; `InputState` | `Field`, `FieldProps`; pass `isInvalid` |
| `ToggleInputVariant`, `CheckboxInputVariant` (remi: 7 files, scfd: 1 file) | `ButtonVariant` from `presentation/actions`; the type is `ChoiceVariant` |
| `SearchInputShape.Default` / `.Pill` | `Shape.Default` / `Shape.Pill`; the type stays |
| `DataGridEditor #cell="{ rowIndex, colIndex }"`; `RowsField` column `label` | `{ index, columnIndex }`; `header`. `RowsField #cell` gets `{ index, columnIndex }` |
| `ExactNumberInput @invalid (failure, draft)` | `(draft, failure)` |
| `ToggleInput`, `ToggleGroupItem` slot, `title` and label function `{ pressed }` | `{ isPressed }` |
| Numeric `modelValue` / `defaultValue` on `SearchInput`, `PasswordInput`, `TextAreaInput` | `string` |
| `TagsInput tagVariant: TagVariant` | `Tone` |
| `ChoiceCard icon: string \| number`; `SliderInput min` / `max` as `string \| number` | `IconAdapter`; `number` (`:min="10"`), new `step` (default 1) |
| `SubmitTrigger` value `'mod-enter'` | `'modEnter'` |
| `OptionTilePicker selected` (forever-pin: 3) | `isSelected`; new `isDisabled`, `isReadOnly` |
| `ReactionPicker selected` | `modelValue` / `defaultValue` |
| `SelectPickerItem itemKey` and its unused `value` (wheelhouse: 30, prism: 15, events: 14, ocharo-platform: 14, ocharo-marketing: 12, forever-pin: 5, config-checker: 3, customer-promises: 2, haven: 2, listing-shelf: 2, museums-gallery: 2, scfd: 2, transcript-forge: 2, engine: 1, new-year-2027: 1, pbn-studio: 1, remi: 1, sift: 1) | `value` |
| `SelectPickerOption` `{ itemKey, label }`; `TransferOption` `{ key }` | `PickerOption` `{ value, label }`; `TransferPicker` sides are `TransferSide` |
| `TreeSelectPicker nodes`; `TreeSelectNode`, `CascaderOption` | `options`; `PickerOptionNode` |
| `ComboboxPickerEmpty`, `ComboboxPickerGroup`, `ComboboxPickerGroupProps`, `ComboboxPickerSeparator` (tnis: 1, wheelhouse: 1) | `ListboxPickerEmpty`, `ListboxPickerGroup`, `ListboxPickerGroupProps`, `ListboxPickerSeparator`, same props and slots |
| `PointControl`, `PointControlProps`, `PointControlValue`; `presentation/forms/point-control` and its `styles.css` (ocharo-studio: 1) | `PointInput`, `PointInputProps`, `PointInputValue`; `presentation/forms/point-input`. `aria-label` is optional; new `id`, `isReadOnly` |
| `FilePicker` `files-change` payload `FileList \| null` | `ReadonlyArray<File>`, never empty or `null` |
| `ChatComposerInput` ignored its field | It follows the field's disabled, read-only and required; new `isReadOnly`, `isRequired` |
| A `SelectPicker` list was written as a `v-for` of `SelectPickerItem` | Pass `:options="optionsOf(labels)"`; `#option` draws a custom row. The hand-written parts still work |
| No `name`, or no submitted value, on these | `name` submits from `ToggleGroup`, `ToggleInput`, `CheckboxGroup` (once per ticked box), `ReactionPicker`, `ColorSwatchPicker`, `CalendarPicker`, `ColorWheelInput`, `ColorSliderInput`, `ListboxPicker` (with `serializeValue`), `PinInput`, `MarkdownEditor`, `JsonEditor`; `RangeCalendarPicker` submits `{name}_start` and `{name}_end`; `ColorArea` (saturation, brightness) and `PointInput` (x, y) submit 2 entries |
| `minHeight` on `CodeEditor`, `JsonEditor`, `MarkdownEditor`; `ImageCropEditor maxHeight`; `ControlGroupField labelWidth`; `DataGridEditorColumn width`: `string` | `SizeValue`: a number is pixels |
| No way to add these | `useFormLock`, `provideFormLock`, `FormLockContextValue` on `foundation/primitives`; `isRequired` on `FilePicker`, `FileUploadPicker`; `StateAware`, `NodeEditorLabels`; `isClearable`, `clearLabel`, `isRequired` on `DatePicker`, `TimePicker`, `DateRangePicker`, `MonthPicker`, `YearPicker`; `isRequired` on `PhoneInput`, `TagsInput`, `MentionInput`, `DurationInput`, `RadioGroup`; `PinInput isInvalid`; `isReadOnly` on `CheckboxGroup`, `RadioGroup`, `RowsField`, `OptionTileGroupField`; `isDisabled` / `isReadOnly` on `ToggleGroup`, `SortableGroup`, `NodeEditor`, `EmojiPicker`, `EmojiSizePicker`; `KeyboardShortcutPicker isInvalid`; `ChoicePicker`; `ListboxPickerItem searchText`; `ComboboxPicker placement`; `CountryPicker` and `TimezonePicker` `clearLabel`; `TransferPicker serializeValue`; `useEmojiPicker` `isLoading`, `hasLoadError`; `StepValidator`; `PickerOptionDisplay`, `PillSelectSurface`; `domain/color` `Rgb`, `Hsv`, `Hsl`, `HexFormatOptions` |

### Overlays

| Was (`0.0.119`) | Now |
| --- | --- |
| `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle` and the other `Dialog*` parts and props types | The same parts under `Modal*` |
| `AlertDialog`, `AlertDialogContent`, `AlertDialogAction` and the other `AlertDialog*` parts and props types | The same parts under `AlertModal*` |
| `Drawer side="left"` / `"right"`, `Side.Right` (surface-pattern: 3, haven: 1, museums-gallery: 1, remi: 1, scfd: 1, wheelhouse: 1) | `side="start"` / `"end"`; default `end` |
| `TourPopoverStep` `body`, `placement`, `completeOn: 'target-click'` | `description`, `side`, `isCompletedByTargetClick: true` |
| `Popover`, `ConfirmPopover`, `Tooltip`, `HoverCard`, `EmojiPickerPopover` `placement` typed by floating-ui | The SDK's `Placement`, same values |
| `ModalFooter class="sm:justify-between"` | The `start` slot of `ModalFooter` and `DrawerFooter` |
| No way to add these | `TourPopover #description` (`{ step, index }`); `PopoverContent :can-auto-focus`; `DrawerContent` and `PopoverContent` expose `el` |

### Behaviour changes

No name changes here. Each row is something a user or a test can see.

| Was (`0.0.119`) | Now |
| --- | --- |
| A tooltip, hover card, combobox list or mention list opened inside a modal was inert; a press in content portalled from a popover closed it | Both work |
| `--z-index-popover` and `Layer.Popover` were 80; menus, navigation panels and hover cards sat at `z-dropdown` | 70, the modal's tier: the dialog, popover, menu, hover card or tour panel opened last is on top. A running tour sits under a dialog opened after it |
| A press beside a modal card did nothing; a press begun inside and released outside closed it | The first closes it while `canDismissOnOutsideClick` is on; the second keeps it open |
| One backdrop press closed a popover and its dialog; 2 quick Escapes could close 1 overlay | The popover alone; they close 2, and a closing hint takes none |
| `useEscape` heard every Escape | It runs only while it is the top layer, and skips a `defaultPrevented` event |
| A dialog's portal and `[data-drawer-outside]` stayed in the body; a dialog with no control focused `.ui-modal-frame` | Present only while open, the last opened on top; the `role=dialog` panel takes focus |
| `PopoverContent` left the DOM about 20 ms after closing | About 150 ms later, `data-state="closed"` on the panel, no pointer events. A test must wait |
| A tooltip or hover card stayed after a click; a hover card closed on pointer leave while its trigger had focus; `action`, `select`, `complete`, `skip` could fire twice | It leaves with the pointer; it stays until pointer, focus and card let go; once |
| `ModalClose` / `DrawerClose` sat at the right; a sheet kept its drag offset when the close was refused | At the end (left in right-to-left); it returns to rest |
| `TourPopover` dropped `class` and attributes; `ActionSheet title=""` drew an empty box; `ModalTitle` with an own `id` left the dialog unnamed; `AlertModalContent` ref `el` was `null` | They reach the panel; no box; the panel follows the `id`; the panel element |
| `ConfirmPopover` closed when `onConfirm` resolved to a failed `Result`; a throw with no `@error` listener was silent in it and in `TypedConfirmModal` | It stays open and emits `error`; the throw reaches `app.config.errorHandler` |
| Palette Home / End left the item out of sight; `CommandPaletteModalItem` needed `closeOnSelect` handling in `select()` | The item scrolls into view; `select()` closes the palette itself |
| `AnchoredPositioner` redrew its slot on each move | Only for a content change |
| `DropdownMenuContent class` landed on an inner div; `AccountMenu panelClass` on an inner scroll panel | On the surface: a `w-*` menu is about 10px narrower outside, rows gain the 2px gap, and an inner `-mx-1 px-1` panel is not needed. Surface props are declared (`variant`, `tone`, `radius`, `padding`, `elevation`) |
| `AccountMenu` rows were 40px below `lg` | 32px, and 44px under a coarse pointer at any width |
| `NavigationMenuTrigger` had `aria-haspopup="true"` and always `aria-controls`; panel links shared the strip's tab stop | No `aria-haspopup`, `aria-controls` while open; the panel is a `role="group"` and each link is a tab stop |
| `NavItem`, `SidebarMenuItem`, `BottomNavMenuItem`, `NavigationMenuLink`, `CardLink`, `StatCard` wrote any `href`; `Avatar` any `src` | An unsafe scheme is dropped; initials show |
| `LinkItem as-child` removed the slotted link's `href` | The link keeps it |
| `useScrollSpy` returned a writable ref | `Readonly<Ref<string \| null>>` |
| `ResizableSeparator`: `preventDefault()` in `onMousedown` stopped a drag | Do it in `onPointerdown` |
| `SwipeActionsLayout isDisabled` kept a focused action hidden; `DividerLayout` with `label` had no `aria-label` | Only the drag is off; the label is the `aria-label`, the caller's wins |
| `AppShellSidebar` drawer had no name and dropped attributes; a `scroll="document"` shell pinned rails at `top-14` | A dialog named by `drawerLabel`, `aria-label` or "Navigation", attributes on the drawer panel; `top-(--shell-header-height,3.5rem)` |
| `PageHeader`, `SectionHeading` actions stayed on 1 line, wider than a phone | They wrap |
| Attributes or listeners first bound after mount were dropped by `Toolbar`, `KanbanBoard`, `StepperGroup`, `StepperGroupList` and buttons; a `leading` / `detail` / `description` slot added later was ignored | They reach the element; it draws |
| `DataTable` redrew a plain row mutated in place; a re-sort moved focus | A row redraws when it is reactive or replaced: assign a new array with a new object per changed row. The focused control keeps focus |
| Accordion panel stayed focusable while closing; onboarding list appeared at once; `StepperGroupPanel` had no focus ring or fade | Inert and `aria-hidden` from the start; animated, the toggle has `aria-controls`; both |
| Stepper ids `…-step-{value}`, first step was the tab stop; ids kept spaces in `value` | `…-tab-{value}`, the active step with `aria-current="step"`; spaces are `%20`. Read the id from the element |
| A caller's `id` on `StepperGroupPanel` replaced the generated one | The generated `id` stays, since the step's `aria-controls` names it; read it from the element. A caller's `tabindex` still wins, now on `TabsGroupPanel` too |
| `TabsGroup` that declined a value emitted twice; `ReactionBar` pill had no `aria-pressed`; disabled `TabsGroupTab` had no `aria-disabled` | Once; pressed state; `aria-disabled` |
| `TreeViewer` in right-to-left, and its tab stop | Arrows, indent and chevron mirror; the selected leaf, else the first enabled row |
| `NotificationCenterGroupItem` with `@select` was itself `role="button"` | A plain box whose first child is the select `button`, named by the title; a press on an inner link, button or field does not emit |
| `OnboardingChecklistCardTask` done and `StepperGroupStep` complete were silent; calendar days were named `14`; month buttons of `EventCalendarViewer` `30` | "Completed" joins the name; `Monday, Sep 14, 2026`; `Nov 30, 2026`. Text is unchanged |
| `ListGroup`, `Timeline`, `PricingCard` features, `OverflowGroup` marker, `DaySeparator` | `role="list"` on the lists; the marker is `role="img"`; `MessageGroupSeparator` is named by `label` |
| Comment thread roles `tree` / `treeitem` / `group`; `ThreadView` replies and comment counts in fixed English | `list` / `listitem` with `aria-expanded` on the 2 buttons; locale keys, plural rules and number formats |
| Notification counts drew in full; `AvatarGroup max` took 0, negatives and fractions as given | Capped at `99+`; rounded and at least 0, where 0 draws the "+N" tile alone |
| `Avatar canAutoColor` used raw palette classes | `--avatar-hue`; colours shift slightly |
| `MessageGroup` jump button kept focus and scrolled smoothly under reduced motion | Focus moves to the log; no smooth scroll |
| `CountUpText` restarted on each new value | `AnimatedNumberText` continues from the number on screen |
| `Carousel` ignored right-to-left, lost to the rendered slide count and played in a hidden tab; `update:index` fired from the reader and auto-play only | Mirrored; `slideCount` wins; held until visible; also when a removed slide moves an uncontrolled index |
| Pause buttons of `TypewriterText` and others were bordered `<button>`s inside the element | The kit `Button`, after the element |
| `AudioPlayer` handled a prevented native event; players took modified keys and `'Spacebar'`; media `aria-*` sat on the media element | Skipped; the browser keeps modified keys, `Key.Space` only; on the player's region |
| `VideoPlayer` controls stayed while the frame had focus; `AudioWaveformPreview` ignored Up and Down | They fade, a player key shows them; they seek |
| `<ColorSwatchPreview @click.once>` and `<Tag @close.once>` drew no button; a clickable selected swatch had no `aria-pressed` | They draw it; `aria-pressed` |
| `SnippetText` copy button | A `CopyButton`: one more `role="status"`, "Copy failed" is announced |
| `EventCalendarViewer` took today from the browser, named untitled events by `id`, labelled a cut event with the cut | Today in the zone of `date`; `(no title)`; the event's own start |
| `ScheduleView` kept a booking's zone, drew out-of-range bookings at the edge, counted elapsed minutes, wrote English and host dates | The zone of `date`, not drawn, the wall clock, message `ScheduleView.emptySlot` and the provider locale |
| `GanttTimeline` `role="grid"`, named `GanttTimeline chart`, host-locale dates, bars past `from` / `to` | `role="group"`, `Gantt chart`, provider locale, clipped; a milestone `label` is the marker's `<title>` |
| `HeatmapCalendarGrid` mirrored arrows under `DirectionProvider` | It follows the element's `dir` |
| `RelativeTime` `numeric` / `unitDisplay` literal unions; `hourRange` mutable | `RelativeNumeric`, `DateNameStyle`, same values; `readonly` |
| Weeks started on Sunday in `CalendarPicker`, `RangeCalendarPicker`, `DatePicker`, `DateInput`, `DateRangePicker`, `DateTimeInput`, `EventCalendarViewer`, on Monday in `HeatmapCalendarGrid` and `RecurrenceEditor` | The locale's first day (`en` Sunday, `ru` / `uz` Monday), or `weekStartsOn`. Pass `Weekday.Monday` for the old heatmap |
| `DatePicker` and `DateRangePicker` triggers used `toLocaleString` | Uzbek month words without runtime data |
| Safari's IME confirming key acted on keyboard handlers | Ignored |
| A form reset emptied a controlled control with no default; `FontPicker` took its first font, `EmojiPicker` and `EmojiPickerPopover` asked `null`, `ReactionPicker`, `PointControl`, `SignatureInput` kept their value | Each asks for the value it held at setup |
| A caller's `aria-describedby` replaced the field's helper and error | Both are announced |
| `id` on `PinInput`, `PhoneInput`, `SignatureInput` landed on the wrapper | The first cell, the number field, the pad |
| `aria-label` / `aria-labelledby` / `aria-describedby` on `ChatComposerInput`, `PhoneInput`, `DurationInput` reached the root | They name the text control (`ChatComposerInput`, `PhoneInput`) |
| `PinInput`, `CalendarPicker`, `DatePicker`, `DateInput`, `TimePicker`, `TimeInput`, `DateTimeInput` emitted the value already held; `ColorInput`, `RangeSliderInput`, `PointControl`, `ImageCropEditor`, `ImageEditor`, `JsonEditor` emitted with no edit | No event. `CalendarPicker` and `ListboxPicker` emit `select` on every accepted press |
| `NumberInput` steppers fired at a bound; `ExactNumberInput` always took Escape | Nothing; only with a draft |
| A named empty `SelectPicker`, `TimePicker`, `CascaderPicker` submitted nothing; `RadioField`, `CheckboxField`, `ChoiceCard` submitted `on` | `''`; their `value` |
| `TagsInput name` submitted 1 comma-joined value; a typed delimiter stayed in the draft; close buttons shared 1 name | 1 entry per tag; it commits; `Remove {label}` |
| `SearchInput` had a clear button when read-only; `DurationInput`, `EditableInput`, read-only calendars, `ToggleInput` announced nothing or `aria-disabled` | No clear button; "Read only" |
| `EditableInput` was a `group` inside a `Field` only; `ControlGroupField` had no role | Always, focus returns to the preview; `role="group"` named by its label |
| `MentionInput` filter was accent-sensitive and a reset kept the model; menu type-to-select told accents apart | Accents are ignored; it resets |
| Item `:is-disabled="false"` opened it in a locked `RadioGroup` / `CheckboxGroup`; `form` on the group did not reach the items | The group's lock holds; the items submit with that form |
| `ToggleGroup itemVariant` / `itemTone` reached `options` items only | Defaults of every item with none of its own |
| `OptionTilePicker` and a `ToggleInput` with `title` equal to its label wrote `aria-label`; read-only `RatingPicker` was named by its value | Find them by role and name, or `title`; "Quality 3 of 5" |
| `FilterSummary` lost focus after a clear; `TransferPicker` lost it when a move button ran out | The filters button, else the first action; the button keeps it, `aria-disabled` |
| `SelectPicker` without `isClearable` typed and emitted `null` | The value type only |
| Picking the selected option left `SelectPicker` open | It closes, with no `update:modelValue` |
| `MultiSelectPickerItem` and `ComboboxPickerItem` needed a slot; a `null` option showed blank; a loading `SelectPicker` showed the raw value; `ComboboxPicker` highlighted the first row | They draw `label`; the label shows (`{ value: null, label: 'All statuses' }`); `loadingLabel`; the picked row |
| `FontPicker` put attributes on a wrapper and moved focus into the list | On the control; focus stays in the search box |
| `AddressEditor` country: 7 countries and "Other" (`XX`) in a native select | Every ISO country, searchable, then "Other"; autofill by `autocomplete="country"`; the region is a `SelectPicker` |
| `FileUploadPicker` without `multiple` accepted every dropped file and said "Drop files here" | The first that fits, the rest refused with `FileRejectionReason.Count`; "Drop a file here" and a hidden "One file only" |
| `EmojiPicker` rendered its tiles at once; the root had no group | Tiles load after mount and outside the view are not in the DOM (tests await); always a named group |
| `ColorWheelInput` ArrowUp lowered the hue; Shift+arrow moved 1 step in the colour and range sliders | ArrowUp raises it; 10 steps or `largeStep` |
| `KnobInput` took free values | Snapped to `step`, clamped; PageUp / Down; a sideways wheel is ignored |
| `ColorSliderInput` named "<channel> slider"; `ColorArea` group `aria-invalid`; `ColorSwatchPicker` disabled group | "Hue", "Saturation", "Brightness", "Alpha", localizable; `data-invalid`; also `aria-disabled` |
| `ColorPicker` trigger; `GradientPicker` kind row as radios | Carries the required description, "Pick a color" localizable; a segmented `ToggleGroup` (`aria-pressed`) |
| `MarkdownEditor`, `JsonEditor` view switch `role="radio"`; `MarkdownEditor name` sat on the text box | Toggle buttons with `aria-pressed`; `name` submits in every view |
| `JsonEditor` `defaultValue: null` was `{}`, any number was taken, each tree value was a tab stop, a caller's `aria-label` named the root | `null` is a document, a number that would lose digits is refused, 1 tab stop with arrows, the view is named |
| `DataGridEditor` sent `row-change` for an untouched cell, `select` cells showed the value, cells were focusable | No event, the option's label, the grid holds focus (`aria-activedescendant`) |
| `RecurrenceEditor` previewed days a rule skips, listed the anchor date and `2026-01-31`; a monthly rule had no `byMonthDay` | RFC 5545 dates in the locale's format, weeks counted from Monday, `byMonthDay` emitted and submitted; no `…-end` form entry |
| `CronInput` took `*`, `N`, `*/N`, `N-M`, `N,M`, in fixed English | Also `N-M/S`, names and mixed lists, read through `CronInput.*` keys; "Every minute", "Every hour" |
| `KeyboardShortcutPicker` recorded the printed character | A letter by its place for Option and non-Latin layouts; `⌘` on Apple keyboards |
| `NodeEditor` in a locked `Field` could be edited; `RowsField` ignored a locked form | Both follow it |
| `WizardForm` needed `isFinal` to finish; busy buttons were `disabled`; `WizardFormSteps` was named "WizardForm steps" | The last step finishes; `aria-disabled` and `aria-busy`; "Steps" |
| `ImageCropEditor` could round both edges alike | Width or height may differ by 1px |
| `ToastHost` / `UndoBar` dropped attributes; `dismissAll()` stopped at a throwing `onDismiss`; `update` of an unknown id notified | They reach the panel; every callback runs, the first error is rethrown; nobody |
| `ProgressBar`, `ProgressCircleIndicator` wrote out-of-range `aria-valuenow` and `NaN%` | Kept on the scale; `max` 0 is empty, `NaN` is indeterminate |
| `SpeedDialGroup` arrows ignored the direction; `press-end` could be missed; a native attribute bound to `undefined` removed the button's own; `LoadMoreButton` announced items added at the start; Escape closed the dial and its layer | The arrow away from the trigger is "next"; once per `press-start`; the own one stays; only landed pages and the end; the dial alone |
| `PullToRefreshLayout onRefresh` that rejected outside the container was unhandled | It reaches `app.config.errorHandler` |
| `PresenceIndicator` dot vanished in forced colours; `DiffViewer` gutters and the `AudioPlayer` duration stayed on the right in right-to-left | `CanvasText`; they follow the reading direction |
| `ConfirmPopover`, `TypedConfirmModal` said nothing about a failed `Result` with no `@error` listener | A development build warns |
| `AnchorLayout` with no `position` stayed on the right in right-to-left | It sits at the inline end (`top-end`) |
| `useVisitInvitation` ran its own 60 s interval; `useAbortableResource` fetched during SSR; `downloadBlob` released its URL on the next tick | The page's minute clock, idle when hidden; renders pending; after 40 s |
| A failed `prefetch` reached `createQueryClient({ onError })`; `useOptimisticMutation` always restored the old data | The read that needs the data reports; a newer write is kept |
| `createApiClient` with a `baseUrl` ending in `/` requested `//path`; `createBffStrategy signInUrl` doubled the slash | 1 slash |
| `staticFlagProvider` read any object with `value` as a definition | An unknown key of a definition serves the default and reports `providerError`; wrap an object value: `{ value: { value: 5, unit: 'px' } }` |
| Route persistence saved every page; `bus.track()` kept publishing after `bus.reset()` | Not a `returnUrl` page nor a catch-all one; it stops |
| A throwing subscriber of commands, history or flags stopped the others; upload, channel, leader and feedback failures were swallowed | Isolated and reported through `reportError` |
| Forms dirty check compared symbol keys and `Map` / `Set` / `RegExp` by identity | String keys, contents compared, invalid dates equal, a hole equals `undefined` |
| `endOfDay` and the other `endOf*` on a repeated last hour; a rounded zero kept its minus; a fractional `range` step left residue | 1 ms before the next day; no sign; no residue |
| `UrlExtensions` refused `&tab=`, `&amp=` in a query; `config num()` read a blank as 0 | They pass; a `ConfigError` |
| `useDrag` / `useLongPress` ended on any option change; `useSelection` reported anchor-only changes; `?` needed `shift+?`; roving focus took Alt, Ctrl, Command with an arrow | Only `isEnabled` off ends it; not called; `?` matches as typed; the browser keeps them |
| `shareOrCopy` with a refused clipboard write reported `failed` | `denied`, after the legacy copy |
| `FieldsetLayout` with native `disabled` stopped native controls only | `isDisabled` (or `disabled`) locks every control inside, sliders, list boxes, canvases and drop zones too; `:is-disabled="false"` inside cannot open one |
| `FilePicker` with `name` submitted an empty file (identity: 1) | It submits the picked files; a form reset drops them and emits `files-change` with `[]` |
| `FilePicker`, `FileUploadPicker` put the description, invalid, required, `aria-label` and `aria-labelledby` on the hidden input | On the button or zone; the input is `aria-hidden` and keeps only the `id` |
| `DataGridEditor` root was `role="group"` with the id, name, description and invalid state, and the table was named too | All on the table (`role="grid"`); the root keeps the other attributes |
| `DatePicker`, `DateRangePicker`, `TimePicker`, `MonthPicker`, `YearPicker`, `TreeSelectPicker`, `CascaderPicker`, `ColorPicker`, `EmojiPickerPopover` in a `Field` were named by the label alone | Named by the label and the shown value |
| `CheckboxInput`, `RadioInput`, `SwitchInput`, `TagsInput` with an `id` of its own inside a `Field` had no name | Named by the field's label |
| `DataGridEditor` `row-change` of a `select` column with number `options` carried the text `'2'` | The option's own value, `2` |
| A horizontal `VirtualScrollArea` or `useVirtualList` was laid out and read left to right in right-to-left | It follows the reading direction: `scrollOffset` and `VirtualItem.start` count from the list's start, and a headless consumer places rows at `inset-inline-start` |
| Horizontal `VirtualScrollArea` rows were placed by `translateX` | By `inset-inline-start`: a selector or test reading the row's `transform` changes |
| `ListDetailLayout` did not restore a sideways offset in right-to-left | Restored |
| A `Carousel` with `index` or `defaultIndex` past its slides showed no slide | The nearest slide is drawn and `useCarouselContext().index` reports it; the index is kept, nothing is emitted |
| `AddressEditor` region and postal code labels were fixed English words per country | Locale keys `AddressEditor.region` / `.postalCode` serve every country, `AddressRegion.{code}` / `AddressPostalCode.{code}` one of them |
| Counted messages had one and other forms, or one text | Also `…Few` (`ThreadView.repliesFew`, `CommentThreadGroupItem.showRepliesFew`, `MonthView.eventsFew`, `YearView.eventsFew`), and `…One` with `…Few` for `CharacterCountCallout.left` / `.over`, `ToastHost.showMore` / `.manyArrivals` / `.groupGrowth` / `.groupCount`, `FeedbackToastHost.groupedCount`, `MentionInput.suggestions`, `OnboardingChecklistCard.progress`, `CronInput.{unit}Step`. Without one the message of many serves; a `messages` function is asked for them and may answer with the key |
| English "1 characters left", "Show 1 more notifications", "1 suggestions", "1 of 1 tasks complete" | Singular |
| The copy button of a whole JSON document said the literal `root` | Message `JsonEditorTreeNode.root` |
| `IconPicker`, `TransferPicker` search boxes without an icon | A magnifier at the start |
| `ChatComposerInput`, `TagsInput` 14px text on touch | 16px; the composer is 2px taller |
| A list or panel opened in a dialog that was still sliding in stayed at the window's edge for a second (Chrome) | It lies at its anchor as soon as the dialog rests |
| `request(path, { method: 'patch' })` sent the method as written, and `fetch` leaves `patch` in lower case | Every method is sent in upper case: `PATCH` |
| Uzbek numbers in a runtime with no data for them (Chrome) read `1,234.5` | `1 234,5`, `12%`, money with the currency after the sum, in the components and `useLocaleFormatters()` too; a compact, unit or currency-name format stays the runtime's |
| There, a date read `2026 M11 3` and a list `a and b` in Uzbek | `2026 noy 3`, the SDK's month and weekday words in the runtime's order; `a, b va v` for a conjunction, `a, b, v` in Cyrillic |

### Removed

No replacement under the same job unless the row names one. Git history holds the code.

| Was (`0.0.119`) | Now |
| --- | --- |
| `createCollection`, `CollectionContextValue`, `AccessibleIcon`, `AccessibleIconProps`, `IdentityFlipTransform` | Gone, no consumer. For an icon, set `aria-hidden` on it and add a `VisuallyHidden` label |
| `Layer.Hide`, `Layer.Base`, `Layer.Debug`, `Layer.Dropdown` and their `z-*` classes and variables; `--animate-shimmer`, `@keyframes shimmer` | `z-docked` stays; `SkeletonState` uses `--animate-skeleton-sweep`; use `Layer.Popover` for a dropdown |
| `useOutsideClick`, `OutsideClickTarget`; `withMeasuredSize` | `useDismissableLayer`; `useVirtualList().measureItem` |
| `ClipboardWriteStatus`, `ClipboardReadStatus`, `ShareStatus`, `ShareOrCopyStatus`, `OrientationLockStatus` | Gone |
| `DisclosureButton`, `DisclosureButtonProps` | `CollapsibleGroupTrigger as-child` around `Button` |
| `PopoverArrow`, `HoverCardArrow`, `OverlayArrow` and their props types | Gone, nothing positioned them and no product imports `OverlayArrow` |
| `AddressCountries`, `EmojiEmptyLabels`, `CronFieldKind`, `ToggleItemRole`, `TimelineAlign` | `CountryPicker`; the `EmojiPicker.*` messages; gone; `TabsGroup`; `InlineSide` |
| `useSkeletonStateGroup`, `SkeletonStateGroupContext`, `MenuSubOpenReason`, `PanelInfo`, `CommandMatchRank`, `toReference`, `MenuItemState` | Not exported; a menu row takes `MenuItemTone` |
| Recipes and their `…Variants` types: `textVariants`, `headingVariants`, `codeVariants`, `avatarVariants`, `listVariants`, `tagVariants`, `inertPillVariants`, `colorSwatchVariants`, `carouselNavVariants`, `fabVariants`, `spinnerVariants`, `skeletonVariants`, `skeletonSlotVariants`, `progressTrackVariants`, `progressFillVariants`, `alertSimpleVariants`, `bannerSimpleVariants`, `toastSimpleVariants`, `containerVariants`, `dividerVariants`, `navbarVariants`, `sectionVariants`, `stackVariants`, `linkVariants`, `gridVariants`, `menuVariants`, `menuItemVariants`, `menuItemIndicatorVariants`, `menuLabelVariants`, `menuSeparatorVariants`, `menuSubIndicatorVariants`; the type `ButtonVariants`; `dotsIndicatorWindowOf`, `DotsIndicatorDot` | Not exported. `buttonVariants` stays |
| `resolveGridColumns`, `resolveGridGap`, `GridAutoFillColumns`, `GridMinColumnVariable`, `AnchorLayoutVisibilityMode` | Not exported |
| `useTableContext`, `useCollapsibleContext`, `useAccordionContext`, `useAccordionItemContext`, `useTreeContext`, `useTreeLevel`, `useTabsContext`, `useStepperContext`, `useTimelineContext`, `useListContext`, their context value types and keys, `KanbanBoardKey` | Not exported. `useKanbanBoardContext`, `useOnboardingChecklist` stay |
| `useSpeedDialContext`, `useToolbarContext`, `useNavbar`, `useResizableContext`, `useContextMenuContext`, `useDropdownMenuContext`, `useMenuContext`, `useMenuRadioGroupContext`, `useMenuSubContext`, `useMenubarContext`, `useMenubarMenuContext`, `useNavigationMenuContext`, `useNavigationMenuItemContext`, `useCommandPaletteContext`, `useComboboxContext`, `useMultiSelectContext`, their context value types and `…Key` symbols; `NavbarContext`, `MenuTreeContextValue`, `MenuTreeKey`, `SidebarMenuKey` | Not exported. `useSidebarMenuContext`, `useAppShell`, `appFramePageKey` stay |
| `MenuItemEntry`, `MenuSubmenuEntry`, `MenubarTriggerEntry`, `MenuFocusTarget`, `CommandItemEntry`, `ComboboxPickerItemEntry` | Not exported |
| `useCheckboxGroup`, `CheckboxGroupKey`, `CheckboxGroupContextValue`, `useRadioGroup`, `RadioGroupKey`, `RadioGroupContextValue`, `useEditableContext`, `EditableInputContextValue`, `useSortableRoot`, `useSortableItem`, `SortableGroupContextValue`, `SortableGroupItemContextValue`, `ToggleGroupKey`, `ToggleGroupContextValue` | Not exported |
| `CheckboxInputVariants`, `controlGroupVariants`, `ControlGroupFieldVariants`, `optionTileGroupVariants`, `OptionTileGroupFieldVariants`, `optionTileVariants`, `OptionTilePickerVariants`, `selectTriggerVariants`, `SelectPickerTriggerVariants`, `toggleButtonVariants`, `ToggleInputVariants`, `ListboxPickerVariants`, `ListboxPickerItemVariants` | Not exported |
| `ListboxPickerItemState`, `DefaultPickerSize`, `PickerElement`, `EmojiPickerSizes`, `EmojiPickerSizeTokens`, `resolveElementSize`, `CategoryOrder`, `CategoryDisplays`, `RecentCategory`, `EmojiRecentsKey`, `CenterEmojiSizeDisplays`, `DefaultMaxPreviewGlyph` | Not exported; `DefaultEmojiSize` stays |

## Next release — router: scroll to a fragment (F5 follow-up)

Measured against `0.0.118`. The scroll policy of `createAppRouter` (`scrollRestoration`, on by default) no longer hands
the hash to vue-router as a CSS selector. No product needs a change.

Breaks:

| Was (`0.0.118`) | Now |
| --- | --- |
| A navigation to a fragment that is not a valid selector (`#token=abc%2B…` in an email link) made vue-router log `The selector "…" is invalid`, and a fragment with a malformed `%` escape (`#100%`) made the policy throw while it decoded it | The policy looks up `document.getElementById(fragment)` on the hash vue-router has already decoded (`#caf%C3%A9` is `id="café"`, `#100%25` is `id="100%"`; it decodes nothing a second time) and hands vue-router that element (`{ el: element }`), never a selector string: no warning, no throw. A class or attribute selector in the fragment never matched an element either (vue-router read a `#…` selector as an id), so nothing that scrolled before stops |
| A navigation to another path whose fragment names no element left the window where the previous page had it (vue-router found nothing to scroll to) | A fragment that names no element, or a malformed one, is ignored: the navigation falls back to the saved position on back/forward and to the top otherwise. On the same page a new fragment that names no element keeps every offset where it is |

## Next release — audit fixes: lows and pruning (F5)

Measured against `0.0.111`. No product, no app and no script imported the removed subpaths or the removed single
exports (checked across the workbench, identity's frontend and the SDK's own source before the removal), so nothing
needs a re-pin fix. The removed code is in git history: restore a folder or file from a commit before this release,
then add its barrel line or `exports` entry back.

Breaks:

| Was (`0.0.111`) | Now |
| --- | --- |
| `@wod-sdk-beta/fe/foundation/speech`: `speak`, `listVoices`, `useSpeechSynthesis`, `useSpeechRecognition`, `createSpeechRecognizer`, `getSpeechSupport` and the rest of the slice | Removed with its subpath: no consumer, and the capability verdict was MAYBE |
| `@wod-sdk-beta/fe/foundation/idb`: `openDatabase`, `deleteDatabase`, `withTransaction`, `iterate`, `createKeyValueStore`, `probeIndexedDb` and the rest of the slice | Removed with its subpath: no consumer, and the capability verdict was SKIP |
| `@wod-sdk-beta/fe/foundation/crypto`: `digest`, `sha256Hex`, `hashObject`, `stableStringify`, `randomBytes`, `randomString`, `timingSafeEqual`, the hex, base64 and base64url codecs and the rest of the slice | Removed with its subpath: no consumer, and the capability verdict was SKIP. `foundation/identifiers` is unchanged |
| `@wod-sdk-beta/fe/foundation/workers`: `runInWorker`, `useWorker`, `createWorkerClient`, `exposeWorkerApi`, `withTransfer` and the rest of the slice | Removed with its subpath: no consumer, and the capability verdict was SKIP |
| `@wod-sdk-beta/fe/foundation/media`: `requestMediaStream`, `useMediaStream`, `listMediaDevices`, `getCameraPermission`, `switchCamera` and the rest of the slice | Removed with its subpath: no consumer, and the capability verdict was SKIP |
| `@wod-sdk-beta/fe/foundation/notifications`: `notify`, `canNotify`, `getNotificationPermission`, `requestNotificationPermission`, `useNotificationPermission`, `NotificationFailureCode` | Removed with its subpath: no consumer, and the capability verdict was MAYBE. The in-app `notify` of `@wod-sdk-beta/fe/feedback` is a different function and stays |
| `@wod-sdk-beta/fe/analytics`: `createAnalytics`, `track`, `identify`, `page`, `analytics`, `consoleAnalyticsProvider`, `memoryAnalyticsProvider` and the rest of the slice | Removed with its subpath: no consumer, no backend half and no verdict |
| `queryPermission`, `PermissionQueryName`, `PermissionQueryState` and `usePermissionState` were exported from `foundation/notifications` | Exported from `@wod-sdk-beta/fe/foundation/device` with the same signatures. `getClipboardPermission` and `getGeolocationPermission` read them there and are unchanged; `foundation/geolocation` still re-exports the `PermissionQueryState` type |
| `useFocusTrap` from `@wod-sdk-beta/fe/foundation/dom` | Removed: no consumer. Trap focus with `FocusScope` from `foundation/primitives` |
| `useClipboardCopy`, `UseClipboardCopyOptions`, `ClipboardCopyControls` and `ClipboardCopyState` from `@wod-sdk-beta/fe/foundation/clipboard` | Removed: no consumer, and it duplicated `useClipboard`. Use `useClipboard`, or `copyText` for a one-off copy |
| `usePasteHandler`, `UsePasteHandlerOptions`, `getPasteItems` and `PasteItems` from `@wod-sdk-beta/fe/foundation/clipboard` | Removed: no consumer. Listen for the `paste` event with `useEventListener` and read `event.clipboardData` |
| `useDisclosure` from `@wod-sdk-beta/fe/foundation/state` | Removed: no consumer. A `ref<boolean>` does the same; `useControlled` stays |
| `useBroadcastState`, `BroadcastStateControls`, `BroadcastStateOptions` and `SetBroadcastState` from `@wod-sdk-beta/fe/foundation/channels` | Removed: no consumer. `useSyncChannel`, `createSyncChannel` and `usePersistentState` stay; `usePersistentState` already follows other tabs |
| `useInView`, `UseInViewOptions` and `InViewState` from `@wod-sdk-beta/fe/foundation/observers` | Removed: no consumer. Use `useIntersectionObserver`, or `observeIntersection` outside a component |
| `useVisibility`, `UseVisibilityOptions`, `VisibilityState` and `visibilityThresholds` from `@wod-sdk-beta/fe/foundation/observers` | Removed: no consumer. Use `useIntersectionObserver` with your own `threshold` list |
| `useSwipe`, `SwipePayload`, `SwipeHandlers` and `SwipeOptions` from `@wod-sdk-beta/fe/foundation/gestures` | Removed: no consumer, and the gestures verdict is LATER. Read the end payload of `useDrag`, and use `swipeDirection` from the same barrel |
| `usePinch`, `PinchPayload`, `PinchHandlers` and `PinchOptions` from `@wod-sdk-beta/fe/foundation/gestures` | Removed: no consumer. `pinchScale`, `pinchRotation` and `pointerDistance` from the same barrel stay |
| `createVersionedStore`, `VersionedStore`, `VersionedStoreOptions`, `Migration` and `MigrationMap` from `@wod-sdk-beta/fe/foundation/storage` | Removed: no consumer. `namespacedBroker`, `usePersistentState` and `createPersistentRef` stay |
| `@wod-sdk-beta/fe/foundation/storage/zustand`: `brokerPersistStorage`, `PersistStorage` and `StorageValue` | Removed with its subpath: no consumer, and the package never depended on zustand. Wrap a `StorageBroker` in your own `persist({ storage })` object |
| `createApiClient` sent `Authorization: Bearer` and the antiforgery header on every request, including an absolute or protocol-relative path on another origin (a presigned or server-supplied URL) | A request whose URL leaves the base origin is sent without `Authorization` and without the antiforgery header, and `getAuthToken` and the antiforgery `getToken` are not read for it. The base origin is the absolute `baseUrl`'s, else the page's (`location.origin`); with neither (a server and a relative `baseUrl`) only a relative path counts as same-origin. The request is still sent, not refused. `defaultHeaders` and a request's own `headers` are sent as given; `credentials` follows the next row |
| `createApiClient` with `credentials: 'include'` sent the browser's cookies on every request, including an absolute or protocol-relative URL on another origin | A request whose URL leaves the base origin is sent with `credentials: 'same-origin'` in place of `'include'`, so the browser sends no cookies to the other origin. A request on the base origin keeps `'include'`; `'omit'`, `'same-origin'` and an unset `credentials` are unchanged |
| A 401 from any URL, including one on another origin, called `onUnauthorized`, which signs the app session out through `AuthBridge`, `BearerStrategy` and `BffStrategy` | `onUnauthorized` is called only for a 401 from the base origin. A 401 from a URL on another origin, which carried none of the session's credentials, reaches the caller as an `http` failure with status 401 and leaves the session alone. A caller that relied on that sign-out for an off-origin URL handles the 401 itself |
| With a `retry` policy, a 429 or 503 waited the computed backoff, and `getAuthToken` ran once before the first attempt so every retry reused that token | A 429 or 503 with a `Retry-After` header (seconds or an HTTP date) waits that long instead, capped by the policy's `maxDelayMs`; `onRetry` reports the wait used. An unreadable header, or any other status, keeps the computed backoff. `getAuthToken` runs before each attempt, so a retry sends a fresh token (a token function that counted its calls sees one per attempt) |
| `FluentValidationCodes`, `FluentValidationParameters`, `ValidationCodes`, `ValidationCode` and `FieldIssue` were defined in `validators/Messages.ts`, so `fieldErrors` and `fieldIssues` from `foundation/http` loaded `foundation/numbers` (bignumber.js) | Defined in `validators/RuleCodes.ts`, which imports nothing, and re-exported by `Messages.ts`; the same names from `@wod-sdk-beta/fe/foundation/validators`. The http error path no longer reaches bignumber.js |
| `xhrUploadTransport({ headers })` took a static record, so a cookie-authenticated backend with antiforgery rejected the upload unless the caller copied `X-XSRF-TOKEN` into it, and a bearer token that expired during a long queue was never refreshed | `headers` may also be a function (sync or async) that is read for each upload attempt, and the transport takes `getAuthToken` and `antiforgery` (the shapes `createApiClient` takes), each read per attempt, so a retry sends the current token. A `Content-Type` entry is still ignored. The bearer token, the antiforgery header and `withCredentials` go only to the home origin, the rule `createApiClient` applies: the origin of an absolute `baseUrl`, else the page's. The new `baseUrl` option names the API origin when it differs from the page. An upload to a `url` off that origin (a presigned bucket URL, a protocol-relative one, the same host on another port or scheme) is not refused: it is sent without `Authorization` and the antiforgery header, `getAuthToken` and the antiforgery token are not read, and `withCredentials` is `false` even when set to `true`. The caller's own `headers`, static or function, are still sent as given. A caller that uploads to a separate API origin passes `baseUrl` or the credentials stop reaching it |
| `LatestRevisionQueue` built each send's signal with `AbortSignal.any` and `AbortSignal.timeout`, which throw on Safari before 17.4, so every send there reported `offline` and the queue stayed failed | Built from `combineRequestSignals` and a timer, with the same 15 s default `timeoutMs`; neither static is needed. A send that times out is aborted with a `TimeoutError` `DOMException`, as `AbortSignal.timeout` did |
| `loadGoogleIdentity()` removed the `<script>` tag on a failed load, a timeout or a load without `accounts.id`, including a tag the host page had added, and took no options, so a page with a strict `script-src` blocked the tag it created | Removes only a tag it created: a host's tag stays in the document, and a retry loads through a tag of its own. New `loadGoogleIdentity({ nonce })` and `provideGoogleIdentity({ nonce })` set the CSP nonce on the created tag, and `LoadGoogleIdentityOptions` is exported from `@wod-sdk-beta/fe/foundation/oauth` |
| `useMediaQuery`, `useBreakpoint`, `useDeviceClass`, `useOnlineStatus`, `usePermissionState`, `usePolling`, `useSocket`, `useEventStream`, `useSyncChannel` and `useLeaderElection` started on `onMounted`, which never fires inside an `effectScope` or a Pinia setup store, so there they never subscribed, polled or opened (`useMediaQuery` stayed `false`) | They start through the new `onClientReady(fn)` from `@wod-sdk-beta/fe/foundation/dom`: on mount inside a component (unchanged), at once inside an `effectScope`, a Pinia setup store or a plain module on the client, never on the server. Disposing the scope releases them. A store that called one of them before now starts it: a poll runs, a socket opens, a channel receives |
| `useLoadMore` outside a scope added a `visibilitychange` listener that nothing released, so the list refreshed on focus for as long as the page lived | With no current scope it adds no listener and does not refresh on focus; it still loads, and inside a scope it refreshes on focus and releases the listener with the scope |
| `ColorModeProvider` read and wrote `window.localStorage` directly, so a test could not swap it and a theme switch in another tab was not followed | It stores through a `StorageBroker`: the new optional `broker` prop, else the browser's `localStorage` holding the bare string (`light`, `dark`, `system`) under the same `storageKey` (default `wod-color-mode`), so stored choices and `colorModeScript` keep working. When the broker has `subscribe` (the default does) a change in another tab is adopted. A `broker` you pass stores the mode as JSON, like any `StorageBroker`, and `colorModeScript` does not read it |
| `useVisitInvitation` judged `isDue` at the `Date.now()` of its first read, so an invitation that fell due while the page stayed open never turned `true` | `isDue` follows a clock the hook runs (read at creation, refreshed every 60 s and when the page becomes visible, stopped with the scope; client only), or the new `now?: MaybeRefOrGetter<number>` option, which replaces it. `isVisitInvitationDue` is unchanged |
| `usePersistentState`, `useHistoryVersion`, `useUploadQueueVersion`, `useCommandRegistryVersion` (so `useUndoHistory`, `useUndoableState`, `useUploadQueueSnapshot`, `useUploadQueue`, `useCommandList`, `useAvailableCommands` and the command shortcuts), `useWatchPosition`, `useFullscreen`, `useWakeLock`, `useOrientation` and `provideGoogleIdentity` also started on `onMounted`, so inside an `effectScope` or a Pinia setup store they never hydrated, subscribed, watched or loaded | They start through `onClientReady`, like the ten above: on mount inside a component (unchanged), at once inside an `effectScope`, a Pinia setup store or a plain module on the client, never on the server; disposing the scope releases them. A store that called one of them before now starts it: a persisted value is read at once, a store or position watch begins, a wake lock is taken. `useFlip`, `AnimatedLayout`, `SwapTransition` and `Presence` stay on `onMounted` because they measure a rendered element |
| A clipboard, geolocation, share or screen failure was named by `failure.status` (`'denied'`, `'unsupported'`, …), where speech, media and commands use `code`; `ClipboardFailure`, `PositionFailure`, `ShareFailure`, `ScreenFailure` and `OrientationLockFailure` carried `status` | They carry `code` (same values, so `failure.status === 'denied'` becomes `failure.code === 'denied'`); `status` is gone from these five failure types. The result `{ ok, value }` / `{ ok, failure }` and the `status` of `useGeolocation`, `useWatchPosition` and `useWakeLock` (a UI state, not a failure) are unchanged; `ClipboardWriteStatus`, `ClipboardReadStatus`, `ShareStatus`, `ShareOrCopyStatus`, `PositionStatus`, `ScreenStatus` and `OrientationLockStatus` now list the failure `code` values |
| A cancelled share sheet was `ShareFailureCode.Dismissed`, `'dismissed'`, and `shareOrCopy` passed it through | `ShareFailureCode.Cancelled`, `'cancelled'`: a user cancel is `cancelled` in share as in speech and media. `shared.failure.status === 'dismissed'` becomes `shared.failure.code === 'cancelled'` |
| `email()` accepted `a@b..c`, `a@.b`, `a@b.` and any length, and a 40k-character input without a match took about half a second (measured 0.47 s; the pattern backtracked) | The rule refuses an empty domain label and an address over 254 characters, before it matches the pattern, so a long non-match answers at once. Same issue code `email` |
| `formatBytes(999_960)` read `1000 KB` and `formatBytes(1_048_575, { binary: true })` read `1024 KiB` (the rounded value was never compared with the base) | The value moves up a unit after rounding: `1 MB`, `1 MiB`; `999_949` stays `999.9 KB`. The largest unit never moves up |
| `pluralize`, `ordinalSuffix`, `ordinal` and `formatBytes` read as locale helpers | Documented English-only (the doc comments and `foundation/formatters`); use `LocaleFormatters` from `foundation/i18n` for other languages. No behaviour change |
| `pointerDistance` treated a non-finite coordinate as `0` and still measured (`pointerDistance({ x: NaN, y: NaN }, { x: 3, y: 4 })` was `5`), against its own doc | It returns `0` when any of the four coordinates is non-finite. The result is still finite and never `NaN` |
| `foundation/selection` imported `temporal-polyfill` as a value and told Temporal types apart with `instanceof`, so a Temporal value from another copy of the polyfill or a native `Temporal` sorted and filtered as text | It imports the polyfill as types only and recognises `PlainDate`, `PlainTime`, `PlainDateTime`, `ZonedDateTime` and `Instant` by their `Symbol.toStringTag`, ordering two values of the same type by that type's `compare`. Values from the polyfill sort as before, and a value from another copy of the polyfill (same tag, its own `compare`) now sorts by value; an object that carries only the tag, with no `compare` on its constructor, sorts as text like any other object and never throws |
| `validatedThemes()` also scanned the generated candidates, which are never validated | It lists the authored validated themes only (the same result; the dead scan is gone) |
| `Modal`, `Drawer` and `Popover` took `dismissOnOutsideClick` and `dismissOnEscape` as deprecated aliases of `canDismissOnOutsideClick` and `canDismissOnEscape` (`AlertModal` forwarded `dismissOnEscape`; `ConfirmPopover` and `TypedConfirmModal` used the aliases inside) | The aliases are removed from the props, from `OverlayRootProps` and from `AlertModalProps`. Use `canDismissOnOutsideClick` / `canDismissOnEscape` (`:can-dismiss-on-outside-click`, `:can-dismiss-on-escape` in a template): same meaning, both default to `true`. An old name is now an unknown attribute the root drops, so the overlay stays dismissible on Escape and outside click |
| The `CommandPaletteModalInput` search field had no accessible name beyond its placeholder | It is named "Search commands" (locale key `CommandPaletteModalInput.label`) unless the caller passes `aria-label`; the placeholder default (`CommandPaletteModalInput.placeholder`, "Type a command…") is unchanged |
| `Tooltip` dropped every attribute a caller put on it (`inheritAttrs: false` over a fragment) | It forwards `class` (merged with the body's own classes), `id` and `data-*` to its body. A caller `id` is the body's id and the trigger's `aria-describedby` points at it while open; `aria-*`, `style` and listeners are still not forwarded |
| `BackToTopButton`, `FabButton` and `SpeedDialGroup` took `position` as `OverlayPosition` (`bottom-right`, `bottom-left`, `top-right`, `top-left`, `bottom-center`, `top-center`) and pinned with physical `right-6` / `left-6`, so a right-to-left page kept them on the wrong edge | `position` is `FloatingCorner` (`foundation/styles`), named by the writing direction: `bottom-right` becomes `bottom-end`, `bottom-left` `bottom-start`, `top-right` `top-end`, `top-left` `top-start`; `bottom-center` and `top-center` are unchanged. The default is `bottom-end`; the classes are `end-6` and `start-6` from one shared `FloatingCornerClass` map. `OverlayPosition` stays on `ToastHost` and `UndoBar`. `SpeedDialGroupTrigger` clears every inset (`!inset-auto`) |
| `SpeedDialGroup` `direction` was `up`, `down`, `left` or `right` (`SpeedDialGroupDirection.Left`, `.Right`), and `left` did not centre the items on the trigger as `right` did | `direction` is `up`, `down`, `start` or `end` (`SpeedDialGroupDirection.Start`, `.End`): the items fan toward the inline start or end of the trigger and both centre on its cross axis (`top-1/2 -translate-y-1/2`), with `end-full me-3` / `start-full ms-3` as the offsets. `direction="left"` becomes `start`, `"right"` becomes `end`. vue-tsc reports an old `direction` value as a type error (in a template and in a props object); at run time an old value is ignored and the stack gets no class |
| `CountUpText` and `AnimatedNumberText` rendered the animated number as plain text, so a reader heard frames of the tween and a test saw one value | The root holds two spans: `<span class="sr-only">` with the formatted final value and `<span aria-hidden="true">` with the animated frame (or the `value` slot). A test that read the root's text now sees the final value twice: read the `aria-hidden` span for the frame. `useNumberTween` and `easeOutCubic` are new in `foundation/animation`, the one loop behind both |
| `Carousel`'s pause button changed its name (`Pause slides` / `Resume slides`) and its `aria-pressed` together, and `CarouselSlides` was `aria-live="off"` whenever `autoPlay` was set, paused or not | The button keeps one name, `pauseLabel` (default `Pause slides`), and `aria-pressed` carries the state. The `resumeLabel` prop and its `Carousel.resumeLabel` default are removed. `CarouselSlides` is `aria-live="polite"` while the carousel does not advance by itself (paused by the reader, hover or focus, reduced motion, or no `autoPlay`) and `off` while it does. `CarouselContextValue` (public, read through `useCarouselContext`) gains a read-only `rotating: boolean`: `true` while auto-play is on and nothing pauses it (the reader, hover, focus or reduced motion). Only code that builds its own `CarouselContextValue` must now supply it |
| `CopyButton` required an `aria-label`, so an icon-only button had no name unless the caller wrote one, and a copy was announced only by swapping the `aria-label` | `aria-label` is optional: an icon-only button is named `Copy` (locale key `CopyButton.label`), a caller `aria-label` wins and a button with slot content takes its name from the content. A polite `sr-only` `role="status"` beside the button announces `Copied` (`CopyButton.copied`) or `Copy failed` (`CopyButton.failed`), or `copiedAriaLabel` / `failedAriaLabel` when given; the component now has two root nodes, `class` and attributes still land on the button |
| `TextInput` took `modelValue` and `defaultValue` as `string \| number` and always emitted a `string`, so `v-model` on a number ref compiled and then turned the ref into a string | `modelValue` and `defaultValue` are `string`, and `update:modelValue` carries the typed text unchanged. Bind a number to `NumberInput`, or convert at the boundary (`:model-value="String(count)"`, `@update:model-value="count = Number($event)"`); `vue-tsc` names each number binding |
| `CheckboxField`, `RadioField`, `SwitchField` and `ChoiceCard` sat inside one `<label for>` with the description, so a reader heard the label and the description as the control's name and a test could find the control only by "label + description" text | The control is named by its label text alone (`aria-labelledby` points at the label element) and described by the description (`aria-describedby` lists the description id, then the caller's `aria-describedby`, then the surrounding `Field`'s). The `<label>` still wraps both, so a click on the description still toggles the control. Without a description nothing changes, and a caller `aria-label` or `aria-labelledby` keeps the name. Tests query the control by the label alone (`getByLabelText('Email me')`, not `'Email me A weekly digest'`) |
| `PinInput` kept the last character of a longer value, so a one-time code an autofill dropped into one cell filled that cell with `6` only, and it had no `isReadOnly` or `isRequired` of its own (only the surrounding `Field` set them) | A value longer than one character spreads over the cells from the first, the way a paste does (characters the `type` rejects are dropped, extra characters are cut at `length`), and `update:modelValue` and `complete` fire as for a paste. `isReadOnly` blocks input and marks the cells `readonly`; `isRequired` marks the first cell `aria-required`; a set prop wins over the surrounding `Field`, an unset one still follows it |
| With `validateOnMount`, the tanstack engine reported `state.isValid` as `true` until TanStack's own timer-scheduled pass finished, so a form that opened invalid looked valid for a moment | The tanstack engine runs the facade's whole-form pass in the same turn as the mount, so `state.isValid` is already `false` for an invalid form (as in the house engine) and still shows no field error until a blur or a submit; TanStack's own pass then takes over |
| `LoadingState`, `LoadingOverlay` and `InlineSpinner` each held a `role="status"` `Spinner` with a hidden "Loading" next to their own text (`LoadingState` and `LoadingOverlay` were a status inside a status), so a reader heard "Loading" twice and a test found two regions | Each is one `role="status"` region (`InlineSpinner`'s root gained the role; a caller `role` still wins) holding a decorative `Spinner` and its visible text, so "Loading" is said once. A blanked `title` or `label` leaves one `sr-only` `Loading` (locale keys `LoadingState.loading`, `LoadingOverlay.loading`). A test that read the hidden spinner label, or counted two regions, reads one |
| `Spinner` always rendered `role="status"` and a hidden label | It takes `isDecorative` (default `false`): no `role`, no hidden label and `aria-hidden` on the wrapper, for a spinner inside a region that already says it is loading |
| `SeparatorLayout` (a decorative hairline by default) beside `DividerLayout` (a `separator`), two components for one rule | `SeparatorLayout` is removed: `<SeparatorLayout orientation="vertical" class="h-5" />` is `<DividerLayout orientation="vertical" is-decorative class="h-5" />`. A bare `<SeparatorLayout />` is `<DividerLayout orientation="horizontal" is-decorative />`; `orientation` is now always stated. The `display/Separator` to `layout/SeparatorLayout` row further down is superseded |
| `DividerLayout` always rendered `role="separator"` | It takes `isDecorative` (default `false`): `role="none"` and no `aria-orientation`, on the plain and the labelled rule |
| `AppShellContent` defaulted `gutter` to `md` (`p-6`) | The default is `lg` (`p-3 sm:p-6 xl:p-8`: 12px, 24px from `sm`, 32px from `xl`); pass `gutter="md"` for the old padding |
| `AppShellSidebar` wrapped its slot in a `<nav>`, so a `SidebarMenu` inside it (also a `<nav>`) made two nested navigation landmarks | The wrapper is a `<div>` in the rail and in the drawer; the landmark is the `SidebarMenu`'s. A test or style that selected `aside > nav` selects `aside > div`; plain links in the slot are no longer a landmark until the caller wraps them in a `nav` |
| The `Toolbar` compound object carried its separator as `Toolbar.SeparatorLayout` (a rename slip: its own doc and React's `Toolbar.Separator` say `Separator`) | It is `Toolbar.Separator`; `ToolbarSeparator` is unchanged |
| `TypewriterText`, `MarqueeGroup` and `GradientText` swapped their pause button's name between `pauseLabel` and `resumeLabel` while flipping `aria-pressed`, as `Carousel` did | The button keeps one name, `pauseLabel` (default `Pause animation`), and `aria-pressed` carries the state. The `resumeLabel` prop and its `TypewriterText.resumeLabel` / `MarqueeGroup.resumeLabel` / `GradientText.resumeLabel` locale defaults are removed on all three; a consumer's `resume-label` becomes a stray attribute on the root |
| `SpeedDialGroupAction`'s `data-side` was a fixed `right` or `left` per direction, so it named the wrong side on a right-to-left page (the pill itself already followed the row) | `data-side` is resolved from the reading direction (`DirectionProvider` / `useDirection`): `Start`, `Up` and `Down` give `right` in LTR and `left` in RTL, `End` the reverse |

## Next release — audit fixes: app layer (F4)

Measured against `0.0.102`. Contracts: [AuthBridge.spec.md](src/auth/AuthBridge.spec.md),
[BffStrategy.spec.md](src/auth/BffStrategy.spec.md),
[ReturnUrlExtensions.spec.md](src/foundation/http/ReturnUrlExtensions.spec.md).

Breaks:

| Was (`0.0.102`) | Now |
| --- | --- |
| `createAuthBridge({ getIdentity })` was optional and returned `unknown`; without it the bridge compared the user object with `Object.is`, so every re-read user (a BFF wake, a refresh, a peer hint) invalidated the scope: it cleared the query client and reset pending mutations | `getIdentity` is required and returns a `string \| number` key, compared by value: pass `BffSessionExtensions.identity`, or `(user) => user.id` for a plain user. A bare `createAuthBridge()` and a `getIdentity` that returns the user object no longer compile |
| `AuthBridge.publishSession(session)` published straight to the bridge, past the owner lease | Removed: the owner is the only writer. An app without an `AuthProvider` calls `const owner = bridge.attach()` once and publishes through `owner.publishSession(session)`; a provider attaches itself |
| A 401 during a bridge's unsettled first read, with no owner listening (no provider, or no `subscribeUnauthorized`), reached nobody: the session stayed `unknown` and `isAuthenticated()` waited unbounded | The bridge settles itself anonymous, so waiting guards resolve `false`; no `subscribeExpired` listener runs, as before for a first read |
| `auth.refresh()` always went through `resolving`, which unmounts every page gated on a settled session; identity and wheelhouse hand-rolled a quiet one | `refresh()` keeps a settled session on screen while the read runs and goes through `resolving` only from `unknown`; a found user replaces the session, no user ends a signed-in session as one expiry, a failure keeps it. No `quiet` flag: drop the hand-rolled quiet refresh |
| `AuthApi` and `useBffAuth()` had no read failure: a failed first read settled `anonymous` and the failure reached only `onResolveError` | New `AuthApi.failure` (`AppError \| null`, the last read's expected failure, cleared by the next successful read, `signOut` and `setUser`) and `AuthApi.isDenied`, on `useAuth()` and `useBffAuth()`. A failed first read settles `anonymous` with `failure` set: render a retry, not the sign-in gate |
| A `forbidden` session read was a plain failure: a first read settled `anonymous`, a background re-read kept the signed-in session | A `forbidden` read settles `anonymous` with `isDenied` true and no expiry (no redirect, no notice), also on a quiet re-read of a signed-in session. The status stays `anonymous`: render "no access" from `isDenied`. A first read that was `cancelled` still settles `anonymous` with no `failure` and no `onResolveError` |
| A sign-out answered `unauthorized` came back as that failure from the cookie and bearer strategies and from a bespoke one; only the BFF strategy mapped it to ok | `AuthProvider` resolves a sign-out answered `unauthorized` as ok for every strategy; any other failure is still returned, and the state flips to `anonymous` either way. Drop a hand-written 401 special case after `signOut()` |
| `AuthStrategyHost.revalidate()` took no argument and a signed-out answer always expired a signed-in session | `revalidate(options?: AuthRevalidateOptions)` takes `onSignedOut: SignedOutAction.Expire \| SignedOutAction.Settle` (default `Expire`); `SignedOutAction` and `AuthRevalidateOptions` are exported from `auth` |
| A BFF tab announced `signed-out` for both a sign-out and an expiry, and a tab that heard it re-read the session and, finding it gone, expired and redirected to sign-in | `BffSyncKind.Expired` is new: a 401 announces `expired`, `signOut` still announces `signed-out`. A peer's sign-out settles the other tabs `anonymous` with no expiry, redirect or notice; a peer's expiry expires them once. A tab on an older bundle ignores `expired` while both versions run |
| The same-origin return-URL rule was an internal `auth/ReturnUrlExtensions`: its `isLocal` accepted DEL (`0x7f`) and its `current()` dropped the hash, so the BFF's default `signIn()` / `signInUrl()` lost `#section`; the router kept a second copy | `ReturnUrlExtensions` (`isLocal`, `current`) lives in and is exported from `foundation/http`, one rule for the strategies and the auth bridge's expiry. `isLocal` rejects DEL as well as `\`, `//host`, other control characters and absolute URLs; `current()` returns `pathname + search + hash`, so the default return URL keeps the hash. A product that wrote its own local-path check can import `ReturnUrlExtensions.isLocal` |
| `createRedirectStrategy` checked the return URL only when no `buildSignInUrl` was set: a custom builder received `//evil` or `https://x` | The return URL is validated before a custom `buildSignInUrl` too: a target that is not local fails as `validation`, the builder is not called, and nothing navigates. A builder that built a URL from a non-local target needs the target to be a root-relative path |
| `decodeBffSignOut` accepted a local `endSessionUrl` with a control character (`/x\u0001`, a tab, a newline) | A local end-session path goes through `ReturnUrlExtensions.isLocal`: one with a control character or DEL is a `protocol` failure and the page does not navigate. An absolute `http(s)` end-session URL is unchanged |
| The router carried the page to sign-in in a `returnTo` query parameter, while the strategies' `returnUrlParam` and `SessionExpiry.returnUrl` called the same value `returnUrl` | The parameter is `returnUrl`: `requireAuth` and `signInRedirect` write `/sign-in?returnUrl=…`, and `resolveReturnUrl` and `useReturnUrl` read it. A sign-in page or link that wrote or read `returnTo` writes and reads `returnUrl`; a `?returnTo=` link no longer round-trips and resolves to the fallback |
| `buildReturnTo(loginPath, from)`, `resolveReturnTo(search, fallback)`, `useReturnTo(fallback)` and the type `ReturnToSource` | `buildSignInLocation(signInPath, returnUrl)`, `resolveReturnUrl(search, fallback)`, `useReturnUrl(fallback)` and `ReturnUrlSource`: the same shapes under the new names, exported from `router` |
| `requireAuth(isAuthenticated, loginPath = '/login')` and `signInRedirect(router, loginPath = '/login')`; the doc example read a token from `localStorage` | The parameter is `signInPath` and the default is `/sign-in`: an app that passed its own path changes nothing, one on the default lands on `/sign-in`. The doc example passes the bridge: `requireAuth(bridge, '/sign-in')` |
| `requireAuth`, `signInRedirect` and `buildReturnTo` reduced the page to `pathname + search`, so `#section` was lost on the way to sign-in and back | The return URL is `path + search + hash`: `requireAuth` and `signInRedirect` keep the hash, `buildSignInLocation` keeps the path, search and hash of a full URL and drops its origin, and `resolveReturnUrl` returns it whole |
| The router kept its own copy of the same-origin rule, `isSafeInternalPath`, for `resolveReturnTo` and the saved-route restore | Both call `ReturnUrlExtensions.isLocal` from `foundation/http`, the rule the strategies use, so `resolveReturnUrl` refuses DEL, backslash and control characters too; `isSafeInternalPath` is removed |
| A route's `guard` compiled to the record's `beforeEnter`, which vue-router runs on entry only: a param, query or hash change, or a move between a layout's children, never re-ran it, so a layout guard missed a sign-out on the next link. A guarded `redirect` was folded into the same `beforeEnter` | One `router.beforeEach` runs every guard of every matched record on every navigation that matches the route or a child (param, query and hash changes included), parent first, the first redirect winning; there is no opt-out, and a guard that fetches runs on each of those navigations. A guarded `redirect` runs after its record's guards, and only while that record is the deepest match, so a parent with children does not redirect its own children. A guarded redirect route with no component gets a placeholder one: vue-router never matched it before, so its guards did not run |
| `GuardContext` carried `to`, `from` and `params` | New `GuardContext.signal`: an `AbortSignal` aborted when a newer navigation supersedes this one. Pass it to every wait in a guard |
| `requireAuth(isAuthenticated, signInPath)` took a `() => boolean \| Promise<boolean>` callback, which got no signal: a superseded navigation left its wait on the bridge | `requireAuth(gate, signInPath)` takes any `{ isAuthenticated(signal) }` (the type `AuthGate`, exported from `router`), so pass the bridge: `requireAuth(bridge, '/sign-in')`, replacing `requireAuth(() => bridge.isAuthenticated(), …)` and `requireAuth(bridge.isAuthenticated, …)`. The guard hands the gate the navigation's signal, and a navigation superseded while it waits ends quietly instead of redirecting to sign-in |
| `createAppRouter` installed route persistence unless `routePersistence: false`: after every navigation it wrote `to.fullPath`, query and hash included, under one origin-wide key `app:lastRoute`, and `restore: true` sent a first visit to `/` back to it | Route persistence is off unless `routePersistence: { storageKey }` is set; `storageKey` is required (`'{app}:route'`, unique to the app on its origin). It saves the path only, never its query or hash, and always restores it when the app opens at `/`: the restored path is a new navigation, so it meets its guards. `routePersistence: false` and `restore` are removed: delete the `false` line, and turn `{ restore: true }` into `{ storageKey: '{app}:route' }`. The old `app:lastRoute` value is not read or removed; it stays in browsers until cleared |
| No way to clear a saved route | New `clearPersistedRoute(storageKey)`, exported from `router`: call it on sign-out and from a `bridge.subscribeExpired` listener |
| Only `useAppQuery`, `useAppInfiniteQuery` and `useAppPaginatedQuery` bound their fetch to the session; `useAppQueries`, `useAppSuspenseQuery`, `useAppLazyQuery().fetch`, `usePrefetchQuery` / `prefetchProps` and `useQueryCache().prefetch` ran the fetcher raw: it ran on a disposed client or after a same-tick session change, and `useAppQueries` and `useAppSuspenseQuery` kept showing the old session's data after the cache was cleared | All of them build their fetch through one wrapper (`scopedQueryFn`, internal): the fetcher's signal also aborts on a session change, a late answer resolves cancelled and is never cached, and a fetch that starts after the session ended or the client was disposed never calls the fetcher. `useAppQueries` and `useAppSuspenseQuery` rebind to the cleared cache and ask again as the new session. No call changes; a fetcher that counted its calls sees fewer on a session change |
| `useAppQueries` had no `meta` option, so a failing entry always reached the global `onError` | `useAppQueries({ endpoints, meta })` forwards `meta` to every entry: `meta: { suppressGlobalError: true }` keeps their failures out, as it does on `useAppQuery` |
| `setupQueryPersistence(client, { includes, storageKey?, maxAgeMs?, buster? })`, with `SetupQueryPersistenceOptions` and `QueryPersistenceHandle`, wrote the dehydrated cache to `localStorage` and restored it. It belonged to the identity it was set up for: the first session invalidation (the first sign-in) removed its snapshot and stopped its writer, so a restored cache never survived a sign-in. No product used it | Removed from `query`: the query cache lives in memory only, and the SDK holds no saved snapshot of any identity's data. An app that wants a persisted cache writes it itself, keyed by identity, restores it only after the session settles and clears it on sign-out and expiry |
| `QueryDevtools` and `QueryDevtoolsProps` imported `@tanstack/vue-query-devtools` through a specifier built at runtime, which a bundler cannot resolve from `dist/`, so the component never rendered in a product. No product used it | Removed from `query`. Add `@tanstack/vue-query-devtools` to the app and mount its `VueQueryDevtools` yourself, behind the app's own `import.meta.env.DEV` (for example `<VueQueryDevtools v-if="isDev" />` with `const isDev = import.meta.env.DEV`) |
| `useAppQuery({ key, queryFn, enabled?, … })`, `useAppSuspenseQuery({ key, queryFn, … })` and `useAppLazyQuery({ key, queryFn, … })` took the cache key and the fetcher as two options, and `useAppQuery` gated itself with `enabled` | They take one `endpoint`: an `Endpoint` (`defineEndpoint({ key, queryFn })`), or a ref or getter that builds one. `key`, `queryFn` and `useAppQuery`'s `enabled` are removed: `useAppQuery({ endpoint: () => itemEndpoint(id.value) })`, and `enabled: () => cond` becomes a getter that returns `null` when the read is off: `endpoint: () => (cond ? itemEndpoint(x) : null)`. A `null` or `undefined` endpoint reads nothing: `data` stays `undefined` and `loading` is false. A static pair needs no factory: `endpoint: { key, queryFn }`. `useAppSuspenseQuery` and `useAppLazyQuery` take an endpoint that is never `null`: a suspended read that never starts would never settle, and a lazy read starts when `fetch()` runs. The new type `EndpointSource<TRaw>` is exported from `query`; the list reads and the prefetch paths take an endpoint too (the rows below) |
| A getter `key` beside a `queryFn` that read a ref when it ran: two components on one key, one of them moved to another argument, refetched the shared key with the moved argument's value (wheelhouse's `useEndpointQuery` fetched `/api/deployments/targets//state`, a 404) | The hook evaluates the endpoint once per change and uses that endpoint's key and fetcher together, so build every endpoint with a factory over plain values and call it in the getter: `const itemEndpoint = (id: string) => defineEndpoint({ key: ['item', id], queryFn: ({ signal }) => api.get(id, { signal }) })`, `endpoint: () => itemEndpoint(id.value)`. Never read a ref inside `queryFn`: read it in the getter and pass its value to the factory. The gate and the key now come from the same values, so an idle read cannot fetch a half-built key |
| `useAppInfiniteQuery({ key, queryFn, getNextPageParam, initialPageParam, mapPage?, refetchInterval?, enabled?, meta? })` took the cache key, the page fetcher and the server's paging rule as separate options, and gated itself with `enabled` | It takes `endpoint: InfiniteEndpointSource<TPage, TParam>`: an `InfiniteEndpoint` built with the new `defineInfiniteEndpoint({ key, initialPageParam, queryFn, getNextPageParam })`, or a ref or getter that builds one, so the paging rule belongs to the endpoint. `key`, `queryFn`, `getNextPageParam`, `initialPageParam` and `enabled` are removed: `endpoint: () => feedEndpoint(filter.value)`, and `enabled: () => cond` becomes a getter that returns `null` when the read is off (`items` stays empty and `loading` is false). `getNextPageParam` returns `null` or `undefined` to end the list. Write `queryFn` before `getNextPageParam` in `defineInfiniteEndpoint`, so `lastPage` infers from the fetcher. A call with explicit type arguments `useAppInfiniteQuery<TItem, TPage>` also passes the page param's type when the endpoint's is not `unknown`: `useAppInfiniteQuery<TItem, TPage, number>`. New `defineInfiniteEndpoint`, `InfiniteEndpoint` and `InfiniteEndpointSource`, exported from `query`; `PageExtensions.byPageToken()` fits as the endpoint's `getNextPageParam` |
| `useAppPaginatedQuery({ key, queryFn, page, mapPage?, enabled?, meta? })` took a base key, appended the active `page` to form each page's key, and passed `page` to the fetcher | It takes `endpoint: EndpointSource<TPage>` for the active page, and the page is one of the factory's arguments: `endpoint: () => pageEndpoint(filter.value, page.value)`. `key`, `queryFn`, `page` and `enabled` are removed. The key is the endpoint's key as it stands, with no page appended: put the page into it (`['rows', filter, page]`). A getter that returns `null` reads nothing, in place of `enabled`. The held previous page between pages, and its refusal across identities, are unchanged |
| `useAppQueries({ queries, enabled?, meta? })` took per-entry `{ key, queryFn, map? }` objects, and `enabled` gated the whole batch | `useAppQueries({ endpoints, map?, meta? })`: `endpoints` is a list of `Endpoint`s, or a ref or getter that builds it, and one `map` applies to every entry: `endpoints: () => ids.value.map(itemEndpoint)`. `queries`, each entry's own `map` and `enabled` are removed; an empty list reads nothing |
| `usePrefetchQuery()(target)`, `prefetchProps(target, client)` and `useQueryCache().prefetch(target)` took a `{ key, queryFn }` target of their own types | They take an `Endpoint<unknown>`, so any endpoint warms the key its live read uses: `prefetchProps(itemEndpoint(id), client)`. A plain `{ key, queryFn }` object still fits, as it always was an endpoint's shape; each fetch is still scoped to the session |
| The types `AppQueriesEntry`, `PrefetchTarget` and `QueryCachePrefetch` | Removed from `query`: an entry, a prefetch target and a cache prefetch are an `Endpoint` (`defineEndpoint({ key, queryFn })`) |

## Next release — audit fixes: overlays and actions (F3b)

Measured against `0.0.98`. `ButtonSize` is now a value as well as a type, exported from `presentation/actions`; `AvatarSize` is one too,
exported from `presentation/display`, and `CheckboxInputSize` is new, exported from `presentation/forms`. `ModalContent`'s
`showHandle` becomes `canDragToDismiss`. `BottomSheet` is removed: the bottom `Drawer`'s `DrawerContent` is the one sheet, with
`DrawerSnap` steps exported from `presentation/overlays`. Contracts:
[Button.spec.md](src/presentation/actions/button/Button.spec.md),
[ToggleInput.spec.md](src/presentation/forms/toggleInput/ToggleInput.spec.md),
[Avatar.spec.md](src/presentation/display/avatar/Avatar.spec.md),
[AvatarGroup.spec.md](src/presentation/display/avatarGroup/AvatarGroup.spec.md),
[CheckboxInput.spec.md](src/presentation/forms/checkboxInput/CheckboxInput.spec.md),
[ModalContent.spec.md](src/presentation/overlays/modal/ModalContent.spec.md),
[AlertModalContent.spec.md](src/presentation/overlays/alertModal/AlertModalContent.spec.md),
[DrawerContent.spec.md](src/presentation/overlays/drawer/DrawerContent.spec.md).

Breaks:

| Was (`0.0.98`)                                                                                                                                                                                                                                                                                                                                               | Now                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button` took `padding`, `radius`, `width`, `height`, `minWidth`, `minHeight`, `boxSize` and `color`, and wrote them as inline style                                                                                                                                                                                                                         | They are gone: a prop left on a `Button` is an unknown attribute and styles nothing. `padding` and `height` are a `size` step (`xs` `sm` `md` `lg` `xl`; `shape="square"` or `"circle"` for an icon-only button); `radius` is `shape` (`pill`, `circle`), and global corners are the theme radius tokens in the app stylesheet; `width`, `minWidth` and `boxSize` are `isFullWidth`, or `shape="square"` / `"circle"` for 1:1, or the parent layout cell; `color` is `tone`, and a brand hue is the theme's `--color-primary` (with `-foreground` and `-soft`) set in the app stylesheet or on a scoped class |
| `Button` `size` took a step, a number, a CSS string or a `{ width, height, … }` object; `ButtonSize` was that union type                                                                                                                                                                                                                                     | `size` takes a step only, and `ButtonSize` is a const enum (`ButtonSize.Xs` … `ButtonSize.Xl`) and its type, exported from `presentation/actions`. A size that is not a step is not typed; a missing step is added to `Button.variants.ts` in the SDK                                                                                                                                                                                                                                                                                                                                                         |
| `Button` took `leadingSlot`, `trailingSlot`, `hoverSlot` and `loadingSlot` as props, each the fallback of its named slot                                                                                                                                                                                                                                     | Removed: write the `#leading`, `#trailing`, `#hover` and `#loading` slots, which are unchanged                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `ToggleInput` took `color` and forwarded it to its `Button`                                                                                                                                                                                                                                                                                                  | Removed: use `tone`; a brand hue is the theme's `--color-primary`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `Button` `longPressDelay` outside 200–300000 ms fell back to the default (500 ms), and a hold was cancelled when the pointer left the button                                                                                                                                                                                                                 | The delay clamps to the nearest bound, with a dev warning that says so (the hold is `useLongPress`, which shares `clampLongPressDelay` with the gesture slice). A hold cancels when the pointer drifts 10px from where it began, and leaving the button without that drift no longer cancels it                                                                                                                                                                                                                                                                                                               |
| `Avatar` `size` took a step, a number, a CSS string or a `{ width, height, … }` object and wrote the raw forms as an inline box; `AvatarSize` was that union type, exported from `Avatar.vue`                                                                                                                                                                | `size` takes a step only (`xs` `sm` `md` `lg` `xl` `2xl`), and `AvatarSize` is a const enum (`AvatarSize.Xs` … `AvatarSize.Xxl`) and its type, exported from `presentation/display`. A raw size is not typed and writes no box; a missing step is added to `Avatar.variants.ts` in the SDK, never overridden in a product. `AvatarGroup` `size` is the same type                                                                                                                                                                                                                                              |
| `CheckboxInput` `size` took a step, a number, a CSS string or a `{ width, height, … }` object, and `color` (a seed string or a slot object) replaced the tone's theme tokens on the wrapper                                                                                                                                                                  | `size` takes a step only (`xs` `sm` `md` `lg` `xl`): `CheckboxInputSize` is a const enum and its type, exported from `presentation/forms`. `color` is removed: use `tone`; a brand hue is the theme's `--color-primary` (and `-foreground`, `-soft`) set in the app stylesheet or on a scoped class                                                                                                                                                                                                                                                                                                           |
| `foundation/styles` exported `resolvePadding`, `resolveRadius`, `resolveBoxSize`, `parseSizeUnion`, `toneColorOverride`, `ColorExtensions` and `CssExtensions.PaddingTokenToCss` / `RadiusTokenToCss`, with the types `SizeUnion`, `PaddingProp`, `RadiusProp`, `PaddingToken`, `BoxSizeOverrides`, `ColorProp`, `ColorOverride` and the value `RadiusToken` | All removed: no component takes a raw box, padding, radius or colour any more. Use a preset step or a theme token in the app stylesheet. `ColorTone`, `SizePreset`, `SizeValue`, `AbsolutePositionPreset` and its types, and `CssExtensions.toCss` stay                                                                                                                                                                                                                                                                                                                                                       |
| `ModalContent` took `showHandle`: a grab handle on a phone `sheet`, whose drag closed the dialog only while the root's `canDismissOnOutsideClick` held, so an alert sheet's handle always sprang back | `showHandle` is removed; `canDragToDismiss` (default `false`) takes its place: the handle shows only when the sheet can be dragged closed, and a drag past `min(96px, a third of the panel)` closes it whatever `canDismissOnOutsideClick` says. Ignored by the other phone layouts and from `sm` up. Rename the prop (`show-handle` becomes `can-drag-to-dismiss`) |
| `AlertModalContent` drew a handle with `showHandle`, and the drag never closed it | It draws no handle by default; a caller who passes `canDragToDismiss` gets the handle and a drag that closes the alert |
| The handle was `div[data-modal-handle]`, absolutely placed over the panel's top, so a sheet needed a `pt-7` / `max-sm:pt-7` to clear it | It is `[data-sheet-handle]`, the SDK's shared handle (28px, the panel's first child, in flow), and a handled sheet's top padding below `sm` is that strip: drop the `pt-7` / `max-sm:pt-7` added for it, and rename any `data-modal-handle` selector |
| `BottomSheet` was a self-contained root exported from `presentation/overlays`: `<BottomSheet v-model:open="x" :snap-points="[…]">BODY</BottomSheet>`, with no padding and a 1rem body | Removed: the sheet is the bottom Drawer's. Write `<Drawer v-model:open="x" side="bottom"><DrawerContent :snap-points="[…]">BODY</DrawerContent></Drawer>`; `open`, `defaultOpen`, `@update:open`, `canDismissOnEscape` and `canDismissOnOutsideClick` move to `Drawer`, and the surface props (`variant`, `tone`, `radius`, `padding`, `elevation`) to `DrawerContent`. `DrawerContent` defaults to `padding="xl"` (1.5rem): pass `padding="lg"` (1rem) to keep the old density. The handle, the rounded top and the scrolling body come with the sheet. [DrawerContent.spec.md](src/presentation/overlays/drawer/DrawerContent.spec.md) |
| `BottomSheet` `snapPoints` took px numbers or CSS lengths (default `['40vh', '90vh']`), and `initialSnap` was an index | `snapPoints` takes `DrawerSnap` steps, lowest first, with no default (`DrawerSnap` is exported from `presentation/overlays`): `40vh`, `55vh` → `DrawerSnap.Half` (50dvh); `70vh`, `80vh` → `DrawerSnap.Tall` (75dvh); `88vh` and up → `DrawerSnap.Full` (100dvh − 3rem); a px height sized to the content → `DrawerSnap.Content`; `DrawerSnap.Peek` (25dvh) is new. There is no raw px or vh escape: ask the SDK for a step. `initialSnap="n"` becomes `defaultSnap` set to the nth step (a step, not an index), and `v-model:snap` controls the rest |
| `BottomSheet` `canDragToDismiss` (and its deprecated `dragToDismiss`, `dismissOnEscape` and `dismissOnOutsideClick` aliases) sat on the root, default `true` | `canDragToDismiss` sits on `DrawerContent`, default `true` with `snapPoints`: `can-drag-to-dismiss="false"` moves from the root onto `DrawerContent`. The deprecated aliases went with `BottomSheet`; use the `can…` names on `Drawer` |
| `BottomSheetTitle` and `BottomSheetDescription` were exported from `presentation/overlays` | Removed: use `DrawerTitle` and `DrawerDescription`, the same components |
| `presentation/overlays` exported `useBottomSheet`, `BottomSheetContextValue`, `bottomSheetContextKey`, `SnapPoint`, `resolveSnapPx` and `BottomSheetProps` | All removed, with no replacement for the context: read the current rest through `v-model:snap` on `DrawerContent`; `DrawerContentProps` and `DrawerSnap` describe the sheet |
| A `BottomSheet` drag closed the sheet when released more than 60px below its lowest snap, and below that snap it shrank the panel's height | A drag closes the sheet past `min(96px, lowest rest / 3)` below the lowest rest, and below the lowest rest the panel translates down instead of shrinking; between rests it settles at the nearest one |
| The message keys `BottomSheet.resize` and `BottomSheet.snapPosition` named the handle and spoke its height | The keys are `Sheet.resize` ("Resize sheet") and `Sheet.snapPosition` ("Height {index} of {count}"), shared by every sheet handle: rename them in an app locale bundle that overrides them |

## Next release — audit fixes: one picker payload, one Field (F2c)

Measured against `0.0.94`. No import moves; `ChoiceValue` is a new type export of `presentation/forms`. Contracts:
[ListboxPicker.spec.md](src/presentation/forms/listboxPicker/ListboxPicker.spec.md),
[PillSelect.spec.md](src/presentation/forms/pillSelect/PillSelect.spec.md),
[ToggleGroup.spec.md](src/presentation/forms/toggleGroup/ToggleGroup.spec.md),
[ComboboxPicker.spec.md](src/presentation/forms/comboboxPicker/ComboboxPicker.spec.md),
[CascaderPicker.spec.md](src/presentation/forms/cascaderPicker/CascaderPicker.spec.md),
[TransferPicker.spec.md](src/presentation/forms/transferPicker/TransferPicker.spec.md),
[SliderInput.spec.md](src/presentation/forms/sliderInput/SliderInput.spec.md).

Breaks:

| Was (`0.0.94`)                                                                                                                                                                                  | Now                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ListboxPicker` bound `modelValue`, `defaultValue` and `update:modelValue` as `unknown`; an uncontrolled single list started at `undefined`; `isEqual` was `EqualityFn<unknown>`                | The payload is `ChoiceValue<T, TMultiple>`: `T \| null` single, `ReadonlyArray<T>` with `is-multiple` (a typed `@update:model-value` handler that mutates the array errors; a `v-model` bound to a mutable `Ref<T[]>` still compiles, because vue-tsc does not check readonly on the `v-model` assignment; type the `Ref` as `ReadonlyArray<T>` to get the check, and copy the array before mutating it); the component is generic `<T, TMultiple>`, so a render function or `findComponent` call casts it (`ListboxPicker as Component`). An uncontrolled single list starts at `null`, and a `null` value chooses nothing (no row reads selected). `isEqual` is `EqualityFn<T>` |
| `PillSelect` bound `string \| ReadonlyArray<string> \| null` in both modes                                                                                                                      | The payload follows `isMultiple`: `string \| null` single, `ReadonlyArray<string>` with `is-multiple`; a typed `@update:model-value` handler of the other shape errors, and in multiple mode a `v-model` bound to a mutable `Ref<string[]>` still compiles, because vue-tsc does not check readonly on the `v-model` assignment (type the `Ref` as `ReadonlyArray<string>` to get the check, and copy the array before mutating it). A bare `is-multiple` still turns the mode on                                                                                                                                                                                                 |
| `ToggleGroup` took `type="single"` or `type="multi"` (default single) and bound `T \| null \| ReadonlyArray<string>`                                                                            | `type` is gone: delete `type="single"`, turn `type="multi"` into `is-multiple` (`:type="isSingle ? 'single' : 'multi'"` becomes `:is-multiple="!isSingle"`). The payload is `ChoiceValue<T, TMultiple>`: `T \| null` single, `ReadonlyArray<T>` multiple (it was `ReadonlyArray<string>`). In multiple mode a typed `@update:model-value` handler that mutates the array errors; a `v-model` bound to a mutable `Ref<string[]>` still compiles, because vue-tsc does not check readonly on the `v-model` assignment. Type the `Ref` as `ReadonlyArray<T>` to get the check, and copy the array before mutating it                                                                 |
| `ToggleMode` (`ToggleMode.Single`, `ToggleMode.Multi`) was exported from `presentation/forms`                                                                                                   | Removed; drop the import and the `:type` binding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `SegmentedPicker` (deprecated alias of `ToggleGroup variant="segmented"`) was exported from `presentation/forms`                                                                                | Removed; use `<ToggleGroup variant="segmented">` from the same barrel, then the `ToggleGroup` rows above                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ComboboxPicker` bound `modelValue`, `defaultValue` and `update:modelValue` as `string`; clearing the box with Escape emitted `''`; the uncontrolled default was `''`                           | The payload is `string \| null`: the uncontrolled default is `null`, clearing emits `null`, and a controlled `null` selects nothing. Compare the value with `null`, not `''`; widen a bound `Ref<string>` to `Ref<string \| null>`. `ComboboxPickerContextValue.value` and `setValue` take `string \| null`. The hidden `name` input still renders `''` for `null`                                                                                                                                                                                                                                                                                                                |
| `CascaderPicker` emitted `update:modelValue` as a fresh `string[] \| null`                                                                                                                      | It emits `ReadonlyArray<string> \| null` (the same array the picker holds, no copy): a typed `@update:model-value` handler that mutates it (`push`, `splice`) errors; a `v-model` bound to a mutable `Ref<string[]>` still compiles, because vue-tsc does not check readonly on the `v-model` assignment. Type the `Ref` as `ReadonlyArray<string> \| null` to get the check, and copy the path (`[...path]`) before mutating it                                                                                                                                                                                                                                                  |
| `TransferPicker` emitted `update:modelValue` as a fresh `K[]`                                                                                                                                   | It emits `ReadonlyArray<K>` (no copy): a typed `@update:model-value` handler that mutates it errors; a `v-model` bound to a mutable `Ref<K[]>` still compiles, because vue-tsc does not check readonly on the `v-model` assignment. Type the `Ref` as `ReadonlyArray<K>` to get the check, and copy the array before mutating it                                                                                                                                                                                                                                                                                                                                                  |
| `isMultiple` on `ListboxPicker`, `PillSelect` and `ToggleGroup`                                                                                                                                 | It is fixed for the component's lifetime; a runtime switch is unspecified. To switch, change the component's `key` so it remounts. A non-literal `:is-multiple="flag"` (type `boolean`) types the payload as the union `T \| null \| ReadonlyArray<T>`, so the handler narrows it                                                                                                                                                                                                                                                                                                                                                                                                 |
| `SliderInput` took and emitted `string` (`modelValue` and `defaultValue` were `string \| number`; the event carried `String(value)`)                                                            | The payload is a `number`: `modelValue`, `defaultValue` and `update:modelValue` are `number`, the uncontrolled default is `defaultValue` else `Number(min ?? 0)`. Drop the `Number(…)` / `String(…)` around its `v-model` or handler; `min` and `max` stay `string \| number`                                                                                                                                                                                                                                                                                                                                                                                                     |
| `form.Field` was a component: it took `name` and the flags and handed its slot the bare field payload                                                                                           | `<form.Field name="x" is-required v-slot="f"><Field label="X">…</Field></form.Field>` becomes `<Field label="X" is-required :field="form.field('x')" v-slot="{ field: f }">…</Field>`: the flags (`isDisabled`, `isRequired`, `isReadOnly`) move onto `Field`, the slot payload is `{ field }`, and a `form.Field` with no inner `Field` becomes a `Field` around its body (its errors now render under the control). `Field` is generic, so a render function writes `h(Field as Component, { field: form.field('x') }, { default: ({ field }) => … })`                                                                                                                          |
| `array.Field` (`useFieldArray`, and on a `variant(...)` view) was a component, `<array.Field :index name v-slot="f">`                                                                           | `<array.Field :index="row.index" name="n" v-slot="f">` becomes `<Field :field="array.field(row.index, 'n')" v-slot="{ field: f }">`; a `variant(...)` view has the same `field(index, name)`; `FieldArrayForm.Field` is `field(path)`                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `AppFieldProps`, `AppFieldComponent`, `FieldArrayField`, `FieldArrayFieldProps`, `FieldArrayGlueField`, `FieldArrayGlueFieldProps` and `createFieldComponent` were exported from `forms-engine` | `createFieldComponent` is replaced by the bound `<Field :field="form.field(path)">` (a row is `array.field(index, name)`); type a binding with `AppFieldApi` / `FieldArrayFieldAccessor<TItem>` (new); an adapter author's `FieldOps` gains `isFormDisabled`                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `AppFieldApi<T>` was an interface of `forms-engine` with no lock member                                                                                                                         | `AppFieldApi<T>` is the alias of `FieldBinding<T>` (foundation `primitives`) and gains `isDisabled`, the form's `isDisabled` option read live; a hand-built `AppFieldApi` adds it; `Field` OR-s it into its control's disabled flag                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `AppFieldApi.onBlur` was documented as wired onto the control's blur by the glue                                                                                                                | nothing ever wired it, and the doc is corrected: `onBlur` is never auto-wired. Bind `@blur="field.onBlur"` on the control, as `v-model="field.value"` binds the value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| the presentation `Field` took no field and its default slot had no payload                                                                                                                      | `Field` is generic (`generic="TValue = never"`) and takes `field?: FieldBinding<TValue>`: it shows that field's errors and the form's lock and hands it to the default slot (`default?(props: { field })`); unbound it behaves as before; one `FormControlProvider` per field, a hand-written one around a `Field` still works                                                                                                                                                                                                                                                                                                                                                    |

New:

| Area                    | Additions                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `foundation/validators` | `string().required(message?)`: fails an empty or whitespace-only string with code `required` (default message `is required`, the server's `NotEmpty`) before the other rules of the chain, so `email().required()` reads `required` for `''`, never the email format. The value passes untrimmed. It returns a plain `StringValidator`, so chain a subclass's own methods before it. Before it, only `.min(1)` (code `min`) rejected an empty string |
| `forms-engine`          | the tanstack adapter's `validateOn: 'blur'` validates on blur and the field's error shows on blur, as house always did; drop a `form.validate({ fields })` call kept as the workaround. `validateOn: 'change'` and `'submit'` are unchanged                                                                                                                                                                                                          |

## Next release — audit fixes: display, overlays and actions

Measured against `0.0.93`. No import moves. Contracts: [TourPopover.spec.md](src/presentation/overlays/tourPopover/TourPopover.spec.md).

Breaks:

| Was (`0.0.93`)                                                                                                                                                                                                                                                                | Now                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@wod-sdk-beta/fe/presentation/overlays/tour-popover/styles.css` was an opt-in stylesheet for `TourPopover`                                                                                                                                                                   | The export is gone; `TourPopover` styles itself with the `z-overlay` and `z-popover` layers and the `shade-55`, `primary` and `popover` tokens. Remove the import                                                                                                                                                                                                                                                                                                                                                                                              |
| `TourPopover` re-measured, scrolled the target into view and took focus on every page scroll and resize                                                                                                                                                                       | It scrolls into view and takes focus once per step; scroll and resize only re-measure the spotlight                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| A `TourPopover` step whose target never resolved rendered nothing while the tour stayed open                                                                                                                                                                                  | The panel shows centred without a spotlight, and a `completeOn` task on it no longer blocks Next                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `TourPopover` ended on any Escape, even one aimed at a popover or dialog opened during a step                                                                                                                                                                                 | Escape goes through the layer stack: the top layer closes first, the tour on the next Escape                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `TourPopover` text for Next, Done and the step announcement was English only; Skip and Back read the locale keys `TourPopover.skip` and `TourPopover.back`                                                                                                                    | `nextLabel`, `doneLabel`, `skipLabel`, `backLabel` and `stepLabel` props, English defaults, locale keys `TourPopover.nextLabel`, `.doneLabel`, `.skipLabel`, `.backLabel` and `.stepLabel`                                                                                                                                                                                                                                                                                                                                                                     |
| `Tooltip` closed the moment the pointer left the trigger (`closeDelay` 0), so the tip could not be reached with the pointer                                                                                                                                                   | `closeDelay` defaults to 100 and the tip stays open while the pointer is on it; pass `:close-delay="0"` for the old instant close. A test that waits for an instant close waits 100 ms more                                                                                                                                                                                                                                                                                                                                                                    |
| `DataTable` `onRowClick(row, index)`, the `cell` / `expanded` slot `index` and `column.cell(row, index)` were the row's position after sorting; aligned cells used `text-left` / `text-right`                                                                                 | `index` is the row's index in `data` for all four, like `rowKey`; aligned cells use `text-start` / `text-end` (a product CSS that targeted the physical classes changes)                                                                                                                                                                                                                                                                                                                                                                                       |
| `DataTable` `onRowClick`, `ScheduleView` `onSlotClick`, `ListGroupItem` `onSelect`, `NotificationCenterGroupItem` `onSelect` / `onDismiss` / `onDelete`, `NotificationCenterGroup` `onClose`, `StatCard` `onClick` and `AudioWaveformPreview` `onSeek` were callback props    | They are emits: `@row-click`, `@slot-click`, `@select`, `@dismiss`, `@delete`, `@close`, `@click`, `@seek`. A listener still turns on the clickable row, slot overlay, button, tab stop or slider, and `v-on` and `wrapper.emitted()` see the event. A template that wrote the kebab attribute `:on-row-click="fn"` must write `@row-click="fn"` (Vue maps `onRowClick`, not `on-row-click`, to an emit listener); an `onRowClick` key in `h()`, JSX or `v-bind="{ onRowClick }"` keeps working. Type level: the `onX` props are gone from the component types |
| `AlertModal` ignored `canDismissOnEscape` and took `canDismissOnOutsideClick`                                                                                                                                                                                                 | `canDismissOnEscape` (and the alias `dismissOnEscape`) works; `canDismissOnOutsideClick` is gone from its type                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `BackToTopButton` left focus on the body when it hid after a click, and always set `aria-label` "Back to top"                                                                                                                                                                 | It moves focus to `focusTarget` (new prop, a CSS selector), else `main`, else the first focusable element; `aria-label` is set only for an icon-only button, so a visible label names it                                                                                                                                                                                                                                                                                                                                                                       |
| `Modal` and `Drawer` always set `aria-labelledby` and `aria-describedby`, even without an `OverlayTitle` / `OverlayDescription`; focus fell to the body when a trigger had never held it                                                                                      | Each id is set only while its part is mounted, and focus returns to the trigger. A custom provider of `overlayChromeContextKey` adds the required `hasTitle` and `hasDescription` refs                                                                                                                                                                                                                                                                                                                                                                         |
| `BottomSheet` always set `aria-labelledby` and `aria-describedby`, even without an `OverlayTitle` / `OverlayDescription`                                                                                                                                                      | Its ids are gated like `Modal` and `Drawer`: each is set only while its part is mounted                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `Button`, `Carousel`, `VideoPlayer`, `LightboxModal`, `PhotoPreviewGrid`, `MediaCard`, `BackdropOverlay`, `LoadingOverlay`, `CheckboxInput`, `ToggleInput`, the colour and crop controls drew `bg-black/N`, `text-white/N`, `border-white/N` and `backdrop-blur-*` themselves | They draw the palette steps (`bg-shade-N`, `text-frost-N`) and the `surface-blur-*` axis (`SurfaceBlur`); the look is the same, now re-tinted by `--shade-color` and `--frost-color`. `modal/styles.css` no longer sets the backdrop wash and blur (the SFC classes do), and `BackdropOverlay`'s blur is 8px, not 4px                                                                                                                                                                                                                                          |
| The `backdrop-blur-*` classes blurred under every user setting                                                                                                                                                                                                                | `surface-blur` and `surface-blur-*` draw no blur under `prefers-reduced-transparency: reduce`, so every component moved onto them stays a plain tinted wash for that reader                                                                                                                                                                                                                                                                                                                                                                                    |
| `InertPill` `glassSuccess` defined its fill, edge and text inside the variant and blurred 12px by default                                                                                                                                                                     | It picks the new `surface-success` style (`SurfaceStyle.Success`; knobs `--success-fill`, `--success-edge`, `--success-text`) and draws no blur by default: pass `blur` (`SurfaceBlur.Md`) for the old look                                                                                                                                                                                                                                                                                                                                                    |

## Next release — audit fixes: form wiring, date and time inputs, live regions

Measured against `0.0.91`. No import moves. Contracts: [Field.spec.md](src/presentation/forms/field/Field.spec.md),
[UseFieldWiring.spec.md](src/presentation/forms/UseFieldWiring.spec.md),
[DateInput.spec.md](src/presentation/forms/dateInput/DateInput.spec.md),
[TimeInput.spec.md](src/presentation/forms/timeInput/TimeInput.spec.md),
[DateTimeInput.spec.md](src/presentation/forms/dateTimeInput/DateTimeInput.spec.md).

Breaks:

| Was (`0.0.91`)                                                                                                                                                                                                                                                                                                                                                                                                           | Now                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FieldErrorCallout` (so every `Field` error) rendered `role="alert"`                                                                                                                                                                                                                                                                                                                                                     | No live role: the control's `aria-describedby` reads the text. A page that relied on the assertive announcement announces once per submit itself, or moves focus to the first invalid control; pass `role` to `FieldErrorCallout` to keep one                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `AlertSimple`, `Alert`, `BannerSimple` and `Banner` were `role="status"` at every severity                                                                                                                                                                                                                                                                                                                               | `severity="danger"` is `role="alert"`; the other severities stay `status`. A caller `role` still wins. A test that looks up `[role=status]` for a danger alert looks up `[role=alert]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `DateInput`, `TimeInput` and `DateTimeInput` threw away a typed text that did not parse (or fell outside `min` / `max`) on blur and showed the model again                                                                                                                                                                                                                                                               | The text stays, the field is `aria-invalid="true"` and the control emits `invalid(draft)`; editing clears the mark. A form that relied on the revert clears the draft itself on `invalid`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| The same three inputs emitted `update:modelValue` with a new object on every blur, so a form turned dirty when the reader tabbed through                                                                                                                                                                                                                                                                                 | A blur, or Enter, emits only when the typed text names a different value. A handler that counted on one emit per blur gets none                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `TimeInput` and `DateTimeInput` showed and wrote back minutes only, so a value of `10:00:30` became `10:00:00`                                                                                                                                                                                                                                                                                                           | A value with seconds (or a fraction) shows and parses as `HH:MM:SS[.fff]`; a whole-minute value is unchanged. `formatPlainTime`, `formatPlainDateTime`, `parsePlainTime` and `parsePlainDateTime` in `foundation/datetime/TemporalExtensions` follow (internal, not in the barrel)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| The native mode (`isNative`) rewrote the field to the old value on any validity flag: a cleared required field, a `setCustomValidity` error, a range or step miss                                                                                                                                                                                                                                                        | Only a half-typed value (`badInput`) is left alone; a cleared field emits `null`; custom, range and step flags never rewrite the value. The field's own `setCustomValidity` or required rule now reports through the form                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| A standalone `state="invalid"` on `TextInput`, `EmailInput`, `UrlInput`, `TelInput`, `SearchInput`, `PasswordInput`, `TextAreaInput`, `NumberInput`, `MaskedInput`, `ColorInput`, `DateInput`, `TimeInput` or `DateTimeInput` drew the red border but left `aria-invalid` off                                                                                                                                            | `aria-invalid="true"` follows the drawn state. An explicit `state="default"` inside a `Field` that has an error now also reads valid                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `ComboboxPicker`, `ListboxPicker`, `ToggleInput`, `CalendarPicker`, `RangeCalendarPicker`, `EditableInput`, `TransferPicker` and `ImageEditor` ignored the `Field` id, description and invalid state; `SwitchInput` and `RadioInput` only lacked `aria-describedby` (they already took the id and the invalid state); `TimezonePicker` and `CountryPicker` held `isInvalid` at `false`, which shadowed the `Field` error | Inside a `Field` the label points at the control and the helper and error text are announced; the combobox input, the listbox and the switch also carry `aria-invalid` and required. The group-shaped composites (CalendarPicker, RangeCalendarPicker, EditableInput, TransferPicker, ImageEditor) and the grouped `RangeSliderInput`, `ColorSwatchPicker` and `IconPicker` mark the field's error with `data-invalid` (`aria-invalid` is not allowed on a `group`), and so does the toggle button of `ToggleInput`. CalendarPicker, RangeCalendarPicker and EditableInput now render `role="group"` inside a `Field` and TransferPicker and ImageEditor gain an `id`; a test that selects them by element, or a style that targets the bare root `div`, selects the `[role=group]` instead. `TimezonePicker` and `CountryPicker` default `isInvalid` to `undefined` and follow the `Field` error |
| `NumberInput` steppers were tab stops, 28x24px                                                                                                                                                                                                                                                                                                                                                                           | `tabindex="-1"` (the arrow keys step the input) and 44x44px on a coarse pointer through a pseudo-element hit area, with a wider gap between the two and the input's right padding widened to fit. Tests that tab to a stepper click it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `Alert`'s close button was 24x24px on every pointer                                                                                                                                                                                                                                                                                                                                                                      | The button keeps 24x24px and has a 44x44px hit area on a coarse pointer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `MaskedInput` and `PinInput` left a rejected character on screen while the model stayed without it                                                                                                                                                                                                                                                                                                                       | The field is rewritten to the model (masked text, caret after the typed characters; an emptied pin cell)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `MentionInput` took Enter, Tab and the arrows for its suggestion list while an IME was composing, and emitted half-composed text                                                                                                                                                                                                                                                                                         | Those keys belong to the IME; the value is emitted on `compositionend`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

New:

| Area    | Additions                                                                                                                                                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `forms` | `invalid(draft)` event on `DateInput`, `TimeInput` and `DateTimeInput`; `isSameTemporal` and seconds-aware formatting in `foundation/datetime/TemporalExtensions` (internal); `forms/UseFieldWiring` (`useFieldWiring`, `claimFieldWiring`, internal) |

### Forms and layout follow-ups (F2b)

- `TwoColumnLayout` stacks below `md` (new `breakpoint` prop) and renders neutral `div`s: no `<main>` and no `<aside>` unless `mainAs="main"` / `asideAs="aside"` (name the aside with `asideLabel`). A consumer that relied on the two landmarks sets the props. Consumers: none in products.
- `NumberInput` takes `inputClass` for the `<input>`; `class` still lands on its wrapper. `CurrencyInput` and `PercentInput` pad the text inside the input border (the symbol and steppers were drawn outside it), and `PercentInput`'s `%` sits clear of the steppers, also with a finger as the pointer (it overlapped the first stepper by 4px). Consumers: none in products.
- `EmailInput`, `UrlInput` and `TelInput` are thin wrappers over `TextInput`: same props, `v-model` and `update:modelValue`, plus `isSkeleton`; the input keeps its `type`, `inputmode`, `spellcheck` and default `autocomplete`. They now draw `TextInput`'s skeleton: during a `DataRegion`'s first load (and with `isSkeleton`) the input is inert and carries `data-skeleton`, where before it stayed live.
- `ToggleGroup`, `SegmentedPicker`, `EmojiSizePicker`, `ImageCropEditor`, `DataGridEditor`, `NodeEditor` and `EmojiPicker` take a `Field`'s id, `aria-labelledby`, `aria-describedby` and `data-invalid` on a `role="group"` root; `PillSelect` and `ChatComposerInput` on their trigger button and text area. A `ToggleGroup` or `EmojiPicker` inside a `Field` now has the field's `id`; `EmojiPicker`'s search input no longer carries it, and its search input and `ImageEditor`'s number inputs and checkboxes no longer inherit the field's id, description, invalid or required state (they still follow the field's disabled and read-only state).
- `parseIsoDate` (`@wod-sdk-beta/fe/foundation/datetime`) now rejects `T24:00` (it used to roll into midnight of the next day). A fraction straight after the minutes (`T10:30.5`) is now refused by the reader's own shape check; this is no change under V8 (Chromium, Node), where `new Date` already returned an invalid date for it, so only an engine that accepts it sees a difference. The date-time and Temporal readers share one strict reader: a leap second `12:00:60` is `null` in the Temporal readers too, instead of `12:00:59`. The Temporal toolbox moved from `forms/DateExtensions` to `foundation/datetime/TemporalExtensions` (internal, not in the barrel); `parseISODate`, `parseISOTime`, `parseISODateTime`, `formatISODate`, `formatISOTime`, `formatISODateTime` there are now `parsePlainDate`, `parsePlainTime`, `parsePlainDateTime`, `formatPlainDate`, `formatPlainTime`, `formatPlainDateTime`. Consumers: none outside this package.

## Next release — audit fixes: failure types, request bodies, device first render, poller signal

Measured against `0.0.90`. No import moves. Contracts:
[CreateApiClient.spec.md](src/foundation/http/CreateApiClient.spec.md),
[CreatePoller.spec.md](src/foundation/net/CreatePoller.spec.md),
[UseControlled.spec.md](src/foundation/state/hooks/UseControlled.spec.md),
[PersistentRef.spec.md](src/foundation/storage/PersistentRef.spec.md),
[DeviceClass.spec.md](src/foundation/device/DeviceClass.spec.md).

Breaks:

| Was (`0.0.90`)                                                                                                                                                                                                                                                    | Now                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ApiFailure.type` was `unexpected` for HTTP 429 and every 5xx, and for a 400 or 422 that carried field errors                                                                                                                                                     | `unavailable` for 429 and 5xx; `validation` for a 400 or 422 whose problem body has a non-empty `errors` list or map. Switch on the new types; a check `failure.type === 'unexpected'` no longer matches these                                                                                                                                                                                                                                                   |
| A hand-written "is this retryable" predicate over `failure.code` and `failure.status`                                                                                                                                                                             | `ApiFailureExtensions.isTransient(failure, statuses = DefaultTransientStatuses)`: transport and timeout always, an HTTP status when it is in `statuses`                                                                                                                                                                                                                                                                                                          |
| `client.post(path, { body: someString, json: null })` sent the string as a JSON string literal (`"…"`)                                                                                                                                                            | `json: null` now sends the string unchanged. Wrap it in `JSON.stringify` when a JSON string is wanted; without `json: null` a string body is still encoded as before                                                                                                                                                                                                                                                                                             |
| `FormData`, `Blob`, `ArrayBuffer`, typed arrays, `URLSearchParams` and `ReadableStream` bodies went through the JSON encoder                                                                                                                                      | They pass through as they are, with no JSON `Content-Type`; drop any workaround that set the header or encoded them by hand                                                                                                                                                                                                                                                                                                                                      |
| A `Date` or an object in `query` was written by its default string form                                                                                                                                                                                           | A `Date` is its ISO instant (`toISOString()`); any other object throws a `TypeError` naming the key, so serialise it before the call                                                                                                                                                                                                                                                                                                                             |
| `PollFn = () => unknown`: `stop()` and `pause()` could not cancel a poll in flight                                                                                                                                                                                | `PollFn = (signal: AbortSignal) => unknown`; `stop()` and a manual `pause()` abort the signal and a late answer is dropped. A zero-argument function still compiles and runs; pass `signal` on to `fetch` to cancel the request                                                                                                                                                                                                                                  |
| `usePolling` rebuilt the poller when `intervalMs` changed, so a manual `pause()` or `stop()` was lost                                                                                                                                                             | It calls `poller.setInterval(ms)` and keeps the state                                                                                                                                                                                                                                                                                                                                                                                                            |
| `useMediaQuery(query)` and every hook built on it (`useBreakpointUp` / `useBreakpointBelow`, `useReducedMotion`, `usePointerType`, `useHoverCapability`, `useDisplayMode`) read the browser's answer when the hook ran, so the first client render already had it | `false` in the first client render (and on the server); the browser's answer is read on mount. Pass `{ initialValue }` where the first render needs a real answer. A test that asserts the value right after `mount` awaits one microtask                                                                                                                                                                                                                        |
| `usePersistentState` followed another tab only when its broker was `localStorageStorageBroker` itself (an identity comparison), so a custom or wrapped broker over `localStorage` got no tab sync                                                                 | Tab sync goes through the optional `StorageBroker.subscribe(key, onChange)`: a custom broker over `localStorage` implements it (`onChange` takes no arguments; the hook re-reads through the broker), and removal or `clear()` in another tab returns the hook to `initial`                                                                                                                                                                                      |
| `useControlled`: a controlled value that later became `undefined` kept showing the value it started with; an owner that appeared after setup was ignored                                                                                                          | Ownership follows the value: a defined value owns the state, `undefined` returns it to `default`, and a later owner takes over. A parent bound with `v-model` to a ref that starts `undefined` now sees the control update                                                                                                                                                                                                                                       |
| `DefaultRedactKeys` and `DefaultRedactUrlParams` held fewer names, each matched whole                                                                                                                                                                             | One shared fragment list (`SensitiveNameFragments`: token, secret, password, authorization, apikey, cookie, credential, session, otp, signature, ticket): a name containing a fragment is masked after lowercasing and dropping `-` and `_`, so `X-Session-Id`, `accessToken` and `api_key` are masked. A custom `redactKeys` entry that is not a fragment still matches the whole name. A log or report field you read back by one of these names is now masked |

New:

| Area                                        | Additions                                                                                                                                                                                                                                                                    |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `foundation/http`                           | `response: 'optionalJson'` (an empty body is `null`, `decode` skipped); a per-request `envelope`; `optionalEnvelope` (unwraps `data` when present, else the value as it is); `ApiFailureExtensions.isTransient`; `ApiFailureFactory` maps 429, 5xx and field errors as above |
| `foundation/net`                            | Poller options `until(result)`, `deadlineMs` with `onDeadline`, `backoff` (a `RetryPolicy`; the gap never drops below `intervalMs`), and `Poller.setInterval(ms)`                                                                                                            |
| `foundation/async`                          | `useAbortableResource(source, load(source, signal))` returns `{ value, failure, pending, reload }`: loads at once and on a source change, latest wins, aborts on scope disposal                                                                                              |
| `foundation/storage`, `foundation/channels` | `StorageBroker.subscribe`; the `decode` option on `usePersistentState` and `useBroadcastState`; `decodeStored` (the shared core, also behind `createPersistentRef`)                                                                                                          |
| `foundation/device`                         | `{ initialValue }` on `useMediaQuery`, `useBreakpointUp`, `useBreakpointBelow` and `useReducedMotion`                                                                                                                                                                        |
| `foundation/virtualization`                 | `useLoadMore`: a cancelled first read is retried, and a throwing `source` becomes that read's failure (the thrown value goes to `onFailure`) instead of an unhandled rejection                                                                                               |

## 0.0.89 — GitHub Packages

The package moved from npmjs to GitHub Packages as `@wod-sdk-beta/fe` (GitHub accepts only the owning org as the
scope). Replace `@wod-beta/fe` with `@wod-sdk-beta/fe` in `package.json`, every import, stylesheet and Tailwind
`@source` path; every subpath stays the same. Add the scope mapping and a `read:packages` token to the consumer's
`.npmrc`: `@wod-sdk-beta:registry=https://npm.pkg.github.com` and
`//npm.pkg.github.com/:_authToken=${WOD_PACKAGES_TOKEN}`. There is no API change.

## 0.0.88 — WoD rename

Install `@wod-sdk-beta/fe`, remove `@wow-two-beta/fe` and replace the specifier prefix in every import, stylesheet and
Tailwind `@source` path; every subpath stays the same. Values saved under the old storage keys are not read.

| Was (`0.0.87`)                                                                | Now                                                                         |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Package `@wow-two-beta/fe`                                                    | `@wod-sdk-beta/fe`                                                          |
| `wowTwoEnvelope` (`foundation/http`)                                          | `wodEnvelope`                                                               |
| `AppFrame` `collapseStorageKey` default `wow-two.app-frame.sidebar-collapsed` | `wod.app-frame.sidebar-collapsed`; pass the old key to keep the saved state |
| `EmojiRecentsKey` value `wow-two-beta.emoji.recents`                          | `wod-beta.emoji.recents`                                                    |
| BFF session sync channel default `wow-two.auth.bff`                           | `wod.auth.bff`                                                              |
| Sync channel `storage` fallback key prefix default `wow-two.sync`             | `wod.sync`                                                                  |
| IndexedDB probe database `__wow-two-idb-probe__`                              | `__wod-idb-probe__`                                                         |
| `WorkerMessageChannel` value `@wow-two-beta/worker-rpc`                       | `@wod-beta/worker-rpc`                                                      |
| `WorkerTransferMarker` description `@wow-two-beta/worker-transfer`            | `@wod-beta/worker-transfer`                                                 |
| Standard Schema vendor `wow-two-beta` (`ValidationVendor`, forms engine)      | `wod-beta`                                                                  |
| Every `wow-two.*` injection-key description                                   | `wod.*`                                                                     |
| Default theme id `wow`, name `WoW` and class `theme-wow`                      | `wod`, `WoD` and `theme-wod`; a saved `wow` theme id no longer resolves     |
| Color-mode storage key `wow-color-mode` (`ColorModeStorageKey`)               | `wod-color-mode`; your own inline pre-paint script must use the new key     |

## Next release — balanced pill icons, palette steps and styles

New in `foundation/formatters`: `StringExtensions.toLowerCase` (trimmed, lowercased, `undefined` when blank).

Breaks:

| Was (`0.0.81`)                                                                                                                                                                                        | Now                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An `InertPill` with a leading icon took a tighter start padding (`ps-1` · `ps-1.5` · `ps-2`); a caller's `px-*` widened only the text side                                                            | Padding is symmetric per size and the icon pulls back 1.5 px to its glyph's ink; a caller's `px-*` widens both sides, so drop any `ps-*` workaround                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `inertPillVariants({ hasLeading })`                                                                                                                                                                   | The `hasLeading` axis is removed from `inertPillVariants` and `InertPillVariants`; drop the option                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `Badge` · `BadgeProps` (`presentation/display/badge`)                                                                                                                                                 | `InertPill` · `InertPillProps` (`presentation/display/inertPill`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `badgeVariants` · `BadgeVariants` · `BadgeVariant` · `BadgeBorderStyle`                                                                                                                               | `inertPillVariants` · `InertPillVariants` · `InertPillVariant` · `InertPillBorderStyle`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `data-badge-leading` · `data-badge-label`                                                                                                                                                             | `data-pill-leading` · `data-pill-label`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ChipSelect` · `ChipSelectProps` · `ChipSelectOption` · `ChipSelectOptionHint` (`presentation/forms/chipSelect`)                                                                                      | `PillSelect` · `PillSelectProps` · `PillSelectOption` · `PillSelectOptionHint` (`presentation/forms/pillSelect`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ChipSelectChip` · `ChipSelectHint` (internal parts)                                                                                                                                                  | `PillSelectPill` · `PillSelectHint`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `data-chip-select*` attributes (`data-chip-select-chip`, `-chips`, `-more`, `-hint*`, …)                                                                                                              | `data-pill-select*` (`data-pill-select-pill`, `-pills`, `-more`, `-hint*`, …)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Locale keys `ChipSelect.anyLabel` · `ChipSelect.selectedLabel` · `ChipSelect.moreLabel` · `ChipSelect.hintCountLabel`                                                                                 | `PillSelect.anyLabel` · `PillSelect.selectedLabel` · `PillSelect.moreLabel` · `PillSelect.hintCountLabel`; a `LocaleProvider` override under the old keys stops applying                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| The `hint` slot's `surface` value `'chip'`                                                                                                                                                            | `'pill'`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Arbitrary `bg-black/N` · `bg-white/N` tints over media, and the unreleased fixed steps (`--color-shade` and `--color-tint` at 20 · 40 · 60 · 80)                                                      | The palette steps in `@theme inline`: `--color-frost-{0,5,10,…,95,100}` (white) and `--color-shade-{0,5,10,…,95,100}` (black), 21 steps each, every 5 from 0 to 100, as `bg-frost-20`, `border-frost-40`, `from-shade-80`, `text-frost-80`. Each step is `color-mix(in srgb, <base> N%, transparent)`: `0` is fully transparent, `100` the opaque base. The base is a knob, `--frost-color` (default `#fff`) and `--shade-color` (default `#000`), any CSS colour; set on `:root` or on any subtree it re-tints every step below it (`:root { --frost-color: rgb(255 240 220); }`)                                                                               |
| `bg-tint-N` · `border-tint-N` · `text-tint-N` and every other `*-tint-N` utility (`from` · `via` · `to` · `ring` · `outline` · `divide` · `fill` · `stroke` · `shadow`), the `--color-tint` variables | `*-frost-N`, `--color-frost-N`: the palette word `tint` is gone, white is `frost`. `shade-N` keeps its name and, at the default base, its values                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| A hand-built wash and edge over media, such as `bg-black/40 bg-white/20 border border-white/40 text-white`                                                                                            | The `@utility` styles `surface-frost` (a light fill and a 1px edge, white text) and `surface-tint` (a light wash and edge over a dark shade, white text) in `index.css`; neither blurs, each stands on its own, any element takes it, and `border-dashed` still applies. Apps tune them as any CSS colour on `:root` or a subtree, not by class overrides: `--frost-fill` (default `frost-20`) · `--frost-edge` (`frost-40`) · `--frost-text` (`#fff`) · `--tint-shade` (`shade-40`) · `--tint-wash` (`frost-20`) · `--tint-edge` (`frost-40`) · `--tint-text` (`#fff`). The defaults are palette steps, so `--frost-color` and `--shade-color` re-tint them too |
| `InertPill` `glass`: `bg-black/60 text-white backdrop-blur-md`, a border only with `isOutlined` (`border-white/20`)                                                                                   | `variant="tint"` (`InertPillVariant.Tint`; the key `glass` is gone): `surface-tint`, a white 20% wash and a white 40% 1px border over a black 40% shade, white text, no blur, the border always drawn; a tint pill over an image now matches a frost pill on a dark panel. Drop `isOutlined` and any tint, border or blur class on it, and tune it with the `--tint-*` knobs (`:root { --tint-shade: rgb(0 0 0 / 60%); }`)                                                                                                                                                                                                                                       |
| `InertPill` `glassSuccess`: a border only with `isOutlined`                                                                                                                                           | `border-success/50` always drawn; drop `isOutlined`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| An over-media pill built from `glass` plus a caller's white fill and border classes                                                                                                                   | `variant="frost"` (`InertPillVariant.Frost`): `surface-frost`, a white 20% fill and a white 40% 1px border, white text, no blur, for a pill on an already blurred dark panel; tune it with `--frost-fill` · `--frost-edge` · `--frost-text` instead of fill or border classes                                                                                                                                                                                                                                                                                                                                                                                    |
| `--glass-{blur,saturate}`, the theme's blur custom properties (`Theme.glass.blur` / `.saturate` keep their field names)                                                                               | `--blur` and `--blur-saturate`: set them in an app's `:root` or on a subtree under the new names; the other `--glass-*` knobs keep theirs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `surface-glass` · `surface-glass-side` · `surface-glass-menu` as a blurred pane                                                                                                                       | The three no longer blur and no longer wait on `@supports`: always a translucent themed fill, the opaque card (popover for menus) only under `prefers-reduced-transparency`; they set no border colour, as before, so the edge stays `border` / `border-r` with `border-glass-edge`, and a state's own border (a severity toast's accent) still wins. Add `surface-blur` beside them (`surface-glass surface-blur`) for the old look. `surface-blur` blurs by `--blur` (12px) and `--blur-saturate` (100%); `surface-blur-{xs,sm,md,lg,xl,2xl,3xl}` blur by Tailwind's `--blur-*` scale; all drop under `prefers-reduced-transparency`                           |
| A hand-built backdrop blur on a glass surface, read from the theme's blur properties                                                                                                                  | `surface-blur`; the `glass`, `glass-outline`, `glass-side` and `glass-menu` surface variants, glass `Navbar` · `AppShellHeader` · `AppShellSidebar` · `AppFrame` · `BottomNavMenu`, and the glass `Toast` and `ToastHost` overflow button add it themselves, with the same computed blur as before                                                                                                                                                                                                                                                                                                                                                               |
| A style or blur written as a class string (`'surface-frost'`, `'surface-blur-md'`)                                                                                                                    | New enums in `foundation/styles`: `SurfaceStyle` (`Frost` · `Tint` · `Glass` · `GlassSide` · `GlassMenu`) and `SurfaceBlur` (`Default` · `Xs` · `Sm` · `Md` · `Lg` · `Xl` · `Xxl` · `Xxxl`); read a style by member                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `SurfaceStyle` · `type SurfaceStyle` (`Soft` · `Crisp`) from `foundation/themes`, the finish of a `ThemeSeed`                                                                                         | `SurfaceFinish` (same members and values, `'soft'` · `'crisp'`): `SurfaceStyle` now names the surface styles in `foundation/styles`. `ThemeSeed.surface` keeps its name and values, and so does every serialized theme, `themes.json` included                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `SurfaceVariant` · `surfaceVariants({ variant })` without a style recipe                                                                                                                              | `SurfaceVariant.Tint` (`'tint'`) and `SurfaceVariant.Frost` (`'frost'`) map to `surface-tint` and `surface-frost`; a switch over every `SurfaceVariant` needs the two cases, and no `tone` repaints them                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

## `0.0.72` — load more

New in `foundation/virtualization`: `useLoadMore` (first page, `Show more` gate, then pages by scroll speed; live
inserts, failure episodes, snapshot / restore), `cursorPaging`, `offsetPaging`, `fromTokenPage`, `fromOffsetPage`,
`clampPageSizes`, `DefaultPageSizes`, `LoadMoreState` and the load-more models. New in `presentation/actions`:
`LoadMoreButton` and `NewItemsButton`. Contracts:
[UseLoadMore.spec.md](src/foundation/virtualization/UseLoadMore.spec.md).

Breaks:

| Was (`0.0.71`)                                                                                      | Now                                                                                                                                   |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `useAdaptiveWindow(list, { enabled, … })`                                                           | `isWindowed` replaces `enabled`; it only switches DOM windowing — requests follow `canLoad` alone, so turn `canLoad` off to hold them |
| `useAdaptiveWindow(…)` returned the range (`ComputedRef<{ start, end, paddingStart, paddingEnd }>`) | returns `{ range, columns, viewport, scroller, scrollListTo, anchor }`; read `.range.value`                                           |
| grid rows were `cardWidth / cardAspectRatio` + gap                                                  | rendered grid rows are measured (tallest card + gap); the ratio is the estimate for rows not rendered yet                             |

Deprecated, not removed: `useAdaptiveList` — move to `useLoadMore` + `LoadMoreButton`; it is removed after its last
consumers (fe-events `EventsFeed.vue`, the playground) migrate.

## Next release — notifications overhaul

Measured against `0.0.49`. No import moves. An app that mounts `FeedbackToastHost` and publishes through `notify`
needs no code change; on re-pin it gains Pin on timed toasts, the "Show N more notifications" overflow, the F8
hotkey and an honoured `position`.

What a re-pin changes on screen:

- Pin: every timed toast shows a Pin button (`canPin` defaults to `true`); pinning drops the countdown, unpinning
  restarts it at full length. `:can-pin="false"` on the host, or `canPin: false` on a notice, turns it off.
- Overflow: the stack fits the available height; the rest collapse behind a full-width "Show N more notifications"
  button, which opens them as compact rows. `max` still caps the count.
- Position: `position` is honoured again, so a host passing `bottom-right` moves its stack from the top to the
  bottom; lift it above a bottom bar with `--toast-bottom-offset`.
- Card layout: the card's copy goes through one `ToastContent` column — title, description, running progress,
  actions, then details — with a round Close and an optional Pin beside it; grouped and overflow rows use its compact
  one-row layout. Tests that reached into the old card markup select `[data-toast-summary]` instead.

Breaks:

| Was (`0.0.49`)                                                                                     | Now                                                                                                                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ToastHost` `showProgress`                                                                         | Removed: `timer: ToastTimer.Bar`.                                                                                                                                                                                                                                                                            |
| Toast option `progress: boolean` (deprecated)                                                      | `progress` is a running operation's progress (`NoticeProgress`); a countdown bar is `timer: ToastTimer.Bar`.                                                                                                                                                                                                 |
| `position` accepted but ignored (always top-right)                                                 | Honoured: a `bottom-right` stack moves to the bottom; lift it above a bottom bar with `--toast-bottom-offset`.                                                                                                                                                                                               |
| Region named "Notifications"                                                                       | Named "Notifications (F8)"; select it by `[role="region"][data-toast-position]` (`getByLabel('Notifications')` still matches as a substring).                                                                                                                                                                |
| `PublishedNotice` without a time                                                                   | `publishedAtMs` is required: a hand-built notice adds it, a `toEqual` adds `publishedAtMs: expect.any(Number)`.                                                                                                                                                                                              |
| `NotificationItem`                                                                                 | `NotificationCenterGroupItem`; the old name stays a deprecated alias for one release.                                                                                                                                                                                                                        |
| `close` / `delete` / `select` / `dismiss` emits on `Toast`, `NotificationCenterGroup` and its item | Function props `onClose` / `onDelete` / `onSelect` / `onDismiss`: `@close="…"` still binds and still shows the button; a test reading `wrapper.emitted('close')` reads the prop's calls instead.                                                                                                             |
| A hand-written `FeedbackBus` (a test fake passed as `:bus`)                                        | The interface adds `dismiss`, `clearRetained`, `markRead`, `markNotificationsRead`, `notificationState`, `subscribeNotificationState`, `setToastPause`, `suppresses` and `track`, and `FeedbackToastHost` calls `suppresses` on every notice: build the fake with `createFeedbackBus()`, or add the members. |
| Each `ToastHost` card a `role="status"` live region                                                | Cards carry no role and `aria-live="off"`; the host's two announcers speak. Tests select a card by `[data-toast-id]`.                                                                                                                                                                                        |

New:

| Area                       | Additions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `feedback`                 | `NoticePriority` with `NoticePriorityRank`; notice `priority`, `group`, `compact`, `details`, `historyAction`, `expiresAtMs`, `canPin`, `reminderKey`, `progress`, `publishedAtMs`. Bus `dismiss`, `clearRetained`, `markRead`, `markNotificationsRead`, `notificationState`, `subscribeNotificationState`, `setToastPause`, `suppresses`, `track`, and the optional `remindLater` (set when `reminders` is given). Options `maxRetained` (default 200), `pauseBypass`, `reminders`; `initialRetained` takes `RetainedSeed`. [Spec](src/feedback/FeedbackBus.spec.md) |
| `ToastHost`                | `motion` (`ToastMotion`), `groupMotion` (`ToastGroupMotion`), `moveDuration`, `priorityDurations`, `canPin` (default `true`), `surface` (`ToastSurface`), `hotkey` (default `'F8'`, `false` turns it off), `ToastTimer.CloseRing`; the overflow control, swipe to dismiss on touch, polite and urgent announcements; `--toast-width` (default 20 rem), `--toast-top-offset`, `--toast-bottom-offset`, `--toast-gutter`. [Spec](src/presentation/feedback/toastHost/ToastHost.spec.md)                                                                                 |
| `Toast`                    | `surface`, `progress`, `isPinned`, `detailsOpen` (`v-model:details-open`), `isCompact`, and the `details` slot. [Spec](src/presentation/feedback/toast/Toast.spec.md)                                                                                                                                                                                                                                                                                                                                                                                                 |
| `NotificationCenterGroup`  | Rows show their arrival time and unread mark; the header adds Mark all read, Clear all (`canClear`) and the pop-up pause (`canPause`). [Spec](src/presentation/display/notificationCenterGroup/NotificationCenterGroup.spec.md)                                                                                                                                                                                                                                                                                                                                       |
| `NotificationCenterButton` | The bell: unread badge, hidden while open; marks entries read when the panel closes; shows the pause cue.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

| App copy                                          | SDK                                                   |
| ------------------------------------------------- | ----------------------------------------------------- |
| A sticky loading toast republished by hand        | `bus.track(work, { running, success, failure })`      |
| A shell CSS override for glass toasts             | `<FeedbackToastHost :surface="ToastSurface.Glass" />` |
| A class pile offsetting the stack under a top bar | `--toast-top-offset` on the host                      |

## 0.0.42 — session picture, tab-scoped storage

No import moves and no renamed props. `BffPerson` gains a required `picture`, so code that builds one by hand (test
fixtures) adds `picture: null`; `AccountMenu`'s `avatarSrc` widens to `string | null`.

| Area                 | Change                                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `auth`               | `BffPerson.picture`: the BFF session's `person.picture` link, or `null`; blank or non-text reads as `null`. `useBffAuth().person?.picture` reads it. [Spec](src/auth/BffStrategy.spec.md)                          |
| `AccountMenu`        | `avatarSrc` takes `null` as no picture, and shows a picture without a `name` too; a failed picture falls back to the initials, else the person glyph. [Spec](src/presentation/nav/accountMenu/AccountMenu.spec.md) |
| `foundation/storage` | `sessionStorageStorageBroker`: the `localStorageStorageBroker` contract over the tab's `sessionStorage` — JSON, SSR-safe, every failure a miss, nothing synced across tabs.                                        |

| App copy                                                                      | SDK                                                                      |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `...(picture ? { avatarSrc: picture } : {})` over an app-read session picture | `:avatar-src="bff.person?.picture"`                                      |
| An app `sessionStorageBroker` mirroring `localStorageStorageBroker`           | `sessionStorageStorageBroker` from `@wow-two-beta/fe/foundation/storage` |

## 0.0.36 — one file per module

No import moves, no renamed props and no API change: every entry exports the same names, and the package and
component stylesheets compile to the same CSS.

| Area    | Change                                                                                                                                                                                                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dist/` | One JavaScript file per source module, mirroring `src/`, replaces the shared `dist/chunks/`. A light component no longer imports `temporal-polyfill` or `bignumber.js` because a sibling in its chunk used them; an app's bundler keeps each dependency with the modules that use it. |

Wheelhouse's entry chunk dropped `temporal-polyfill` and fell from 521 kB to 365 kB, below Vite's 500 kB warning, with
no config change. `bignumber.js` stays wherever a module really reaches `ExactNumber`, such as `foundation/http`'s
field-error parsing through the validator messages.

## 0.0.35 — shared persistent refs

No import moves and no renamed props.

| Area                 | Change                                                                                                                                                                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `foundation/storage` | `createPersistentRef(key, initial, { decode?, broker?, syncTabs? })`: one module-scope ref over the broker, shared by every reader; `decode` rejects a stored shape to `initial`; a changed assignment writes through; tab sync over `localStorage`. [Spec](src/foundation/storage/PersistentRef.spec.md) |

| App copy                                                                                                              | SDK                                             |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| A module `ref(read(localStorage.getItem(key)))` plus `watch(value, (next) => localStorage.setItem(key, write(next)))` | `createPersistentRef(key, initial, { decode })` |

The broker stores JSON: a raw string written by hand-rolled code (`setItem(key, 'rows')`) reads as `initial`.
Re-encode such keys once, before the refs are created.

## 0.0.34 — status badges, rows field, refresh button, card link, selectable rows, time sparkline

No import moves and no renamed props. `Sparkline`'s `data` turns optional; `TypedConfirmModal`'s `expected` turns
optional. Everything else is new; apps delete their copies when they adopt it.

| Area                | Change                                                                                                                                                                                                                                                                                                                                             |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Badge`             | A `leading` icon slot, `detail` (prop and slot) after the label, `isOutlined` (the tint's border), `borderStyle` (`solid` · `dashed` · `dotted`), `isSpinning` (the icon turns, still under reduced motion), and the `surface` and `quiet` variants. A plain label renders as before. [Spec](src/presentation/display/inertPill/InertPill.spec.md) |
| `RefreshButton`     | `presentation/actions`: a neutral `Button` preset with the refresh icon; `isRefreshing` (from `useRefresh`) swaps the icon for the spinner and swallows clicks; `isIconOnly` squares it and names it by `label`. [Spec](src/presentation/actions/refreshButton/RefreshButton.spec.md)                                                              |
| `RowsField`         | `presentation/forms`: a list of records as rows of cells — headings, a remove control per row, the list's refusals, an add control; stacked blocks below `sm`. Engine-free: a `cell` slot, `rows` from `useFieldArray`, `@add` / `@remove`. [Spec](src/presentation/forms/rowsField/RowsField.spec.md)                                             |
| `CardLink`          | `presentation/display`: the card's one link stretched over its `Card`; `asChild` merges onto a `RouterLink`. The `Card` turns `relative` and draws the focus ring. [Spec](src/presentation/display/card/CardLink.spec.md)                                                                                                                          |
| `ListGroupItem`     | `description` (a second line), `isSelected` (`aria-current` and the soft brand fill) and `onSelect` / `@select`, which makes the row a full-width button. [Spec](src/presentation/display/listGroup/ListGroupItem.spec.md)                                                                                                                         |
| `Sparkline`         | `points` (`{ at, value }` placed by time inside `since` / `until`), `thresholds` (`{ value, tone? }` dashed lines) and non-scaling strokes, so `class="w-full"` keeps hairlines. [Spec](src/presentation/display/sparkline/Sparkline.spec.md)                                                                                                      |
| `TypedConfirmModal` | `expected` is optional — without it the dialog is a plain, awaited confirm; `canConfirm` gates Confirm (a required reason); a `confirm-icon` slot. [Spec](src/presentation/overlays/typedConfirmModal/TypedConfirmModal.spec.md)                                                                                                                   |
| `router`            | `useListDetailRoute(keys)`: a list-detail selection in query keys — `isDetailOpen`, `read`, `select` (push on open, replace on switch, `null` removes) and `back` (steps back when the list is the previous entry). [ListDetailLayout spec](src/presentation/layout/listDetailLayout/ListDetailLayout.spec.md)                                     |
| `foundation/device` | `useBreakpointUp(scale, key)` and `useBreakpointBelow(scale, key)`: one media query for "at least" or "narrower than" a breakpoint; below is `true` until mounted.                                                                                                                                                                                 |

New message keys: `RefreshButton.label` (`Refresh`), `RowsField.addLabel` (`Add row`) and `RowsField.removeLabel`
(`Remove row {row}`).

| App copy                                                                                            | SDK                                                                                                   |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Wheelhouse `StatusPill` markup (icon, label, `[data-detail]`, tone classes)                         | `<Badge :variant is-outlined :detail :is-spinning><template #leading>…</template>{{ label }}</Badge>` |
| Wheelhouse `RefreshButton` (`refreshing`, `iconOnly`, `@refresh`)                                   | `RefreshButton` (`isRefreshing`, `isIconOnly`, `@click`)                                              |
| Wheelhouse `RowsField`                                                                              | `RowsField` with a `cell` slot over `useFieldArray`                                                   |
| Wheelhouse `useListDetailRoute`                                                                     | `useListDetailRoute` from `@wow-two-beta/fe/router`                                                   |
| `after:absolute after:inset-0` link + `has-[a[data-card-link]:focus-visible]:outline-*` on the card | `<Card><CardLink as-child><RouterLink …></CardLink></Card>`                                           |
| A `button` row with `aria-current` and a second `Text` line                                         | `<ListGroupItem :is-selected :description @select>`                                                   |
| A hand-drawn SVG polyline over a time window with dashed levels                                     | `<Sparkline :points :since :until :thresholds class="w-full">`                                        |
| A `Modal` with Cancel and a busy action beside a `TypedConfirmModal`                                | One `TypedConfirmModal`, `expected` only where the target needs it                                    |
| `computed(() => breakpoint.value === null \|\| breakpoint.value === 'sm')`                          | `useBreakpointBelow(TailwindBreakpoints, 'md')`                                                       |

## 0.0.33 — schema decoders, failure reasons, typed confirmation

No import moves and no renamed props. Everything here is new; apps delete their copies when they adopt it.

| Area                    | Change                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `foundation/http`       | `ApiDecoderExtensions.fromSchema(schema, { onIssues? })`: any Standard Schema (the SDK validators, zod, valibot) as an `ApiDecoder`; a rejected payload is a `protocol` failure, its issues reach `onIssues` only. An asynchronous schema throws. [Spec](src/foundation/http/ApiDecoderExtensions.spec.md)                                                                                                                                    |
| `foundation/http`       | `ProblemDetailsExtensions.of(failure)` and `.text(problem, options)`: the first field message (`errors` array or map), else `detail`, else `title`, without control or bidi characters, trimmed, at most `maxLength` (300); `labels`, `strip` and `fields: false` tune it. `ApiFailureExtensions.reason(failure, { fallback })` adds the fallback and the failure's own message. [Spec](src/foundation/http/ProblemDetailsExtensions.spec.md) |
| `presentation/forms`    | `TypedConfirmField`: a required field whose label shows the expected ID as code; `v-model` is the typed text for the API's `confirm`; exact match only; the mismatch error waits for blur; no autocorrect or autocapitalize. `useTypedConfirmation(expected, { isNeeded })` holds `typed`, `isConfirmed` and `confirm`, and clears on a new target. [Spec](src/presentation/forms/typedConfirmField/TypedConfirmField.spec.md)                |
| `presentation/overlays` | `TypedConfirmModal`: an `AlertModal` (a sheet on phones) around `TypedConfirmField`; Confirm and Enter wait for the exact ID; `onConfirm(typed)` is awaited, a throw, rejection or failed `Result` keeps it open and emits `error`; `error` shows the refusal. [Spec](src/presentation/overlays/typedConfirmModal/TypedConfirmModal.spec.md)                                                                                                  |

New message keys: `TypedConfirmField.label` (`Type {expected} to confirm`), `TypedConfirmField.mismatchError`
(`Type {expected} exactly as shown.`), `TypedConfirmField.matchedLabel` (`The text matches.`),
`TypedConfirmModal.confirmLabel` (`Confirm`) and `TypedConfirmModal.cancelLabel` (`Cancel`).

| App copy                                                                                                     | SDK                                                                                                 |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `DecoderExtensions.from(schema)`, Wheelhouse `decoder(schema)` in `integration/common/client.ts`             | `ApiDecoderExtensions.fromSchema(schema)`                                                           |
| `FailureMessages.describe(failure, fallback)`, `problemText`, `fieldText`, `messageOf`                       | `ApiFailureExtensions.reason(failure, { fallback })`                                                |
| `FailureMessages.describe(failure, fallback, labels)`                                                        | `ApiFailureExtensions.reason(failure, { fallback, labels })`                                        |
| Wheelhouse `failureReason(error)`                                                                            | `ApiFailureExtensions.reason(error, { strip: /^Deployment (?:rejected\|step failed): / })`          |
| `typed` ref, `typed === target` and `<Field label="Type X to confirm"><TextInput v-model="typed" /></Field>` | `useTypedConfirmation(() => target)` and `<TypedConfirmField v-model="typed" :expected="target" />` |
| An `AlertModal` holding only that field, Cancel and the action                                               | `<TypedConfirmModal :expected="target" @confirm="(confirm) => run({ target, confirm })" />`         |

Keep product copy in the app: a connection hint for `unavailable` or `timeout`, sign-in wording per status, and
ListingShelf's per-status catalog wording sit around `reason`, not inside it.

## 0.0.32 — glass phone bar

No import moves and no renamed props. `BottomNavMenu` keeps its look by default.

| Area                | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BottomNavMenu`     | Takes `variant` (`solid` · `glass` · `transparent`), the `NavbarVariant` scale of the other frame surfaces. `solid` (default) is the page background under a `--color-border` top border, as before. `glass` paints `surface-glass` at the theme's `--glass-fill`, its top border in `--glass-edge` and `shadow-(--glass-bottom-shadow)`; it is the solid card where blur is unsupported and under `prefers-reduced-transparency`. Every variant keeps the safe-area padding. A `surface-glass` class beside the solid default loses its fill to `bg-background`, so set `variant`. [Spec](src/presentation/nav/bottomNavMenu/BottomNavMenu.spec.md) |
| `foundation/themes` | `ThemeGlassTokens.bottomShadow`, emitted as `--glass-bottom-shadow` and ending in the highlight like the other shadows: the bottom bar's shadow, cast upward (a negative y offset) because the page sits above it. Unset, none. `ocharo` sets its chrome shadow mirrored upward, `0 -10px 30px` light and `0 -12px 32px` dark. [THEMES.md](../../../THEMES.md#glass-strength)                                                                                                                                                                                                                                                                        |
| `styles.css`        | Registers `--glass-bottom-shadow` (initial: no shadow), for `shadow-(--glass-bottom-shadow)` on an app's own bar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

Move an app's phone bar onto the variant. Drop `surface-glass!` or `surface-glass`, `border-t`, `border-glass-edge` and
`pb-[env(safe-area-inset-bottom)]`: the bar carries them. Keep the app's placement classes.

| App copy                                                                                                                | SDK                                                          |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `<BottomNavMenu class="surface-glass! z-sticky border-t border-glass-edge pb-[env(safe-area-inset-bottom)] md:hidden">` | `<BottomNavMenu variant="glass" class="z-sticky md:hidden">` |

## 0.0.31 — glass strength, menu link rows, account menu width

No import moves and no renamed props. Default themes look unchanged; the `ocharo` theme gains its frame glass.

| Area                  | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `foundation/themes`   | `Theme.glass` (`ThemeGlass`, `ThemeGlassTokens`): a theme's glass strength per mode — `fill`, `sideFill`, `menuFill`, `blur`, `saturate`, `edge`, `highlight`, `shadow`, `menuShadow` — emitted into its blocks as `--glass-fill`, `--glass-side-fill`, `--glass-menu-fill`, `--glass-blur`, `--glass-saturate`, `--glass-edge`, `--glass-highlight`, `--glass-shadow` and `--glass-menu-shadow`; both shadows end in the highlight. `ocharo` sets the approved frame values.                    |
| `styles.css`          | The materials `surface-glass` (top bar, bottom bar, cards), `surface-glass-side` and `surface-glass-menu`: solid card (popover for menus), then the translucent fill and backdrop blur where the browser blurs, solid again under `prefers-reduced-transparency`. `border-glass-edge`, `shadow-(--glass-shadow)` and `shadow-(--glass-menu-shadow)` take the edge and shadows. Unset, every property keeps the SDK glass. [THEMES.md](../../../THEMES.md#glass-strength)                         |
| `foundation/styles`   | `SurfaceVariant` adds `glass-side` and `glass-menu` (the menu material with the edge and menu shadow). `glass` and `glass-outline` read `--glass-fill` (unset, the popover at 70%), `--glass-blur` and `--glass-saturate`. A switch over every `SurfaceVariant` needs the two new cases.                                                                                                                                                                                                         |
| `presentation/layout` | `AppShellSidebar` takes `variant` (`solid` · `glass` · `transparent`); a glass sidebar's phone drawer takes `glass-menu`. The `glass` variant of `Navbar` and `AppShellHeader` paints `surface-glass` with `border-glass-edge` and `shadow-(--glass-shadow)`. [Sidebar spec](src/presentation/layout/appShell/AppShellSidebar.spec.md)                                                                                                                                                           |
| `presentation/nav`    | `MenuItem` takes `href`, `target`, `rel`, `asChild` and `newTabLabel`: `href` renders an `<a role="menuitem">`, `rel` defaults to `noopener noreferrer` for an absolute URL or `_blank`, a `_blank` link adds a hidden new-tab label, and `asChild` makes a router `AppLink` the row. Enter and Space click a link row once; it emits `select` and closes the menu, a router-prevented click included. Its exposed `el` is now `HTMLElement`. [Spec](src/presentation/nav/menu/MenuItem.spec.md) |
| `AccountMenu`         | The panel no longer scrolls sideways: it spans the surface's inline padding, so a separator's bleed stays inside it. The menu keeps its width. Drop an app's `overflow-x-hidden` on `panelClass`. `variant="glass-menu"` paints the surface; `panelClass` reaches only the scrolling panel inside it.                                                                                                                                                                                            |

New message key: `MenuItem.newTabLabel` (`(opens in a new tab)`).

Replace an app's copied frame glass: delete the `--oc-glass*` and `--oc-menu-shadow` properties and the `oc-glass`,
`oc-glass-side` and `oc-glass-menu` utilities, apply `theme-ocharo`, and move each use:

| App copy                                                                                       | SDK                                                                              |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `AppShellHeader class="oc-glass border-b border-(--oc-glass-edge) shadow-(--oc-glass-shadow)"` | `AppShellHeader variant="glass"`                                                 |
| `AppShellSidebar class="oc-glass-side border-e border-(--oc-glass-edge)"`                      | `AppShellSidebar variant="glass"`                                                |
| `panel-class="oc-glass-menu border-(--oc-glass-edge) shadow-(--oc-menu-shadow)"`               | `variant="glass-menu"`                                                           |
| `oc-glass` · `oc-glass-side` · `oc-glass-menu` on app markup                                   | `surface-glass` · `surface-glass-side` · `surface-glass-menu`                    |
| `border-(--oc-glass-edge)` · `shadow-(--oc-glass-shadow)` · `shadow-(--oc-menu-shadow)`        | `border-glass-edge` · `shadow-(--glass-shadow)` · `shadow-(--glass-menu-shadow)` |

```vue
<AccountMenu variant="glass-menu" :name="user.displayName" @sign-out="logout">
  <template #items>
    <MenuItem as-child><AppLink to="/settings">Settings</AppLink></MenuItem>
    <MenuItem :href="account.url" target="_blank">Ocharo account</MenuItem>
  </template>
</AccountMenu>
```

## 0.0.28 — account menu, build env for config

No import moves and no renamed props. The `foundation/config` row changes a signature; wire it as shown below.

| Area                | Change                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `foundation/config` | `importMetaEnvSource(env)` takes the app's `import.meta.env`: a bundler inlines it only in the app's own modules, so the old no-argument call returned `{}` in every consumer build and in vitest. `defineConfig` options take `env`; `defaultSources(env?)` reads `window.__APP_CONFIG__` alone without it. Values copy as strings into a frozen snapshot. New type `ConfigEnv`.                 |
| `presentation/nav`  | `AccountMenu` + `AccountMenuLocale` · `AccountMenuOrganization` · `AccountMenuVersion`: the avatar menu that ends the top bar — identity, organization switcher, an `items` slot, `System` / `Light` / `Dark` on the nearest `ColorModeProvider`, language, read-only service versions, and sign out last when `@sign-out` is bound. [Spec](src/presentation/nav/accountMenu/AccountMenu.spec.md) |

```ts
const config = defineConfig({ API_URL: url() }, { prefix: 'VITE_', env: import.meta.env });
const sources = [windowConfigSource(), importMetaEnvSource(import.meta.env)];
```

New message keys: `AccountMenu.menuLabel` (`Account`), `.triggerLabel` (`Account menu for {name}`, with the `name`
variable), `.anonymousTriggerLabel` (`Account menu`), `.appearanceLabel` (`Appearance`), `.systemModeLabel`
(`System`), `.lightModeLabel` (`Light`), `.darkModeLabel` (`Dark`), `.languageLabel` (`Language`),
`.organizationLabel` (`Organization`), `.versionsLabel` (`Versions`) and `.signOutLabel` (`Sign out`).

Replace an app-local account menu with it: keep the app's session, organization navigation and locale switch in the
handlers, and pass names, organizations, languages and versions already translated.

```vue
<AccountMenu
  :name="user.displayName"
  :description="user.email"
  :organizations="memberships"
  v-model:organization="organizationId"
  :locales="languages"
  v-model:locale="uiLocale"
  :versions="[
    { label: 'Desk', version: appVersion },
    { label: 'API', version: api.version, commit: api.commit },
  ]"
  :is-busy="session.isBusy"
  @sign-out="logout"
>
  <template #items><MenuItem @select="openSettings">Account settings</MenuItem></template>
</AccountMenu>
```

## 0.0.27 — scrollbars on touch, opt-in auto-hide

No import moves and no renamed props.

| Area                    | Change                                                                                                                                                                                                                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `styles.css`            | The themed scrollbar draws on every device, touch included, and stays visible; a styled bar takes its own track width beside the content. Fading the thumb while idle is opt-in: `class="scrollbar-auto-hide"` shows it again on hover and while the element carries `data-scrolling`. |
| `presentation/layout`   | `AppShellMain`, `ScrollArea` and `VirtualScrollArea` take `hasAutoHideScrollbar` and set `data-scrolling` while their content scrolls; `AppShellMain` reserves the bar with `scrollbar-gutter: stable`.                                                                                |
| `foundation/primitives` | `ScrollViewport` takes `hasAutoHideScrollbar` and reserves the bar with `scrollbar-gutter: stable`.                                                                                                                                                                                    |
| `foundation/dom`        | `useScrollActivity(target)` sets `data-scrolling` on a plain element while it scrolls, so its auto-hidden thumb returns on touch.                                                                                                                                                      |

## 0.0.26 — themed scrollbars

No import moves and no renamed props.

| Area         | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `styles.css` | Every scroll container draws a slim themed scrollbar with a rounded, inset thumb (`--color-border-strong`, hover `--color-muted-foreground`), on fine pointers only in this release. Firefox draws a thin bar in the same colours. Opt one element out with `class="scrollbar-native"`; tune a subtree with `--scrollbar-size`, `--scrollbar-inset`, `--scrollbar-track`, `--scrollbar-thumb` and `--scrollbar-thumb-hover`. The rules sit in `@layer base`, so an app's own scrollbar CSS wins. |

## 0.0.25 — copy fallback and failure state

No import moves and no renamed props.

| Area                   | Change                                                                                                                                                                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CopyButton`           | A copy the Clipboard API cannot complete retries through `document.execCommand('copy')`. A failure sets `data-error="true"`, shows the X icon, emits `error` and announces `failedAriaLabel`, then resets after `resetAfter`.                                       |
| `foundation/clipboard` | `useClipboard({ legacyFallback })` (default `true`) retries through the legacy path; `copy(text, anchor?)` keeps that path inside the anchor's dialog; `error` resets after `resetAfter` like `copied`. `ClipboardCopyOptions.anchor` does the same for `copyText`. |

## 0.0.24 — tooltip layer

No import moves and no renamed props.

| Area      | Change                                                                                                                                                                             |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tooltip` | The `z-tooltip` layer (100) moved onto the positioned floating root, so a tooltip shows above sticky bars, menus, popovers and modals; the body inside sets no z-index of its own. |

## 0.0.23 — app switcher, toast landmark, password labels, session expiry

No import moves and no renamed props. The session-expiry rows change behavior; wire them as shown below.

| Area               | Change                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`             | Session expiry: a signed-in session's first current 401, or `bridge.expire(reason)`, expires it once — anonymous, `scope` invalidated, then `bridge.subscribeExpired(({ returnUrl, error }) => …)`. Later 401s while signed out are swallowed. A bare bridge (no `AuthProvider`) now settles itself anonymous on that 401. `createAuthBridge({ getReturnUrl })` overrides the browser location. |
| `foundation/http`  | The 401 whose `onUnauthorized` ended its session resolves `cancelled`, like every other request of that session.                                                                                                                                                                                                                                                                                |
| `feedback`         | `feedbackQueryErrors` never toasts a 401. `feedbackSessionExpiry(bus?, notice?)` publishes one neutral `SessionExpiredNotice` (`Signed out — sign in again`, id `session-expired`).                                                                                                                                                                                                             |
| `router`           | `signInRedirect(router, loginPath = '/login')` replaces the route with `{loginPath}?returnTo=…` from the router's own location; restore with `useReturnTo()`.                                                                                                                                                                                                                                   |
| `presentation/nav` | `AppSwitcherMenu` + `AppSwitcherKind` + `AppSwitcherItem`: one trigger naming the current app; a popover from `md`, a full-screen dialog below it; app tiles, new-tab sites, HTTPS-only hrefs. [Spec](src/presentation/nav/appSwitcherMenu/AppSwitcherMenu.spec.md)                                                                                                                             |
| `ToastHost`        | The stack is a `role="region"` landmark named `ToastHost.notifications`. Drop any local patch that added the role.                                                                                                                                                                                                                                                                              |
| `PasswordInput`    | `revealLabel` / `concealLabel` name the visibility toggle; omitted, they resolve `PasswordInput.revealLabel` (`Show password`) and `PasswordInput.concealLabel` (`Hide password`) through `LocaleProvider`.                                                                                                                                                                                     |

New message keys: `AppSwitcherMenu.title` (`Apps`), `.sitesLabel` (`Sites`), `.closeLabel` (`Close`),
`.newTabLabel` (`(opens in a new tab)`), `.triggerLabel` (`{app} — switch app`) and the two `PasswordInput` keys.

```ts
const bridge = createAuthBridge<User>({ getIdentity: (user) => user.id });
const http = createApiClient({ scope: bridge.scope, onUnauthorized: bridge.onUnauthorized });
const queries = createQueryClient({ scope: bridge.scope, onError: feedbackQueryErrors() });
bridge.subscribeExpired(feedbackSessionExpiry());
bridge.subscribeExpired(signInRedirect(router));
```

```vue
<AppSwitcherMenu :items="apps" current="desk" subtitle="Ocharo" @select="track">
  <template #mark><span class="brand-mark" aria-hidden="true">O</span></template>
</AppSwitcherMenu>
```

## 0.0.18 — renamed to `@wow-two-beta/fe`

- Install `@wow-two-beta/fe` and remove `@wow-two-beta/ui-vue`; npm marks the old name deprecated at `0.0.17`.
- Replace the `@wow-two-beta/ui-vue` specifier prefix with `@wow-two-beta/fe` in every import, stylesheet and
  Tailwind `@source` path; every subpath (`/presentation/nav`, `/styles.css`, `/themes.css`, …) stays the same.
- The rename changes no API. `0.0.18` was published by hand; CI releases from `0.0.19` under `fe-v*` tags.
- The source moved to `engineering/codebase/wow-two-sdk-beta-fe/` in the `wow-two-sdk-beta.fe` repository.

## 0.0.8 – 0.0.22 releases

Each release is additive unless its row says otherwise; the gap-close batch below details `0.0.8` – `0.0.11`.

| Version  | Consumer-facing change                                                                                                                                                                                                                                                                                                                                |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0.0.22` | Closed `SelectPicker` triggers carry their label before the first open.                                                                                                                                                                                                                                                                               |
| `0.0.21` | The `ocharo` theme takes the approved palette and backdrop.                                                                                                                                                                                                                                                                                           |
| `0.0.20` | `BottomSheet` and `Drawer` close on outside taps and drags.                                                                                                                                                                                                                                                                                           |
| `0.0.19` | First CI release as `@wow-two-beta/fe`; no API change.                                                                                                                                                                                                                                                                                                |
| `0.0.17` | List-detail refocuses the last activated item; `Navbar` renders as a plain row inside `AppShellHeader`; the shell content column floors at zero; tooltip trigger refs keep their owner.                                                                                                                                                               |
| `0.0.16` | The shared `platform` theme.                                                                                                                                                                                                                                                                                                                          |
| `0.0.15` | `DataRegion` draws component-shaped skeletons on load; failures settle into neutral copy with opt-in retry.                                                                                                                                                                                                                                           |
| `0.0.14` | `ModalContent` `phoneLayout` (`fullscreen` default · `sheet` · `card`); `ListDetailLayout`; `DataTable` stacks rows into labelled cards on phones by default.                                                                                                                                                                                         |
| `0.0.13` | `ModalContent` `size`; retained notifications with toasts anchored top-right; `PageHeader`, `RelativeTime`, `useFormDialogSession`; `useAppQuery` first-load, refreshing and keep-previous states; `AppShell` header heights, glass and gutters; raised menus and popovers; `SelectPicker` `width` / `isFullWidth`; the pre-paint colour-mode script. |
| `0.0.12` | Reusable image-editing and text controls (`domain/imageEditing`).                                                                                                                                                                                                                                                                                     |
| `0.0.11` | Boolean props renamed to `is` / `has` / `can` / `show` (table below).                                                                                                                                                                                                                                                                                 |
| `0.0.10` | Drydock references renamed to Wheelhouse; no API change.                                                                                                                                                                                                                                                                                              |
| `0.0.9`  | `SplashScreen` for first loads.                                                                                                                                                                                                                                                                                                                       |
| `0.0.8`  | The gap-close components, toast timers, shell scrolling, density, skeletons and the glass themes below.                                                                                                                                                                                                                                               |

## 0.0.8 – 0.0.11 gap-close batch

Additive components from the [gap analysis](../../architecture/analysis/vue-sdk-gap-analysis.md); no import moves.

| Area                       | Added                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Menus (`presentation/nav`) | `MenuCheckboxItem`, `MenuRadioGroup` + `MenuRadioItem`, `MenuSub` + `MenuSubTrigger` + `MenuSubContent` — usable in `DropdownMenuContent`, `ContextMenuContent` and `MenubarContent`                                                                                                                                                                                                                                                                                                                                                           |
| App navigation             | `BottomNavMenu` + `BottomNavMenuItem` (mobile bottom bar, `asChild` router links, badges); `SidebarMenu` + `SidebarMenuItem` / `SidebarMenuGroup` / `SidebarMenuSection` (icon rail via `isCollapsed`)                                                                                                                                                                                                                                                                                                                                         |
| Forms                      | `RatingPicker` (whole/half steps, clearable), `RangeSliderInput` (two thumbs, `commit` event), `TimezonePicker` (IANA ids, offset-labelled), `MonthPicker` (`Temporal.PlainYearMonth`), `YearPicker`, `DurationInput` (`Temporal.Duration`, unit segments), `SignatureInput` (pointer-drawn, SVG or PNG data URL), `TransferPicker` (dual list), `TreeSelectPicker` (leaf pick from a tree), `CascaderPicker` (path pick across columns), `ImageCropEditor` (natural-pixel crop, `toDataURL()`), `MentionInput` (`@` suggestions at the caret) |
| Overlays                   | `ConfirmPopover` — inline confirm that awaits a promise from `@confirm`; `LightboxModal` — full-screen image viewer (buttons, arrows, swipe)                                                                                                                                                                                                                                                                                                                                                                                                   |
| Display / feedback         | `TruncatedText`, `CountdownText`, `ErrorBoundary`, `OverflowGroup` (first N items + counted marker), `KanbanBoard` + `KanbanColumn` / `KanbanCard` (drag or Alt+arrows; caller applies `move`)                                                                                                                                                                                                                                                                                                                                                 |
| Layout                     | `StickyLayout` (pinned state), `VirtualScrollArea` (windowed list, `end-reached`), `MasonryLayout`                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Themes                     | `glass-harbor`, `frost`, `bento-deck`, `harbor-frost` (the Wheelhouse directions); `Theme.ambient` → `--theme-ambient`, painted by the `surface-ambient` class; `readableForeground(color)` picks text for a consumer-colored surface                                                                                                                                                                                                                                                                                                          |
| Density                    | `data-density="compact \| comfortable \| spacious"` on any element rescales every spacing utility and the `Button` scale inside it (87.5% / 100% / 112.5%); values in `Density` (`foundation/styles`)                                                                                                                                                                                                                                                                                                                                          |
| `DataTable`                | `selectionMode` + `v-model:selection`, `expanded` slot + `v-model:expanded`, `hasStickyHeader`, `isLoading`                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Loading                    | `SkeletonStateSlot`, `SkeletonStateGroup`, `SkeletonStateText`, the `animation` prop (`pulse` · `shimmer` · `none`) and `useRefresh` (`query`) — values turn into placeholders while labels and layout stay                                                                                                                                                                                                                                                                                                                                    |
| Navigation                 | `Navbar` `orientation` (`horizontal` top bar · `vertical` rail) and `variant` (`solid` · `glass` · `transparent`); `AppShell` `scroll` and `navigation`                                                                                                                                                                                                                                                                                                                                                                                        |
| Canvas                     | `CanvasArea` (`presentation/layout`) — the shared pan-and-zoom plane                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Toasts                     | `ToastHost` `timer` + toast `timer` (`ToastTimer`: `none` · `bar` · `ring` · `seconds`); `durations` per severity (`DefaultToastDurations`); severity glyphs (`showSeverityIcon`, `SeverityIcons` in `foundation/icons`); toast `report` → `ReportAction`; `Toast` `trailing` slot                                                                                                                                                                                                                                                             |
| Reporting                  | `/reporting` — `createReporter` (trail, `wrapFetch`, `trackRouter`, `trackNotices`, `captureClicks`, `captureErrors`, `capture(error).send`), `IncidentReport` schema 1, `httpReportSink` · `memoryReportSink` · `consoleReportSink`; `feedbackQueryErrors(bus, { reporter })`; `FeedbackNotice.report`; `ApiFailure.request`; `redactUrl` (`foundation/logger`)                                                                                                                                                                               |

Boolean props renamed to the `is` / `has` / `can` / `show` vocabulary in `0.0.11`. The old names remain deprecated
aliases, still accepted in `0.0.23`; the new name wins when both are set.

| Component                                                                  | Old → new                                                                                      |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `Modal`, `Drawer`, `Popover`, `BottomSheet`                                | `dismissOnEscape` → `canDismissOnEscape`, `dismissOnOutsideClick` → `canDismissOnOutsideClick` |
| `BottomSheet`                                                              | `dragToDismiss` → `canDragToDismiss`                                                           |
| `ModalContent`, `DrawerContent`                                            | `hideBackdrop` → `showBackdrop` (inverted, default `true`)                                     |
| `MenuItem`, `MenuCheckboxItem`, `MenuRadioItem`, `CommandPaletteModalItem` | `closeOnSelect` → `canCloseOnSelect`                                                           |
| `ComboboxPicker`                                                           | `fillInputOnSelect` → `canFillInputOnSelect`                                                   |
| `TagsInput`                                                                | `allowsDuplicates` → `canAddDuplicates`                                                        |
| `SelectPickerContent`                                                      | `matchWidth` → `hasTriggerWidth`                                                               |
| `ControlGroupField`                                                        | `divided` → `hasDivider`                                                                       |
| `OptionTileGroupField`, `InlineLayout`                                     | `wrap` → `canWrap`                                                                             |
| `DateInput`, `TimeInput`, `DateTimeInput`                                  | `native` → `isNative`                                                                          |
| `Section`                                                                  | `bleed` → `isFullBleed`                                                                        |
| `Navbar`                                                                   | `sticky` → `isSticky`, `bordered` → `hasBorder`                                                |
| `PricingCard`                                                              | `featured` → `isFeatured`                                                                      |
| `Pagination`                                                               | `hideFirstLast` → `showFirstLast` (inverted, default `true`)                                   |
| `FocusScope`                                                               | `loop` → `canLoop`, `trapped` → `isTrapped`, `modal` → `isModal`                               |
| `ScrollViewport`                                                           | `animate` → `isAnimated`                                                                       |
| `AnimatedLayout`                                                           | `enabled` → `isEnabled`                                                                        |
| `AppLink`, `AppNavLink`                                                    | `end` → `isExact`                                                                              |
| `AppErrorBoundary`                                                         | `resetOnNavigate` → `canResetOnNavigate`                                                       |
| `AuthProvider`                                                             | `resolveOnMount` → `canResolveOnMount`                                                         |
| `RouteAnnouncer`                                                           | `skipInitial` → `canAnnounceInitial` (inverted, default `false`)                               |

Kept, as carve-outs of the props convention: controlled roots (`open`, `modelValue`, `editing`, `sidebarOpen`),
native attributes the media and file inputs forward (`autoPlay`, `loop`, `muted`, `multiple`), and the
`RouterLink` / devtools props passed through (`replace`, `viewTransition`, `initialIsOpen`).

Behavioral changes to existing parts:

- `ToastHost` keeps `danger` toasts 8 seconds (`DefaultToastDurations`) while other severities keep `defaultDuration`.
  Pass `durations` to set the table; it replaces the default rather than merging.
- Non-neutral toasts show a severity glyph when given no `icon`; pass `showSeverityIcon: false` to the host or a
  toast for the previous bare card.
- `showProgress` (host) and `progress` (toast) are deprecated for `timer`; they still resolve to the bar in
  `0.0.23`.
- A toast updated in place (`update`, a settled `promise`, a dedup `key`) now renders a description, action or
  icon it gained; the card used to keep the slots it first rendered with.
- A failed `createApiClient` request carries `request` (`method` + URL without its query) on its `ApiFailure`.
- `AppShell` fills the viewport and scrolls only `AppShellMain` (`scroll: 'region'`, the new default), so the header
  and sidebar span the full window beside a classic scrollbar. Pass `scroll="document"` for the old page scrolling.
  `AppShellContent` no longer nests its own scroll container.
- `AppShell` reserves a sidebar column only when an `AppShellSidebar` child is present, or `navigation="vertical"`.
- `Button` `isLoading` keeps the label: the spinner replaces the leading icon, or centers over a transparent label
  when there is none, and the button dims. `loadingText` still replaces the label.
- `NavItem` inside a horizontal `Navbar` sizes to its label instead of filling the row.
- `ModalContent` caps at the viewport and its `ModalBody` scrolls under a fixed header and footer; the overlay
  layer no longer grows past the window.

- Form state flags follow the props convention (`isDisabled`, `isReadOnly`, `isRequired`) on the 30 inputs that
  owned `disabled` / `readonly` / `readOnly` / `required`. The old names remain deprecated aliases, still accepted in
  `0.0.23`; the `is*` name wins when both are set, and both fall back to the surrounding `Field`.
- `DateRangePicker` opened over a saved complete range no longer closes the moment it opens; it closes when a
  pick completes a new range.
- The date family (`DatePicker`, `DateRangePicker`, `CalendarPicker`, `RangeCalendarPicker`) moves its per-day
  predicate to `isDateDisabled`; `isDisabled` is now the boolean. A function passed as `isDisabled` still works as
  the predicate in `0.0.23`.

- A mouse moving over a menu row now focuses it, so pointer and keyboard share one highlight; leaving a row
  returns focus to the menu surface. Touch and pen only activate.
- `MenuItem` gains `closeOnSelect` (default `true`). Inside a submenu, activation and Tab close the whole tree.
- `MenuContextValue` gains `moveFocus`, `navigate`, `focusSurface` and the submenu-tracking members; code that
  builds its own menu context object must add them.
- `DropdownMenuContent` removes its surface once the panel's exit completes, including exits that never
  animate; an immediate open-then-close no longer leaves an empty, focus-trapping surface.
- `DataTable.rowKey(row, index)` now receives the row's data index, not its sorted display index, so keys stay
  stable under sorting; `onRowClick` and the `cell` slot still receive the display index.
- `DataTable` orders cell values with the shared `foundation/selection` comparator: empty cells now sort last when
  descending too, booleans compare as booleans, and `Temporal.Instant` values compare in time.
- `CheckboxInput`, `SwitchInput` and `RadioInput` restore the native box when a controlled owner declines a change.
- `KnobInput`'s fallback accessible name is the localized `KnobInput.label` (`"Knob"`), no longer the component
  name. `IconPicker.icons` and `JsonEditorTreeNode.collapse` / `.expand` are now localizable.

## 0.0.7 full SDK sweep

Published as `0.0.7`. Consumer changes are intentional: the Vue SDK is owned internally,
and no production consumer requires compatibility shims. React is outside this pass.

| Capability        | Consumer change                                                                                                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google Identity   | Call `provideGoogleIdentity(options)` once in an ancestor; descendants call argument-free `useGoogleIdentity()` or render `GoogleSignInButton`. The button no longer owns credentials/client configuration. |
| Auth + requests   | Share an explicitly owned `RequestScope` through the auth bridge, API client and query adapters. Session invalidation cancels old work and rejects stale side effects.                                      |
| HTTP metadata     | Use `client.detailed.get/post/...` for `{ value, status, headers }`; existing body-only methods retain their shape.                                                                                         |
| Exact editing     | `ExactNumberInput` models `ExactNumber                                                                                                                                                                      | null`; draft text commits on Enter/blur, Escape restores, invalid drafts preserve the last committed model. |
| Exact formatting  | `formatExactNumber` supports currency/percent with exact arithmetic. Rounding is explicit; currency names are unsupported.                                                                                  |
| Config JSON       | Replace unchecked `json<T>()` with `json(decoder)` returning a typed Result; bare `json()` returns unknown and parses losslessly.                                                                           |
| Defaults          | Mutable validator/config defaults use `defaultFactory`, never one shared mutable value.                                                                                                                     |
| Object flags      | `getObject/evaluateObject(key, fallback, decoder, context?)` require a Result decoder. Use `useObjectFlag` for object values; `useFlag` accepts scalars.                                                    |
| Hashing/downloads | `stableStringify`, `hashObject` and `downloadJson` use strict lossless JSON. Encode custom instances explicitly; represent fractions/unsafe integers as ExactNumber.                                        |
| Tables            | Column `compare(left,right)` supports domain ordering without coercion; the built-in path preserves ExactNumber/bigint ordering.                                                                            |
| Native forms      | Composite controls carry name/disabled/external form ownership into hidden native fields; read-only controls suppress mutations.                                                                            |
| Field arrays      | Shared canonical row keys preserve field/touched/error identity across multiple views and nested moves; stale validation cannot overwrite new edits.                                                        |

`LosslessJson.stringify(value, { space, sortKeys })` adds optional pretty/canonical serialization.
Hashing preserves numeric spelling, including scale and exponent; normalize ExactNumber first if a
cache should treat alternate equal spellings identically. Native fractional values fail rather than
silently inheriting a rounded number.

### Locale and direction

Component-authored defaults read the nearest `LocaleProvider`; explicit text props/slots win.
Keys follow `ComponentName.messageName`, and omitted values retain English fallback text. Changing
locale/messages updates mounted controls. Complete messages use named variables, allowing word reordering:

```vue
<LocaleProvider
  locale="fr-FR"
  :messages="{
    'DataTable.emptyContent': 'Aucun résultat.',
    'PdfViewer.pageNumber': 'Page {page}',
  }"
>
  <App />
</LocaleProvider>
```

Direction remains explicit through `DirectionProvider`; locale does not infer document direction.
Use identical locale/direction inputs on server and initial client render. Source specs and the
[message catalogue](../../architecture/analysis/vue-sdk-optimization/component-messages.md) list defaults.

### Behavioral changes

Inactive slotted actions stop native activation in capture phase. Focus restoration belongs to the
shared scope, with an explicit context-menu return target. Code editor Escape releases the following
Tab including modifier-key sequences. Calendars project into the displayed zone, use exclusive ends,
show overlapping events separately and preserve multi-day continuation. DiffViewer uses linear working
memory while retaining quadratic worst-case time; large rendered diffs still need paging.

Browser capabilities now isolate observer exceptions and stale completions from resource cleanup.
Retries validate delay math but continue supporting explicit infinite reconnect budgets. Upload attempts
own their progress callbacks. Virtualized sizes follow stable item keys. Theme CSS applies dark tokens
when `.dark` is the theme host or an ancestor.

## Entry points

| Retired entry           | Replacement                           |
| ----------------------- | ------------------------------------- |
| `foundation/format`     | `foundation/formatters`               |
| `foundation/sync`       | `foundation/channels`                 |
| `foundation/undo`       | `foundation/history`                  |
| `foundation/validation` | `foundation/validators`               |
| `foundation/utils`      | Capability-specific entries below     |
| `foundation/hooks`      | Capability-specific composables below |

Utility ownership:

- `foundation/styles`: class merging, variants, styles and visual tokens.
- `foundation/dom`: element/ARIA/event vocabulary, DOM and keyboard operations, polymorphic helpers.
- `foundation/animation`: transition operations.
- `foundation/collections`: equality comparers.
- `foundation/i18n`: locale-aware comparison.
- `foundation/config`: environment flags.
- `foundation/optionals`: optional-value construction.

The root `utils` and `hooks` namespaces are removed. Root `styles`, `dom`, `optionals` and `state` namespaces are available;
use dedicated subpaths for the other capabilities. Vue Query requires `^5.102.8`;
`query/testing` additionally requires optional `@vue/test-utils@^2.4.6`.

## Composable ownership

The generic hooks entry is retired. Import each composable from its owning capability:

| Capability               | Former generic composables                                      |
| ------------------------ | --------------------------------------------------------------- |
| `foundation/state`       | controlled state, disclosure                                    |
| `foundation/dom`         | event listeners, outside clicks, focus trapping, scroll locking |
| `foundation/shortcuts`   | Escape key                                                      |
| `foundation/identifiers` | identifiers                                                     |
| `foundation/device`      | media queries, reduced motion                                   |
| `foundation/observers`   | resize observers                                                |
| `foundation/async`       | debounced handlers                                              |
| `foundation/storage`     | autosave, persistence, recent items                             |
| `foundation/selection`   | typeahead                                                       |
| `foundation/clipboard`   | clipboard controls                                              |

Source role grouping does not rename other public capability entries. Forms source uses
`formsEngine/adapters/{house,tanstack}`; its public entries remain `forms-engine/house` and
`forms-engine/tanstack`. The storage adapter remains `foundation/storage/zustand` publicly.

## Exact numeric JSON prototype

New `foundation/numbers` and `foundation/json` entries expose `ExactNumber` and `LosslessJson`.
Configure `createApiClient({ json: LosslessJson })` to preserve numeric tokens in requests, responses and
diagnostics. This is explicit opt-in; all numeric response fields become ExactNumber and need matching
endpoint decoders. Encoding native fractional/unsafe numbers fails; construct exact values from their
original decimal text or bigint. Native arithmetic/JSON operators do not implement this value type.

Both form adapters preserve immutable ExactNumber values in snapshots and use numeric equality for dirty
tracking. Existing number-valued controls and schemas are not automatically converted to exact-number
controls. Use `ExactNumberInput` for canonical decimal editing, or an explicit parser for custom editors.

`ApiFailure.problem` and `ApiError.problem` are raw readonly records: validate their members before use.
The HTTP transport's `failure.status` stays a native number; a numeric diagnostic body member retains the
selected codec's representation. The separately exported `ProblemDetails` model remains available for
validated contracts.

## Component models and events

The canonical model sweep updates 95 component surfaces. Use these model names on the renamed
components in the family table below; old aliases and duplicate change notifications are removed.

| Previous binding                                        | Current binding                                           |
| ------------------------------------------------------- | --------------------------------------------------------- |
| Primary `value` / `update:value` or `value-change`      | `modelValue` / `update:modelValue`                        |
| Checkbox, radio and switch `checked` / `defaultChecked` | `modelValue` / `defaultValue`                             |
| Toggle `isPressed` / `defaultPressed`                   | `modelValue` / `defaultValue`                             |
| Tree `selection`                                        | `modelValue` / `defaultValue`                             |
| Emoji size picker `sizeRatio`                           | `modelValue`                                              |
| Disclosure `isOpen` and alternate open notifications    | `open` / `defaultOpen` / `update:open`                    |
| Independently writable secondary state                  | Named `v-model`, such as `v-model:page` or `v-model:zoom` |

An absent controlled Boolean stays absent so its uncontrolled seed can apply. `defaultValue` and
`defaultOpen` seed uncontrolled state; use the matching model prop/event pair for controlled state.
Stateless item keys, read-only display values and visibility flags do not become primary models.
ColorArea retains independent HSV `saturation` and `value` axes. SelectPicker emits the selected key
through `update:modelValue`; its former option-object `value-change` event is removed.
Named model axes include `inputValue`, `editing`, `view`, `mode`, `date`, `currentStep`, `sidebarOpen`,
`page`, `zoom`, `index`, `sortBy`, `expanded`, `nodes` and `sizes`; consult each adjacent component spec.

Porting a React app: a React `onChange` handler does not map to `@change`. Vue falls an undeclared `onChange`
through as the native `change` event, which fires on blur, so a mechanical rename compiles clean and breaks every
controlled field. Bind `v-model` or `@update:modelValue` instead.

## Completed operations

House operations use `Result<TSuccess, TFailure>`:

```ts
const result = await copyText('Example');
if (!result.ok) {
  handleClipboardFailure(result.failure);
}
```

Read successful values from `result.value`. Browser failure categories are under `result.failure.status`.
Clipboard reads return strings/items, media acquisition returns MediaStream, notifications return Notification,
geolocation returns Position, and wake-lock acquisition returns its handle.
Void operations return `value: undefined` on success. Share-or-copy returns `shared` or `copied`.
Reactive controls keep explicit pending/current state; a permission-state read is not a completed-operation Result.

Native validators use the shared Result. Third-party Standard Schema still uses its standard
`{ value } | { issues }` protocol. Do not wrap that protocol when passing a schema to a vendor.

## HTTP and query

HTTP returns `Result<unknown, ApiFailure>` for raw JSON. Typed data requires an explicit decoder.
Empty responses require `response: 'empty'`; callers cannot claim arbitrary successful data after a 204.
Use `response: 'text'`, `response: 'blob'` or `response: 'arrayBuffer'` for non-JSON bodies.
Set request `json` to a codec to override the client default, or to `null` to use native JSON for that request.
The global temporal reviver and unchecked `parseJson<T>` are removed: field schemas own dates,
durations, numeric precision, enum values and omission/null behavior.

`TemporalCodecs` from `foundation/datetime` provides named `instant`, `plainDate`, `plainTime`,
`isoDuration` and `clrTimeSpan` field codecs. Each has `decode(unknown)` and `encode(value)` methods
returning Result. CLR TimeSpan uses its constant wire format with exact 100 ns ticks; ISO duration
retains its separate calendar semantics. Neither codec inspects unrelated JSON fields.

Query callbacks return Result. The adapter rejects expected failures only at TanStack's internal boundary;
house mutation and lazy-fetch APIs return Result. Suspense follows Vue's error-boundary rejection protocol.
Supply the QueryClient explicitly to prefetch helpers; there is no shared default client.

## Auth and forms

Auth strategies and actions return Result. Bearer token exchanges return `BearerCredentials`;
logout clears local credentials immediately. Default redirect return URLs are application-local paths.
An explicit custom URL builder owns any alternate redirect trust policy.

Forms distinguish editing input from parsed output. `onSubmit` receives the parsed snapshot and returns
`Promise<Result<unknown>>`; `handleSubmit` returns the boolean submission verdict, with typed failure
available in state. Reset uses the current baseline; successful submissions advance it without replacing
newer editing values. Autosave coalesces later edits into a trailing save.

`onSubmit` receives a second `{ signal }` context; forward it to the transport. `cancelSubmit()` cancels
the current intent, while `invalidateSession(next?)` replaces session-owned form state. A transport
ignoring abort cannot restore obsolete form state; cancellation does not promise server rollback.
`validate({ fields?, schema? })` supports step gates; final submission always uses the whole configured
schema. Manual submissions focus the first invalid field or an error summary; imperative calls can
provide `focusRoot`.

The generic storage `useAutosave` serializes writes and retains the latest trailing intent. It accepts
void storage sinks and explicit Result sinks. Disposal cancels pending work rather than starting a hidden
write. `flush()` readies pending work and does not await durability; cancellation cannot undo a started sink.

`LocaleProvider` defaults to `en-US` on both server and client. Pass the same request locale to both;
apply browser preferences explicitly after hydration.

Use `formatExactNumber` or `createLocaleFormatters(locale).exactNumber` for exact decimal display.
Use the strict `exactNumber()` validator after a lossless JSON boundary; it rejects native numbers,
strings and bigints rather than guessing whether their original wire token was precise.

`useFieldArray<TUnion>().variant(guard)` returns a guarded branch view. Check `matches(row.index)`
before rendering its narrowed `Field`; the guard is re-evaluated against the current row value.

`Navbar` accepts `containerAttrs` and `containerClass` for its inner `ContainerLayout`. `Card` accepts
`ambient="sheen"`, `ambient="glow"` or `ambient="bevel"`; the package stylesheet owns those treatments.

## Renamed public types

| Previous type                          | Current type                    |
| -------------------------------------- | ------------------------------- |
| `UseWorkerResult`                      | `UseWorkerControls`             |
| `UseUploadQueueResult`                 | `UseUploadQueueControls`        |
| `AppQueryResult`                       | `AppQueryControls`              |
| `MountWithQueryResult`                 | `MountWithQueryControls`        |
| `RunWithQueryResult`                   | `RunWithQueryControls`          |
| Credential exchange result             | `BearerCredentials`             |
| Router guard result                    | `GuardDecision`                 |
| `PositionResult`                       | `PositionReadResult`            |
| `MediaStreamResult`                    | `MediaStreamRequestResult`      |
| `NotifyResult`                         | `NotificationShowResult`        |
| `ShareResult`                          | `ShareSendResult`               |
| `ShareOrCopyResult`                    | `ShareSendOrCopyResult`         |
| `SpeakResult`                          | `SpeechSpeakResult`             |
| Native `ValidationResult`              | `ValidatorParseResult`          |
| `RunInWorkerResult`                    | `WorkerRunResult`               |
| `ScreenResult`, `ScreenValueResult<T>` | `ScreenRequestResult<T = void>` |
| `CommandRunOutcome`                    | `CommandRunResult`              |
| `NotifyFailure`                        | `NotificationFailure`           |
| `SpeakFailure`                         | `SpeechFailure`                 |
| `RunInWorkerFailure`                   | `WorkerRunFailure`              |

## Theme contrast

Generated and authored themes now validate ordinary text, placeholders, translucent treatments and control
indicators against their declared host surfaces. Foreground, input-border and strong-border tokens changed;
branded fills, backgrounds and decorative borders remain unchanged. The default stylesheet has matching fixes.

`smart-qr` is now a candidate because its corrected foregrounds have not been visually revalidated in the
product. All 183 shipped themes pass the declared contrast pairs; this does not prove every possible custom
background, class override or component composition accessible. Application/custom backgrounds still need
their own rendered checks.

## Component family moves

Both the public name and group may change. Named compound subparts follow their renamed root;
native HTML tags, ARIA strings and independent domain enums keep their platform/domain spelling.

| Previous group/name            | Current group/name                          |
| ------------------------------ | ------------------------------------------- |
| `forms/InputAddon`             | `layout/InputAddonLayout`                   |
| `forms/AddressForm`            | `forms/AddressEditor`                       |
| `forms/FileUpload`             | `forms/FileUploadPicker`                    |
| `forms/Legend`                 | `display/LegendText`                        |
| `forms/Calendar`               | `forms/CalendarPicker`                      |
| `forms/Radio`                  | `forms/RadioInput`                          |
| `forms/ChatComposer`           | `forms/ChatComposerInput`                   |
| `forms/LabeledInput`           | `forms/LabeledField`                        |
| `forms/FormErrorMessage`       | `feedback/FieldErrorCallout`                |
| `forms/Wizard`                 | `forms/WizardForm`                          |
| `forms/Listbox`                | `forms/ListboxPicker`                       |
| `forms/Checkbox`               | `forms/CheckboxInput`                       |
| `forms/Label`                  | `display/LabelText`                         |
| `forms/Slider`                 | `forms/SliderInput`                         |
| `forms/Stepper`                | `display/StepperGroup`                      |
| `forms/Combobox`               | `forms/ComboboxPicker`                      |
| `forms/RangeCalendar`          | `forms/RangeCalendarPicker`                 |
| `forms/ColorWheel`             | `forms/ColorWheelInput`                     |
| `forms/Editable`               | `forms/EditableInput`                       |
| `forms/ColorSwatch`            | `display/ColorSwatchPreview`                |
| `forms/FormHelperText`         | `display/FieldHelperText`                   |
| `forms/PasswordStrength`       | `feedback/PasswordStrengthCallout`          |
| `forms/Fieldset`               | `layout/FieldsetLayout`                     |
| `forms/Switch`                 | `forms/SwitchInput`                         |
| `forms/Knob`                   | `forms/KnobInput`                           |
| `forms/Select`                 | `forms/SelectPicker`                        |
| `forms/CharacterCount`         | `feedback/CharacterCountCallout`            |
| `forms/MultiSelect`            | `forms/MultiSelectPicker`                   |
| `forms/ColorSlider`            | `forms/ColorSliderInput`                    |
| `forms/EmojiSizeControl`       | `forms/EmojiSizePicker`                     |
| `forms/InputGroup`             | `layout/InputGroup`                         |
| `overlays/Backdrop`            | `overlays/BackdropOverlay`                  |
| `layout/Cluster`               | `layout/ClusterLayout`                      |
| `layout/Box`                   | `layout/BoxLayout`                          |
| `layout/TwoColumn`             | `layout/TwoColumnLayout`                    |
| `layout/Center`                | `layout/CenterLayout`                       |
| `layout/AspectRatio`           | `layout/AspectRatioLayout`                  |
| `layout/ControlGroup`          | `forms/ControlGroupField`                   |
| `layout/Surface`               | `layout/SurfaceLayout`                      |
| `layout/Frame`                 | `layout/FrameLayout`                        |
| `layout/Spacer`                | `layout/SpacerLayout`                       |
| `layout/HStack`                | `layout/HStackLayout`                       |
| `layout/Inline`                | `layout/InlineLayout`                       |
| `layout/Container`             | `layout/ContainerLayout`                    |
| `layout/ResizablePanels`       | `layout/ResizablePanelsLayout`              |
| `layout/Divider`               | `layout/DividerLayout`                      |
| `layout/Stack`                 | `layout/StackLayout`                        |
| `layout/Overlay`               | `layout/AnchorLayout`                       |
| `layout/Flex`                  | `layout/FlexLayout`                         |
| `layout/PullToRefresh`         | `layout/PullToRefreshLayout`                |
| `layout/VStack`                | `layout/VStackLayout`                       |
| `feedback/Skeleton`            | `feedback/SkeletonState`                    |
| `feedback/NotificationCenter`  | `display/NotificationCenterGroup`           |
| `feedback/Tour`                | `overlays/TourPopover`                      |
| `feedback/OnboardingChecklist` | `display/OnboardingChecklistCard`           |
| `feedback/ProgressSteps`       | `feedback/ProgressStepsIndicator`           |
| `feedback/LiveCursor`          | `feedback/LiveCursorIndicator`              |
| `feedback/ProgressCircle`      | `feedback/ProgressCircleIndicator`          |
| `actions/ToggleButtonGroup`    | `forms/ToggleGroup`                         |
| `actions/OptionTileGroup`      | `forms/OptionTileGroupField`                |
| `actions/Fab`                  | `actions/FabButton`                         |
| `actions/ToggleButton`         | `forms/ToggleInput`                         |
| `actions/OptionTile`           | `forms/OptionTilePicker`                    |
| `actions/SpeedDial`            | `actions/SpeedDialGroup`                    |
| `actions/Link`                 | `nav/LinkItem`                              |
| `actions/SegmentedControl`     | `forms/ToggleGroup` (`variant="segmented"`) |
| `display/DataGrid`             | `forms/DataGridEditor`                      |
| `display/ScrollReveal`         | `display/ScrollRevealGroup`                 |
| `display/Tabs`                 | `display/TabsGroup`                         |
| `display/KeyboardShortcut`     | `display/KeyboardShortcutText`              |
| `display/Kbd`                  | `display/KbdText`                           |
| `display/Tree`                 | `display/TreeViewer`                        |
| `display/NotificationDot`      | `display/NotificationIndicator`             |
| `display/MessageList`          | `display/MessageGroup`                      |
| `display/Tooltip`              | `overlays/Tooltip`                          |
| `display/ChatBubble`           | `display/ChatBubbleCard`                    |
| `display/SectionHeader`        | `display/SectionHeading`                    |
| `display/Highlight`            | `display/HighlightText`                     |
| `display/Quote`                | `display/QuoteText`                         |
| `display/MetricChip`           | `display/MetricBadge`                       |
| `display/Accordion`            | `display/AccordionGroup`                    |
| `display/AnnotationMarker`     | `display/AnnotationBadge`                   |
| `display/Separator`            | `layout/SeparatorLayout`                    |
| `display/ActivityFeed`         | `display/ActivityTimeline`                  |
| `display/DescriptionList`      | `display/DescriptionGroup`                  |
| `display/Mark`                 | `display/MarkText`                          |
| `display/Code`                 | `display/CodeText`                          |
| `display/Snippet`              | `display/SnippetText`                       |
| `display/NodeEditor`           | `forms/NodeEditor`                          |
| `display/Marquee`              | `display/MarqueeGroup`                      |
| `display/Image`                | `display/ImagePreview`                      |
| `display/Gantt`                | `display/GanttTimeline`                     |
| `display/CountUp`              | `display/CountUpText`                       |
| `display/Stat`                 | `display/StatCard`                          |
| `display/AnimatedNumber`       | `display/AnimatedNumberText`                |
| `display/Confetti`             | `display/ConfettiOverlay`                   |
| `display/Collapsible`          | `display/CollapsibleGroup`                  |
| `display/List`                 | `display/ListGroup`                         |
| `display/CommentThread`        | `display/CommentThreadGroup`                |
| `display/MetaInline`           | `display/MetaInlineText`                    |
| `display/Eyebrow`              | `display/EyebrowText`                       |
| `display/Typewriter`           | `display/TypewriterText`                    |
| `display/AudioWaveform`        | `display/AudioWaveformPreview`              |
| `display/HeatmapCalendar`      | `display/HeatmapCalendarGrid`               |
| `display/Tilt`                 | `layout/TiltLayout`                         |
| `display/SwipeActions`         | `layout/SwipeActionsLayout`                 |
| `display/EventCalendar`        | `display/EventCalendarViewer`               |
| `display/Sortable`             | `forms/SortableGroup`                       |
| `nav/CommandPalette`           | `overlays/CommandPaletteModal`              |

## Core optimization corrections

This batch corrects beta APIs without compatibility aliases. There are no production consumers.

| API                            | Current contract                                                                                                                                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ExactNumber` instance methods | Methods use their receiver. Use `values.map(value => value.toString())`, not a detached method reference. Values remain frozen and comparisons/arithmetic remain exact.                              |
| `ExactNumber` transport        | Native `structuredClone`, worker messages and IndexedDB structured cloning reject exact values. Use `LosslessJson` text to retain numeric tokens; ordinary JSON stringifies exact values as strings. |
| Generic value equality         | Direct exact numeric values compare numerically. Shallow comparison of containing objects still compares their property values by identity.                                                          |
| `buildTree`                    | Each input produces one node. Duplicate IDs resolve children to the first matching owner; cycles are exposed as roots instead of recursing forever.                                                  |
| `mapTree`                      | Cyclic node graphs throw `TypeError`; arbitrarily deep acyclic trees use iterative traversal.                                                                                                        |
| `maskString` visibility        | Only nonnegative integer counts are valid. Invalid counts mask the whole string instead of exposing it.                                                                                              |
| `slugify` separator            | A literal string, including empty strings and replacement/regex metacharacters.                                                                                                                      |
| `provideLocale` messages       | A function is a translator value. Use a ref/computed for a changing translator; a getter returning another translator is not interpreted implicitly.                                                 |
| `QueryProvider.client`         | Captured for the provider subtree lifetime. Remount the provider to switch clients.                                                                                                                  |
| `usePolling`                   | Accepts a direct callback or a ref holding one. Reactive indirection can use `usePolling(() => currentCallback.value())`.                                                                            |
| `MaxBreakpoints`               | Removed. Every entry in the supplied scale receives a listener.                                                                                                                                      |
| Upload queue removal/clear     | Abort requests immediately, but occupied slots remain until transports settle. Custom transports must honor their `AbortSignal`.                                                                     |
| Form dirty state               | Files/Blobs compare by identity; matching metadata does not establish matching bytes.                                                                                                                |
| Theme enumeration              | `ThemeCatalog` exposes lightweight declared metadata; `getTheme` generates only the requested candidate. Iterating `THEMES` still materializes all entries.                                          |

The three legacy React apps received app-only corrections. The React library API is unchanged by this optimization batch.

## Verification

Run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` and
`pnpm check:package --install`. The final command installs the actual packed package in a fresh consumer.
Use adjacent component specifications and the playground for current props, slots and behavior.
