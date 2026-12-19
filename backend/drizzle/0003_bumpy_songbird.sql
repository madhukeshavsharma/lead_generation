CREATE TABLE "inquiries" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"reference_code" varchar(40) NOT NULL,
	"owner_company_id" varchar(64) NOT NULL,
	"owner_user_id" varchar(64) NOT NULL,
	"subject" varchar(200) NOT NULL,
	"cas_number" varchar(80) DEFAULT '' NOT NULL,
	"category" varchar(32) NOT NULL,
	"counterparty_user_id" varchar(64) NOT NULL,
	"counterparty_company_id" varchar(64) NOT NULL,
	"counterparty_company" varchar(160) NOT NULL,
	"counterparty_contact" varchar(120) NOT NULL,
	"counterparty_location" varchar(160) NOT NULL,
	"counterparty_email" varchar(255),
	"counterparty_phone" varchar(40),
	"contact_unlocked" boolean DEFAULT false NOT NULL,
	"counterparty_verified" boolean DEFAULT false NOT NULL,
	"source_type" varchar(32) DEFAULT 'LEAD_DIRECTORY' NOT NULL,
	"source_lead_id" varchar(64),
	"quantity_label" varchar(80) NOT NULL,
	"incoterms" varchar(40) NOT NULL,
	"status" varchar(24) DEFAULT 'SENT' NOT NULL,
	"deal_status" varchar(24) DEFAULT 'ACTIVE' NOT NULL,
	"response_decision" varchar(24) DEFAULT 'PENDING' NOT NULL,
	"has_unread_reply" boolean DEFAULT false NOT NULL,
	"is_blocked" boolean DEFAULT false NOT NULL,
	"is_reported" boolean DEFAULT false NOT NULL,
	"report_reason" varchar(40),
	"connected_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inquiries_reference_code_unique" UNIQUE("reference_code")
);
--> statement-breakpoint
CREATE TABLE "inquiry_messages" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"inquiry_id" varchar(64) NOT NULL,
	"sender" varchar(24) NOT NULL,
	"sender_id" varchar(64),
	"sender_name" varchar(120) NOT NULL,
	"body" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trade_matches" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"owner_company_id" varchar(64) NOT NULL,
	"requirement_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"direction" varchar(24) NOT NULL,
	"status" varchar(24) DEFAULT 'NEW' NOT NULL,
	"overall_score" integer NOT NULL,
	"category" varchar(32) NOT NULL,
	"counterparty_user_id" varchar(64) NOT NULL,
	"counterparty_company_id" varchar(64) NOT NULL,
	"counterparty_company" varchar(160) NOT NULL,
	"counterparty_location" varchar(160) NOT NULL,
	"counterparty_verified" boolean DEFAULT false NOT NULL,
	"requirement_title" varchar(140) NOT NULL,
	"requirement_ref" varchar(48) NOT NULL,
	"required_qty" integer NOT NULL,
	"unit" varchar(24) NOT NULL,
	"target_unit_price" double precision NOT NULL,
	"currency" varchar(8) NOT NULL,
	"needed_by" varchar(40) NOT NULL,
	"product_title" varchar(140) NOT NULL,
	"product_sku" varchar(48) NOT NULL,
	"product_moq" integer NOT NULL,
	"product_min_price" double precision NOT NULL,
	"product_max_price" double precision NOT NULL,
	"lead_time_days" integer NOT NULL,
	"factors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_owner_company_id_companies_id_fk" FOREIGN KEY ("owner_company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_messages" ADD CONSTRAINT "inquiry_messages_inquiry_id_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_matches" ADD CONSTRAINT "trade_matches_owner_company_id_companies_id_fk" FOREIGN KEY ("owner_company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inquiries_owner_company_idx" ON "inquiries" USING btree ("owner_company_id");--> statement-breakpoint
CREATE INDEX "inquiries_counterparty_company_idx" ON "inquiries" USING btree ("counterparty_company_id");--> statement-breakpoint
CREATE INDEX "inquiry_messages_inquiry_id_idx" ON "inquiry_messages" USING btree ("inquiry_id");--> statement-breakpoint
CREATE UNIQUE INDEX "trade_matches_owner_dir_req_prd_uidx" ON "trade_matches" USING btree ("owner_company_id","direction","requirement_id","product_id");--> statement-breakpoint
CREATE INDEX "trade_matches_owner_company_idx" ON "trade_matches" USING btree ("owner_company_id");