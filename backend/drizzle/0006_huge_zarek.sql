CREATE TABLE "favorite_leads" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"company_id" varchar(64) NOT NULL,
	"user_id" varchar(64) NOT NULL,
	"source_type" varchar(24) NOT NULL,
	"item_id" varchar(64) NOT NULL,
	"item_kind" varchar(32) NOT NULL,
	"title" varchar(180) NOT NULL,
	"category" varchar(32) NOT NULL,
	"cas_number" varchar(80) DEFAULT '' NOT NULL,
	"grade_or_filing" varchar(160) DEFAULT '' NOT NULL,
	"quantity_label" varchar(80) DEFAULT '' NOT NULL,
	"location" varchar(160) DEFAULT '' NOT NULL,
	"incoterms" varchar(40) DEFAULT '' NOT NULL,
	"timeline" varchar(80) DEFAULT '' NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"summary" varchar(2000) DEFAULT '' NOT NULL,
	"highlights" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"partner_user_id" varchar(64) NOT NULL,
	"partner_company_id" varchar(64) NOT NULL,
	"partner_company" varchar(160) NOT NULL,
	"partner_contact" varchar(120) NOT NULL,
	"match_score" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "favorite_leads" ADD CONSTRAINT "favorite_leads_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorite_leads" ADD CONSTRAINT "favorite_leads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "favorite_leads_company_source_item_uidx" ON "favorite_leads" USING btree ("company_id","source_type","item_id");--> statement-breakpoint
CREATE INDEX "favorite_leads_company_created_idx" ON "favorite_leads" USING btree ("company_id","created_at");