import type { InquiriesGateway } from '@/shared/api/httpInquiriesClient';
import { ApiRequestError } from '@/shared/api/httpClient';
import { consumeMockQuota } from '@/shared/api/mocks/mockAuthClient';
import type {
  CreateInquiryPayload,
  DealStatus,
  InquiryDecision,
  InquiryMessage,
  InquiryReportReason,
  InquiryStatus,
  TradeInquiry,
} from '@/shared/contracts/inquiries';

const STORAGE_KEY = 'sofons_mock_inquiries_v7';

const MOCK_PARTNER_DIRECTORY: Record<
  string,
  { userId: string; companyId: string; email: string; phone: string }
> = {
  inq_01: { userId: 'usr_helvetia_01', companyId: 'cmp_helvetia_01', email: 'elena.meier@helvetiafinechem.ch', phone: '+41 44 580 42 19' },
  inq_02: { userId: 'usr_rheinpharm_02', companyId: 'cmp_rheinpharm_02', email: 'lukas.weber@rheinpharm.de', phone: '+49 7621 904 118' },
  inq_03: { userId: 'usr_nordic_03', companyId: 'cmp_nordic_03', email: 'astrid.lindholm@nordicbioform.se', phone: '+46 18 444 92 10' },
  inq_04: { userId: 'usr_ankleshwar_04', companyId: 'cmp_ankleshwar_04', email: 'rajesh.patel@ankleshwarpurechem.in', phone: '+91 2646 228 410' },
  inq_05: { userId: 'usr_gulfmed_05', companyId: 'cmp_gulfmed_05', email: 'tariq@gulfmedlabs.ae', phone: '+971 4 388 7420' },
  inq_06: { userId: 'usr_medchem_06', companyId: 'cmp_medchem_06', email: 'c.navarro@medchemiberica.es', phone: '+34 93 412 88 90' },
  inq_07: { userId: 'usr_shinetsu_07', companyId: 'cmp_shinetsu_07', email: 'k.takahashi@shinetsupolymer.jp', phone: '+81 6 6205 4412' },
  inq_08: { userId: 'usr_vapi_08', companyId: 'cmp_vapi_08', email: 'neha.deshmukh@vapisynthtech.in', phone: '+91 260 242 9104' },
  inq_09: { userId: 'usr_alpenchem_09', companyId: 'cmp_alpenchem_09', email: 'stefan.braun@alpenchem.de', phone: '+49 89 4520 7730' },
  inq_10: { userId: 'usr_koreabio_10', companyId: 'cmp_koreabio_10', email: 'mjpark@koreabioactive.kr', phone: '+82 32 710 5541' },
  inq_11: { userId: 'usr_atlantic_11', companyId: 'cmp_atlantic_11', email: 'rachel.miller@atlanticexcipients.com', phone: '+1 732 555 0194' },
  inq_12: { userId: 'usr_deccan_12', companyId: 'cmp_deccan_12', email: 'vikram.reddy@deccanpharma.in', phone: '+91 40 2307 8845' },
  inq_13: { userId: 'usr_balkan_13', companyId: 'cmp_balkan_13', email: 'ivana.kovac@balkanantibiotics.hr', phone: '+385 1 555 0148' },
  inq_14: { userId: 'usr_orient_14', companyId: 'cmp_orient_14', email: 'daniel.tan@orientpetro.sg', phone: '+65 6555 0182' },
};

type SeedInquiry = Omit<TradeInquiry, 'counterpartyUserId' | 'counterpartyCompanyId'> & {
  counterpartyUserId?: string;
  counterpartyCompanyId?: string;
};

function enrichContactFields(items: SeedInquiry[]): TradeInquiry[] {
  return items.map((item) => {
    const partner = MOCK_PARTNER_DIRECTORY[item.id];
    const counterpartyUserId = item.counterpartyUserId ?? partner?.userId ?? `usr_${item.id}`;
    const counterpartyCompanyId = item.counterpartyCompanyId ?? partner?.companyId ?? `cmp_${item.id}`;
    return {
      ...item,
      counterpartyUserId,
      counterpartyCompanyId,
      contactUnlocked: item.contactUnlocked ?? false,
      counterpartyEmail:
        item.counterpartyEmail ??
        partner?.email ??
        `trade.${counterpartyCompanyId}@sofons.tech`,
      counterpartyPhone: item.counterpartyPhone ?? partner?.phone ?? '+91 9522990120',
    };
  });
}

function deriveAutomaticStatus(
  messages: InquiryMessage[],
  decision: InquiryDecision,
): InquiryStatus {
  const hasPartnerMessage = messages.some((m) => m.sender === 'COUNTERPARTY');
  if (!hasPartnerMessage) return 'SENT';
  if (decision === 'ACCEPTED') return 'NEGOTIATING';
  return 'REPLIED';
}

function createSeedInquiries(): SeedInquiry[] {
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  return [
    {
      id: 'inq_01',
      referenceCode: 'INQ-2026-045',
      subject: 'Sitagliptin Phosphate Intermediate (Ketone KSM)',
      casNumber: '486460-32-6',
      category: 'Pharma',
      counterpartyCompany: 'Helvetia FineChem AG',
      counterpartyContact: 'Dr. Elena Meier',
      counterpartyLocation: 'Zurich, Switzerland',
      counterpartyVerified: true,
      sourceType: 'INCOMING_INQUIRY',
      quantityLabel: '300 kg',
      incoterms: 'CIF',
      status: 'REPLIED',
      dealStatus: 'ACTIVE',
      responseDecision: 'PENDING',
      hasUnreadReply: true,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(1),
      lastActivityAt: hoursAgo(1),
      messages: [
        {
          id: 'msg_05a',
          sender: 'COUNTERPARTY',
          senderName: 'Dr. Elena Meier',
          body: 'Hello, we noticed your Sitagliptin Phosphate KSM listing on Sofons. Could you share your latest chiral HPLC COA (>=99.6% ee) and CIF Zurich pricing for 300 kg?',
          sentAt: hoursAgo(1),
        },
      ],
    },
    {
      id: 'inq_02',
      referenceCode: 'INQ-2026-041',
      subject: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
      casNumber: '344423-98-9',
      category: 'APIs',
      counterpartyCompany: 'RheinPharm Synthesis GmbH',
      counterpartyContact: 'Dr. Lukas Weber',
      counterpartyLocation: 'Basel / Lörrach, Germany',
      counterpartyVerified: true,
      sourceType: 'SMART_MATCH',
      quantityLabel: '1,200 kg',
      incoterms: 'CIF',
      status: 'REPLIED',
      dealStatus: 'ACTIVE',
      responseDecision: 'PENDING',
      hasUnreadReply: true,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(26),
      lastActivityAt: hoursAgo(2),
      messages: [
        {
          id: 'msg_01a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Hello RheinPharm team, we connected via RFQ-2026-014 for 1,200 kg micronized Atorvastatin Calcium Trihydrate API (d90 <= 20 microns). Please confirm CEP LoA availability and CIF Hamburg lead time.',
          sentAt: hoursAgo(26),
        },
        {
          id: 'msg_01b',
          sender: 'COUNTERPARTY',
          senderName: 'Dr. Lukas Weber',
          body: 'Thank you for reaching out. Our EU-GMP site has 1,500 kg released stock matching d90 = 14 microns with active CEP. We can offer $106/kg CIF Hamburg with COA and stability summary ready.',
          sentAt: hoursAgo(2),
        },
      ],
    },
    {
      id: 'inq_03',
      referenceCode: 'INQ-2026-038',
      subject: 'Metformin Hydrochloride API (USP / EP Grade)',
      casNumber: '1115-70-4',
      category: 'APIs',
      counterpartyCompany: 'Nordic BioFormulations AB',
      counterpartyContact: 'Astrid Lindholm',
      counterpartyLocation: 'Uppsala, Sweden',
      counterpartyVerified: true,
      sourceType: 'SMART_MATCH',
      quantityLabel: '1,500 kg',
      incoterms: 'CIF',
      status: 'NEGOTIATING',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: true,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(72),
      lastActivityAt: hoursAgo(5),
      messages: [
        {
          id: 'msg_02a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Hi Astrid, following up on your Metformin HCl API requirement (1,500 kg). We can supply CEP-certified USP/EP material at $7.90/kg CIF Stockholm.',
          sentAt: hoursAgo(72),
        },
        {
          id: 'msg_02b',
          sender: 'COUNTERPARTY',
          senderName: 'Astrid Lindholm',
          body: 'Looks promising. Can your QC lab share the latest LC-MS/MS NDMA nitrosamine test report showing <0.03 ppm before we issue the sample PO?',
          sentAt: hoursAgo(30),
        },
        {
          id: 'msg_02c',
          sender: 'YOU',
          senderName: 'You',
          body: 'Confirmed—our latest three validation batches tested <0.015 ppm NDMA. Dispatching COA and 500 g qualification sample specs today.',
          sentAt: hoursAgo(18),
        },
        {
          id: 'msg_02d',
          sender: 'COUNTERPARTY',
          senderName: 'Astrid Lindholm',
          body: 'Received the COA and nitrosamine report. QA approved the spec—please send your proforma for the 1,500 kg commercial lot.',
          sentAt: hoursAgo(5),
        },
      ],
    },
    {
      id: 'inq_04',
      referenceCode: 'INQ-2026-034',
      subject: 'Pharma-Grade Isopropyl Alcohol (IPA 99.9% IP/USP)',
      casNumber: '67-63-0',
      category: 'Chemical',
      counterpartyCompany: 'Ankleshwar PureChem Industries',
      counterpartyContact: 'Rajesh Patel',
      counterpartyLocation: 'Ankleshwar, Gujarat, India',
      counterpartyVerified: true,
      sourceType: 'LEAD_DIRECTORY',
      quantityLabel: '40 drums',
      incoterms: 'DDP',
      status: 'SENT',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(14),
      lastActivityAt: hoursAgo(14),
      messages: [
        {
          id: 'msg_03a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Requested DDP Bengaluru pricing and hazmat tanker/drum dispatch dates for 40 UN-certified 160 kg drums of IPA 99.9% IP/USP grade.',
          sentAt: hoursAgo(14),
        },
      ],
    },
    {
      id: 'inq_05',
      referenceCode: 'INQ-2026-029',
      subject: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
      casNumber: '75-05-8',
      category: 'Chemical',
      counterpartyCompany: 'GulfMed Analytical & Labs LLC',
      counterpartyContact: 'Tariq Al-Mansoor',
      counterpartyLocation: 'Dubai, UAE',
      counterpartyVerified: false,
      sourceType: 'DIRECT_RFQ',
      quantityLabel: '4,000 L',
      incoterms: 'FOB',
      status: 'NEGOTIATING',
      dealStatus: 'DEAL_CLOSED',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(160),
      lastActivityAt: hoursAgo(96),
      messages: [
        {
          id: 'msg_04a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Connected on your 4,000 L Gradient HPLC Acetonitrile RFQ with <0.02% KF moisture guarantee and 7-day FOB Jebel Ali readiness.',
          sentAt: hoursAgo(160),
        },
        {
          id: 'msg_04b',
          sender: 'COUNTERPARTY',
          senderName: 'Tariq Al-Mansoor',
          body: 'UV absorbance and GC purity certificates accepted. Commercial contract #GM-2026-19 finalized for Q1 shipments.',
          sentAt: hoursAgo(96),
        },
      ],
    },
    {
      id: 'inq_06',
      referenceCode: 'INQ-2026-028',
      subject: 'Rosuvastatin Calcium API (USP / Ph.Eur)',
      casNumber: '147098-20-2',
      category: 'APIs',
      counterpartyCompany: 'MedChem Iberica S.L.',
      counterpartyContact: 'Carlos Navarro',
      counterpartyLocation: 'Barcelona, Spain',
      counterpartyVerified: true,
      sourceType: 'SMART_MATCH',
      quantityLabel: '250 kg',
      incoterms: 'CIF',
      status: 'NEGOTIATING',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(32),
      lastActivityAt: hoursAgo(9),
      messages: [
        {
          id: 'msg_06a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Sharing CEP reference and micronized Rosuvastatin Calcium batch data for your 250 kg Spain lot.',
          sentAt: hoursAgo(32),
        },
        {
          id: 'msg_06b',
          sender: 'COUNTERPARTY',
          senderName: 'Carlos Navarro',
          body: 'Batch PSD report looks solid. Confirming packaging in double LDPE bags with aluminum barrier.',
          sentAt: hoursAgo(9),
        },
      ],
    },
    {
      id: 'inq_07',
      referenceCode: 'INQ-2026-027',
      subject: 'Hydroxypropyl Methylcellulose (HPMC E5 / E15)',
      casNumber: '9004-65-3',
      category: 'Pharma',
      counterpartyCompany: 'Shinetsu Polymer Trade KK',
      counterpartyContact: 'Kenji Takahashi',
      counterpartyLocation: 'Osaka, Japan',
      counterpartyVerified: true,
      sourceType: 'DIRECT_RFQ',
      quantityLabel: '2,000 kg',
      incoterms: 'FOB',
      status: 'REPLIED',
      dealStatus: 'ACTIVE',
      responseDecision: 'PENDING',
      hasUnreadReply: true,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(40),
      lastActivityAt: hoursAgo(11),
      messages: [
        {
          id: 'msg_07a',
          sender: 'COUNTERPARTY',
          senderName: 'Kenji Takahashi',
          body: 'We can supply 2,000 kg pharmaceutical grade HPMC E5/E15 with DMF Type IV access and viscosity COA.',
          sentAt: hoursAgo(11),
        },
      ],
    },
    {
      id: 'inq_08',
      referenceCode: 'INQ-2026-026',
      subject: 'Apixaban Intermediate (Chloro-Piperidinone)',
      casNumber: '536759-91-8',
      category: 'Pharma',
      counterpartyCompany: 'Vapi SynthTech FineChem',
      counterpartyContact: 'Neha Deshmukh',
          counterpartyLocation: 'Vapi, Gujarat, India',
      counterpartyVerified: true,
      sourceType: 'LEAD_DIRECTORY',
      quantityLabel: '500 kg',
      incoterms: 'EXW',
      status: 'NEGOTIATING',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(48),
      lastActivityAt: hoursAgo(16),
      messages: [
        {
          id: 'msg_08a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Seeking 500 kg Apixaban intermediate with <=0.10% single unknown impurity.',
          sentAt: hoursAgo(48),
        },
        {
          id: 'msg_08b',
          sender: 'COUNTERPARTY',
          senderName: 'Neha Deshmukh',
          body: 'Current campaign batch #VST-412 passed at 99.78% HPLC purity. Ready for inspection.',
          sentAt: hoursAgo(16),
        },
      ],
    },
    {
      id: 'inq_09',
      referenceCode: 'INQ-2026-025',
      subject: 'Dimethyl Sulfoxide (DMSO Pharma Grade)',
      casNumber: '67-68-5',
      category: 'Chemical',
      counterpartyCompany: 'AlpenChem Solvents GmbH',
      counterpartyContact: 'Stefan Braun',
      counterpartyLocation: 'Munich, Germany',
      counterpartyVerified: true,
      sourceType: 'SMART_MATCH',
      quantityLabel: '6,000 kg',
      incoterms: 'CIF',
      status: 'SENT',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(20),
      lastActivityAt: hoursAgo(20),
      messages: [
        {
          id: 'msg_09a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Requested ICH Q3C residual solvent compliance certificate and ISO tank lead time for 6,000 kg DMSO.',
          sentAt: hoursAgo(20),
        },
      ],
    },
    {
      id: 'inq_10',
      referenceCode: 'INQ-2026-024',
      subject: 'Dapagliflozin Propanediol Monohydrate API',
      casNumber: '960404-48-2',
      category: 'APIs',
      counterpartyCompany: 'Korea BioActive Labs',
      counterpartyContact: 'Min-Jae Park',
      counterpartyLocation: 'Incheon, South Korea',
      counterpartyVerified: true,
      sourceType: 'INCOMING_INQUIRY',
      quantityLabel: '80 kg',
      incoterms: 'CIF',
      status: 'NEGOTIATING',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(55),
      lastActivityAt: hoursAgo(24),
      messages: [
        {
          id: 'msg_10a',
          sender: 'COUNTERPARTY',
          senderName: 'Min-Jae Park',
          body: 'Following up on our 80 kg Dapagliflozin API qualification schedule for Q2 stability.',
          sentAt: hoursAgo(55),
        },
        {
          id: 'msg_10b',
          sender: 'YOU',
          senderName: 'You',
          body: 'Sample dispatch booked via cold-chain courier; tracking details uploaded.',
          sentAt: hoursAgo(24),
        },
      ],
    },
    {
      id: 'inq_11',
      referenceCode: 'INQ-2026-023',
      subject: 'Microcrystalline Cellulose (MCC PH-102)',
      casNumber: '9004-34-6',
      category: 'Pharma',
      counterpartyCompany: 'Atlantic Excipients Corp',
      counterpartyContact: 'Rachel Miller',
      counterpartyLocation: 'New Jersey, USA',
      counterpartyVerified: true,
      sourceType: 'SMART_MATCH',
      quantityLabel: '5,000 kg',
      incoterms: 'FOB',
      status: 'NEGOTIATING',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(62),
      lastActivityAt: hoursAgo(28),
      messages: [
        {
          id: 'msg_11a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Checking pallet availability for 5 MT MCC PH-102 USP/NF.',
          sentAt: hoursAgo(62),
        },
        {
          id: 'msg_11b',
          sender: 'COUNTERPARTY',
          senderName: 'Rachel Miller',
          body: '20 pallets staged at Newark warehouse with full Nitrosamine-free declaration.',
          sentAt: hoursAgo(28),
        },
      ],
    },
    {
      id: 'inq_12',
      referenceCode: 'INQ-2026-022',
      subject: 'Empagliflozin KSM (Bromo-Chloro-Diphenylmethane)',
      casNumber: '461432-23-5',
      category: 'Pharma',
      counterpartyCompany: 'Deccan Pharma Intermediates',
      counterpartyContact: 'Vikram Reddy',
      counterpartyLocation: 'Hyderabad, India',
      counterpartyVerified: true,
      sourceType: 'LEAD_DIRECTORY',
      quantityLabel: '750 kg',
      incoterms: 'DDP',
      status: 'SENT',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(36),
      lastActivityAt: hoursAgo(36),
      messages: [
        {
          id: 'msg_12a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Requested DDP Hyderabad quote and impurity profile for 750 kg Empagliflozin KSM.',
          sentAt: hoursAgo(36),
        },
      ],
    },
    {
      id: 'inq_13',
      referenceCode: 'INQ-2026-021',
      subject: 'Azithromycin Dihydrate API (EP / USP)',
      casNumber: '117772-70-0',
      category: 'APIs',
      counterpartyCompany: 'Balkan Antibiotics d.o.o.',
      counterpartyContact: 'Ivana Kovač',
      counterpartyLocation: 'Zagreb, Croatia',
      counterpartyVerified: true,
      sourceType: 'DIRECT_RFQ',
      quantityLabel: '600 kg',
      incoterms: 'CIF',
      status: 'NEGOTIATING',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(80),
      lastActivityAt: hoursAgo(42),
      messages: [
        {
          id: 'msg_13a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Confirmed 600 kg Azithromycin Dihydrate with WC certificate availability.',
          sentAt: hoursAgo(80),
        },
        {
          id: 'msg_13b',
          sender: 'COUNTERPARTY',
          senderName: 'Ivana Kovač',
          body: 'Regulatory dossier accepted; reviewing payment terms with treasury.',
          sentAt: hoursAgo(42),
        },
      ],
    },
    {
      id: 'inq_14',
      referenceCode: 'INQ-2026-019',
      subject: 'Methylene Chloride (DCM Pharma Extraction Grade)',
      casNumber: '75-09-2',
      category: 'Chemical',
      counterpartyCompany: 'Orient PetroSolvent Pte Ltd',
      counterpartyContact: 'Daniel Tan',
      counterpartyLocation: 'Singapore',
      counterpartyVerified: false,
      sourceType: 'LEAD_DIRECTORY',
      quantityLabel: '12,000 L',
      incoterms: 'CFR',
      status: 'REPLIED',
      dealStatus: 'DEAL_DECLINED',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: hoursAgo(190),
      lastActivityAt: hoursAgo(120),
      messages: [
        {
          id: 'msg_14a',
          sender: 'YOU',
          senderName: 'You',
          body: 'Inquired about CFR Nhava Sheva pricing for 12,000 L Pharma Extraction Grade DCM.',
          sentAt: hoursAgo(190),
        },
        {
          id: 'msg_14b',
          sender: 'COUNTERPARTY',
          senderName: 'Daniel Tan',
          body: 'Current allocation closed for Q1; earliest vessel slot is next quarter.',
          sentAt: hoursAgo(120),
        },
      ],
    },
  ];
}

function readInquiries(): TradeInquiry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = enrichContactFields(createSeedInquiries());
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      const seeded = enrichContactFields(createSeedInquiries());
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return enrichContactFields(parsed as TradeInquiry[]);
  } catch {
    return enrichContactFields(createSeedInquiries());
  }
}

function writeInquiries(items: TradeInquiry[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function delay(ms = 140): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function createError(status: number, code: string, detail: string): ApiRequestError {
  return new ApiRequestError({
    type: `https://api.sofons.tech/errors/${code}`,
    title: code,
    status,
    detail,
    code,
  });
}

export const mockInquiriesClient: InquiriesGateway = {
  async listInquiries(): Promise<TradeInquiry[]> {
    await delay();
    return readInquiries();
  },

  async createInquiry(payload: CreateInquiryPayload): Promise<TradeInquiry> {
    await delay(140);
    const items = readInquiries();
    const existing = items.find((item) => item.sourceLeadId === payload.leadId);
    if (existing) {
      return existing;
    }

    consumeMockQuota('COMPANY_CONTACT');

    const now = new Date().toISOString();
    const refNumber = String(100 + items.length).padStart(3, '0');
    const created: TradeInquiry = {
      id: `inq_lead_${payload.leadId}`,
      referenceCode: `INQ-2026-${refNumber}`,
      subject: payload.subject,
      casNumber: payload.casNumber,
      category: payload.category,
      counterpartyUserId: payload.counterpartyUserId,
      counterpartyCompanyId: payload.counterpartyCompanyId,
      counterpartyCompany: payload.counterpartyCompany,
      counterpartyContact: payload.counterpartyContact,
      counterpartyLocation: payload.counterpartyLocation,
      counterpartyVerified: payload.counterpartyVerified,
      sourceType: payload.sourceType ?? 'LEAD_DIRECTORY',
      sourceLeadId: payload.leadId,
      quantityLabel: payload.quantityLabel,
      incoterms: payload.incoterms,
      status: 'SENT',
      dealStatus: 'ACTIVE',
      responseDecision: 'ACCEPTED',
      hasUnreadReply: false,
      contactUnlocked: false,
      counterpartyEmail: `trade.${payload.counterpartyUserId}@sofons.tech`,
      counterpartyPhone: '+41 44 580 99 10',
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: now,
      lastActivityAt: now,
      messages: [
        {
          id: `msg_${Date.now()}`,
          sender: 'YOU',
          senderName: 'You',
          body: payload.initialMessage,
          sentAt: now,
        },
      ],
    };

    const next = [created, ...items];
    writeInquiries(next);
    return created;
  },

  async replyToInquiry(id: string, body: string): Promise<TradeInquiry> {
    await delay(120);
    const items = readInquiries();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) throw createError(404, 'NOT_FOUND', 'Inquiry conversation not found.');

    const current = items[idx]!;
    const hasCounterpartyReply = current.messages.some((m) => m.sender === 'COUNTERPARTY');
    if (!hasCounterpartyReply) {
      throw createError(
        409,
        'AWAITING_PARTNER_RESPONSE',
        'You cannot reply until the partner responds.',
      );
    }
    if (current.isBlocked) {
      throw createError(403, 'USER_BLOCKED', 'Unblock this partner before sending a reply.');
    }
    if (current.responseDecision !== 'ACCEPTED') {
      throw createError(
        409,
        'DECISION_REQUIRED',
        'Accept this incoming message before sending a reply.',
      );
    }
    if (current.dealStatus !== 'ACTIVE') {
      throw createError(
        409,
        'DEAL_FINALIZED',
        'Deal status is finalized and cannot accept further replies.',
      );
    }

    const now = new Date().toISOString();
    const nextMessages: InquiryMessage[] = [
      ...current.messages,
      {
        id: `msg_${Date.now()}`,
        sender: 'YOU',
        senderName: 'You',
        body: body.trim(),
        sentAt: now,
      },
    ];

    const updated: TradeInquiry = {
      ...current,
      status: deriveAutomaticStatus(nextMessages, current.responseDecision),
      hasUnreadReply: false,
      lastActivityAt: now,
      messages: nextMessages,
    };
    items[idx] = updated;
    writeInquiries(items);
    return updated;
  },

  async markInquiryRead(id: string): Promise<TradeInquiry> {
    await delay(60);
    const items = readInquiries();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) throw createError(404, 'NOT_FOUND', 'Inquiry conversation not found.');

    const updated: TradeInquiry = {
      ...items[idx]!,
      hasUnreadReply: false,
    };
    items[idx] = updated;
    writeInquiries(items);
    return updated;
  },

  async updateDealStatus(id: string, dealStatus: DealStatus): Promise<TradeInquiry> {
    await delay(100);
    const items = readInquiries();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) throw createError(404, 'NOT_FOUND', 'Inquiry conversation not found.');

    const current = items[idx]!;
    if (current.dealStatus !== 'ACTIVE') {
      throw createError(
        409,
        'DEAL_STATUS_LOCKED',
        'Deal status is already finalized and cannot be changed.',
      );
    }
    const updated: TradeInquiry = {
      ...current,
      dealStatus,
      status: deriveAutomaticStatus(current.messages, current.responseDecision),
      hasUnreadReply: false,
      lastActivityAt: new Date().toISOString(),
    };
    items[idx] = updated;
    writeInquiries(items);
    return updated;
  },

  async setResponseDecision(
    id: string,
    decision: Exclude<InquiryDecision, 'PENDING'>,
  ): Promise<TradeInquiry> {
    await delay(100);
    const items = readInquiries();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) throw createError(404, 'NOT_FOUND', 'Inquiry conversation not found.');

    const current = items[idx]!;
    if (current.dealStatus !== 'ACTIVE') {
      throw createError(
        409,
        'DEAL_STATUS_LOCKED',
        'Deal status is already finalized and cannot be changed.',
      );
    }
    const updated: TradeInquiry = {
      ...current,
      responseDecision: decision,
      status: deriveAutomaticStatus(current.messages, decision),
      hasUnreadReply: false,
      lastActivityAt: new Date().toISOString(),
    };
    items[idx] = updated;
    writeInquiries(items);
    return updated;
  },

  async setBlocked(id: string, blocked: boolean): Promise<TradeInquiry> {
    await delay(100);
    const items = readInquiries();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) throw createError(404, 'NOT_FOUND', 'Inquiry conversation not found.');

    const updated: TradeInquiry = {
      ...items[idx]!,
      isBlocked: blocked,
      lastActivityAt: new Date().toISOString(),
    };
    items[idx] = updated;
    writeInquiries(items);
    return updated;
  },

  async reportUser(id: string, reason: InquiryReportReason): Promise<TradeInquiry> {
    await delay(120);
    const items = readInquiries();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) throw createError(404, 'NOT_FOUND', 'Inquiry conversation not found.');

    const updated: TradeInquiry = {
      ...items[idx]!,
      isReported: true,
      reportReason: reason,
      lastActivityAt: new Date().toISOString(),
    };
    items[idx] = updated;
    writeInquiries(items);
    return updated;
  },

  async unlockContactDetails(id: string): Promise<TradeInquiry> {
    await delay(140);
    const items = readInquiries();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) throw createError(404, 'NOT_FOUND', 'Inquiry conversation not found.');

    if (!items[idx]!.contactUnlocked) {
      consumeMockQuota('COMPANY_VIEW');
    }

    const updated: TradeInquiry = {
      ...items[idx]!,
      contactUnlocked: true,
    };
    items[idx] = updated;
    writeInquiries(items);
    return updated;
  },
};
