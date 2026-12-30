export { default as Drawer, type DrawerProps } from './Drawer.vue';
export { default as DrawerTrigger, type DrawerTriggerProps } from './DrawerTrigger.vue';
export { default as DrawerContent, type DrawerContentProps } from './DrawerContent.vue';
export type { DrawerSide } from './DrawerSide';
export { DrawerSnap } from './DrawerSnap';

// The panel parts every dialog shares, under the drawer's names.
export { default as DrawerHeader } from '../OverlayHeader.vue';
export { default as DrawerTitle } from '../OverlayTitle.vue';
export { default as DrawerDescription } from '../OverlayDescription.vue';
export { default as DrawerBody } from '../OverlayBody.vue';
export { default as DrawerFooter } from '../OverlayFooter.vue';
export { default as DrawerClose } from '../OverlayCloseButton.vue';
