CREATE TABLE "companies" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"city" varchar(80),
	"country" varchar(80) DEFAULT 'India',
	"bio" varchar(500),
	"trade_role" varchar(80) DEFAULT 'Manufacturer & Exporter' NOT NULL,
	"legal_entity_type" varchar(80) DEFAULT 'Private Limited' NOT NULL,
	"year_established" varchar(10) DEFAULT '' NOT NULL,
	"website" varchar(160) DEFAULT '' NOT NULL,
	"gst_vat_number" varchar(60) DEFAULT '' NOT NULL,
	"cin_registration_no" varchar(60) DEFAULT '' NOT NULL,
	"iec_code" varchar(60) DEFAULT '' NOT NULL,
	"duns_number" varchar(40) DEFAULT '' NOT NULL,
	"drug_license_no" varchar(80) DEFAULT '' NOT NULL,
	"cdsco_reach_number" varchar(80) DEFAULT '' NOT NULL,
	"plant_address" varchar(300) DEFAULT '' NOT NULL,
	"business_segments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"certifications" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pharmacopeia_grades" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"incoterms" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"annual_capacity" varchar(120) DEFAULT '' NOT NULL,
	"cleanroom_standard" varchar(120) DEFAULT '' NOT NULL,
	"packaging_cold_chain" varchar(180) DEFAULT '' NOT NULL,
	"primary_cas_numbers" varchar(400) DEFAULT '' NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"subscription_unlock_credits" integer DEFAULT 10 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_documents" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"company_id" varchar(64) NOT NULL,
	"uploaded_by_user_id" varchar(64),
	"doc_type" varchar(60) NOT NULL,
	"file_name" varchar(160) NOT NULL,
	"mime_type" varchar(120) DEFAULT 'application/octet-stream' NOT NULL,
	"size_bytes" integer NOT NULL,
	"certificate_number" varchar(80) DEFAULT '' NOT NULL,
	"expiry_date" varchar(40) DEFAULT '' NOT NULL,
	"data_url" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "password_reset_tokens" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"user_id" varchar(64) NOT NULL,
	"token_hash" varchar(128) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "password_reset_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "public_contact_submissions" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"reference_id" varchar(40) NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"email" varchar(255) NOT NULL,
	"company_name" varchar(120),
	"phone" varchar(20),
	"topic" varchar(32) NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "public_contact_submissions_reference_id_unique" UNIQUE("reference_id")
);
--> statement-breakpoint
CREATE TABLE "refresh_sessions" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"user_id" varchar(64) NOT NULL,
	"family_id" varchar(64) NOT NULL,
	"token_hash" varchar(128) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refresh_sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"company_id" varchar(64) NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"phone" varchar(20),
	"email_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "company_documents" ADD CONSTRAINT "company_documents_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_documents" ADD CONSTRAINT "company_documents_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_sessions" ADD CONSTRAINT "refresh_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "company_documents_company_id_idx" ON "company_documents" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "password_reset_tokens_user_id_idx" ON "password_reset_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_sessions_user_id_idx" ON "refresh_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_sessions_family_id_idx" ON "refresh_sessions" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "users_company_id_idx" ON "users" USING btree ("company_id");