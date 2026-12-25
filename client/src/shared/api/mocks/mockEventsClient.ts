import type { EventsGateway } from '@/shared/api/httpEventsClient';
import {
  EVENTS_POLL_INTERVAL_MS,
  type AuditLogEntry,
  type EventsPollResponse,
  type NotificationItem,
  type NotificationListResponse,
} from '@/shared/contracts/events';

const STORAGE_KEY = 'sofons_mock_events_v1';

interface MockEventsStore {
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
}

function nowOffset(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

const SEED_STORE: MockEventsStore = {
  notifications: [
    {
      id: 'ntf_mock_01',
      kind: 'INQUIRY_REPLY',
      title: 'Partner Replied on Metformin HCl API',
      body: 'RheinPharm Synthesis GmbH confirmed CEP LoA & WHO-GMP dossier availability.',
      targetRoute: '/inquiries',
      entityId: 'inq_mock_01',
      isRead: false,
      createdAt: nowOffset(14),
    },
    {
      id: 'ntf_mock_02',
      kind: 'SMART_MATCH',
      title: '94% Smart Match Detected',
      body: 'Atorvastatin Calcium Trihydrate API (CAS 344423-98-9) paired with Basel Pharma AG.',
      targetRoute: '/matches',
      entityId: 'mtc_mock_01',
      isRead: false,
      createdAt: nowOffset(65),
    },
    {
      id: 'ntf_mock_03',
      kind: 'KYC_VERIFIED',
      title: 'Compliance Profile Ready for Review',
      body: 'WHO-GMP & Drug License certificates are indexed for counterparty verification.',
      targetRoute: '/profile',
      isRead: true,
      createdAt: nowOffset(420),
    },
  ],
  auditLogs: [
    {
      id: 'aud_mock_01',
      actorUserId: 'usr_demo_01',
      action: 'CONTACT_UNLOCKED',
      targetType: 'INQUIRY',
      targetId: 'inq_mock_01',
      metadata: { counterpartyCompany: 'RheinPharm Synthesis GmbH' },
      createdAt: nowOffset(35),
    },
    {
      id: 'aud_mock_02',
      actorUserId: 'usr_demo_01',
      action: 'DOCUMENT_UPLOADED',
      targetType: 'COMPANY_DOCUMENT',
      targetId: 'doc_gmp_01',
      metadata: { docType: 'GMP_CERTIFICATE', fileName: 'WHO_GMP_Certificate_2026.pdf' },
      createdAt: nowOffset(190),
    },
    {
      id: 'aud_mock_03',
      actorUserId: 'usr_demo_01',
      action: 'PROFILE_UPDATED',
      targetType: 'COMPANY',
      targetId: 'cmp_demo_01',
      metadata: { segments: ['Chemical', 'APIs', 'Pharma'] },
      createdAt: nowOffset(520),
    },
  ],
};

function readStore(): MockEventsStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_STORE));
      return structuredClone(SEED_STORE);
    }
    return JSON.parse(raw) as MockEventsStore;
  } catch {
    return structuredClone(SEED_STORE);
  }
}

function writeStore(store: MockEventsStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export const mockEventsClient: EventsGateway = {
  async pollEvents(): Promise<EventsPollResponse> {
    const store = readStore();
    const unreadCount = store.notifications.filter((n) => !n.isRead).length;
    return {
      data: store.notifications,
      unreadCount,
      serverTime: new Date().toISOString(),
      pollIntervalMs: EVENTS_POLL_INTERVAL_MS,
    };
  },

  async listNotifications(): Promise<NotificationListResponse> {
    const store = readStore();
    const unreadCount = store.notifications.filter((n) => !n.isRead).length;
    return { data: store.notifications, unreadCount };
  },

  async markNotificationRead(id: string): Promise<NotificationItem> {
    const store = readStore();
    const found = store.notifications.find((n) => n.id === id);
    if (!found) {
      throw new Error('Notification not found.');
    }
    found.isRead = true;
    writeStore(store);
    return found;
  },

  async markAllNotificationsRead(): Promise<{ updatedCount: number }> {
    const store = readStore();
    let updatedCount = 0;
    store.notifications = store.notifications.map((n) => {
      if (!n.isRead) {
        updatedCount += 1;
        return { ...n, isRead: true };
      }
      return n;
    });
    writeStore(store);
    return { updatedCount };
  },

  async listAuditLogs(): Promise<AuditLogEntry[]> {
    const store = readStore();
    return store.auditLogs;
  },

  subscribeEvents({ onSync, onStateChange }): () => void {
    let closed = false;
    const runSync = async () => {
      if (closed) return;
      onStateChange?.('connecting');
      const snapshot = await this.pollEvents();
      if (closed) return;
      onSync(snapshot);
      onStateChange?.('connected');
    };

    const initialTimer = window.setTimeout(() => {
      void runSync();
    }, 100);
    const intervalId = window.setInterval(() => {
      void runSync();
    }, EVENTS_POLL_INTERVAL_MS);

    return () => {
      closed = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      onStateChange?.('disconnected');
    };
  },
};
