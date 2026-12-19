CREATE TABLE "buyer_requirements" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"company_id" varchar(64) NOT NULL,
	"title" varchar(140) NOT NULL,
	"reference_code" varchar(48) NOT NULL,
	"category" varchar(32) NOT NULL,
	"description" varchar(2000) NOT NULL,
	"required_qty" integer NOT NULL,
	"unit" varchar(24) NOT NULL,
	"target_unit_price" double precision NOT NULL,
	"currency" varchar(8) NOT NULL,
	"needed_by" varchar(40) NOT NULL,
	"delivery_country" varchar(80) NOT NULL,
	"incoterms" varchar(16) NOT NULL,
	"urgency" varchar(24) NOT NULL,
	"required_specs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" varchar(24) DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_products" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"company_id" varchar(64) NOT NULL,
	"title" varchar(140) NOT NULL,
	"sku" varchar(48) NOT NULL,
	"category" varchar(32) NOT NULL,
	"description" varchar(2000) NOT NULL,
	"moq" integer NOT NULL,
	"unit" varchar(24) NOT NULL,
	"min_unit_price" double precision NOT NULL,
	"max_unit_price" double precision NOT NULL,
	"currency" varchar(8) NOT NULL,
	"lead_time_days" integer NOT NULL,
	"origin_country" varchar(80) NOT NULL,
	"hs_code" varchar(20),
	"specs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" varchar(24) DEFAULT 'DRAFT' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "buyer_requirements" ADD CONSTRAINT "buyer_requirements_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_products" ADD CONSTRAINT "supplier_products_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "buyer_requirements_company_ref_uidx" ON "buyer_requirements" USING btree ("company_id","reference_code");--> statement-breakpoint
CREATE INDEX "buyer_requirements_company_id_idx" ON "buyer_requirements" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "buyer_requirements_status_cat_idx" ON "buyer_requirements" USING btree ("status","category");--> statement-breakpoint
CREATE UNIQUE INDEX "supplier_products_company_sku_uidx" ON "supplier_products" USING btree ("company_id","sku");--> statement-breakpoint
CREATE INDEX "supplier_products_company_id_idx" ON "supplier_products" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "supplier_products_status_cat_idx" ON "supplier_products" USING btree ("status","category");