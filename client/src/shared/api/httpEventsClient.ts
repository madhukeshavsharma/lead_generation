import { requestJson } from '@/shared/api/httpClient';
import {
  EVENTS_POLL_INTERVAL_MS,
  type AuditLogEntry,
  type EventsPollResponse,
  type NotificationItem,
  type NotificationListResponse,
  type SseConnectionState,
} from '@/shared/contracts/events';

export interface EventsGateway {
  pollEvents(): Promise<EventsPollResponse>;
  listNotifications(): Promise<NotificationListResponse>;
  markNotificationRead(id: string): Promise<NotificationItem>;
  markAllNotificationsRead(): Promise<{ updatedCount: number }>;
  listAuditLogs(): Promise<AuditLogEntry[]>;
  subscribeEvents(handlers: {
    onSync: (payload: EventsPollResponse) => void;
    onStateChange?: (state: SseConnectionState) => void;
  }): () => void;
}

export const httpEventsClient: EventsGateway = {
  async pollEvents(): Promise<EventsPollResponse> {
    return requestJson<EventsPollResponse>('/events', {
      method: 'GET',
      auth: true,
    });
  },

  async listNotifications(): Promise<NotificationListResponse> {
    return requestJson<NotificationListResponse>('/notifications', {
      method: 'GET',
      auth: true,
    });
  },

  async markNotificationRead(id: string): Promise<NotificationItem> {
    const res = await requestJson<{ data: NotificationItem }>(
      `/notifications/${encodeURIComponent(id)}/read`,
      {
        method: 'PATCH',
        auth: true,
      },
    );
    return res.data;
  },

  async markAllNotificationsRead(): Promise<{ updatedCount: number }> {
    return requestJson<{ updatedCount: number }>('/notifications/read-all', {
      method: 'PATCH',
      auth: true,
    });
  },

  async listAuditLogs(): Promise<AuditLogEntry[]> {
    const res = await requestJson<{ data: AuditLogEntry[] }>('/audit-logs', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  subscribeEvents({ onSync, onStateChange }): () => void {
    let closed = false;

    const runPoll = async () => {
      if (closed) return;
      onStateChange?.('connecting');
      try {
        const snapshot = await this.pollEvents();
        if (closed) return;
        onSync(snapshot);
        onStateChange?.('connected');
      } catch {
        if (!closed) {
          onStateChange?.('disconnected');
        }
      }
    };

    void runPoll();
    const intervalId = window.setInterval(() => {
      void runPoll();
    }, EVENTS_POLL_INTERVAL_MS);

    return () => {
      closed = true;
      window.clearInterval(intervalId);
      onStateChange?.('disconnected');
    };
  },
};
