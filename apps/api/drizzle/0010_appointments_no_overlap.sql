CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "ex_appointments_no_overlap" EXCLUDE USING gist ("tenant_id" WITH =, tstzrange("starts_at", "ends_at", '[)') WITH &&);
