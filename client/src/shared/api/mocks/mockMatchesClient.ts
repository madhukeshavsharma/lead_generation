import type { MatchesGateway } from '@/shared/api/httpMatchesClient';
import { ApiRequestError } from '@/shared/api/httpClient';
import type { MatchStatus, TradeMatch } from '@/shared/contracts/matches';

const STORAGE_KEY = 'sofons_mock_matches_v4';

function createSeedMatches(): TradeMatch[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'mtc_01',
      direction: 'FOR_BUYER',
      status: 'NEW',
      overallScore: 96,
      category: 'APIs',
      counterpartyUserId: 'usr_rheinpharm_02',
      counterpartyCompanyId: 'cmp_rheinpharm_02',
      counterpartyCompany: 'RheinPharm Synthesis GmbH',
      counterpartyLocation: 'Basel / Lörrach, Germany',
      counterpartyVerified: true,
      requirementTitle: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
      requirementRef: 'RFQ-2026-014',
      requiredQty: 1200,
      unit: 'kg',
      targetUnitPrice: 112,
      currency: 'USD',
      neededBy: '2027-01-25',
      productTitle: 'Micronized Atorvastatin Calcium Trihydrate API (CEP)',
      productSku: 'RP-ATV-344',
      productMoq: 250,
      productMinPrice: 98,
      productMaxPrice: 114,
      leadTimeDays: 14,
      factors: [
        {
          label: 'Purity & Regulatory Fit',
          weight: 45,
          score: 98,
          detail: 'Exact CAS 344423-98-9, valid CEP & EU-GMP audit status',
        },
        {
          label: 'MOQ & Price Fit',
          weight: 30,
          score: 94,
          detail: '1,200 kg clears 250 kg MOQ within $112/kg target',
        },
        {
          label: 'Cold-Chain & Timeline',
          weight: 25,
          score: 95,
          detail: '14-day release with COA aligns with CIF Hamburg window',
        },
      ],
      computedAt: now,
    },
    {
      id: 'mtc_02',
      direction: 'FOR_SUPPLIER',
      status: 'NEW',
      overallScore: 93,
      category: 'APIs',
      counterpartyUserId: 'usr_nordic_03',
      counterpartyCompanyId: 'cmp_nordic_03',
      counterpartyCompany: 'Nordic BioFormulations AB',
      counterpartyLocation: 'Uppsala, Sweden',
      counterpartyVerified: true,
      requirementTitle: 'Metformin HCl API (USP/EP, Low Nitrosamine)',
      requirementRef: 'RFQ-2026-088',
      requiredQty: 1500,
      unit: 'kg',
      targetUnitPrice: 8.1,
      currency: 'USD',
      neededBy: '2027-02-05',
      productTitle: 'Metformin Hydrochloride API (USP / EP Grade)',
      productSku: 'API-MET-500',
      productMoq: 500,
      productMinPrice: 6.8,
      productMaxPrice: 8.4,
      leadTimeDays: 14,
      factors: [
        {
          label: 'Purity & Regulatory Fit',
          weight: 45,
          score: 96,
          detail: 'Matches CAS 1115-70-4, CEP & <0.03 ppm NDMA limit',
        },
        {
          label: 'MOQ & Price Fit',
          weight: 30,
          score: 90,
          detail: '1,500 kg clears 500 kg MOQ; $8.10 sits in $6.80–$8.40 band',
        },
        {
          label: 'Logistics & Lead SLA',
          weight: 25,
          score: 92,
          detail: '14-day batch release satisfies air/sea arrival schedule',
        },
      ],
      computedAt: now,
    },
    {
      id: 'mtc_03',
      direction: 'FOR_SUPPLIER',
      status: 'VIEWED',
      overallScore: 89,
      category: 'Chemical',
      counterpartyUserId: 'usr_gulfmed_05',
      counterpartyCompanyId: 'cmp_gulfmed_05',
      counterpartyCompany: 'GulfMed Analytical & Labs LLC',
      counterpartyLocation: 'Dubai, UAE',
      counterpartyVerified: false,
      requirementTitle: 'Gradient HPLC Acetonitrile (CAS 75-05-8)',
      requirementRef: 'RFQ-2026-104',
      requiredQty: 4000,
      unit: 'liters',
      targetUnitPrice: 250,
      currency: 'INR',
      neededBy: '2027-01-18',
      productTitle: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
      productSku: 'SOL-ACN-999',
      productMoq: 2000,
      productMinPrice: 215,
      productMaxPrice: 265,
      leadTimeDays: 7,
      factors: [
        {
          label: 'Purity & Spec Fit',
          weight: 45,
          score: 88,
          detail: '99.9% UV-grade assay & <0.02% KF moisture aligned',
        },
        {
          label: 'MOQ & Price Fit',
          weight: 30,
          score: 91,
          detail: '4,000 L meets 2,000 L MOQ within INR 250/L budget',
        },
        {
          label: 'Hazmat & Timeline',
          weight: 25,
          score: 89,
          detail: '7-day dispatch in UN Class 3 compliant steel drums',
        },
      ],
      computedAt: now,
    },
    {
      id: 'mtc_04',
      direction: 'FOR_BUYER',
      status: 'CONTACTED',
      overallScore: 91,
      category: 'Chemical',
      counterpartyUserId: 'usr_ankleshwar_04',
      counterpartyCompanyId: 'cmp_ankleshwar_04',
      counterpartyCompany: 'Ankleshwar PureChem Industries',
      counterpartyLocation: 'Ankleshwar, Gujarat, India',
      counterpartyVerified: true,
      requirementTitle: 'Pharma-Grade Isopropyl Alcohol (IPA 99.9% IP/USP)',
      requirementRef: 'RFQ-2026-019',
      requiredQty: 40,
      unit: 'drums',
      targetUnitPrice: 21500,
      currency: 'INR',
      neededBy: '2027-01-12',
      productTitle: 'USP/IP Grade Isopropyl Alcohol (99.9% Anhydrous)',
      productSku: 'APC-IPA-999',
      productMoq: 10,
      productMinPrice: 20800,
      productMaxPrice: 22100,
      leadTimeDays: 5,
      factors: [
        {
          label: 'Purity & Spec Fit',
          weight: 45,
          score: 94,
          detail: 'IP/USP 99.9% assay, non-volatile residue <10 ppm COA',
        },
        {
          label: 'MOQ & Price Fit',
          weight: 30,
          score: 87,
          detail: '40 drums meets 10-drum MOQ inside INR 21,500 target',
        },
        {
          label: 'Domestic DDP SLA',
          weight: 25,
          score: 93,
          detail: 'Tanker/drum hazmat fleet delivers in 5 business days',
        },
      ],
      computedAt: now,
    },
  ];
}

function readMatches(): TradeMatch[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedMatches();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      const seeded = createSeedMatches();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed as TradeMatch[];
  } catch {
    return createSeedMatches();
  }
}

function writeMatches(items: TradeMatch[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function delay(ms = 180): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const mockMatchesClient: MatchesGateway = {
  async listMatches(): Promise<TradeMatch[]> {
    await delay();
    return readMatches();
  },

  async updateMatchStatus(id: string, status: MatchStatus): Promise<TradeMatch> {
    await delay(140);
    const items = readMatches();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/NOT_FOUND',
        title: 'NOT_FOUND',
        status: 404,
        detail: 'Match record not found.',
        code: 'NOT_FOUND',
      });
    }
    const updated: TradeMatch = {
      ...items[idx]!,
      status,
    };
    items[idx] = updated;
    writeMatches(items);
    return updated;
  },
};
