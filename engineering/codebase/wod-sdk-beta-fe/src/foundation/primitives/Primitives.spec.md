# Primitives

## Notes on `AnchoredPositioner.vue`

Renders the slot inside a floating element positioned against an anchor through Floating UI, flipping and shifting to
stay in the viewport. It is the positioning surface for tooltip, popover, menu and hover card.

The floating element carries the anchor's measured size as CSS variables, so content can size itself against the trigger:

```html
style="--anchor-width: 240px; --anchor-height: 36px;"
```

A `min-w-[var(--anchor-width)]` on a select dropdown keeps the panel at least as wide as its trigger.

`@floating-ui/vue` takes the reference and floating elements as refs; the middleware list and `autoUpdate` are those of
the Floating UI core. `autoUpdate` looks at an anchor clipped out of sight once a second only, so the panel is also
placed again when an animation around its anchor ends: a list opened by the first field of a dialog that slides in lies
at its box as soon as the dialog rests.

A move of the floating element writes its style only: the slot is drawn by [SlotOutlet](slot/SlotOutlet.spec.md), a
component of its own, so it is drawn again for a change of its content, never for a new position.
`AnchoredPositioner.browser.test.ts` counts the draws.

## Notes on `Primitive.ts`

The base element every headless primitive renders through: a polymorphic `as` element that collapses into its own child
when `asChild` is set. In that mode the classes are concatenated, the handlers are chained and the child's props win.

```vue
<Primitive as="button" class="btn">Save</Primitive>
<Primitive as-child class="btn"><a href="/x">Open</a></Primitive>
```

A child wrapped in `<Slottable>` becomes the merge target and the other children render inside it, so a component can add
adornments around the consumer's element and keep the single-child contract:

```vue
<Primitive as-child>
  <Icon />
  <Slottable><a href="/x">Open</a></Slottable>
</Primitive>
<!-- renders <a href="/x" ...merged><Icon />Open</a> -->
```

It is named `Primitive`, not `Slot`, because `<slot>` is a reserved Vue element and a component registered as `Slot`
would shadow it in templates.

It is a render function because Vue has no runtime prop merge on a slot's vnode, so `asChild` rebuilds the child's vnode
with the merged props. `inheritAttrs: false` is required: the attributes are placed by hand, on the child instead of a
wrapper. The merged element is the root, so a parent's template ref resolves to it through `$el`.

## Notes on `Slot.ts`

Merges the slot's own props into the child element's props:

- `class`: concatenated, slot first.
- `style`: shallow-merged; the child wins on a key collision.
- `on[A-Z]*`: chained, the child's handler first, then the slot's. The chain is an array, which Vue invokes in order, so
  each handler stays inspectable.
- everything else: the child's value wins whenever it is defined.

There is no `Slot` component: `<slot>` is a real Vue element, so a component registered as `Slot` collides in every
template that renders one (`vue/no-reserved-component-names`). `<Primitive as-child>` is the component that always clones.
`renderSlotClone` is the shared merge core, exported for a caller that needs the merge without the wrapper.

## Notes on `formControlContext/FormLockContext.ts`

A lock a container puts on every control below it, apart from the form control context: a `Field` in between provides
a new form control, and the lock still reaches the controls inside it. `provideFormLock(isDisabled)` adds the caller's
flag to any lock from further out, so nothing below can open what is locked above. `useFormLock()` reads it, `null`
without one. `FieldsetLayout` provides it; the forms read it together with their other locks.

The one way out is `liftFormLock()`, not exported: `LegendText` calls it, since a browser leaves the controls of a
`<legend>` enabled. It hands its subtree the lock from outside the nearest provider, so a disabled fieldset further out
still holds.
