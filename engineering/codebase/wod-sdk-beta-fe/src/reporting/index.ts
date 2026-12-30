// Headless incident reporting that records only what the app wires and sends only on request.

// Wire contract — the report, the trail, and what a delivery hands back
export {
  IncidentReportSchema,
  BreadcrumbCategory,
  BreadcrumbLevel,
  RequestOutcome,
  type ReportBreadcrumb,
  type BreadcrumbInput,
  type RecordedRequest,
  type ReportedError,
  type ReportApp,
  type ReportUser,
  type ReportPage,
  type ReportClient,
  type ReportScreenshot,
  type IncidentReport,
  type ReportReceipt,
  type ReportSendOptions,
  type ReportSend,
} from './IncidentReport';

// Reporter — the trail, its trackers, and incident capture
export {
  createReporter,
  templatePath,
  DefaultMaxBreadcrumbs,
  DefaultScreenshotTimeoutMs,
  type Reporter,
  type ReporterOptions,
  type CapturedIncident,
  type NavigationSource,
  type NoticeSource,
  type ScreenshotCapture,
} from './CreateReporter';

// Error normalization — what a report says about the failure
export { describeError, toTraceId } from './DescribeError';

// Click naming — what a click breadcrumb says about the control
export { describeClickTarget, type ClickCaptureOptions } from './DescribeTarget';

// Sinks — the delivery seam and its built-in destinations
export {
  httpReportSink,
  memoryReportSink,
  consoleReportSink,
  ReportDeliveryError,
  type ReportSink,
  type HttpReportSinkOptions,
  type MemoryReportSink,
} from './ReportSink';
