import type { BuyerCatalogGateway } from '@/shared/api/httpBuyerCatalogClient';
import { ApiRequestError } from '@/shared/api/httpClient';
import { consumeMockQuota } from '@/shared/api/mocks/mockAuthClient';
import type {
  BuyerRequirement,
  RequirementStatus,
  UpsertRequirementPayload,
} from '@/shared/contracts/buyerCatalog';

const STORAGE_KEY = 'sofons_mock_buyer_catalog_v3';

function createSeedRequirements(): BuyerRequirement[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'req_seed_01',
      title: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
      referenceCode: 'RFQ-2026-014',
      category: 'APIs',
      description:
        'Quarterly supply contract for micronized Atorvastatin Calcium Trihydrate with valid CEP/USDMF, stability data, and full COA.',
      requiredQty: 1200,
      unit: 'kg',
      targetUnitPrice: 112,
      currency: 'USD',
      neededBy: '2027-01-25',
      deliveryCountry: 'Germany',
      incoterms: 'CIF',
      urgency: 'PRIORITY',
      requiredSpecs: [
        { key: 'CAS Number', value: '344423-98-9' },
        { key: 'Regulatory Filing', value: 'CEP / USDMF / WHO-GMP' },
      ],
      status: 'OPEN',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'req_seed_02',
      title: 'Pharma-Grade Isopropyl Alcohol (IPA 99.9% IP/USP)',
      referenceCode: 'RFQ-2026-019',
      category: 'Chemical',
      description:
        'Low-residue pharma-grade IPA in 160 kg sealed UN-certified HDPE drums with batch COA for cleanroom & API crystallization.',
      requiredQty: 40,
      unit: 'drums',
      targetUnitPrice: 21500,
      currency: 'INR',
      neededBy: '2027-01-12',
      deliveryCountry: 'India',
      incoterms: 'DDP',
      urgency: 'URGENT',
      requiredSpecs: [
        { key: 'CAS Number', value: '67-63-0' },
        { key: 'Assay Purity', value: '>= 99.9% (IP / USP)' },
      ],
      status: 'OPEN',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'req_seed_03',
      title: 'Microcrystalline Cellulose (MCC PH-102 Excipient)',
      referenceCode: 'RFQ-2026-022',
      category: 'Pharma',
      description:
        'Directly compressible pharmaceutical-grade MCC PH-102 powder in 25 kg multi-wall lined bags; EXCiPACT or IPEC-GMP preferred.',
      requiredQty: 10,
      unit: 'tons',
      targetUnitPrice: 3250,
      currency: 'USD',
      neededBy: '2027-02-10',
      deliveryCountry: 'Italy',
      incoterms: 'FOB',
      urgency: 'STANDARD',
      requiredSpecs: [
        { key: 'CAS Number', value: '9004-34-6' },
        { key: 'Moisture (LOD)', value: '<= 5.0%' },
      ],
      status: 'DRAFT',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function readRequirements(): BuyerRequirement[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedRequirements();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as BuyerRequirement[];
  } catch {
    return createSeedRequirements();
  }
}

function writeRequirements(items: BuyerRequirement[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function delay(ms = 220): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const mockBuyerCatalogClient: BuyerCatalogGateway = {
  async listRequirements(): Promise<BuyerRequirement[]> {
    await delay(160);
    return readRequirements();
  },

  async createRequirement(payload: UpsertRequirementPayload): Promise<BuyerRequirement> {
    await delay();
    const items = readRequirements();
    if (
      items.some(
        (item) => item.referenceCode.toLowerCase() === payload.referenceCode.toLowerCase(),
      )
    ) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/CONFLICT',
        title: 'CONFLICT',
        status: 409,
        detail: `Requirement reference "${payload.referenceCode}" already exists.`,
        code: 'CONFLICT',
      });
    }

    consumeMockQuota('BUYER_LEAD');

    const now = new Date().toISOString();
    const created: BuyerRequirement = {
      ...payload,
      id: `req_${Date.now().toString(36)}`,
      createdAt: now,
      updatedAt: now,
    };
    writeRequirements([created, ...items]);
    return created;
  },

  async updateRequirement(
    id: string,
    payload: UpsertRequirementPayload,
  ): Promise<BuyerRequirement> {
    await delay();
    const items = readRequirements();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/NOT_FOUND',
        title: 'NOT_FOUND',
        status: 404,
        detail: 'Buyer requirement not found.',
        code: 'NOT_FOUND',
      });
    }

    const existing = items[idx]!;
    const updated: BuyerRequirement = {
      ...existing,
      ...payload,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    items[idx] = updated;
    writeRequirements(items);
    return updated;
  },

  async updateRequirementStatus(
    id: string,
    status: RequirementStatus,
  ): Promise<BuyerRequirement> {
    await delay(150);
    const items = readRequirements();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/NOT_FOUND',
        title: 'NOT_FOUND',
        status: 404,
        detail: 'Buyer requirement not found.',
        code: 'NOT_FOUND',
      });
    }
    const updated: BuyerRequirement = {
      ...items[idx]!,
      status,
      updatedAt: new Date().toISOString(),
    };
    items[idx] = updated;
    writeRequirements(items);
    return updated;
  },

  async deleteRequirement(id: string): Promise<void> {
    await delay(150);
    const next = readRequirements().filter((item) => item.id !== id);
    writeRequirements(next);
  },
};
