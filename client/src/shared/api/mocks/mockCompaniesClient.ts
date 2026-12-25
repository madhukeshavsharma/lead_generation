import type { CompaniesGateway } from '@/shared/api/httpCompaniesClient';
import { inquiriesGateway } from '@/shared/api/inquiriesGateway';
import { matchesGateway } from '@/shared/api/matchesGateway';
import type { CompanyProductLine, DynamicCompanyProfile } from '@/shared/contracts/company';
import type { TradeInquiry } from '@/shared/contracts/inquiries';
import type { TradeMatch } from '@/shared/contracts/matches';

const COMPLIANCE_PATTERNS = [
  'WHO-GMP',
  'EU-GMP',
  'USDMF',
  'CEP',
  'ISO 9001',
  'IPEC-GMP',
  'EXCiPACT',
  'ICH Q3C',
  'ICH Q3D',
  'USP',
  'EP',
  'Ph.Eur',
  'DMF',
];

function extractCountry(location: string): string {
  const parts = location
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return parts[parts.length - 1] ?? location;
}

function extractComplianceTags(texts: string[]): string[] {
  const combined = texts.join(' ');
  const found = COMPLIANCE_PATTERNS.filter((pattern) =>
    combined.toLowerCase().includes(pattern.toLowerCase()),
  );
  return Array.from(new Set(found));
}

function buildDynamicCompanyProfile(
  companyId: string,
  inquiries: TradeInquiry[],
  matches: TradeMatch[],
): DynamicCompanyProfile | null {
  const trimmedId = companyId.trim();
  if (!trimmedId) return null;

  const matchingInquiries = inquiries.filter((inq) => inq.counterpartyCompanyId === trimmedId);
  const matchingMatches = matches.filter((mtc) => mtc.counterpartyCompanyId === trimmedId);

  if (matchingInquiries.length === 0 && matchingMatches.length === 0) {
    return null;
  }

  const primaryInquiry = matchingInquiries[0];
  const primaryMatch = matchingMatches[0];

  const companyName =
    primaryInquiry?.counterpartyCompany ?? primaryMatch?.counterpartyCompany ?? trimmedId;
  const location =
    primaryInquiry?.counterpartyLocation ?? primaryMatch?.counterpartyLocation ?? 'Global Trade Hub';
  const country = extractCountry(location);
  const verified = Boolean(
    matchingInquiries.some((i) => i.counterpartyVerified) ||
      matchingMatches.some((m) => m.counterpartyVerified),
  );

  const unlockedInquiry = matchingInquiries.find((i) => i.contactUnlocked);
  const contactUnlocked = Boolean(unlockedInquiry);

  const categories = Array.from(
    new Set([
      ...matchingInquiries.map((i) => i.category),
      ...matchingMatches.map((m) => m.category),
    ]),
  );

  const casNumbers = Array.from(
    new Set(matchingInquiries.map((i) => i.casNumber).filter(Boolean)),
  );

  const incoterms = Array.from(
    new Set(matchingInquiries.map((i) => i.incoterms).filter(Boolean)),
  );

  const corpusTexts = [
    ...matchingInquiries.flatMap((i) => [i.subject, ...i.messages.map((m) => m.body)]),
    ...matchingMatches.flatMap((m) => [
      m.productTitle,
      m.requirementTitle,
      ...m.factors.map((f) => f.detail),
    ]),
  ];
  const regulatoryTags = extractComplianceTags(corpusTexts);

  const productPortfolio: CompanyProductLine[] = [
    ...matchingInquiries.map((inq) => ({
      id: `inq_${inq.id}`,
      title: inq.subject,
      category: inq.category,
      casNumber: inq.casNumber,
      incoterms: inq.incoterms,
    })),
    ...matchingMatches
      .filter((mtc) => {
        const title = mtc.direction === 'FOR_BUYER' ? mtc.productTitle : mtc.requirementTitle;
        return !matchingInquiries.some(
          (inq) => inq.subject.toLowerCase() === title.toLowerCase(),
        );
      })
      .map((mtc) => ({
        id: `mtc_${mtc.id}`,
        title: mtc.direction === 'FOR_BUYER' ? mtc.productTitle : mtc.requirementTitle,
        category: mtc.category,
        casNumber: '',
        incoterms: mtc.direction === 'FOR_BUYER' ? 'CIF' : 'FOB',
      })),
  ];

  const sectorSummary = categories.join(' and ');
  const overviewSummary = `${companyName} operates out of ${location} across ${sectorSummary || 'Chemical, API & Pharma'} supply corridors${
    regulatoryTags.length > 0 ? `, supporting ${regulatoryTags.slice(0, 4).join(', ')} documentation standards` : ''
  }.`;

  const tradeHighlights = [
    { id: `${trimmedId}_hub`, text: `Active global trade hub in ${location}` },
    regulatoryTags.length > 0
      ? {
          id: `${trimmedId}_reg`,
          text: `Supports ${regulatoryTags.join(', ')} quality & regulatory filings`,
        }
      : {
          id: `${trimmedId}_reg`,
          text: 'Standard Certificate of Analysis (COA) & technical data documentation',
        },
    incoterms.length > 0
      ? {
          id: `${trimmedId}_terms`,
          text: `Supports ${incoterms.join(' / ')} international dispatch terms`,
        }
      : {
          id: `${trimmedId}_terms`,
          text: 'Flexible international CIF / FOB trade terms',
        },
  ];

  return {
    companyId: trimmedId,
    companyName,
    location,
    country,
    verified,
    contactUnlocked,
    contactUserId: unlockedInquiry?.counterpartyUserId,
    contactPerson: unlockedInquiry?.counterpartyContact,
    contactEmail: unlockedInquiry?.counterpartyEmail,
    contactPhone: unlockedInquiry?.counterpartyPhone,
    overviewSummary,
    categories,
    casNumbers,
    incoterms,
    regulatoryTags,
    productPortfolio,
    tradeHighlights,
  };
}

export const mockCompaniesClient: CompaniesGateway = {
  async listUnlockedCompanies(): Promise<DynamicCompanyProfile[]> {
    const [inquiries, matches] = await Promise.all([
      inquiriesGateway.listInquiries(),
      matchesGateway.listMatches(),
    ]);

    const unlockedCompanyIds = Array.from(
      new Set(
        inquiries
          .filter((inq) => inq.contactUnlocked && Boolean(inq.counterpartyCompanyId))
          .map((inq) => inq.counterpartyCompanyId),
      ),
    );

    return unlockedCompanyIds
      .map((id) => buildDynamicCompanyProfile(id, inquiries, matches))
      .filter((profile): profile is DynamicCompanyProfile => profile !== null);
  },

  async getCompanyProfile(companyId: string): Promise<DynamicCompanyProfile | null> {
    const [inquiries, matches] = await Promise.all([
      inquiriesGateway.listInquiries(),
      matchesGateway.listMatches(),
    ]);
    return buildDynamicCompanyProfile(companyId, inquiries, matches);
  },
};
