DROP INDEX "rent_invoices_company_period_unique";--> statement-breakpoint
ALTER TABLE "rent_invoices" ADD COLUMN "note" varchar(255);