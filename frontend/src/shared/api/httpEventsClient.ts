import { getAccessToken, requestJson } from '@/shared/api/httpClient';
import { clientEnv } from '@/shared/config/env';
import type {
  AuditLogEntry,
  NotificationItem,
  NotificationListResponse,
  SseConnectionState,
} from '@/shared/contracts/events';

export interface EventsGateway {
  listNotifications(): Promise<NotificationListResponse>;
  markNotificationRead(id: string): Promise<NotificationItem>;
  markAllNotificationsRead(): Promise<{ updatedCount: number }>;
  listAuditLogs(): Promise<AuditLogEntry[]>;
  subscribeEvents(handlers: {
    onNotification: (notification: NotificationItem) => void;
    onStateChange?: (state: SseConnectionState) => void;
  }): () => void;
}

function parseSseChunk(
  buffer: string,
  onEvent: (eventName: string, dataText: string) => void,
): string {
  const blocks = buffer.split('\n\n');
  const remainder = blocks.pop() ?? '';

  for (const block of blocks) {
    if (!block.trim() || block.startsWith(':')) {
      continue;
    }
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) {
        eventName = line.slice('event:'.length).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice('data:'.length).trim());
      }
    }
    if (dataLines.length > 0) {
      onEvent(eventName, dataLines.join('\n'));
    }
  }

  return remainder;
}

export const httpEventsClient: EventsGateway = {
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

  subscribeEvents({ onNotification, onStateChange }): () => void {
    let closed = false;
    let activeController: AbortController | null = null;
    let reconnectTimer: number | null = null;

    const connect = async () => {
      if (closed) return;
      const token = getAccessToken();
      if (!token) {
        onStateChange?.('disconnected');
        return;
      }

      onStateChange?.('connecting');
      const controller = new AbortController();
      activeController = controller;

      try {
        const response = await fetch(`${clientEnv.apiBaseUrl}/events`, {
          method: 'GET',
          headers: {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(`SSE HTTP ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (!closed) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          buffer = parseSseChunk(buffer, (eventName, dataText) => {
            if (eventName === 'connected') {
              onStateChange?.('connected');
              return;
            }
            if (eventName === 'notification') {
              try {
                const parsed = JSON.parse(dataText) as NotificationItem;
                onNotification(parsed);
              } catch {
                // Ignore malformed SSE notification JSON
              }
            }
          });
        }
      } catch {
        // Reconnect unless explicitly closed
      }

      if (!closed) {
        onStateChange?.('disconnected');
        reconnectTimer = window.setTimeout(() => {
          void connect();
        }, 5000);
      }
    };

    void connect();

    return () => {
      closed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      activeController?.abort();
    };
  },
};
