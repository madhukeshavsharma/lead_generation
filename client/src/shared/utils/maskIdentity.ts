import type { TradeInquiry } from '@/shared/contracts/inquiries';

export function maskNameWithStars(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '****';
  if (trimmed.includes('*')) return trimmed;
  return trimmed
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 1) return '*';
      const starCount = Math.min(Math.max(word.length - 1, 3), 6);
      return `${word[0]}${'*'.repeat(starCount)}`;
    })
    .join(' ');
}

export function extractCountryName(location: string): string {
  const parts = location
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  return parts[parts.length - 1] ?? location;
}

export function getInitialsSafe(name: string, unlocked: boolean): string {
  if (!unlocked) return '**';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function getInquiryPartnerDisplay(inquiry: TradeInquiry): {
  contactLabel: string;
  companyLabel: string;
  locationLabel: string;
} {
  if (inquiry.contactUnlocked) {
    return {
      contactLabel: inquiry.counterpartyContact,
      companyLabel: inquiry.counterpartyCompany,
      locationLabel: extractCountryName(inquiry.counterpartyLocation),
    };
  }

  return {
    contactLabel: maskNameWithStars(inquiry.counterpartyContact),
    companyLabel: maskNameWithStars(inquiry.counterpartyCompany),
    locationLabel: extractCountryName(inquiry.counterpartyLocation),
  };
}
