ALTER TABLE "po_docs" ADD COLUMN "file_name" varchar(255);
--> statement-breakpoint
UPDATE "po_docs" SET "file_name" = "file_path";
--> statement-breakpoint
ALTER TABLE "po_docs" ALTER COLUMN "file_name" SET NOT NULL;