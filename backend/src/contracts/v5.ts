import { z } from 'zod';

export const NotificationKindSchema = z.enum([
  'INQUIRY_NEW',
  'INQUIRY_REPLY',
  'SMART_MATCH',
  'SUPPORT_UPDATE',
  'KYC_VERIFIED',
]);
export type NotificationKind = z.infer<typeof NotificationKindSchema>;

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  targetRoute: string;
  entityId?: string;
  isRead: boolean;
  createdAt: string;
}

export const EVENTS_POLL_INTERVAL_MS = 10 * 60 * 1000;

export interface EventsPollResponse {
  data: NotificationItem[];
  unreadCount: number;
  serverTime: string;
  pollIntervalMs: number;
}

export const VerificationStatusSchema = z.enum(['PENDING', 'VERIFIED', 'REJECTED']);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const ReviewKycDocumentSchema = z.object({
  status: z.enum(['VERIFIED', 'REJECTED']),
  notes: z.string().trim().max(300).optional().default(''),
});

export const VerifyCompanySchema = z.object({
  verified: z.boolean(),
  notes: z.string().trim().max(300).optional().default(''),
});

export const SubmitKycSchema = z.object({
  notes: z.string().trim().max(500).optional().default(''),
});

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}
