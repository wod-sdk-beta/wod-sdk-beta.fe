<script lang="ts">
import type { SizeValue } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the PDF viewer. */
export interface PdfViewerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The PDF URL. */
  readonly src: string;

  /** The controlled page number (1-based). */
  readonly page?: number;

  /** The uncontrolled initial page. Default `1`. */
  readonly defaultPage?: number;

  /** The controlled zoom percentage. */
  readonly zoom?: number;

  /** The uncontrolled initial zoom percentage. Default `100`. */
  readonly defaultZoom?: number;

  /** The total page count, when known: enables `n / total` and clamps the next page. */
  readonly pageCount?: number;

  /** The iframe title. Default `PDF document`. */
  readonly title?: string;

  /** The download-link state. Default `true`. */
  readonly canDownload?: boolean;

  /** The height of the document area: pixels or a CSS length. Default `70vh`. */
  readonly height?: SizeValue;
}

/** @internal The zoom percentages the buttons step through. */
const ZoomLevels = [50, 75, 100, 125, 150, 175, 200, 250, 300, 400] as const;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut } from 'lucide-vue-next';
import { UrlExtensions } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useControlled } from '../../../foundation/state';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';
import { PdfViewerClass } from './PdfViewer.variants';

/** Renders a PDF in the browser's own viewer, with page and zoom controls driven through the URL hash. */
defineOptions({ name: 'PdfViewer', inheritAttrs: false });

const componentProps = withDefaults(defineProps<PdfViewerProps>(), {
  page: undefined,
  defaultPage: 1,
  zoom: undefined,
  defaultZoom: 100,
  pageCount: undefined,
  canDownload: true,
  height: '70vh',
});
const props = useLocaleDefaults(componentProps, 'PdfViewer', { title: 'PDF document' });

const emit = defineEmits<{
  /** Fires when the reader moves to another page, with the next page number. */
  'update:page': [page: number];
  /** Fires when the reader zooms in or out, with the next zoom percentage. */
  'update:zoom': [zoom: number];
}>();

const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');

const { value: activePage, setValue: setPage } = useControlled<number>({
  controlled: () => props.page,
  default: props.defaultPage,
  onChange: (next) => emit('update:page', next),
});

const { value: activeZoom, setValue: setZoom } = useControlled<number>({
  controlled: () => props.zoom,
  default: props.defaultZoom,
  onChange: (next) => emit('update:zoom', next),
});

/** The source with the page and zoom hint the native viewer reads, in place of a fragment of its own. */
const hashedSrc = computed(() => {
  const [address] = UrlExtensions.safeResource(props.src)?.split('#') ?? [];
  return address === undefined ? undefined : `${address}#page=${activePage.value}&zoom=${activeZoom.value}`;
});

const canZoomIn = computed(() => activeZoom.value < ZoomLevels[ZoomLevels.length - 1]!);
const canZoomOut = computed(() => activeZoom.value > ZoomLevels[0]);

function goPrev(): void {
  setPage(Math.max(1, activePage.value - 1));
}

function goNext(): void {
  setPage(props.pageCount ? Math.min(props.pageCount, activePage.value + 1) : activePage.value + 1);
}

function zoomIn(): void {
  const next = ZoomLevels.find((level) => level > activeZoom.value);
  if (next) setZoom(next);
}

function zoomOut(): void {
  const next = [...ZoomLevels].reverse().find((level) => level < activeZoom.value);
  if (next) setZoom(next);
}

const { classes, rest } = useRootAttrs(() => PdfViewerClass.Root);

/** Vue adds no `px` to a numeric `:style` value, so the height is a CSS length. */
const frameStyle = computed(() => ({ height: CssExtensions.toCss(props.height), border: '0' }));

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <div :class="PdfViewerClass.Toolbar">
      <button
        type="button"
        :aria-label="locale.t('PdfViewer.previousPage', undefined, 'Previous page')"
        :disabled="activePage <= 1"
        :class="PdfViewerClass.Button"
        @click="goPrev"
      >
        <Icon :icon="ChevronLeft" :size="14" class="rtl:-scale-x-100" />
      </button>
      <span class="px-1 text-xs tabular-nums text-foreground">{{
        pageCount
          ? `${activePage} / ${pageCount}`
          : locale.t('PdfViewer.pageNumber', { page: activePage }, 'Page {page}')
      }}</span>
      <button
        type="button"
        :aria-label="locale.t('PdfViewer.nextPage', undefined, 'Next page')"
        :disabled="pageCount != null && activePage >= pageCount"
        :class="PdfViewerClass.Button"
        @click="goNext"
      >
        <Icon :icon="ChevronRight" :size="14" class="rtl:-scale-x-100" />
      </button>
      <span class="mx-2 h-4 w-px bg-border" aria-hidden="true" />
      <button
        type="button"
        :aria-label="locale.t('PdfViewer.zoomOut', undefined, 'Zoom out')"
        :disabled="!canZoomOut"
        :class="PdfViewerClass.Button"
        @click="zoomOut"
      >
        <Icon :icon="ZoomOut" :size="14" />
      </button>
      <span class="px-1 text-xs tabular-nums text-foreground">{{ activeZoom }}%</span>
      <button
        type="button"
        :aria-label="locale.t('PdfViewer.zoomIn', undefined, 'Zoom in')"
        :disabled="!canZoomIn"
        :class="PdfViewerClass.Button"
        @click="zoomIn"
      >
        <Icon :icon="ZoomIn" :size="14" />
      </button>
      <div class="ms-auto flex items-center gap-1">
        <a
          v-if="canDownload"
          :href="UrlExtensions.safeResource(src)"
          download
          :aria-label="locale.t('PdfViewer.downloadPDF', undefined, 'Download PDF')"
          :class="PdfViewerClass.Button"
        >
          <Icon :icon="Download" :size="14" />
        </a>
      </div>
    </div>
    <!-- A new frame per page and zoom: Chrome's viewer ignores a source that changes only its fragment. -->
    <iframe :key="hashedSrc" :src="hashedSrc" :title="props.title" :style="frameStyle" :class="PdfViewerClass.Frame" />
  </div>
</template>
