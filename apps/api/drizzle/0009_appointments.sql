CREATE TYPE "public"."appointment_status" AS ENUM('scheduled', 'confirmed');--> statement-breakpoint
CREATE TABLE "appointments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"client_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" "appointment_status" DEFAULT 'scheduled' NOT NULL,
	"notes_ciphertext" "bytea",
	"notes_key_version" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_appointments_duration" CHECK ("appointments"."ends_at" > "appointments"."starts_at" and "appointments"."ends_at" - "appointments"."starts_at" <= interval '24 hours'),
	CONSTRAINT "ck_appointments_whole_minutes" CHECK (date_trunc('minute', "appointments"."starts_at" at time zone 'UTC') = "appointments"."starts_at" at time zone 'UTC' and date_trunc('minute', "appointments"."ends_at" at time zone 'UTC') = "appointments"."ends_at" at time zone 'UTC'),
	CONSTRAINT "ck_appointments_notes" CHECK (("appointments"."notes_ciphertext" is null) = ("appointments"."notes_key_version" is null))
);
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_appointments_tenant_starts" ON "appointments" USING btree ("tenant_id","starts_at","id");--> statement-breakpoint
CREATE INDEX "idx_appointments_tenant_client" ON "appointments" USING btree ("tenant_id","client_id");--> statement-breakpoint
CREATE INDEX "idx_appointments_tenant_service" ON "appointments" USING btree ("tenant_id","service_id");