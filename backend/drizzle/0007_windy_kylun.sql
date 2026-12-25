ALTER TABLE "companies" ALTER COLUMN "subscription_unlock_credits" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "account_status" varchar(32) DEFAULT 'PENDING_VERIFICATION' NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "subscription_tier" varchar(24) DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "buyer_lead_limit" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "buyer_lead_remaining" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "supplier_lead_limit" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "supplier_lead_remaining" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "company_contact_limit" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "company_contact_remaining" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "company_view_limit" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "subscription_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
UPDATE "companies"
SET
  "account_status" = 'ACTIVE',
  "subscription_tier" = CASE WHEN "subscription_unlock_credits" > 10 THEN 'ENTERPRISE' ELSE 'FREE' END,
  "buyer_lead_limit" = GREATEST(10, (SELECT COUNT(*) FROM "buyer_requirements" br WHERE br."company_id" = "companies"."id")),
  "buyer_lead_remaining" = 10,
  "supplier_lead_limit" = GREATEST(1, (SELECT COUNT(*) FROM "supplier_products" sp WHERE sp."company_id" = "companies"."id")),
  "supplier_lead_remaining" = 1,
  "company_contact_limit" = 1,
  "company_contact_remaining" = 1,
  "company_view_limit" = GREATEST(0, "subscription_unlock_credits")
WHERE "verified" = true;
