CREATE TABLE "po_docs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"po_id" integer NOT NULL,
	"file_path" varchar(255) NOT NULL,
	"created_by" text NOT NULL,
	"updated_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "outlets" DROP CONSTRAINT "outlets_outlet_id_unique";--> statement-breakpoint
ALTER TABLE "districts" DROP CONSTRAINT "districts_province_id_regency_id_code_unique";--> statement-breakpoint
ALTER TABLE "regencies" DROP CONSTRAINT "regencies_province_id_code_unique";--> statement-breakpoint
ALTER TABLE "asset_codes" ADD COLUMN "default_amount" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "po_docs" ADD CONSTRAINT "po_docs_po_id_purchase_orders_id_fk" FOREIGN KEY ("po_id") REFERENCES "public"."purchase_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "po_docs" ADD CONSTRAINT "po_docs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "po_docs" ADD CONSTRAINT "po_docs_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "po_docs_po_id_unique" ON "po_docs" USING btree ("po_id");--> statement-breakpoint
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_branch_id_outlet_id_unique" UNIQUE("branchId","outlet_id");--> statement-breakpoint
ALTER TABLE "districts" ADD CONSTRAINT "districts_province_id_regency_id_code_unique" UNIQUE("code","province_id","regency_id");--> statement-breakpoint
ALTER TABLE "regencies" ADD CONSTRAINT "regencies_province_id_code_unique" UNIQUE("code","province_id");