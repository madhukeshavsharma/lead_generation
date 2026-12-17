import { requestJson } from '@/shared/api/httpClient';
import type {
  BuyerRequirement,
  RequirementStatus,
  UpsertRequirementPayload,
} from '@/shared/contracts/buyerCatalog';

export interface BuyerCatalogGateway {
  listRequirements(): Promise<BuyerRequirement[]>;
  createRequirement(payload: UpsertRequirementPayload): Promise<BuyerRequirement>;
  updateRequirement(id: string, payload: UpsertRequirementPayload): Promise<BuyerRequirement>;
  updateRequirementStatus(id: string, status: RequirementStatus): Promise<BuyerRequirement>;
  deleteRequirement(id: string): Promise<void>;
}

export const httpBuyerCatalogClient: BuyerCatalogGateway = {
  async listRequirements(): Promise<BuyerRequirement[]> {
    const res = await requestJson<{ data: BuyerRequirement[] }>('/requirements', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async createRequirement(payload: UpsertRequirementPayload): Promise<BuyerRequirement> {
    const res = await requestJson<{ requirement: BuyerRequirement }>('/requirements', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.requirement;
  },

  async updateRequirement(
    id: string,
    payload: UpsertRequirementPayload,
  ): Promise<BuyerRequirement> {
    const res = await requestJson<{ requirement: BuyerRequirement }>(
      `/requirements/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: payload,
        auth: true,
      },
    );
    return res.requirement;
  },

  async updateRequirementStatus(
    id: string,
    status: RequirementStatus,
  ): Promise<BuyerRequirement> {
    const res = await requestJson<{ requirement: BuyerRequirement }>(
      `/requirements/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: { status },
        auth: true,
      },
    );
    return res.requirement;
  },

  async deleteRequirement(id: string): Promise<void> {
    await requestJson<void>(`/requirements/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
