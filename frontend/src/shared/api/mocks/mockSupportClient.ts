import { ApiRequestError } from '@/shared/api/httpClient';
import type { SupportGateway } from '@/shared/api/httpSupportClient';
import type { CreateSupportTicketPayload, SupportTicket } from '@/shared/contracts/support';

const STORAGE_KEY = 'sofons_mock_support_tickets_v1';

function createSeedTickets(): SupportTicket[] {
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  return [
    {
      id: 'sup_01',
      ticketNumber: 'SUP-2026-108',
      category: 'ACCOUNT_VERIFICATION',
      priority: 'HIGH',
      status: 'IN_REVIEW',
      subject: 'WHO-GMP & ISO 9001 certificate annual renewal upload',
      description:
        'Uploaded our renewed WHO-GMP certificate for the Bengaluru API facility. Please verify so the trust badge remains active across supplier listings.',
      referenceCode: 'CERT-BLR-2026',
      latestResponse:
        'Our regulatory desk received your PDF and is validating certificate #GMP-KA-2026-884.',
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(4),
    },
    {
      id: 'sup_02',
      ticketNumber: 'SUP-2026-094',
      category: 'SUBSCRIPTION_CREDITS',
      priority: 'NORMAL',
      status: 'RESOLVED',
      subject: 'Contact unlock credit summary for Q1 export quota',
      description:
        'Need clarification on contact unlock credit deductions when revisiting an already unlocked buyer inquiry.',
      latestResponse:
        'Once a partner inquiry contact is unlocked, revisiting that thread does not deduct additional subscription credits.',
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(72),
    },
  ];
}

function readTickets(): SupportTicket[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedTickets();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SupportTicket[]) : createSeedTickets();
  } catch {
    return createSeedTickets();
  }
}

function writeTickets(items: SupportTicket[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function delay(ms = 140): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const mockSupportClient: SupportGateway = {
  async listTickets(): Promise<SupportTicket[]> {
    await delay();
    return readTickets();
  },

  async createTicket(payload: CreateSupportTicketPayload): Promise<SupportTicket> {
    await delay(180);
    const current = readTickets();
    const now = new Date().toISOString();
    const nextNum = 109 + current.length;
    const created: SupportTicket = {
      id: `sup_${Date.now()}`,
      ticketNumber: `SUP-2026-${nextNum}`,
      category: payload.category,
      priority: payload.priority,
      status: 'OPEN',
      subject: payload.subject.trim(),
      description: payload.description.trim(),
      referenceCode: payload.referenceCode?.trim() || undefined,
      latestResponse:
        'Ticket logged with the Sofons partner support desk. Average response time is under 4 business hours.',
      createdAt: now,
      updatedAt: now,
    };
    const next = [created, ...current];
    writeTickets(next);
    return created;
  },

  async resolveTicket(id: string): Promise<SupportTicket> {
    await delay(100);
    const items = readTickets();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/NOT_FOUND',
        title: 'NOT_FOUND',
        status: 404,
        detail: 'Support ticket not found.',
        code: 'NOT_FOUND',
      });
    }
    const updated: SupportTicket = {
      ...items[idx]!,
      status: 'RESOLVED',
      updatedAt: new Date().toISOString(),
    };
    items[idx] = updated;
    writeTickets(items);
    return updated;
  },
};
