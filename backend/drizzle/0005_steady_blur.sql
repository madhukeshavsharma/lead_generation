CREATE TABLE "audit_logs" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"company_id" varchar(64) NOT NULL,
	"actor_user_id" varchar(64) NOT NULL,
	"action" varchar(64) NOT NULL,
	"target_type" varchar(48) NOT NULL,
	"target_id" varchar(64) NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"company_id" varchar(64) NOT NULL,
	"user_id" varchar(64),
	"kind" varchar(32) NOT NULL,
	"title" varchar(160) NOT NULL,
	"body" varchar(500) NOT NULL,
	"target_route" varchar(120) NOT NULL,
	"entity_id" varchar(64),
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "kyc_status" varchar(24) DEFAULT 'UNSUBMITTED' NOT NULL;--> statement-breakpoint
ALTER TABLE "company_documents" ADD COLUMN "verification_status" varchar(24) DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "company_documents" ADD COLUMN "review_notes" varchar(300) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "company_documents" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "role" varchar(24) DEFAULT 'MEMBER' NOT NULL;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_company_created_idx" ON "audit_logs" USING btree ("company_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_company_read_idx" ON "notifications" USING btree ("company_id","is_read");