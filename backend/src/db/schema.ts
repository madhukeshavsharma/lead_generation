import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import type { ProductSpec } from '../contracts/catalog.js';
import type { MatchFactor } from '../contracts/matches.js';

export const companies = pgTable('companies', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  city: varchar('city', { length: 80 }),
  country: varchar('country', { length: 80 }).default('India'),
  bio: varchar('bio', { length: 500 }),
  tradeRole: varchar('trade_role', { length: 80 }).notNull().default('Manufacturer & Exporter'),
  legalEntityType: varchar('legal_entity_type', { length: 80 })
    .notNull()
    .default('Private Limited'),
  yearEstablished: varchar('year_established', { length: 10 }).notNull().default(''),
  website: varchar('website', { length: 160 }).notNull().default(''),
  gstVatNumber: varchar('gst_vat_number', { length: 60 }).notNull().default(''),
  cinRegistrationNo: varchar('cin_registration_no', { length: 60 }).notNull().default(''),
  iecCode: varchar('iec_code', { length: 60 }).notNull().default(''),
  dunsNumber: varchar('duns_number', { length: 40 }).notNull().default(''),
  drugLicenseNo: varchar('drug_license_no', { length: 80 }).notNull().default(''),
  cdscoReachNumber: varchar('cdsco_reach_number', { length: 80 }).notNull().default(''),
  plantAddress: varchar('plant_address', { length: 300 }).notNull().default(''),
  businessSegments: jsonb('business_segments').$type<string[]>().notNull().default([]),
  certifications: jsonb('certifications').$type<string[]>().notNull().default([]),
  pharmacopeiaGrades: jsonb('pharmacopeia_grades').$type<string[]>().notNull().default([]),
  incoterms: jsonb('incoterms').$type<string[]>().notNull().default([]),
  annualCapacity: varchar('annual_capacity', { length: 120 }).notNull().default(''),
  cleanroomStandard: varchar('cleanroom_standard', { length: 120 }).notNull().default(''),
  packagingColdChain: varchar('packaging_cold_chain', { length: 180 }).notNull().default(''),
  primaryCasNumbers: varchar('primary_cas_numbers', { length: 400 }).notNull().default(''),
  verified: boolean('verified').notNull().default(false),
  accountStatus: varchar('account_status', { length: 32 }).notNull().default('PENDING_VERIFICATION'),
  kycStatus: varchar('kyc_status', { length: 24 }).notNull().default('UNSUBMITTED'),
  subscriptionTier: varchar('subscription_tier', { length: 24 }).notNull().default('PENDING'),
  buyerLeadLimit: integer('buyer_lead_limit').notNull().default(0),
  buyerLeadRemaining: integer('buyer_lead_remaining').notNull().default(0),
  supplierLeadLimit: integer('supplier_lead_limit').notNull().default(0),
  supplierLeadRemaining: integer('supplier_lead_remaining').notNull().default(0),
  companyContactLimit: integer('company_contact_limit').notNull().default(0),
  companyContactRemaining: integer('company_contact_remaining').notNull().default(0),
  companyViewLimit: integer('company_view_limit').notNull().default(0),
  subscriptionUnlockCredits: integer('subscription_unlock_credits').notNull().default(0),
  subscriptionUpdatedAt: timestamp('subscription_updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable(
  'users',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    companyId: varchar('company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    fullName: varchar('full_name', { length: 100 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    phone: varchar('phone', { length: 20 }),
    role: varchar('role', { length: 24 }).notNull().default('MEMBER'),
    emailVerified: boolean('email_verified').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('users_company_id_idx').on(table.companyId)],
);

export const companyDocuments = pgTable(
  'company_documents',
  {
    id: varchar('id', { length: 64 }).notNull(),
    companyId: varchar('company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    uploadedByUserId: varchar('uploaded_by_user_id', { length: 64 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    docType: varchar('doc_type', { length: 60 }).notNull(),
    fileName: varchar('file_name', { length: 160 }).notNull(),
    mimeType: varchar('mime_type', { length: 120 }).notNull().default('application/octet-stream'),
    sizeBytes: integer('size_bytes').notNull(),
    certificateNumber: varchar('certificate_number', { length: 80 }).notNull().default(''),
    expiryDate: varchar('expiry_date', { length: 40 }).notNull().default(''),
    verificationStatus: varchar('verification_status', { length: 24 }).notNull().default('PENDING'),
    reviewNotes: varchar('review_notes', { length: 300 }).notNull().default(''),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    dataUrl: text('data_url'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.companyId, table.id] }),
    index('company_documents_company_id_idx').on(table.companyId),
  ],
);

export const refreshSessions = pgTable(
  'refresh_sessions',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    familyId: varchar('family_id', { length: 64 }).notNull(),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('refresh_sessions_user_id_idx').on(table.userId),
    index('refresh_sessions_family_id_idx').on(table.familyId),
  ],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('password_reset_tokens_user_id_idx').on(table.userId)],
);

export const publicContactSubmissions = pgTable('public_contact_submissions', {
  id: varchar('id', { length: 64 }).primaryKey(),
  referenceId: varchar('reference_id', { length: 40 }).notNull().unique(),
  fullName: varchar('full_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  companyName: varchar('company_name', { length: 120 }),
  phone: varchar('phone', { length: 20 }),
  topic: varchar('topic', { length: 32 }).notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const supplierProducts = pgTable(
  'supplier_products',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    companyId: varchar('company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 140 }).notNull(),
    sku: varchar('sku', { length: 48 }).notNull(),
    category: varchar('category', { length: 32 }).notNull(),
    description: varchar('description', { length: 2000 }).notNull(),
    moq: integer('moq').notNull(),
    unit: varchar('unit', { length: 24 }).notNull(),
    minUnitPrice: doublePrecision('min_unit_price').notNull(),
    maxUnitPrice: doublePrecision('max_unit_price').notNull(),
    currency: varchar('currency', { length: 8 }).notNull(),
    leadTimeDays: integer('lead_time_days').notNull(),
    originCountry: varchar('origin_country', { length: 80 }).notNull(),
    hsCode: varchar('hs_code', { length: 20 }),
    specs: jsonb('specs').$type<ProductSpec[]>().notNull().default([]),
    status: varchar('status', { length: 24 }).notNull().default('DRAFT'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('supplier_products_company_sku_uidx').on(table.companyId, table.sku),
    index('supplier_products_company_id_idx').on(table.companyId),
    index('supplier_products_status_cat_idx').on(table.status, table.category),
  ],
);

export const buyerRequirements = pgTable(
  'buyer_requirements',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    companyId: varchar('company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 140 }).notNull(),
    referenceCode: varchar('reference_code', { length: 48 }).notNull(),
    category: varchar('category', { length: 32 }).notNull(),
    description: varchar('description', { length: 2000 }).notNull(),
    requiredQty: integer('required_qty').notNull(),
    unit: varchar('unit', { length: 24 }).notNull(),
    targetUnitPrice: doublePrecision('target_unit_price').notNull(),
    currency: varchar('currency', { length: 8 }).notNull(),
    neededBy: varchar('needed_by', { length: 40 }).notNull(),
    deliveryCountry: varchar('delivery_country', { length: 80 }).notNull(),
    incoterms: varchar('incoterms', { length: 16 }).notNull(),
    urgency: varchar('urgency', { length: 24 }).notNull(),
    requiredSpecs: jsonb('required_specs').$type<ProductSpec[]>().notNull().default([]),
    status: varchar('status', { length: 24 }).notNull().default('OPEN'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('buyer_requirements_company_ref_uidx').on(table.companyId, table.referenceCode),
    index('buyer_requirements_company_id_idx').on(table.companyId),
    index('buyer_requirements_status_cat_idx').on(table.status, table.category),
  ],
);

export const tradeMatches = pgTable(
  'trade_matches',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    ownerCompanyId: varchar('owner_company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    requirementId: varchar('requirement_id', { length: 64 }).notNull(),
    productId: varchar('product_id', { length: 64 }).notNull(),
    direction: varchar('direction', { length: 24 }).notNull(),
    status: varchar('status', { length: 24 }).notNull().default('NEW'),
    overallScore: integer('overall_score').notNull(),
    category: varchar('category', { length: 32 }).notNull(),
    counterpartyUserId: varchar('counterparty_user_id', { length: 64 }).notNull(),
    counterpartyCompanyId: varchar('counterparty_company_id', { length: 64 }).notNull(),
    counterpartyCompany: varchar('counterparty_company', { length: 160 }).notNull(),
    counterpartyLocation: varchar('counterparty_location', { length: 160 }).notNull(),
    counterpartyVerified: boolean('counterparty_verified').notNull().default(false),
    requirementTitle: varchar('requirement_title', { length: 140 }).notNull(),
    requirementRef: varchar('requirement_ref', { length: 48 }).notNull(),
    requiredQty: integer('required_qty').notNull(),
    unit: varchar('unit', { length: 24 }).notNull(),
    targetUnitPrice: doublePrecision('target_unit_price').notNull(),
    currency: varchar('currency', { length: 8 }).notNull(),
    neededBy: varchar('needed_by', { length: 40 }).notNull(),
    productTitle: varchar('product_title', { length: 140 }).notNull(),
    productSku: varchar('product_sku', { length: 48 }).notNull(),
    productMoq: integer('product_moq').notNull(),
    productMinPrice: doublePrecision('product_min_price').notNull(),
    productMaxPrice: doublePrecision('product_max_price').notNull(),
    leadTimeDays: integer('lead_time_days').notNull(),
    factors: jsonb('factors').$type<MatchFactor[]>().notNull().default([]),
    computedAt: timestamp('computed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('trade_matches_owner_dir_req_prd_uidx').on(
      table.ownerCompanyId,
      table.direction,
      table.requirementId,
      table.productId,
    ),
    index('trade_matches_owner_company_idx').on(table.ownerCompanyId),
  ],
);

export const inquiries = pgTable(
  'inquiries',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    referenceCode: varchar('reference_code', { length: 40 }).notNull().unique(),
    ownerCompanyId: varchar('owner_company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    ownerUserId: varchar('owner_user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subject: varchar('subject', { length: 200 }).notNull(),
    casNumber: varchar('cas_number', { length: 80 }).notNull().default(''),
    category: varchar('category', { length: 32 }).notNull(),
    counterpartyUserId: varchar('counterparty_user_id', { length: 64 }).notNull(),
    counterpartyCompanyId: varchar('counterparty_company_id', { length: 64 }).notNull(),
    counterpartyCompany: varchar('counterparty_company', { length: 160 }).notNull(),
    counterpartyContact: varchar('counterparty_contact', { length: 120 }).notNull(),
    counterpartyLocation: varchar('counterparty_location', { length: 160 }).notNull(),
    counterpartyEmail: varchar('counterparty_email', { length: 255 }),
    counterpartyPhone: varchar('counterparty_phone', { length: 40 }),
    contactUnlocked: boolean('contact_unlocked').notNull().default(false),
    counterpartyVerified: boolean('counterparty_verified').notNull().default(false),
    sourceType: varchar('source_type', { length: 32 }).notNull().default('LEAD_DIRECTORY'),
    sourceLeadId: varchar('source_lead_id', { length: 64 }),
    quantityLabel: varchar('quantity_label', { length: 80 }).notNull(),
    incoterms: varchar('incoterms', { length: 40 }).notNull(),
    status: varchar('status', { length: 24 }).notNull().default('SENT'),
    dealStatus: varchar('deal_status', { length: 24 }).notNull().default('ACTIVE'),
    responseDecision: varchar('response_decision', { length: 24 }).notNull().default('PENDING'),
    hasUnreadReply: boolean('has_unread_reply').notNull().default(false),
    isBlocked: boolean('is_blocked').notNull().default(false),
    isReported: boolean('is_reported').notNull().default(false),
    reportReason: varchar('report_reason', { length: 40 }),
    connectedAt: timestamp('connected_at', { withTimezone: true }).notNull().defaultNow(),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('inquiries_owner_company_idx').on(table.ownerCompanyId),
    index('inquiries_counterparty_company_idx').on(table.counterpartyCompanyId),
  ],
);

export const inquiryMessages = pgTable(
  'inquiry_messages',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    inquiryId: varchar('inquiry_id', { length: 64 })
      .notNull()
      .references(() => inquiries.id, { onDelete: 'cascade' }),
    sender: varchar('sender', { length: 24 }).notNull(),
    senderId: varchar('sender_id', { length: 64 }),
    senderName: varchar('sender_name', { length: 120 }).notNull(),
    body: text('body').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('inquiry_messages_inquiry_id_idx').on(table.inquiryId)],
);

export const contactUnlocks = pgTable(
  'contact_unlocks',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    viewerCompanyId: varchar('viewer_company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    viewerUserId: varchar('viewer_user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    inquiryId: varchar('inquiry_id', { length: 64 })
      .notNull()
      .references(() => inquiries.id, { onDelete: 'cascade' }),
    targetCompanyId: varchar('target_company_id', { length: 64 }).notNull(),
    creditsDeducted: integer('credits_deducted').notNull().default(1),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('contact_unlocks_viewer_inq_uidx').on(table.viewerCompanyId, table.inquiryId),
    index('contact_unlocks_viewer_target_idx').on(table.viewerCompanyId, table.targetCompanyId),
  ],
);

export const supportTickets = pgTable(
  'support_tickets',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    ticketNumber: varchar('ticket_number', { length: 40 }).notNull().unique(),
    companyId: varchar('company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: varchar('category', { length: 48 }).notNull(),
    priority: varchar('priority', { length: 24 }).notNull(),
    status: varchar('status', { length: 24 }).notNull().default('OPEN'),
    subject: varchar('subject', { length: 140 }).notNull(),
    description: varchar('description', { length: 2000 }).notNull(),
    referenceCode: varchar('reference_code', { length: 40 }),
    latestResponse: text('latest_response'),
    createdByAdmin: boolean('created_by_admin').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('support_tickets_company_id_idx').on(table.companyId),
    index('support_tickets_user_id_idx').on(table.userId),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    companyId: varchar('company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 64 }),
    kind: varchar('kind', { length: 32 }).notNull(),
    title: varchar('title', { length: 160 }).notNull(),
    body: varchar('body', { length: 500 }).notNull(),
    targetRoute: varchar('target_route', { length: 120 }).notNull(),
    entityId: varchar('entity_id', { length: 64 }),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('notifications_company_read_idx').on(table.companyId, table.isRead)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    companyId: varchar('company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    actorUserId: varchar('actor_user_id', { length: 64 }).notNull(),
    action: varchar('action', { length: 64 }).notNull(),
    targetType: varchar('target_type', { length: 48 }).notNull(),
    targetId: varchar('target_id', { length: 64 }).notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('audit_logs_company_created_idx').on(table.companyId, table.createdAt)],
);

export const favoriteLeads = pgTable(
  'favorite_leads',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    companyId: varchar('company_id', { length: 64 })
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sourceType: varchar('source_type', { length: 24 }).notNull(),
    itemId: varchar('item_id', { length: 64 }).notNull(),
    itemKind: varchar('item_kind', { length: 32 }).notNull(),
    title: varchar('title', { length: 180 }).notNull(),
    category: varchar('category', { length: 32 }).notNull(),
    casNumber: varchar('cas_number', { length: 80 }).notNull().default(''),
    gradeOrFiling: varchar('grade_or_filing', { length: 160 }).notNull().default(''),
    quantityLabel: varchar('quantity_label', { length: 80 }).notNull().default(''),
    location: varchar('location', { length: 160 }).notNull().default(''),
    incoterms: varchar('incoterms', { length: 40 }).notNull().default(''),
    timeline: varchar('timeline', { length: 80 }).notNull().default(''),
    verified: boolean('verified').notNull().default(false),
    summary: varchar('summary', { length: 2000 }).notNull().default(''),
    highlights: jsonb('highlights').$type<string[]>().notNull().default([]),
    partnerUserId: varchar('partner_user_id', { length: 64 }).notNull(),
    partnerCompanyId: varchar('partner_company_id', { length: 64 }).notNull(),
    partnerCompany: varchar('partner_company', { length: 160 }).notNull(),
    partnerContact: varchar('partner_contact', { length: 120 }).notNull(),
    matchScore: integer('match_score'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('favorite_leads_company_source_item_uidx').on(
      table.companyId,
      table.sourceType,
      table.itemId,
    ),
    index('favorite_leads_company_created_idx').on(table.companyId, table.createdAt),
  ],
);
