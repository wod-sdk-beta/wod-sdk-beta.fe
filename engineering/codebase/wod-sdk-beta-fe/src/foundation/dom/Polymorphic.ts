import type { Component, ComponentPublicInstance, IntrinsicElementAttributes } from 'vue';

/** Defines what an `as` prop takes: an intrinsic tag name or a component. */
export type ElementType = keyof IntrinsicElementAttributes | Component;

/** The attributes of `C`: a tag's DOM attributes, an open record for a component. */
type AttributesOf<C extends ElementType> = C extends keyof IntrinsicElementAttributes
  ? IntrinsicElementAttributes[C]
  : Record<string, unknown>;

/** Defines the props of a component whose `as` changes its element; prefer `asChild` otherwise. */
export type PolymorphicProps<C extends ElementType, P = object> = P &
  Omit<AttributesOf<C>, keyof P | 'as'> & { as?: C };

/** Defines what a template ref on `C` holds: an element for a tag, else the component instance. */
export type PolymorphicRef<C extends ElementType> = C extends keyof IntrinsicElementAttributes
  ? Element
  : ComponentPublicInstance;
