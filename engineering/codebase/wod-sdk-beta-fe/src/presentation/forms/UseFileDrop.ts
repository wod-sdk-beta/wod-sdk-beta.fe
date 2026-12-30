import { readonly, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';
import { matchesAcceptType } from '../../foundation/files';

/** Defines what a drag over a file control would do. */
export const DragState = {
  /** Refers to no drag. */
  Idle: 'idle',
  /** Refers to files the control takes. */
  Over: 'over',
  /** Refers to files of a type it refuses. */
  Reject: 'reject',
} as const;

export type DragState = (typeof DragState)[keyof typeof DragState];

/** Defines which files a control takes, and what it does with them. */
export interface FileDropOptions {
  /** The accepted types as an `accept` token list; nothing accepts any. */
  readonly accept: MaybeRefOrGetter<string | undefined>;

  /** Whether the control is locked, which refuses every file and ends a running drag. */
  readonly isInactive: MaybeRefOrGetter<boolean>;

  /** Takes the dropped files, the ones `accept` refuses included and folders left out. */
  readonly onDrop: (files: ReadonlyArray<File>) => void;
}

/** The drag events a drop follows. */
type FileDropEvent = keyof Pick<GlobalEventHandlersEventMap, 'dragenter' | 'dragover' | 'dragleave' | 'drop'>;

/** Defines a drag of files over a control, up to their drop. */
export interface FileDrop {
  readonly dragState: Readonly<Ref<DragState>>;

  /** The listeners of the element that takes the drop: bind with `v-on`. */
  readonly listeners: Readonly<Record<FileDropEvent, (event: DragEvent) => void>>;
}

/** Checks whether a drag may carry files: dragged text or a link is none, and some browsers list nothing. */
function mayHoldFiles({ dataTransfer }: DragEvent): boolean {
  const items = [...(dataTransfer?.items ?? [])];
  return items.length === 0 || items.some((item) => item.kind === 'file');
}

/** Reads the files of a drop without its folders, which come as files of a few bytes. */
function filesOf({ items, files }: DataTransfer): ReadonlyArray<File> {
  const entries = [...items].map((item) => item.webkitGetAsEntry?.());
  const folders = new Set(entries.map((entry) => (entry?.isDirectory ? entry.name : undefined)));
  return [...files].filter((file) => !folders.has(file.name));
}

/** Takes the files dropped on a control, and tells during the drag whether it would refuse them. */
export function useFileDrop({ accept, isInactive, onDrop }: FileDropOptions): FileDrop {
  const dragState = ref<DragState>(DragState.Idle);
  /** The elements of the control a drag is over: entering a child fires before leaving its parent. */
  let dragDepth = 0;

  watch(
    () => toValue(isInactive),
    (isLocked) => {
      if (isLocked) endDrag();
    },
  );

  function endDrag(): void {
    dragDepth = 0;
    dragState.value = DragState.Idle;
  }

  /** Checks whether a dragged item is a file of a refused type. The browser tells no name or size before the drop. */
  function isRefused(item: DataTransferItem): boolean {
    return item.kind === 'file' && !matchesAcceptType(item.type, toValue(accept));
  }

  function onDragEnter(event: DragEvent): void {
    if (toValue(isInactive) || !mayHoldFiles(event)) return;
    event.preventDefault();
    dragDepth += 1;
    dragState.value = [...(event.dataTransfer?.items ?? [])].some(isRefused) ? DragState.Reject : DragState.Over;
  }

  /* A locked control refuses the files instead of ignoring them: the browser would open one in place of the page. */
  function onDragOver(event: DragEvent): void {
    if (!mayHoldFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = toValue(isInactive) ? 'none' : 'copy';
  }

  function onDragLeave(event: DragEvent): void {
    if (dragDepth === 0) return;
    event.preventDefault();
    dragDepth -= 1;
    if (dragDepth <= 0) endDrag();
  }

  function onFilesDrop(event: DragEvent): void {
    if (!mayHoldFiles(event)) return;
    event.preventDefault();
    endDrag();
    const files = event.dataTransfer ? filesOf(event.dataTransfer) : [];
    if (files.length > 0 && !toValue(isInactive)) onDrop(files);
  }

  return {
    dragState: readonly(dragState),
    listeners: { dragenter: onDragEnter, dragover: onDragOver, dragleave: onDragLeave, drop: onFilesDrop },
  };
}
