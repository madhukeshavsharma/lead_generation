import { randomInt } from 'node:crypto';
import type { ContactInquiryPayload, ContactInquiryResponse } from '../../contracts/contact.js';
import { requireDb } from '../../db/index.js';
import { publicContactSubmissions } from '../../db/schema.js';
import { generatePrefixedId } from '../../shared/crypto.js';

export async function submitPublicContactInquiry(
  payload: ContactInquiryPayload,
): Promise<ContactInquiryResponse> {
  const db = requireDb();
  const year = new Date().getUTCFullYear();
  const seq = randomInt(1000, 9999);
  const referenceId = `CNT-${year}-${seq}`;

  await db.insert(publicContactSubmissions).values({
    id: generatePrefixedId('cnt'),
    referenceId,
    fullName: payload.fullName.trim(),
    email: payload.email.trim().toLowerCase(),
    companyName: payload.companyName ?? null,
    phone: payload.phone ?? null,
    topic: payload.topic,
    message: payload.message.trim(),
  });

  return {
    referenceId,
    message:
      'Thank you for contacting Sofons. Our team will respond within 1 business day.',
  };
}
