import type { Component } from 'vue';
import { AlertTriangle, Check, CheckCheck, Clock } from 'lucide-vue-next';
import { Tones } from '../../../foundation/styles';

/** Defines the delivery state of a chat message. */
export const ChatStatus = {
  /** Refers to a message in flight. */
  Sending: 'sending',
  /** Refers to a message sent to the server. */
  Sent: 'sent',
  /** Refers to a message delivered to the recipient. */
  Delivered: 'delivered',
  /** Refers to a message read by the recipient. */
  Read: 'read',
  /** Refers to a message that failed to send. */
  Failed: 'failed',
} as const;

export type ChatStatus = (typeof ChatStatus)[keyof typeof ChatStatus];

/** Defines the chat bubble color tone. */
export const ChatTone = {
  /** Refers to the neutral inbound bubble. */
  Default: 'default',
  /** Refers to the primary outbound bubble. */
  Primary: 'primary',
  /** Refers to a centered, muted system row. */
  System: 'system',
  /** Refers to a subtle bordered bubble. */
  Subtle: 'subtle',
} as const;

export type ChatTone = (typeof ChatTone)[keyof typeof ChatTone];

/** Contains the bubble classes of each tone; `system` is a bare italic row. */
export const ChatToneClass: Record<ChatTone, string> = {
  default: Tones.soft.neutral,
  primary: Tones.solid.primary,
  system: 'bg-transparent text-muted-foreground italic',
  subtle: `border ${Tones.surface.neutral}`,
};

/** Contains the glyph of each delivery state. */
export const ChatStatusIcon: Record<ChatStatus, Component> = {
  sending: Clock,
  sent: Check,
  delivered: CheckCheck,
  read: CheckCheck,
  failed: AlertTriangle,
};

/** Contains the glyph classes of each delivery state. */
export const ChatStatusIconClass: Record<ChatStatus, string> = {
  sending: 'h-3 w-3',
  sent: 'h-3 w-3',
  delivered: 'h-3 w-3',
  read: 'h-3 w-3 text-info-soft-foreground',
  failed: 'h-3 w-3 text-destructive-soft-foreground',
};
