export type NotificationKind =
  | 'INQUIRY_NEW'
  | 'INQUIRY_REPLY'
  | 'SMART_MATCH'
  | 'SUPPORT_UPDATE'
  | 'KYC_VERIFIED';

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

export interface NotificationListResponse {
  data: NotificationItem[];
  unreadCount: number;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export type SseConnectionState = 'connecting' | 'connected' | 'disconnected';
