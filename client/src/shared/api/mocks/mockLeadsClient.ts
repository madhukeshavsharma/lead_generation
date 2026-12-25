import type { LeadsGateway } from '@/shared/api/httpLeadsClient';
import type { ActivityFeedEvent, LeadsQuery, TradeLeadItem } from '@/shared/contracts/leads';

const SENT_LEADS_STORAGE_KEY = 'sofons_connected_leads_v1';

const SEED_LEADS: TradeLeadItem[] = [
  {
    id: 'lead-1',
    kind: 'BUYER_NEED',
    title: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
    category: 'APIs',
    casNumber: '344423-98-9',
    gradeOrFiling: 'EP / USDMF / WHO-GMP',
    quantityLabel: '1,200 kg',
    location: 'Basel / Lörrach, Germany',
    incoterms: 'CIF',
    timeline: 'Within 30d',
    verified: true,
    summary:
      'Quarterly supply contract for micronized Atorvastatin Calcium Trihydrate with valid CEP/USDMF, stability data, and full batch COA.',
    highlights: [
      'Valid CEP or active USDMF with Letter of Access required',
      'Particle size distribution d90 <= 20 microns',
      '25 kg double-polyethylene lined HDPE fiber drums',
    ],
    partnerUserId: 'usr_tobias_keller_01',
    partnerCompanyId: 'cmp_basel_pharma_01',
    partnerCompany: 'Basel Pharma AG',
    partnerContact: 'Dr. Tobias Keller',
    alreadyConnected: false,
  },
  {
    id: 'lead-2',
    kind: 'SUPPLIER_OFFER',
    title: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
    category: 'Chemical',
    casNumber: '75-05-8',
    gradeOrFiling: 'HPLC Gradient / ISO 9001',
    quantityLabel: 'MOQ 2,000 L',
    location: 'Ankleshwar, India',
    incoterms: 'FOB / CIF',
    timeline: '7d dispatch',
    verified: true,
    summary:
      'Analytical gradient HPLC solvent engineered for QC labs and API synthesis, supplied in UN Class 3 approved 200 L drums.',
    highlights: [
      'Purity >= 99.9% (GC) with KF water content < 0.02%',
      'UV absorbance < 0.01 AU at 254 nm',
      'Full batch COA and UN hazmat sea-freight documentation',
    ],
    partnerUserId: 'usr_meera_shah_02',
    partnerCompanyId: 'cmp_gujarat_solvents_02',
    partnerCompany: 'Gujarat Solvents Pvt Ltd',
    partnerContact: 'Meera Shah',
    alreadyConnected: false,
  },
  {
    id: 'lead-3',
    kind: 'BUYER_NEED',
    title: 'Microcrystalline Cellulose (MCC PH-102 Excipient)',
    category: 'Pharma',
    casNumber: '9004-34-6',
    gradeOrFiling: 'USP-NF / Ph. Eur. / IPEC-GMP',
    quantityLabel: '10 Tons',
    location: 'Milan, Italy',
    incoterms: 'FOB / CIF',
    timeline: 'Within 45d',
    verified: true,
    summary:
      'Directly compressible pharmaceutical-grade MCC PH-102 powder in 25 kg multi-wall lined bags with EXCiPACT certification.',
    highlights: [
      'Loss on drying (LOD) <= 5.0% and bulk density 0.28–0.33 g/cm³',
      'EXCiPACT or IPEC-GMP third-party audit certificate',
      'Nitrosamine & elemental impurity (ICH Q3D) statement',
    ],
    partnerUserId: 'usr_marco_rossi_03',
    partnerCompanyId: 'cmp_lombardia_pharma_03',
    partnerCompany: 'Lombardia PharmaForm S.r.l.',
    partnerContact: 'Marco Rossi',
    alreadyConnected: false,
  },
  {
    id: 'lead-4',
    kind: 'SUPPLIER_OFFER',
    title: 'Metformin Hydrochloride API (USP / EP Grade)',
    category: 'APIs',
    casNumber: '1115-70-4',
    gradeOrFiling: 'CEP / WHO-GMP / USP',
    quantityLabel: 'MOQ 500 kg',
    location: 'Hyderabad, India',
    incoterms: 'FOB / CIF',
    timeline: '14d dispatch',
    verified: true,
    summary:
      'WHO-GMP and CEP-certified crystalline API with nitrosamine < 0.03 ppm analytical report and 25 kg export drum packaging.',
    highlights: [
      'Assay 99.5% – 100.5% on dried basis (USP / EP compliant)',
      'NDMA impurity < 0.03 ppm verified by LC-MS/MS',
      'Immediate container & air-freight dispatch capacity',
    ],
    partnerUserId: 'usr_ananya_rao_04',
    partnerCompanyId: 'cmp_deccan_api_04',
    partnerCompany: 'Deccan API Formulations',
    partnerContact: 'Ananya Rao',
    alreadyConnected: false,
  },
  {
    id: 'lead-5',
    kind: 'BUYER_NEED',
    title: 'Sitagliptin Phosphate Chiral Intermediate (KSM)',
    category: 'Pharma',
    casNumber: '486460-32-6',
    gradeOrFiling: 'DMF Technical Package',
    quantityLabel: '300 kg',
    location: 'Dubai, UAE',
    incoterms: 'CIF',
    timeline: 'Within 25d',
    verified: false,
    summary:
      'Seeking >= 99.6% ee chiral purity intermediate manufactured in ISO 9001 reactors with single impurity under 0.1%.',
    highlights: [
      'Chiral purity >= 99.6% ee (Chiral HPLC)',
      'Residual solvents within ICH Q3C limits',
      'Sample 100 g COA qualification batch prior to commercial PO',
    ],
    partnerUserId: 'usr_omar_rashid_05',
    partnerCompanyId: 'cmp_emirates_finechem_05',
    partnerCompany: 'Emirates FineChem FZE',
    partnerContact: 'Omar Al-Rashid',
    alreadyConnected: false,
  },
  {
    id: 'lead-6',
    kind: 'SUPPLIER_OFFER',
    title: 'L-Glutamine Fermentation Grade (Biotech / USP)',
    category: 'Pharma',
    casNumber: '56-85-9',
    gradeOrFiling: 'USP / Kosher / Non-GMO',
    quantityLabel: 'MOQ 250 kg',
    location: 'Bengaluru, India',
    incoterms: 'FOB / DDP',
    timeline: '10d dispatch',
    verified: true,
    summary:
      'Non-GMO microbial fermentation L-Glutamine with bacterial endotoxin testing, heavy metals COA, and temperature-controlled shipping.',
    highlights: [
      'Assay 98.5% – 101.5% with specific rotation +6.3° to +7.3°',
      'Endotoxin < 0.5 EU/mg for bioprocess & media applications',
      '25 kg vacuum-sealed aluminum foil bags inside fiber drums',
    ],
    partnerUserId: 'usr_karthik_nair_06',
    partnerCompanyId: 'cmp_bengaluru_bio_06',
    partnerCompany: 'Bengaluru BioFerment Pvt Ltd',
    partnerContact: 'Karthik Nair',
    alreadyConnected: false,
  },
];

const SEED_ACTIVITY_FEED: ActivityFeedEvent[] = [
  {
    id: 'act-1',
    kind: 'DEAL_CLOSED',
    badge: 'Deal Closed',
    title: '1,500 kg Metformin HCl API (USP/EP)',
    detail: 'Hyderabad → Hamburg · CIF · WHO-GMP verified batch',
    timeAgo: 'Just now',
    targetRoute: '/leads',
  },
  {
    id: 'act-2',
    kind: 'BUYER_LEAD',
    badge: 'New Buying Lead Posted',
    title: 'Atorvastatin Calcium API (1,200 kg)',
    detail: 'Basel, Germany · EP / USDMF · CEP LoA required',
    timeAgo: '2m ago',
    targetRoute: '/leads',
  },
  {
    id: 'act-3',
    kind: 'SUPPLIER_LEAD',
    badge: 'New Supplier Lead Posted',
    title: 'Sitagliptin Phosphate Intermediate (KSM)',
    detail: 'MOQ 100 kg · Chiral purity ≥99.6% ee · DMF ready',
    timeAgo: '4m ago',
    targetRoute: '/leads',
  },
  {
    id: 'act-4',
    kind: 'DEAL_CLOSED',
    badge: 'Deal Closed',
    title: '4,000 L HPLC-Grade Acetonitrile (99.9%)',
    detail: 'Ankleshwar → Dubai · UN Class 3 drum shipment',
    timeAgo: '7m ago',
    targetRoute: '/leads',
  },
  {
    id: 'act-5',
    kind: 'BUYER_LEAD',
    badge: 'New Buying Lead Posted',
    title: 'Microcrystalline Cellulose PH-102 (10 Tons)',
    detail: 'Milan, Italy · IPEC-GMP / EXCiPACT · FOB / CIF',
    timeAgo: '11m ago',
    targetRoute: '/leads',
  },
  {
    id: 'act-6',
    kind: 'SUPPLIER_LEAD',
    badge: 'New Supplier Lead Posted',
    title: 'L-Glutamine Fermentation Grade (USP)',
    detail: 'Bengaluru, India · MOQ 250 kg · Endotoxin <0.5 EU/mg',
    timeAgo: '15m ago',
    targetRoute: '/leads',
  },
];

function readConnectedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SENT_LEADS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []);
  } catch {
    return new Set();
  }
}

export const mockLeadsClient: LeadsGateway = {
  async listLeads(query: LeadsQuery = {}, authenticated = false): Promise<TradeLeadItem[]> {
    const connected = authenticated ? readConnectedIds() : new Set<string>();
    const q = (query.q ?? '').trim().toLowerCase();
    const kind = query.kind ?? 'ALL';
    const category = query.category ?? 'ALL';

    return SEED_LEADS.map((item) => ({
      ...item,
      alreadyConnected: connected.has(item.id),
    })).filter((lead) => {
      if (kind !== 'ALL' && lead.kind !== kind) return false;
      if (category !== 'ALL' && lead.category !== category) return false;
      if (!q) return true;
      return `${lead.title} ${lead.category} ${lead.casNumber} ${lead.gradeOrFiling} ${lead.location} ${lead.summary}`
        .toLowerCase()
        .includes(q);
    });
  },

  async listActivityFeed(): Promise<ActivityFeedEvent[]> {
    return SEED_ACTIVITY_FEED;
  },
};
