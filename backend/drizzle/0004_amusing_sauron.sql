CREATE TABLE "contact_unlocks" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"viewer_company_id" varchar(64) NOT NULL,
	"viewer_user_id" varchar(64) NOT NULL,
	"inquiry_id" varchar(64) NOT NULL,
	"target_company_id" varchar(64) NOT NULL,
	"credits_deducted" integer DEFAULT 1 NOT NULL,
	"unlocked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_tickets" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"ticket_number" varchar(40) NOT NULL,
	"company_id" varchar(64) NOT NULL,
	"user_id" varchar(64) NOT NULL,
	"category" varchar(48) NOT NULL,
	"priority" varchar(24) NOT NULL,
	"status" varchar(24) DEFAULT 'OPEN' NOT NULL,
	"subject" varchar(140) NOT NULL,
	"description" varchar(2000) NOT NULL,
	"reference_code" varchar(40),
	"latest_response" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_tickets_ticket_number_unique" UNIQUE("ticket_number")
);
--> statement-breakpoint
ALTER TABLE "contact_unlocks" ADD CONSTRAINT "contact_unlocks_viewer_company_id_companies_id_fk" FOREIGN KEY ("viewer_company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_unlocks" ADD CONSTRAINT "contact_unlocks_viewer_user_id_users_id_fk" FOREIGN KEY ("viewer_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_unlocks" ADD CONSTRAINT "contact_unlocks_inquiry_id_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "contact_unlocks_viewer_inq_uidx" ON "contact_unlocks" USING btree ("viewer_company_id","inquiry_id");--> statement-breakpoint
CREATE INDEX "contact_unlocks_viewer_target_idx" ON "contact_unlocks" USING btree ("viewer_company_id","target_company_id");--> statement-breakpoint
CREATE INDEX "support_tickets_company_id_idx" ON "support_tickets" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "support_tickets_user_id_idx" ON "support_tickets" USING btree ("user_id");