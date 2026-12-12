import { DrawerSnap, type DrawerContentProps } from '@src/presentation/overlays/drawer';
// @ts-expect-error BottomSheet left the overlays barrel: the sheet is the bottom Drawer's DrawerContent
import { BottomSheet } from '@src/presentation/overlays';

/* Compiled by vue-tsc: the one sheet is the bottom Drawer. Each `@ts-expect-error` marks an API the SDK dropped;
   an unused directive means it came back. */

const sheet: DrawerContentProps = { snapPoints: [DrawerSnap.Half, DrawerSnap.Full], defaultSnap: DrawerSnap.Half };

// @ts-expect-error a snap is a DrawerSnap step, not a CSS length
const cssLength: DrawerContentProps = { snapPoints: ['40vh'] };

// @ts-expect-error a snap is a DrawerSnap step, not a pixel height
const pixelHeight: DrawerContentProps = { snapPoints: [540] };

void [sheet, cssLength, pixelHeight, BottomSheet];
