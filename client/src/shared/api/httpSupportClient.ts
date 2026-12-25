import { requestJson } from '@/shared/api/httpClient';
import type { CreateSupportTicketPayload, SupportTicket } from '@/shared/contracts/support';

export interface SupportGateway {
  listTickets(): Promise<SupportTicket[]>;
  createTicket(payload: CreateSupportTicketPayload): Promise<SupportTicket>;
  resolveTicket(id: string): Promise<SupportTicket>;
}

export const httpSupportClient: SupportGateway = {
  async listTickets(): Promise<SupportTicket[]> {
    const res = await requestJson<{ data: SupportTicket[] }>('/support/tickets', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async createTicket(payload: CreateSupportTicketPayload): Promise<SupportTicket> {
    const res = await requestJson<{ data: SupportTicket }>('/support/tickets', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.data;
  },

  async resolveTicket(id: string): Promise<SupportTicket> {
    const res = await requestJson<{ data: SupportTicket }>(
      `/support/tickets/${encodeURIComponent(id)}/resolve`,
      {
        method: 'PATCH',
        auth: true,
      },
    );
    return res.data;
  },
};
